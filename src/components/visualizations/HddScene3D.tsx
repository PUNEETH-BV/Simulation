import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  cylinderToPlatterRadius,
  MODEL_PLATTERS,
  MODEL_SECTORS_PER_TRACK,
} from '../../engine/hardwareMapping';
import { HddComponentId, HardwareCoordinate, SlowMotionPhase } from '../../types/disk';

export type CameraPreset = '3d' | 'top' | 'side' | 'head';

interface HddScene3DProps {
  currentCylinder: number;
  minCylinder: number;
  maxCylinder: number;
  viewMode?: CameraPreset;
  selectedComponent?: HddComponentId | null;
  onSelectComponent?: (id: HddComponentId) => void;
  activeHardware?: HardwareCoordinate | null;
  slowMotionPhase?: SlowMotionPhase;
  isPlaying?: boolean;
  interactiveSelection?: boolean;
  inspectCylinder?: number | null;
  showLabels?: boolean;
}

const PLATTER_Y = [-0.36, 0.0, 0.36];
const PLATTER_OUTER_R = 2.55;
const PLATTER_INNER_R = 0.68;
const PIVOT_POS = new THREE.Vector3(-2.65, 0.0, 2.05);

/**
 * Computes actuator pivot angle (around Y axis) so the R/W head tip
 * sits at distance `targetRadius` from the spindle center (0, 0).
 */
function computeActuatorAngle(targetRadius: number): number {
  const dx = -PIVOT_POS.x;
  const dz = -PIVOT_POS.z;
  const d = Math.hypot(dx, dz);
  const L = 3.05;
  const cosAlpha = THREE.MathUtils.clamp(
    (d * d + L * L - targetRadius * targetRadius) / (2 * d * L),
    -0.98,
    0.98
  );
  const alpha = Math.acos(cosAlpha);
  const baseAngle = Math.atan2(-dz, dx);
  return baseAngle - alpha;
}

interface InternalDriveProps {
  currentCylinder: number;
  minCylinder: number;
  maxCylinder: number;
  selectedComponent?: HddComponentId | null;
  onSelectComponent?: (id: HddComponentId) => void;
  activeHardware?: HardwareCoordinate | null;
  slowMotionPhase: SlowMotionPhase;
  isPlaying: boolean;
  interactiveSelection: boolean;
  inspectCylinder?: number | null;
  showLabels: boolean;
  pinRefs: React.MutableRefObject<Record<'actuator' | 'heads' | 'spindle' | 'platters', HTMLButtonElement | null>>;
}

const ASSEMBLY_OFFSET = new THREE.Vector3(0.35, -0.05, -0.1);

