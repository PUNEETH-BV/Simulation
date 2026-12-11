import React from 'react';
import { ArrowRight, Compass, Layers, ListChecks } from 'lucide-react';
import { ALGORITHM_METADATA } from '../../data/educationalContent';
import { estimateSeekTimeMs } from '../../engine/hardwareMapping';
import { ALL_ALGORITHMS } from '../../engine/scheduler';
import { useSimulation } from '../../state/SimulationContext';
import { SimulationControls } from '../controls/SimulationControls';
import { Collapsible } from '../ui/Collapsible';
import { NowLine } from '../ui/NowLine';
import { PlatterSurface2D } from '../visualizations/PlatterSurface2D';
import { TrackMovementGraph } from '../visualizations/TrackMovementGraph';

export const AlgorithmLabView: React.FC = () => {
  const {
    detailLevel,
    config,
    updateConfig,
    scheduleResult,
    stepIndex,
    currentStep,
    completedRequestIds,
    activeHardware,
    slowMotionPhase,
    jumpToStep,
  } = useSimulation();

  const isAdvanced = detailLevel === 'advanced';
  const algoMeta = ALGORITHM_METADATA[config.algorithm];
  const span = Math.max(1, config.maxCylinder - config.minCylinder);
  const headPct =
    ((currentStep.toCylinder - config.minCylinder) / span) * 100;

  return (
    <div className="space-y-4">
      <NowLine />

      {/* Algorithm Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0b1220] p-3">
        <div className="flex flex-wrap gap-1.5">
          {ALL_ALGORITHMS.map((algo) => (
            <button
              key={algo}
              type="button"
              onClick={() => updateConfig({ algorithm: algo })}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                config.algorithm === algo
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#070d19] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {algo}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-400">
          <span className="font-medium text-slate-200">{algoMeta.fullName}</span>
          {' · '}Starvation:{' '}
          <span
            className={
              algoMeta.starvationRisk === 'Possible'
                ? 'text-amber-300'
                : 'text-emerald-300'
            }
          >
            {algoMeta.starvationRisk}
          </span>
        </div>
      </div>

      {/* Main Lab Workspace: Graph (with integrated cylinder ruler) + Controls */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          {/* Interactive Track Movement Graph + Integrated Cylinder Ruler */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-slate-100">
                  Seek Trajectory & Cylinder Ruler
                </h2>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                Total: <strong className="text-cyan-300">{scheduleResult.totalHeadMovement}</strong> tracks · Avg:{' '}
                <strong className="text-slate-200">{scheduleResult.averageSeekDistance}</strong>/req
              </span>
            </div>

            {/* Integrated Compact Cylinder Ruler */}
            <div className="relative h-11 rounded-lg border border-slate-800 bg-[#070d19] px-4">
              <div className="absolute inset-x-4 top-1/2 h-0.5 -translate-y-1/2 bg-slate-800" />
              {config.requests.map((req) => {
                const pct = ((req.cylinder - config.minCylinder) / span) * 100;
                const done = completedRequestIds.has(req.id);
                return (
                  <div
                    key={req.id}
                    style={{ left: `calc(${pct}% * 0.92 + 4%)` }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                    title={`Request Cylinder ${req.cylinder}`}
                  >
                    <div
                      className={`h-2.5 w-2.5 rounded-full border ${
                        done
                          ? 'border-emerald-400 bg-emerald-500/40'
                          : 'border-amber-400 bg-amber-500/40'
                      }`}
                    />
                    <span className="absolute left-1/2 top-3.5 -translate-x-1/2 font-mono text-[9px] text-slate-400">
                      {req.cylinder}
                    </span>
                  </div>
                );
              })}

              <div
                style={{ left: `calc(${headPct}% * 0.92 + 4%)` }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-md border border-cyan-300 bg-cyan-500/25 shadow-[0_0_12px_rgba(34,211,238,0.4)]">
                  <div className="h-2 w-2 rounded-full bg-cyan-300" />
                </div>
              </div>
            </div>

            <TrackMovementGraph
              steps={scheduleResult.steps}
              currentStepIndex={stepIndex}
              minCylinder={config.minCylinder}
              maxCylinder={config.maxCylinder}
              onSelectStep={jumpToStep}
              height={265}
            />
          </div>

          {/* Step Table (Hidden until clicked in Simple; open in Advanced) */}
          <Collapsible
            title="Step-by-Step Trace Table"
            subtitle={`Service order & cylinder deltas (${completedRequestIds.size} / ${config.requests.length} done)`}
            icon={<ListChecks className="h-4 w-4" />}
            defaultOpen={isAdvanced}
            syncKey={detailLevel}
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#070d19] p-2.5 font-mono text-xs">
                <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                  Start: {config.initialHead}
                </span>
                {scheduleResult.serviceOrder.map((cyl, idx) => (
                  <React.Fragment key={`${cyl}-${idx}`}>
                    <ArrowRight className="h-3 w-3 text-slate-600" />
                    <span className="rounded border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 text-cyan-200">
                      {cyl}
                    </span>
                  </React.Fragment>
                ))}
              </div>

              <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-800">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="sticky top-0 bg-[#070d19] text-[11px] text-slate-400">
                    <tr>
                      <th className="px-3 py-2">Step</th>
                      <th className="px-3 py-2">From</th>
                      <th className="px-3 py-2">To</th>
                      <th className="px-3 py-2">Distance</th>
                      <th className="px-3 py-2">Cumulative</th>
                      <th className="px-3 py-2">Est. Seek</th>
                      <th className="px-3 py-2">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {scheduleResult.steps.map((s) => {
                      const active = s.stepIndex === stepIndex;
                      return (
                        <tr
                          key={s.stepIndex}
                          onClick={() => jumpToStep(s.stepIndex)}
                          className={`cursor-pointer transition-colors ${
                            active
                              ? 'bg-cyan-500/15 text-cyan-100'
                              : 'hover:bg-slate-900/60 text-slate-300'
                          }`}
                        >
                          <td className="px-3 py-1.5">S{s.stepIndex}</td>
                          <td className="px-3 py-1.5">{s.fromCylinder}</td>
                          <td className="px-3 py-1.5 font-semibold">
                            {s.toCylinder}
                          </td>
                          <td className="px-3 py-1.5">{s.distance}</td>
                          <td className="px-3 py-1.5">{s.cumulativeMovement}</td>
                          <td className="px-3 py-1.5 text-slate-400">
                            {estimateSeekTimeMs(s.distance)} ms
                          </td>
                          <td className="px-3 py-1.5">
                            {s.stepIndex === 0 ? (
                              <span className="text-slate-500">Init</span>
                            ) : s.isWrapJump ? (
                              <span className="text-sky-300">Wrap</span>
                            ) : s.isBoundaryMove ? (
                              <span className="text-amber-300">Boundary</span>
                            ) : (
                              <span className="text-emerald-300">Service</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </Collapsible>
        </div>

        {/* Right Controls (without duplicate algorithm dropdown) */}
        <div className="space-y-4 xl:col-span-4">
          <SimulationControls showAlgorithmPicker={false} />

          {isAdvanced && (
            <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4">
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-cyan-400" />
                  <h2 className="text-sm font-semibold text-slate-100">
                    Synchronized Track View
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-cyan-300">
                  Cyl {currentStep.toCylinder}
                </span>
              </div>
              <PlatterSurface2D
                compact
                minCylinder={config.minCylinder}
                maxCylinder={config.maxCylinder}
                currentCylinder={currentStep.toCylinder}
                activeSurface={activeHardware?.surface ?? 0}
                activeSector={activeHardware?.sector ?? 0}
                slowMotionPhase={slowMotionPhase}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
