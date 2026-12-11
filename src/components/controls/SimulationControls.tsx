import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Microscope,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Shuffle,
  X,
} from 'lucide-react';
import { PRESET_WORKLOADS } from '../../data/educationalContent';
import { ALL_ALGORITHMS } from '../../engine/scheduler';
import { useSimulation } from '../../state/SimulationContext';
import { AlgorithmId, SeekDirection } from '../../types/disk';
import { Collapsible } from '../ui/Collapsible';

interface SimulationControlsProps {
  showAlgorithmPicker?: boolean;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  showAlgorithmPicker = true,
}) => {
  const {
    detailLevel,
    config,
    updateConfig,
    status,
    stepIndex,
    scheduleResult,
    completedRequestIds,
    currentStep,
    play,
    pause,
    reset,
    nextStep,
    prevStep,
    addRequest,
    removeRequest,
    applyPreset,
    randomizeRequests,
  } = useSimulation();

  const [newCylInput, setNewCylInput] = useState<string>('');

  const handleAddCylinder = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(newCylInput.trim());
    if (!Number.isFinite(parsed) || newCylInput.trim() === '') return;
    addRequest(parsed);
    setNewCylInput('');
  };

  const isPlaying = status === 'running' || status === 'slow_motion';
  const atStart = stepIndex === 0;
  const atEnd = stepIndex >= scheduleResult.steps.length - 1;
  const isAdvanced = detailLevel === 'advanced';

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-cyan-400" />
            <h2 className="text-sm font-semibold tracking-tight text-slate-100">
              Controls
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Step {stepIndex} / {Math.max(0, scheduleResult.steps.length - 1)}
          </span>
        </div>

        {/* Algorithm Picker */}
        {showAlgorithmPicker && (
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-400">
              Algorithm
            </span>
            <select
              value={config.algorithm}
              onChange={(e) =>
                updateConfig({ algorithm: e.target.value as AlgorithmId })
              }
              className="w-full rounded-lg border border-slate-700/80 bg-[#070d19] px-3 py-1.5 font-mono text-xs text-slate-100 outline-none transition-colors focus:border-cyan-500/60"
            >
              {ALL_ALGORITHMS.map((algo) => (
                <option key={algo} value={algo}>
                  {algo}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Speed Slider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">
              Speed
            </span>
            <span className="font-mono text-xs text-cyan-300">
              {config.speed.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min={0.25}
            max={3}
            step={0.25}
            value={config.speed}
            onChange={(e) => updateConfig({ speed: Number(e.target.value) })}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
          />
        </div>

        {/* Single Slow-Mo Toggle (Controls panel only) */}
        <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070d19] px-3 py-2">
          <div className="flex items-center gap-2">
            <Microscope className="h-4 w-4 text-cyan-400" />
            <div>
              <div className="text-xs font-medium text-slate-200">
                Slow-Motion Inspection
              </div>
              <div className="text-[10px] text-slate-400">
                Zoom platter & show sector arrival
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.slowMotionEnabled}
            onClick={() =>
              updateConfig({ slowMotionEnabled: !config.slowMotionEnabled })
            }
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
              config.slowMotionEnabled
                ? 'border-cyan-400/50 bg-cyan-500/30'
                : 'border-slate-700 bg-slate-800'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                config.slowMotionEnabled
                  ? 'translate-x-4 bg-cyan-300'
                  : 'translate-x-0.5 bg-slate-400'
              }`}
            />
          </button>
        </div>

        {/* Transport Buttons */}
        <div
          className={`grid gap-2 ${
            isAdvanced ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {isPlaying ? (
            <button
              type="button"
              onClick={pause}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25"
            >
              <Pause className="h-3.5 w-3.5" />
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={play}
              disabled={scheduleResult.steps.length <= 1}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-500/50 bg-blue-600/80 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5" />
              {atEnd ? 'Replay' : 'Play'}
            </button>
          )}

          {isAdvanced && (
            <button
              type="button"
              onClick={prevStep}
              disabled={atStart}
              title="Previous Step"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700/80 bg-[#070d19] px-2 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/40 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={nextStep}
            disabled={atEnd}
            title="Next Step"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700/80 bg-[#070d19] px-2 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/40 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={reset}
            title="Reset Simulation"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700/80 bg-[#070d19] px-2 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Setup (Collapsed by default in Simple, Open in Advanced) */}
      <Collapsible
        title="Setup"
        subtitle={`Queue (${config.requests.length}) · Head ${config.initialHead} · Range ${config.minCylinder}–${config.maxCylinder}`}
        icon={<Settings2 className="h-4 w-4" />}
        defaultOpen={isAdvanced}
        syncKey={detailLevel}
      >
        <div className="space-y-3.5">
          {/* Initial Sweep Direction */}
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-400">
              Initial Sweep Direction
            </span>
            <select
              value={config.initialDirection}
              onChange={(e) =>
                updateConfig({
                  initialDirection: e.target.value as SeekDirection,
                })
              }
              className="w-full rounded-lg border border-slate-700/80 bg-[#070d19] px-3 py-1.5 text-xs text-slate-100 outline-none transition-colors focus:border-cyan-500/60"
            >
              <option value="up">Ascending (0 -&gt; Max)</option>
              <option value="down">Descending (Max -&gt; 0)</option>
            </select>
          </label>

          {/* Request Queue */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-400">
                Request Queue ({config.requests.length})
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Load preset workload"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) applyPreset(e.target.value);
                    e.target.value = '';
                  }}
                  className="rounded border border-slate-700/80 bg-[#070d19] px-2 py-0.5 text-[11px] text-slate-300 outline-none focus:border-cyan-500/60"
                >
                  <option value="" disabled>
                    Presets...
                  </option>
                  {PRESET_WORKLOADS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={randomizeRequests}
                  className="inline-flex items-center gap-1 rounded border border-slate-700/80 bg-[#070d19] px-2 py-0.5 text-[11px] text-slate-300 transition-colors hover:border-cyan-500/40 hover:text-cyan-300"
                  title="Generate random cylinder queue"
                >
                  <Shuffle className="h-3 w-3" />
                  Random
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-800 bg-[#070d19] p-2">
              {config.requests.length === 0 ? (
                <span className="px-1 py-0.5 text-xs text-slate-500">
                  Queue empty — add cylinder requests below.
                </span>
              ) : (
                config.requests.map((req) => {
                  const isDone = completedRequestIds.has(req.id);
                  const isCurrent = currentStep.servedRequestId === req.id;
                  return (
                    <span
                      key={req.id}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs transition-all ${
                        isCurrent
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                          : isDone
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300/80'
                            : 'border-slate-700/80 bg-slate-900/90 text-slate-200'
                      }`}
                    >
                      {req.cylinder}
                      <button
                        type="button"
                        onClick={() => removeRequest(req.id)}
                        aria-label={`Remove request ${req.cylinder}`}
                        className="ml-0.5 rounded text-slate-500 hover:text-rose-400"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  );
                })
              )}
            </div>

            <form onSubmit={handleAddCylinder} className="flex gap-2">
              <input
                type="number"
                min={config.minCylinder}
                max={config.maxCylinder}
                value={newCylInput}
                onChange={(e) => setNewCylInput(e.target.value)}
                placeholder={`Add cylinder (${config.minCylinder}–${config.maxCylinder})`}
                className="flex-1 rounded-lg border border-slate-700/80 bg-[#070d19] px-3 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500/60"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>

          {/* Initial Head & Disk Cylinder Range */}
          <div className="grid grid-cols-3 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-400">
                Initial Head
              </span>
              <input
                type="number"
                min={config.minCylinder}
                max={config.maxCylinder}
                value={config.initialHead}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) updateConfig({ initialHead: val });
                }}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070d19] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-400">
                Min Cylinder
              </span>
              <input
                type="number"
                min={0}
                max={config.maxCylinder - 10}
                value={config.minCylinder}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value));
                  if (Number.isFinite(val)) updateConfig({ minCylinder: val });
                }}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070d19] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-400">
                Max Cylinder
              </span>
              <input
                type="number"
                min={config.minCylinder + 10}
                max={999}
                value={config.maxCylinder}
                onChange={(e) => {
                  const val = Math.max(
                    config.minCylinder + 10,
                    Number(e.target.value)
                  );
                  if (Number.isFinite(val)) updateConfig({ maxCylinder: val });
                }}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070d19] px-2.5 py-1.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
          </div>
        </div>
      </Collapsible>
    </div>
  );
};
