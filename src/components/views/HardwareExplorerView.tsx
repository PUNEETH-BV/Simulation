import React, { useState } from 'react';
import { BookOpen, Box, Cpu, Disc, Info, Layers, Tag, Target } from 'lucide-react';
import {
  EDUCATIONAL_RELATIONSHIPS,
  HDD_HARDWARE_SPECS,
} from '../../data/educationalContent';
import { MODEL_SECTORS_PER_TRACK } from '../../engine/hardwareMapping';
import { useSimulation } from '../../state/SimulationContext';
import { HddComponentId } from '../../types/disk';
import { Collapsible } from '../ui/Collapsible';
import { CameraPreset, HddScene3D } from '../visualizations/HddScene3D';
import { PlatterSurface2D } from '../visualizations/PlatterSurface2D';

const COMPONENT_ORDER: HddComponentId[] = [
  'platters',
  'spindle',
  'actuator',
  'heads',
  'tracks',
  'sectors',
  'cylinder',
  'chassis',
];

export const HardwareExplorerView: React.FC = () => {
  const { detailLevel, config, currentStep } = useSimulation();

  const [selectedComponent, setSelectedComponent] =
    useState<HddComponentId>('platters');
  const [selectedSurface, setSelectedSurface] = useState<number>(4);
  const [selectedCylinder, setSelectedCylinder] = useState<number>(
    currentStep.toCylinder
  );
  const [selectedSector, setSelectedSector] = useState<number>(3);
  const [viewMode, setViewMode] = useState<CameraPreset>('3d');
  const [showLabels, setShowLabels] = useState<boolean>(true);

  const isAdvanced = detailLevel === 'advanced';
  const spec = HDD_HARDWARE_SPECS[selectedComponent];
  const selectedPlatter = Math.floor(selectedSurface / 2) + 1;
  const surfaceFace = selectedSurface % 2 === 0 ? 'Top Surface' : 'Bottom Surface';

  return (
    <div className="space-y-4">
      {/* Component Selector Pill Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-[#0b1220] px-4 py-3">
        <div className="flex items-center gap-2">
          <Box className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-semibold text-slate-200">
            Select Component:
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COMPONENT_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedComponent(id)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedComponent === id
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#070d19] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {HDD_HARDWARE_SPECS[id].name.split(' ')[0]}
              {id === 'heads' ? ' / Heads' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Main 3D Inspector + One Description */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="flex flex-col rounded-xl border border-slate-800/90 bg-[#0b1220] p-4 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <Disc className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                Interactive 3D Drive
              </h2>
            </div>

            {isAdvanced && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLabels((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    showLabels
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#070d19] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Tag className="h-3 w-3" />
                  Labels
                </button>

                <div className="inline-flex rounded-lg border border-slate-800 bg-[#070d19] p-0.5">
                  {(
                    [
                      { id: '3d', label: '3D' },
                      { id: 'side', label: 'Stack' },
                      { id: 'head', label: 'Head' },
                      { id: 'top', label: 'Top' },
                    ] as { id: CameraPreset; label: string }[]
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setViewMode(preset.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                        viewMode === preset.id
                          ? 'bg-blue-600/80 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative h-[380px] sm:h-[440px] w-full rounded-lg border border-slate-800/80 overflow-hidden">
            <HddScene3D
              currentCylinder={selectedCylinder}
              inspectCylinder={selectedCylinder}
              minCylinder={config.minCylinder}
              maxCylinder={config.maxCylinder}
              viewMode={isAdvanced ? viewMode : '3d'}
              selectedComponent={selectedComponent}
              onSelectComponent={setSelectedComponent}
              interactiveSelection
              showLabels={isAdvanced ? showLabels : true}
              activeHardware={{
                cylinder: selectedCylinder,
                platter: Math.floor(selectedSurface / 2),
                surface: selectedSurface,
                head: selectedSurface,
                sector: selectedSector,
              }}
            />
          </div>

          {/* Cylinder Position Slider */}
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-[#070d19] px-3 py-2.5">
            <span className="text-xs font-medium text-slate-300">
              Move Actuator Cylinder:
            </span>
            <input
              type="range"
              min={config.minCylinder}
              max={config.maxCylinder}
              value={selectedCylinder}
              onChange={(e) => setSelectedCylinder(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
            />
            <span className="font-mono text-xs text-cyan-300">
              Cyl {selectedCylinder}
            </span>
          </div>
        </div>

        {/* One Concise Description Card */}
        <div className="flex flex-col justify-center rounded-xl border border-slate-800/90 bg-[#0b1220] p-5 xl:col-span-4">
          <div className="space-y-4">
            <div className="border-b border-slate-800/80 pb-3">
              <div className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
                Selected Part
              </div>
              <h2 className="mt-1 text-lg font-semibold text-slate-100">
                {spec.name}
              </h2>
              <p className="text-xs text-slate-400">{spec.shortRole}</p>
            </div>

            <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                What It Does
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {spec.functionSummary}
              </p>
            </div>

            <p className="text-xs text-slate-400">
              Drag to rotate the 3D drive, scroll to zoom, or click any component to read its role.
            </p>
          </div>
        </div>
      </div>

      {/* Behind "Learn more": Engineering Overview, Relationships, Metrics, Structural Geometry & Magnified Platter */}
      <Collapsible
        title="Learn more"
        subtitle="Engineering overview, component relationships, specs & magnified platter surface explorer"
        icon={<BookOpen className="h-4 w-4" />}
        defaultOpen={isAdvanced}
        syncKey={detailLevel}
      >
        <div className="space-y-6">
          {/* Deep Component Specs */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div>
                <div className="text-xs font-semibold text-slate-200">
                  Engineering Overview — {spec.name}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {spec.description}
                </p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-200">
                  Mechanical & OS Relationships
                </div>
                <ul className="mt-1.5 space-y-1.5">
                  {spec.relationships.map((rel, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs text-slate-300"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                      <span>{rel}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 self-start lg:col-span-5">
              {spec.metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg border border-slate-800 bg-[#070d19] p-3"
                >
                  <div className="truncate text-[10px] text-slate-500">
                    {m.label}
                  </div>
                  <div className="mt-1 truncate font-mono text-xs font-semibold text-slate-200">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Magnified Platter Surface + Structural Relationships */}
          <div className="grid grid-cols-1 gap-6 border-t border-slate-800/80 pt-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-cyan-400" />
                  <h3 className="text-sm font-semibold text-slate-100">
                    Magnified Platter Surface Inspector
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  Platter {selectedPlatter} · {surfaceFace} (Head {selectedSurface})
                </span>
              </div>

              <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2">
                <PlatterSurface2D
                  interactive
                  minCylinder={config.minCylinder}
                  maxCylinder={config.maxCylinder}
                  currentCylinder={selectedCylinder}
                  activeSurface={selectedSurface}
                  activeSector={selectedSector}
                  onSelectSurface={setSelectedSurface}
                  onSelectTrack={setSelectedCylinder}
                  onSelectSector={setSelectedSector}
                />

                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-slate-400">
                    Select a surface (`S0–S5`), click any concentric track ring to move all heads, and click a sector wedge to inspect physical addressing.
                  </p>

                  <div className="rounded-lg border border-slate-800 bg-[#070d19] p-3 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Platter / Surface</span>
                      <span className="font-mono text-slate-200">
                        P{selectedPlatter} · S{selectedSurface} ({surfaceFace})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Associated R/W Head</span>
                      <span className="font-mono text-cyan-300">
                        Head #{selectedSurface}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Selected Track</span>
                      <span className="font-mono text-cyan-300">
                        Track {selectedCylinder}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Selected Sector</span>
                      <span className="font-mono text-amber-300">
                        Sector {selectedSector} / {MODEL_SECTORS_PER_TRACK - 1}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sector Capacity</span>
                      <span className="font-mono text-slate-300">4,096 Bytes</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg border border-blue-500/20 bg-blue-500/5 p-2.5 text-[11px] text-slate-300">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
                    <span>
                      Switching surfaces at Track {selectedCylinder} requires zero actuator seek—the controller switches heads electronically.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-slate-100">
                  HDD Structural Relationships
                </h3>
              </div>

              <div className="space-y-2">
                {EDUCATIONAL_RELATIONSHIPS.map((item, idx) => (
                  <div
                    key={item.title}
                    className="rounded-lg border border-slate-800/80 bg-[#070d19] p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded bg-cyan-500/15 font-mono text-[10px] font-semibold text-cyan-300">
                        0{idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-slate-200">
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-1 pl-7 text-xs leading-relaxed text-slate-400">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#070d19] px-3 py-2 text-[11px] text-slate-400">
                <Cpu className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <span>
                  Capacity = Platters × 2 Surfaces × Tracks/Surface × Sectors/Track × Sector Size
                </span>
              </div>
            </div>
          </div>
        </div>
      </Collapsible>
    </div>
  );
};
