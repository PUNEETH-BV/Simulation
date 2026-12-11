import React, { useEffect, useState } from 'react';
import { MODEL_SECTORS_PER_TRACK } from '../../engine/hardwareMapping';
import { SlowMotionPhase } from '../../types/disk';

interface PlatterSurface2DProps {
  minCylinder: number;
  maxCylinder: number;
  currentCylinder: number;
  activeSurface?: number;
  activeSector?: number;
  slowMotionPhase?: SlowMotionPhase;
  interactive?: boolean;
  onSelectSurface?: (surface: number) => void;
  onSelectTrack?: (cylinder: number) => void;
  onSelectSector?: (sector: number) => void;
  compact?: boolean;
  size?: 'compact' | 'default' | 'large';
}

const DISPLAY_TRACKS = 10; // Visual concentric rings mapped across cylinder range

export const PlatterSurface2D: React.FC<PlatterSurface2DProps> = ({
  minCylinder,
  maxCylinder,
  currentCylinder,
  activeSurface = 0,
  activeSector = 0,
  slowMotionPhase = 'idle',
  interactive = false,
  onSelectSurface,
  onSelectTrack,
  onSelectSector,
  compact = false,
  size,
}) => {
  const [rotationDeg, setRotationDeg] = useState(0);

  // Subtle rotational animation synchronized to slow-motion or continuous spin
  useEffect(() => {
    let frameId: number;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const degPerSec =
        slowMotionPhase === 'data_transfer'
          ? 8
          : slowMotionPhase === 'sector_approach'
            ? 28
            : slowMotionPhase === 'idle'
              ? 24
              : 14;
      setRotationDeg((prev) => (prev + dt * degPerSec) % 360);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [slowMotionPhase]);

  const span = Math.max(1, maxCylinder - minCylinder);
  const norm = Math.min(1, Math.max(0, (currentCylinder - minCylinder) / span));
  const activeTrackIdx = Math.min(
    DISPLAY_TRACKS - 1,
    Math.floor(norm * DISPLAY_TRACKS)
  );

  const cx = 130;
  const cy = 130;
  const outerR = 112;
  const innerR = 32;
  const ringStep = (outerR - innerR) / DISPLAY_TRACKS;

  const targetRadius = outerR - (activeTrackIdx + 0.5) * ringStep;
  const sectorSpanDeg = 360 / MODEL_SECTORS_PER_TRACK;

  function polarToCartesian(r: number, deg: number) {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  function describeSectorRing(
    rInner: number,
    rOuter: number,
    startAngle: number,
    endAngle: number
  ) {
    const p1 = polarToCartesian(rOuter, endAngle);
    const p2 = polarToCartesian(rOuter, startAngle);
    const p3 = polarToCartesian(rInner, startAngle);
    const p4 = polarToCartesian(rInner, endAngle);
    const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
    return [
      `M ${p1.x} ${p1.y}`,
      `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${p2.x} ${p2.y}`,
      `L ${p3.x} ${p3.y}`,
      `A ${rInner} ${rInner} 0 ${largeArc} 1 ${p4.x} ${p4.y}`,
      'Z',
    ].join(' ');
  }

  const effectiveSize = size ?? (compact ? 'compact' : 'default');
  const svgSizeClass =
    effectiveSize === 'compact'
      ? 'h-48 w-48'
      : effectiveSize === 'large'
        ? 'h-72 w-72 sm:h-80 sm:w-80'
        : 'h-64 w-64 sm:h-72 sm:w-72';

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 260 260"
        className={svgSizeClass}
        role="img"
        aria-label="Magnified platter surface showing concentric tracks and sectors"
      >
        {/* Background radial glow */}
        <circle
          cx={cx}
          cy={cy}
          r={outerR + 4}
          fill="#070d19"
          stroke="#1e293b"
          strokeWidth={1.5}
        />

        {/* Rotating platter disc with tracks & sectors */}
        <g transform={`rotate(${rotationDeg} ${cx} ${cy})`}>
          {/* Concentric tracks */}
          {Array.from({ length: DISPLAY_TRACKS }).map((_, idx) => {
            const rOut = outerR - idx * ringStep;
            const rIn = rOut - ringStep;
            const isSelectedTrack = idx === activeTrackIdx;
            const mappedCyl = Math.round(
              minCylinder + ((idx + 0.5) / DISPLAY_TRACKS) * span
            );

            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={(rOut + rIn) / 2}
                fill="none"
                stroke={isSelectedTrack ? '#22d3ee' : '#1e3a5f'}
                strokeWidth={ringStep - 1.4}
                strokeOpacity={isSelectedTrack ? 0.34 : 0.25}
                className={interactive ? 'cursor-pointer hover:stroke-cyan-400' : ''}
                onClick={() => interactive && onSelectTrack?.(mappedCyl)}
              />
            );
          })}

          {/* Sector wedges on active track */}
          {Array.from({ length: MODEL_SECTORS_PER_TRACK }).map((_, sIdx) => {
            const startDeg = sIdx * sectorSpanDeg;
            const endDeg = startDeg + sectorSpanDeg - 1.5;
            const rOut = outerR - activeTrackIdx * ringStep;
            const rIn = rOut - ringStep;
            const isTargetSector = sIdx === activeSector;

            return (
              <path
                key={sIdx}
                d={describeSectorRing(rIn + 0.6, rOut - 0.6, startDeg, endDeg)}
                fill={
                  isTargetSector
                    ? slowMotionPhase === 'data_transfer'
                      ? '#34d399'
                      : '#f59e0b'
                    : '#0ea5e9'
                }
                fillOpacity={isTargetSector ? 0.78 : 0.14}
                stroke="#060b14"
                strokeWidth={0.8}
                className={interactive ? 'cursor-pointer hover:fill-opacity-60' : ''}
                onClick={() => interactive && onSelectSector?.(sIdx)}
              />
            );
          })}

          {/* Full platter radial sector lines */}
          {Array.from({ length: MODEL_SECTORS_PER_TRACK }).map((_, sIdx) => {
            const pIn = polarToCartesian(innerR, sIdx * sectorSpanDeg);
            const pOut = polarToCartesian(outerR, sIdx * sectorSpanDeg);
            return (
              <line
                key={sIdx}
                x1={pIn.x}
                y1={pIn.y}
                x2={pOut.x}
                y2={pOut.y}
                stroke="#1e293b"
                strokeWidth={0.7}
              />
            );
          })}
        </g>

        {/* Central Spindle */}
        <circle
          cx={cx}
          cy={cy}
          r={innerR - 4}
          fill="#0f172a"
          stroke="#475569"
          strokeWidth={1.5}
        />
        <circle cx={cx} cy={cy} r={10} fill="#1e293b" stroke="#64748b" />

        {/* Fixed Read/Write Head Position Overlay (at 3 o'clock radial line) */}
        <line
          x1={cx + innerR}
          y1={cy}
          x2={cx + outerR + 12}
          y2={cy}
          stroke="#38bdf8"
          strokeWidth={1.3}
          strokeDasharray="3 3"
          opacity={0.55}
        />
        {/* Actuator Arm Bridge */}
        <line
          x1={cx + targetRadius}
          y1={cy}
          x2={cx + outerR + 10}
          y2={cy}
          stroke="#94a3b8"
          strokeWidth={3.2}
          strokeLinecap="round"
          className="transition-all duration-300"
        />
        <rect
          x={cx + targetRadius - 6}
          y={cy - 5}
          width={12}
          height={10}
          rx={2}
          fill={slowMotionPhase === 'data_transfer' ? '#34d399' : '#22d3ee'}
          stroke="#060b14"
          strokeWidth={1.2}
          className="transition-all duration-300"
        />
      </svg>

      {interactive && onSelectSurface && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
          {[0, 1, 2, 3, 4, 5].map((surf) => (
            <button
              key={surf}
              type="button"
              onClick={() => onSelectSurface(surf)}
              className={`rounded border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                activeSurface === surf
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-800 bg-[#070d19] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              S{surf}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