const DriveAssembly: React.FC<InternalDriveProps> = ({
  currentCylinder,
  minCylinder,
  maxCylinder,
  selectedComponent,
  onSelectComponent,
  activeHardware,
  slowMotionPhase,
  interactiveSelection,
  inspectCylinder,
  showLabels,
  pinRefs,
}) => {
  const platterGroupRef = useRef<THREE.Group>(null);
  const actuatorGroupRef = useRef<THREE.Group>(null);
  const sectorPulseRef = useRef<THREE.Mesh>(null);
  const headTipWorldRef = useRef<THREE.Group>(null);
  const [hoveredPart, setHoveredPart] = useState<HddComponentId | null>(null);

  const smoothedRadiusRef = useRef(
    cylinderToPlatterRadius(currentCylinder, minCylinder, maxCylinder)
  );

  const effectiveCylinder = inspectCylinder ?? currentCylinder;
  const targetRadius = cylinderToPlatterRadius(
    effectiveCylinder,
    minCylinder,
    maxCylinder
  );

  const activePlatterIdx = activeHardware?.platter ?? 2;
  const activeHeadIdx = activeHardware?.head ?? 4;
  const activeSectorIdx = activeHardware?.sector ?? 0;

  const isSlowMo = slowMotionPhase !== 'idle';
  const showTrackHighlight =
    selectedComponent === 'tracks' ||
    selectedComponent === 'cylinder' ||
    hoveredPart === 'tracks' ||
    hoveredPart === 'cylinder' ||
    slowMotionPhase === 'track_lock' ||
    slowMotionPhase === 'sector_approach' ||
    slowMotionPhase === 'data_transfer' ||
    inspectCylinder !== null ||
    true; // Always render active cylinder ring subtly so seek motion is unmistakable

  const showSectorHighlight =
    selectedComponent === 'sectors' ||
    hoveredPart === 'sectors' ||
    slowMotionPhase === 'sector_approach' ||
    slowMotionPhase === 'data_transfer';

  useEffect(() => {
    document.body.style.cursor =
      interactiveSelection && hoveredPart ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [interactiveSelection, hoveredPart]);

  const handlePick = (id: HddComponentId) => (e: ThreeEvent<MouseEvent>) => {
    if (!interactiveSelection || !onSelectComponent) return;
    e.stopPropagation();
    onSelectComponent(id);
  };

  const handleHover = (id: HddComponentId | null) => (e: ThreeEvent<PointerEvent>) => {
    if (!interactiveSelection) return;
    e.stopPropagation();
    setHoveredPart(id);
  };

  const guideTrackRadii = useMemo(() => {
    const radii: number[] = [];
    for (let i = 0; i < 12; i++) {
      radii.push(0.92 + (i / 11) * (2.45 - 0.92));
    }
    return radii;
  }, []);

  const sectorAngleSpan = (Math.PI * 2) / MODEL_SECTORS_PER_TRACK;
  const sectorStartAngle = activeSectorIdx * sectorAngleSpan;

  const projVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    if (platterGroupRef.current) {
      let omega = 2.4;
      if (slowMotionPhase === 'sector_approach') omega = 0.72;
      else if (slowMotionPhase === 'data_transfer') omega = 0.16;
      else if (
        slowMotionPhase === 'surface_select' ||
        slowMotionPhase === 'track_lock'
      ) {
        omega = 0.42;
      }
      platterGroupRef.current.rotation.y += delta * omega;
    }

    smoothedRadiusRef.current = THREE.MathUtils.lerp(
      smoothedRadiusRef.current,
      targetRadius,
      Math.min(1, delta * 7.5)
    );
    const armAngle = computeActuatorAngle(smoothedRadiusRef.current);
    if (actuatorGroupRef.current) {
      actuatorGroupRef.current.rotation.y = armAngle;
    }

    if (sectorPulseRef.current) {
      const pulse =
        slowMotionPhase === 'data_transfer'
          ? 0.6 + 0.35 * Math.sin(state.clock.elapsedTime * 10)
          : 0.45;
      const mat = sectorPulseRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = pulse;
    }

    // Project 3D anchor points directly into overlay button transforms (zero React portals)
    if (showLabels) {
      const { camera, size } = state;
      const headX = PIVOT_POS.x + Math.cos(armAngle) * 2.95;
      const headZ = PIVOT_POS.z - Math.sin(armAngle) * 2.95;

      const anchors: Record<'actuator' | 'heads' | 'spindle' | 'platters', [number, number, number]> = {
        actuator: [PIVOT_POS.x + 0.15, 0.88, PIVOT_POS.z - 0.1],
        heads: [headX, 0.68, headZ],
        spindle: [0, 0.85, 0],
        platters: [1.15, 0.58, -1.05],
      };

      (Object.keys(anchors) as Array<keyof typeof anchors>).forEach((key) => {
        const el = pinRefs.current[key];
        if (!el) return;
        const [lx, ly, lz] = anchors[key];
        projVec
          .set(lx + ASSEMBLY_OFFSET.x, ly + ASSEMBLY_OFFSET.y, lz + ASSEMBLY_OFFSET.z)
          .project(camera);
        if (projVec.z > 1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const px = (projVec.x * 0.5 + 0.5) * size.width;
        const py = (-projVec.y * 0.5 + 0.5) * size.height;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      });
    }
  });

  const isActivePart = (id: HddComponentId) =>
    selectedComponent === id || hoveredPart === id;

  return (
    <group position={[0.35, -0.05, -0.1]}>
      {/* Chassis Baseplate & Cutaway Frame */}
      <group
        onClick={handlePick('chassis')}
        onPointerOver={handleHover('chassis')}
        onPointerOut={handleHover(null)}
      >
        {/* Main cast aluminum base */}
        <mesh position={[-0.35, -0.74, 0.25]} receiveShadow>
          <boxGeometry args={[7.5, 0.26, 5.9]} />
          <meshStandardMaterial
            color={isActivePart('chassis') ? '#2b4568' : '#1e293b'}
            metalness={0.55}
            roughness={0.48}
          />
        </mesh>

        {/* Machined recessed platter well floor */}
        <mesh position={[0, -0.6, 0]} receiveShadow>
          <cylinderGeometry args={[2.75, 2.75, 0.04, 64]} />
          <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.6} />
        </mesh>

        {/* Left & Back Cutaway Frame Walls with machined top rim */}
        <mesh position={[-3.93, -0.12, 0.25]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 1.24, 5.9]} />
          <meshStandardMaterial
            color={isActivePart('chassis') ? '#3b5984' : '#293548'}
            metalness={0.65}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[-0.35, -0.12, -2.53]} castShadow receiveShadow>
          <boxGeometry args={[7.5, 1.24, 0.34]} />
          <meshStandardMaterial
            color={isActivePart('chassis') ? '#3b5984' : '#293548'}
            metalness={0.65}
            roughness={0.35}
          />
        </mesh>

        {/* Right corner ramp & latch bumper */}
        <mesh position={[3.22, -0.25, 0.25]} castShadow>
          <boxGeometry args={[0.32, 0.96, 5.9]} />
          <meshStandardMaterial color="#243044" metalness={0.65} roughness={0.38} />
        </mesh>

        {/* Subtle chassis edge highlight lines */}
        <mesh position={[-0.35, 0.505, -2.53]}>
          <boxGeometry args={[7.5, 0.02, 0.35]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Controller PCB visible under actuator side */}
        <mesh position={[-2.45, -0.58, 1.92]}>
          <boxGeometry args={[2.45, 0.06, 1.95]} />
          <meshStandardMaterial color="#14532d" metalness={0.25} roughness={0.55} />
        </mesh>
        {/* Controller IC chips on PCB */}
        <mesh position={[-2.25, -0.53, 1.75]}>
          <boxGeometry args={[0.58, 0.05, 0.58]} />
          <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.5} />
        </mesh>
        <mesh position={[-3.05, -0.53, 2.25]}>
          <boxGeometry args={[0.36, 0.04, 0.52]} />
          <meshStandardMaterial color="#334155" metalness={0.35} roughness={0.45} />
        </mesh>

        {/* SATA Data & Power Connectors */}
        <mesh position={[-4.05, -0.45, 2.1]}>
          <boxGeometry args={[0.26, 0.16, 1.15]} />
          <meshStandardMaterial color="#0f172a" metalness={0.3} roughness={0.5} />
        </mesh>
        <mesh position={[-4.12, -0.45, 2.1]}>
          <boxGeometry args={[0.05, 0.06, 0.96]} />
          <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Rotating Spindle + Platter Stack */}
      <group ref={platterGroupRef}>
        {/* Central Spindle Motor Column */}
        <group
          onClick={handlePick('spindle')}
          onPointerOver={handleHover('spindle')}
          onPointerOut={handleHover(null)}
        >
          <mesh position={[0, -0.02, 0]} castShadow>
            <cylinderGeometry args={[0.64, 0.64, 1.08, 48]} />
            <meshStandardMaterial
              color={isActivePart('spindle') ? '#7dd3fc' : '#94a3b8'}
              metalness={0.82}
              roughness={0.22}
            />
          </mesh>
          {/* Top Spindle Clamp Ring */}
          <mesh position={[0, 0.53, 0]}>
            <cylinderGeometry args={[0.58, 0.6, 0.07, 48]} />
            <meshStandardMaterial
              color={isActivePart('spindle') ? '#bae6fd' : '#cbd5e1'}
              metalness={0.88}
              roughness={0.18}
            />
          </mesh>
          <mesh position={[0, 0.57, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.04, 32]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
          </mesh>
          {/* 6 Machined Clamp Screws */}
          {Array.from({ length: 6 }).map((_, idx) => {
            const a = (idx / 6) * Math.PI * 2;
            return (
              <mesh
                key={idx}
                position={[Math.cos(a) * 0.4, 0.57, Math.sin(a) * 0.4]}
              >
                <cylinderGeometry args={[0.06, 0.06, 0.025, 16]} />
                <meshStandardMaterial
                  color="#475569"
                  metalness={0.85}
                  roughness={0.25}
                />
              </mesh>
            );
          })}
        </group>

        {/* 3 Stacked Magnetic Platters */}
        {PLATTER_Y.map((y, pIdx) => {
          const platterHighlighted =
            isActivePart('platters') ||
            (isSlowMo && activePlatterIdx === pIdx);
          return (
            <group key={pIdx} position={[0, y, 0]}>
              <mesh
                onClick={handlePick('platters')}
                onPointerOver={handleHover('platters')}
                onPointerOut={handleHover(null)}
                castShadow
                receiveShadow
              >
                <cylinderGeometry
                  args={[PLATTER_OUTER_R, PLATTER_OUTER_R, 0.065, 72]}
                />
                <meshStandardMaterial
                  color={platterHighlighted ? '#cbd5e1' : '#8a99ad'}
                  metalness={0.74}
                  roughness={0.22}
                  emissive={platterHighlighted ? '#0284c7' : '#0f172a'}
                  emissiveIntensity={platterHighlighted ? 0.28 : 0.08}
                />
              </mesh>

              {/* Machined bright outer edge ring for crisp 3-platter stack silhouette */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[PLATTER_OUTER_R, 0.014, 8, 72]} />
                <meshStandardMaterial
                  color="#cbd5e1"
                  metalness={0.85}
                  roughness={0.2}
                />
              </mesh>

              {/* Concentric Engraved Track Rings on Top Surface */}
              {guideTrackRadii.map((r, rIdx) => (
                <mesh
                  key={rIdx}
                  position={[0, 0.036, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onClick={handlePick('tracks')}
                  onPointerOver={handleHover('tracks')}
                  onPointerOut={handleHover(null)}
                >
                  <ringGeometry args={[r - 0.01, r + 0.01, 72]} />
                  <meshBasicMaterial
                    color={isActivePart('tracks') ? '#67e8f9' : '#38bdf8'}
                    transparent
                    opacity={
                      isActivePart('tracks')
                        ? 0.72
                        : pIdx === MODEL_PLATTERS - 1
                          ? 0.36
                          : 0.16
                    }
                    side={THREE.DoubleSide}
                  />
                </mesh>
              ))}

              {/* Sector Radial Dividers on Top Platter */}
              {pIdx === MODEL_PLATTERS - 1 &&
                Array.from({ length: MODEL_SECTORS_PER_TRACK }).map((_, sIdx) => {
                  const angle = (sIdx / MODEL_SECTORS_PER_TRACK) * Math.PI * 2;
                  const midR = (PLATTER_OUTER_R + PLATTER_INNER_R) * 0.5;
                  const len = PLATTER_OUTER_R - PLATTER_INNER_R;
                  return (
                    <mesh
                      key={sIdx}
                      position={[
                        Math.cos(angle) * midR,
                        0.037,
                        Math.sin(angle) * midR,
                      ]}
                      rotation={[0, -angle, 0]}
                      onClick={handlePick('sectors')}
                      onPointerOver={handleHover('sectors')}
                      onPointerOut={handleHover(null)}
                    >
                      <boxGeometry args={[len, 0.004, 0.012]} />
                      <meshBasicMaterial
                        color={isActivePart('sectors') ? '#67e8f9' : '#0ea5e9'}
                        transparent
                        opacity={isActivePart('sectors') ? 0.75 : 0.25}
                      />
                    </mesh>
                  );
                })}

              {/* Highlighted Target Track / Cylinder Ring across all platters */}
              {showTrackHighlight && (
                <mesh
                  position={[0, 0.04, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onClick={handlePick('cylinder')}
                  onPointerOver={handleHover('cylinder')}
                  onPointerOut={handleHover(null)}
                >
                  <ringGeometry
                    args={[targetRadius - 0.045, targetRadius + 0.045, 72]}
                  />
                  <meshBasicMaterial
                    color={
                      selectedComponent === 'cylinder' ||
                      slowMotionPhase === 'track_lock'
                        ? '#22d3ee'
                        : '#38bdf8'
                    }
                    transparent
                    opacity={
                      selectedComponent === 'cylinder' || pIdx === activePlatterIdx
                        ? 0.92
                        : 0.45
                    }
                    side={THREE.DoubleSide}
                  />
                </mesh>
              )}

              {/* Highlighted Target Sector Wedge */}
              {showSectorHighlight && pIdx === activePlatterIdx && (
                <mesh
                  ref={sectorPulseRef}
                  position={[0, 0.044, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onClick={handlePick('sectors')}
                >
                  <ringGeometry
                    args={[
                      targetRadius - 0.08,
                      targetRadius + 0.08,
                      24,
                      1,
                      sectorStartAngle,
                      sectorAngleSpan,
                    ]}
                  />
                  <meshBasicMaterial
                    color={
                      slowMotionPhase === 'data_transfer' ? '#34d399' : '#f59e0b'
                    }
                    transparent
                    opacity={0.85}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              )}
            </group>
          );
        })}

        {/* Translucent Cylinder Stack Column when Cylinder Component is Selected */}
        {(selectedComponent === 'cylinder' || hoveredPart === 'cylinder') && (
          <mesh position={[0, 0, 0]} onClick={handlePick('cylinder')}>
            <cylinderGeometry
              args={[targetRadius, targetRadius, 0.82, 64, 1, true]}
            />
            <meshBasicMaterial
              color="#22d3ee"
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Actuator Assembly & Read/Write Heads */}
      <group
        ref={actuatorGroupRef}
        position={[PIVOT_POS.x, 0, PIVOT_POS.z]}
        onClick={handlePick('actuator')}
        onPointerOver={handleHover('actuator')}
        onPointerOut={handleHover(null)}
      >
        {/* Actuator Pivot Bearing */}
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.4, 1.06, 32]} />
          <meshStandardMaterial
            color={isActivePart('actuator') ? '#7dd3fc' : '#cbd5e1'}
            metalness={0.82}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, 0.54, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.04, 24]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Voice Coil Motor Rear Housing */}
        <mesh position={[-0.78, 0, 0]} castShadow>
          <boxGeometry args={[0.98, 0.68, 0.92]} />
          <meshStandardMaterial
            color={isActivePart('actuator') ? '#38bdf8' : '#64748b'}
            metalness={0.75}
            roughness={0.28}
          />
        </mesh>
        {/* Copper Voice Coil Winding */}
        <mesh position={[-0.86, 0, 0]}>
          <torusGeometry args={[0.28, 0.08, 14, 28]} />
          <meshStandardMaterial color="#d97706" metalness={0.82} roughness={0.25} />
        </mesh>
        {/* Orange Flexible Ribbon Cable */}
        <mesh position={[-0.18, -0.35, 0.42]} rotation={[0.25, 0.3, 0]}>
          <boxGeometry args={[0.65, 0.14, 0.03]} />
          <meshStandardMaterial color="#ea580c" metalness={0.3} roughness={0.45} />
        </mesh>

        {/* Comb of 4 Arm Plates Reaching Between/Over the 3 Platters */}
        {[-0.48, -0.18, 0.18, 0.48].map((armY, idx) => (
          <group key={idx} position={[0, armY, 0]}>
            <mesh position={[1.25, 0, 0]} castShadow>
              <boxGeometry args={[2.35, 0.042, 0.24]} />
              <meshStandardMaterial
                color={isActivePart('actuator') ? '#bae6fd' : '#e2e8f0'}
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[2.68, 0, 0]}>
              <boxGeometry args={[0.68, 0.02, 0.1]} />
              <meshStandardMaterial
                color="#f1f5f9"
                metalness={0.88}
                roughness={0.18}
              />
            </mesh>
          </group>
        ))}

        {/* 6 Individual Read/Write Head Sliders */}
        {[
          { y: -0.42, headIdx: 1 },
          { y: -0.3, headIdx: 0 },
          { y: -0.06, headIdx: 3 },
          { y: 0.06, headIdx: 2 },
          { y: 0.3, headIdx: 5 },
          { y: 0.42, headIdx: 4 },
        ].map(({ y, headIdx }) => {
          const isHeadActive =
            isActivePart('heads') ||
            (isSlowMo && activeHeadIdx === headIdx) ||
            (!isSlowMo && headIdx === 4);
          return (
            <group
              key={headIdx}
              ref={headIdx === 4 ? headTipWorldRef : undefined}
              position={[3.04, y, 0]}
              onClick={handlePick('heads')}
              onPointerOver={handleHover('heads')}
              onPointerOut={handleHover(null)}
            >
              <mesh>
                <boxGeometry args={[0.16, 0.038, 0.12]} />
                <meshStandardMaterial
                  color={isHeadActive ? '#22d3ee' : '#94a3b8'}
                  emissive={isHeadActive ? '#06b6d4' : '#000000'}
                  emissiveIntensity={isHeadActive ? 1.1 : 0}
                  metalness={0.65}
                  roughness={0.25}
                />
              </mesh>
              {isHeadActive && (
                <pointLight
                  color="#22d3ee"
                  intensity={slowMotionPhase === 'data_transfer' ? 2.4 : 0.9}
                  distance={1.3}
                />
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
};

interface CameraRigProps {
  viewMode: CameraPreset;
  slowMotionPhase: SlowMotionPhase;
}

const CameraRig: React.FC<CameraRigProps> = ({ viewMode, slowMotionPhase }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const isZoomedSlowMo =
    slowMotionPhase === 'sector_approach' || slowMotionPhase === 'data_transfer';

  useEffect(() => {
    if (!controlsRef.current) return;
    if (viewMode === 'top') {
      camera.position.set(0.15, 8.2, 0.01);
      controlsRef.current.target.set(0.15, 0, 0);
    } else if (viewMode === 'side') {
      camera.position.set(5.4, 0.95, 4.4);
      controlsRef.current.target.set(0.2, -0.05, 0.1);
    } else if (viewMode === 'head') {
      camera.position.set(2.35, 1.9, 2.75);
      controlsRef.current.target.set(0.55, 0.1, 0.35);
    } else {
      camera.position.set(4.6, 4.35, 5.25);
      controlsRef.current.target.set(0, -0.05, 0.1);
    }
    controlsRef.current.update();
  }, [viewMode, camera]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    if (isZoomedSlowMo) {
      const targetPos = new THREE.Vector3(2.15, 2.1, 2.45);
      camera.position.lerp(targetPos, Math.min(1, delta * 3.2));
      controlsRef.current.target.lerp(
        new THREE.Vector3(0.45, 0.15, 0.25),
        Math.min(1, delta * 3.2)
      );
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      minDistance={2.0}
      maxDistance={12}
      maxPolarAngle={Math.PI / 2 - 0.03}
    />
  );
};

export const HddScene3D: React.FC<HddScene3DProps> = ({
  currentCylinder,
  minCylinder,
  maxCylinder,
  viewMode = '3d',
  selectedComponent = null,
  onSelectComponent,
  activeHardware = null,
  slowMotionPhase = 'idle',
  isPlaying = false,
  interactiveSelection = false,
  inspectCylinder = null,
  showLabels = false,
}) => {
  const pinRefs = useRef<
    Record<'actuator' | 'heads' | 'spindle' | 'platters', HTMLButtonElement | null>
  >({
    actuator: null,
    heads: null,
    spindle: null,
    platters: null,
  });

  const effectiveCylinder = inspectCylinder ?? currentCylinder;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg bg-[#08101e]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [4.6, 4.35, 5.25], fov: 40 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }}
      >
        <color attach="background" args={['#08101e']} />
        <fog attach="fog" args={['#08101e', 13, 25]} />

        {/* Procedural Studio Environment Reflections so metallic platters & arms gleam */}
        <Environment resolution={256}>
          <group rotation={[-Math.PI / 4, 0, 0]}>
            <Lightformer
              form="rect"
              intensity={3.2}
              color="#e0f2fe"
              scale={[10, 4, 1]}
              position={[0, 5, 2]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#38bdf8"
              scale={[8, 3, 1]}
              position={[-6, 2, 4]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={2.0}
              color="#93c5fd"
              scale={[8, 3, 1]}
              position={[6, 3, -3]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="ring"
              intensity={1.6}
              color="#ffffff"
              scale={5}
              position={[0, 6, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />
          </group>
        </Environment>

        <hemisphereLight args={['#bae6fd', '#1e293b', 1.1]} />
        <ambientLight intensity={0.55} />
        <directionalLight
          position={[5, 8, 5]}
          intensity={2.1}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <pointLight position={[-4.5, 3.5, 4]} intensity={1.4} color="#38bdf8" />
        <pointLight position={[4.5, 2.5, -3.5]} intensity={1.1} color="#60a5fa" />

        <DriveAssembly
          currentCylinder={currentCylinder}
          minCylinder={minCylinder}
          maxCylinder={maxCylinder}
          selectedComponent={selectedComponent}
          onSelectComponent={onSelectComponent}
          activeHardware={activeHardware}
          slowMotionPhase={slowMotionPhase}
          isPlaying={isPlaying}
          interactiveSelection={interactiveSelection}
          inspectCylinder={inspectCylinder}
          showLabels={showLabels}
          pinRefs={pinRefs}
        />

        <CameraRig viewMode={viewMode} slowMotionPhase={slowMotionPhase} />
      </Canvas>

      {/* Projected 3D Callout Overlay (zero React-Three-Drei Html portal issues) */}
      {showLabels && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          <button
            ref={(el) => {
              pinRefs.current.actuator = el;
            }}
            type="button"
            onClick={() => onSelectComponent?.('actuator')}
            style={{ opacity: 0 }}
            className="absolute left-0 top-0 whitespace-nowrap rounded border border-cyan-400/50 bg-[#070d19]/90 px-2 py-0.5 text-[10px] font-medium text-cyan-200 shadow-md backdrop-blur-sm transition-colors hover:border-cyan-300"
          >
            Actuator Arm
          </button>
          <button
            ref={(el) => {
              pinRefs.current.heads = el;
            }}
            type="button"
            onClick={() => onSelectComponent?.('heads')}
            style={{ opacity: 0 }}
            className="absolute left-0 top-0 whitespace-nowrap rounded border border-cyan-400/50 bg-[#070d19]/90 px-2 py-0.5 text-[10px] font-medium text-cyan-200 shadow-md backdrop-blur-sm transition-colors hover:border-cyan-300"
          >
            R/W Heads · Cyl {effectiveCylinder}
          </button>
          <button
            ref={(el) => {
              pinRefs.current.spindle = el;
            }}
            type="button"
            onClick={() => onSelectComponent?.('spindle')}
            style={{ opacity: 0 }}
            className="absolute left-0 top-0 whitespace-nowrap rounded border border-sky-400/50 bg-[#070d19]/90 px-2 py-0.5 text-[10px] font-medium text-sky-200 shadow-md backdrop-blur-sm transition-colors hover:border-sky-300"
          >
            Spindle (7200 RPM)
          </button>
          <button
            ref={(el) => {
              pinRefs.current.platters = el;
            }}
            type="button"
            onClick={() => onSelectComponent?.('platters')}
            style={{ opacity: 0 }}
            className="absolute left-0 top-0 whitespace-nowrap rounded border border-blue-400/50 bg-[#070d19]/90 px-2 py-0.5 text-[10px] font-medium text-blue-200 shadow-md backdrop-blur-sm transition-colors hover:border-blue-300"
          >
            Platters (3x / 6 Surfaces)
          </button>
        </div>
      )}
    </div>
  );
};
