import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  Disc,
  Layers,
  Lightbulb,
  Microscope,
  Tag,
  X,
} from 'lucide-react';
import {
  ALGORITHM_METADATA,
  HDD_HARDWARE_SPECS,
} from '../../data/educationalContent';
import { estimateSeekTimeMs } from '../../engine/hardwareMapping';
import { useSimulation } from '../../state/SimulationContext';
import { HddComponentId } from '../../types/disk';
import { DiskDataStudio } from '../controls/DiskDataStudio';
import { ExecutionLog } from '../controls/ExecutionLog';
import { SimulationControls } from '../controls/SimulationControls';
import { MetricStrip } from '../layout/MetricStrip';
import { Collapsible } from '../ui/Collapsible';
import { NowLine } from '../ui/NowLine';
import { CameraPreset, HddScene3D } from '../visualizations/HddScene3D';
import { PlatterSurface2D } from '../visualizations/PlatterSurface2D';
import { TrackMovementGraph } from '../visualizations/TrackMovementGraph';

export const DashboardView: React.FC = () => {
  const {
    detailLevel,
    config,
    scheduleResult,
    stepIndex,
    currentStep,
    status,
    slowMotionPhase,
    activeRequest,
    activeHardware,
    jumpToStep,
    setActiveSection,
  } = useSimulation();

  const [viewMode, setViewMode] = useState<CameraPreset>('3d');
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [inspectedPart, setInspectedPart] = useState<HddComponentId | null>(null);

  const isAdvanced = detailLevel === 'advanced';
  const algoMeta = ALGORITHM_METADATA[config.algorithm];
  const isPlaying = status === 'running' || status === 'slow_motion';

  // Merged single HUD readout for Simple mode
  const mergedHudText = activeHardware
    ? `Cyl ${currentStep.toCylinder} · P${activeHardware.platter + 1} S${activeHardware.surface} Sec ${activeHardware.sector}${
        activeRequest ? ` · ${activeRequest.operation} ${activeRequest.keyName ?? activeRequest.label}` : ''
      }`
    : `Cyl ${currentStep.toCylinder}`;

  return (
    <div className="space-y-4">
      {/* One main line saying what is happening right now */}
      <NowLine />

      {/* 3 cards in Simple, 6 cards in Advanced */}
      <MetricStrip />

      {/* Center Stage: 3D Drive + Controls & Execution Log */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="flex flex-col rounded-xl border border-slate-800/90 bg-[#0b1220] p-4 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-2">
              <Disc className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold tracking-tight text-slate-100">
                3D Hard Disk Drive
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
                  title="Toggle 3D component callouts"
                >
                  <Tag className="h-3 w-3" />
                  Labels
                </button>

                <div className="inline-flex rounded-lg border border-slate-800 bg-[#070d19] p-0.5">
                  {(
                    [
                      { id: '3d', label: '3D View' },
                      { id: 'side', label: 'Stack' },
                      { id: 'head', label: 'Head' },
                      { id: 'top', label: 'Top View' },
                    ] as { id: CameraPreset; label: string }[]
                  ).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setViewMode(preset.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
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

          <div className="relative h-[340px] sm:h-[420px] w-full rounded-lg border border-slate-800/80 overflow-hidden">
            <HddScene3D
              currentCylinder={currentStep.toCylinder}
              minCylinder={config.minCylinder}
              maxCylinder={config.maxCylinder}
              viewMode={isAdvanced ? viewMode : '3d'}
              selectedComponent={isAdvanced ? inspectedPart : null}
              onSelectComponent={isAdvanced ? setInspectedPart : undefined}
              interactiveSelection={isAdvanced}
              showLabels={isAdvanced && showLabels}
              activeHardware={activeHardware}
              slowMotionPhase={slowMotionPhase}
              isPlaying={isPlaying}
            />

            {/* Simple: 1 merged HUD chip; Advanced: split chips */}
            {isAdvanced ? (
              <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
                <div className="rounded-md border border-slate-700/70 bg-[#070d19]/85 px-2.5 py-1 font-mono text-[11px] text-slate-200 backdrop-blur-sm">
                  Head: <span className="text-cyan-300">Cyl {currentStep.toCylinder}</span>
                </div>
                {activeHardware && (
                  <div className="rounded-md border border-slate-700/70 bg-[#070d19]/85 px-2.5 py-1 font-mono text-[11px] text-slate-300 backdrop-blur-sm">
                    P{activeHardware.platter + 1} · S{activeHardware.surface} · Sec{' '}
                    {activeHardware.sector}
                  </div>
                )}
                {activeRequest && (
                  <div
                    className={`rounded-md border px-2.5 py-1 font-mono text-[11px] backdrop-blur-sm ${
                      activeRequest.operation === 'WRITE'
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    }`}
                  >
                    {activeRequest.operation}: {activeRequest.keyName ?? activeRequest.label}
                  </div>
                )}
              </div>
            ) : (
              <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-slate-700/70 bg-[#070d19]/85 px-2.5 py-1 font-mono text-[11px] text-cyan-200 backdrop-blur-sm">
                {mergedHudText}
              </div>
            )}

            {/* Interactive 3D Component Inspection Popover (Advanced only) */}
            {isAdvanced && inspectedPart && (
              <div className="absolute right-3 top-3 z-30 w-64 rounded-lg border border-cyan-500/35 bg-[#070d19]/95 p-3 shadow-xl backdrop-blur-md">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                      3D Part Inspected
                    </div>
                    <div className="text-xs font-semibold text-slate-100">
                      {HDD_HARDWARE_SPECS[inspectedPart].name}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedPart(null)}
                    className="rounded p-0.5 text-slate-400 hover:text-slate-100"
                    aria-label="Close component inspector"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                  {HDD_HARDWARE_SPECS[inspectedPart].functionSummary}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection('hardware')}
                  className="mt-2 w-full rounded border border-cyan-500/35 bg-cyan-500/15 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                >
                  Open Full Hardware Explorer
                </button>
              </div>
            )}

            {status === 'slow_motion' && (
              <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 rounded-lg border border-cyan-400/40 bg-[#070d19]/92 px-3 py-2 backdrop-blur-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-200">
                    <Microscope className="h-3.5 w-3.5 text-cyan-400" />
                    Slow-Mo: {slowMotionPhase.replace('_', ' ').toUpperCase()}
                    {activeRequest && (
                      <span className="ml-1 font-mono text-[11px] text-emerald-300">
                        · {activeRequest.operation} "{activeRequest.keyName ?? activeRequest.label}"
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    Simplified visualization (real drives spin at 5,400–15,000 RPM)
                  </span>
                </div>
                {activeRequest?.payload && (
                  <div className="mt-1 truncate font-mono text-[11px] text-slate-300">
                    Data: {activeRequest.payload}
                  </div>
                )}
              </div>
            )}

            {isAdvanced && (
              <div className="pointer-events-none absolute bottom-2.5 right-3 hidden sm:block text-[10px] text-slate-400">
                Drag to orbit · Scroll to zoom · Click 3D parts to inspect
              </div>
            )}
          </div>
        </div>

        {/* Right Controls & Execution Log */}
        <div className="flex flex-col gap-3 xl:col-span-4">
          <SimulationControls />
          <ExecutionLog />
        </div>
      </div>

      {/* Primary Bottom Graph */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Track Movement
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
            <span>
              Last Step:{' '}
              <strong className="text-slate-200">{currentStep.distance} tracks</strong>
            </span>
            <span>
              Est. Seek:{' '}
              <strong className="text-cyan-300">
                {estimateSeekTimeMs(currentStep.distance)} ms
              </strong>
            </span>
          </div>
        </div>

        <TrackMovementGraph
          steps={scheduleResult.steps}
          currentStepIndex={stepIndex}
          minCylinder={config.minCylinder}
          maxCylinder={config.maxCylinder}
          onSelectStep={jumpToStep}
          height={195}
        />
      </div>

      {/* Closed by default in Simple: Write & Store Custom Data */}
      <DiskDataStudio />

      {/* Closed by default in Simple: Disk Structure + Algorithm Overview */}
      <Collapsible
        title="Explain this"
        subtitle="Disk structure (2D platter) & algorithm overview"
        icon={<BookOpen className="h-4 w-4" />}
        defaultOpen={isAdvanced}
        syncKey={detailLevel}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Disk Structure */}
          <div className="space-y-3 lg:col-span-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-cyan-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Disk Structure (CHS Mapping)
                </h3>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                Track {currentStep.toCylinder}
              </span>
            </div>

            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <PlatterSurface2D
                compact
                minCylinder={config.minCylinder}
                maxCylinder={config.maxCylinder}
                currentCylinder={currentStep.toCylinder}
                activeSurface={activeHardware?.surface ?? 0}
                activeSector={activeHardware?.sector ?? 0}
                slowMotionPhase={slowMotionPhase}
              />
              <div className="w-full space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1">
                  <span className="text-slate-400">Track / Cylinder</span>
                  <span className="font-mono text-cyan-300">
                    {currentStep.toCylinder}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1">
                  <span className="text-slate-400">Target Sector</span>
                  <span className="font-mono text-amber-300">
                    {activeHardware?.sector ?? 0} / 15
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-1">
                  <span className="text-slate-400">Platter Surface</span>
                  <span className="font-mono text-sky-300">
                    S{activeHardware?.surface ?? 0} (P
                    {(activeHardware?.platter ?? 0) + 1})
                  </span>
                </div>
                <p className="pt-1 text-[11px] leading-relaxed text-slate-400">
                  A <strong className="text-slate-200">cylinder</strong> groups tracks at the same radius across all 6 recording surfaces.
                </p>
              </div>
            </div>
          </div>

          {/* Algorithm Overview */}
          <div className="flex flex-col justify-between space-y-3 border-t border-slate-800/80 pt-4 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-400" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Algorithm Overview
                  </h3>
                </div>
                <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                  {algoMeta.id}
                </span>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-200">
                  {algoMeta.fullName}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {algoMeta.summary}
                </p>
              </div>

              <div>
                <div className="text-[11px] font-medium text-slate-400">
                  Planned Service Sequence
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[11px]">
                  {scheduleResult.serviceOrder.length === 0 ? (
                    <span className="text-slate-500">No requests</span>
                  ) : (
                    scheduleResult.serviceOrder.map((cyl, idx) => (
                      <span
                        key={`${cyl}-${idx}`}
                        className="rounded border border-slate-800 bg-[#070d19] px-1.5 py-0.5 text-slate-300"
                      >
                        {cyl}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <Lightbulb className="h-3.5 w-3.5" />
                Key Insight
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                {algoMeta.keyInsight}
              </p>
            </div>
          </div>
        </div>
      </Collapsible>
    </div>
  );
};
