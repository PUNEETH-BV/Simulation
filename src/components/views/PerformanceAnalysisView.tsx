import React, { useMemo } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  FileText,
  Lightbulb,
} from 'lucide-react';
import { ALGORITHM_METADATA } from '../../data/educationalContent';
import { useSimulation } from '../../state/SimulationContext';
import { AlgorithmId } from '../../types/disk';
import { Collapsible } from '../ui/Collapsible';

export const PerformanceAnalysisView: React.FC = () => {
  const {
    detailLevel,
    config,
    comparisonResults,
    updateConfig,
    setActiveSection,
  } = useSimulation();

  const isAdvanced = detailLevel === 'advanced';

  const sortedByMovement = useMemo(
    () =>
      [...comparisonResults].sort(
        (a, b) => a.totalHeadMovement - b.totalHeadMovement
      ),
    [comparisonResults]
  );

  const best = sortedByMovement[0];
  const worst = sortedByMovement[sortedByMovement.length - 1];
  const maxMovement = Math.max(1, worst?.totalHeadMovement ?? 1);
  const maxAvgSeek = Math.max(
    1,
    ...comparisonResults.map((r) => r.averageSeekDistance)
  );

  const fcfs = comparisonResults.find((r) => r.algorithm === 'FCFS');
  const scan = comparisonResults.find((r) => r.algorithm === 'SCAN');
  const look = comparisonResults.find((r) => r.algorithm === 'LOOK');
  const cscan = comparisonResults.find((r) => r.algorithm === 'C-SCAN');
  const clook = comparisonResults.find((r) => r.algorithm === 'C-LOOK');

  const savingsPct =
    worst && worst.totalHeadMovement > 0 && best
      ? Math.round(
          ((worst.totalHeadMovement - best.totalHeadMovement) /
            worst.totalHeadMovement) *
            100
        )
      : 0;

  const observations = useMemo(() => {
    const notes: { title: string; body: string }[] = [];

    if (best && fcfs) {
      const diff = fcfs.totalHeadMovement - best.totalHeadMovement;
      notes.push({
        title: `Lowest Head Movement: ${best.algorithm}`,
        body:
          diff > 0
            ? `${best.algorithm} achieves ${best.totalHeadMovement} total cylinders (${diff} fewer than FCFS's ${fcfs.totalHeadMovement}), yielding an average seek of ${best.averageSeekDistance} tracks per request.`
            : `All evaluated algorithms tie or match FCFS at ${best.totalHeadMovement} cylinders for this specific request layout.`,
      });
    }

    if (scan && look) {
      const saved = scan.totalHeadMovement - look.totalHeadMovement;
      notes.push({
        title: 'Boundary Overhead: SCAN vs. LOOK',
        body:
          saved > 0
            ? `LOOK saves ${saved} cylinders compared to SCAN by reversing at the furthest queued request instead of sweeping to the physical cylinder boundary (${scan.boundaryOverhead} boundary tracks).`
            : `For this queue, SCAN reaches a boundary where a request already sits or travels minimally (${saved} tracks difference).`,
      });
    }

    if (cscan && clook) {
      const saved = cscan.totalHeadMovement - clook.totalHeadMovement;
      notes.push({
        title: 'Circular Return Efficiency: C-SCAN vs. C-LOOK',
        body: `C-LOOK reduces movement by ${Math.max(0, saved)} cylinders vs. C-SCAN while preserving uniform one-way wait distribution across inner and outer tracks.`,
      });
    }

    notes.push({
      title: 'Fairness & Starvation Trade-off',
      body: 'While SSTF often ranks near the top in raw seek reduction, continuous arrivals near the head can starve distant tracks. Elevator algorithms (SCAN, C-SCAN, LOOK, C-LOOK) guarantee bounded waiting time.',
    });

    return notes;
  }, [best, fcfs, scan, look, cscan, clook]);

  const handleOpenInLab = (algo: AlgorithmId) => {
    updateConfig({ algorithm: algo });
    setActiveSection('algorithms');
  };

  return (
    <div className="space-y-4">
      {/* Compact Shared Input Baseline Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-[#0b1220] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
          <span className="font-sans text-xs font-semibold text-slate-200">
            Shared Input:
          </span>
          <span>
            Head <strong className="text-cyan-300">{config.initialHead}</strong>
          </span>
          <span>
            Range{' '}
            <strong className="text-slate-200">
              {config.minCylinder}–{config.maxCylinder}
            </strong>
          </span>
          <span>
            Queue{' '}
            <strong className="text-slate-200">
              [{config.requests.map((r) => r.cylinder).join(', ')}]
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('algorithms')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20"
        >
          Edit in Lab
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-emerald-500/25 bg-[#0b1220] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Most Efficient</span>
            <Award className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-300">
            {best?.algorithm ?? '—'}
          </div>
          <div className="mt-0.5 font-mono text-xs text-slate-400">
            {best?.totalHeadMovement ?? 0} total cylinders
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Highest Travel</span>
            <Activity className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-amber-300">
            {worst?.algorithm ?? '—'}
          </div>
          <div className="mt-0.5 font-mono text-xs text-slate-400">
            {worst?.totalHeadMovement ?? 0} total cylinders
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Max Seek Reduction</span>
            <BarChart3 className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-cyan-300">
            {savingsPct}%
          </div>
          <div className="mt-0.5 font-mono text-xs text-slate-400">
            {best?.algorithm} vs {worst?.algorithm}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Best Avg Seek</span>
            <CheckCircle2 className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-100">
            {best?.averageSeekDistance ?? 0}
          </div>
          <div className="mt-0.5 font-mono text-xs text-slate-400">
            cylinders / request
          </div>
        </div>
      </div>

      {/* 1 Primary Chart: Total Head Movement */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0b1220] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Total Head Movement (Lower is Better)
          </h2>
          <span className="font-mono text-[11px] text-slate-400">
            Cylinders traversed
          </span>
        </div>

        <div className="space-y-3 pt-1">
          {comparisonResults.map((res) => {
            const pct = (res.totalHeadMovement / maxMovement) * 100;
            const isBest = res.algorithm === best?.algorithm;
            const isSelected = res.algorithm === config.algorithm;
            return (
              <div key={res.algorithm} className="space-y-1">
                <div className="flex items-center justify-between font-mono text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-semibold ${
                        isSelected ? 'text-cyan-300' : 'text-slate-200'
                      }`}
                    >
                      {res.algorithm}
                    </span>
                    {isBest && (
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        BEST
                      </span>
                    )}
                  </div>
                  <span className="text-slate-300">
                    {res.totalHeadMovement} tracks
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#070d19] border border-slate-800">
                  <div
                    style={{ width: `${Math.max(4, pct)}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      isBest
                        ? 'bg-emerald-400/80'
                        : isSelected
                          ? 'bg-cyan-400/80'
                          : 'bg-blue-500/70'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Behind "Details": Average Seek Chart, Completion Sequence Table & Observations */}
      <Collapsible
        title="Details"
        subtitle="Average seek chart, completion sequences table & performance observations"
        icon={<FileText className="h-4 w-4" />}
        defaultOpen={isAdvanced}
        syncKey={detailLevel}
      >
        <div className="space-y-6">
          {/* Average Seek Distance Chart */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">
                Average Seek Distance per Request
              </h3>
              <span className="font-mono text-[11px] text-slate-400">
                Mean cylinder delta
              </span>
            </div>

            <div className="space-y-3">
              {comparisonResults.map((res) => {
                const pct = (res.averageSeekDistance / maxAvgSeek) * 100;
                const isBest = res.algorithm === best?.algorithm;
                return (
                  <div key={res.algorithm} className="space-y-1">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="font-semibold text-slate-200">
                        {res.algorithm}
                      </span>
                      <span className="text-slate-300">
                        {res.averageSeekDistance} tracks/req
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#070d19] border border-slate-800">
                      <div
                        style={{ width: `${Math.max(4, pct)}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          isBest ? 'bg-cyan-400/85' : 'bg-sky-500/65'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Completion Sequence & Metrics Table */}
          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">
                Request Completion Sequences & Detailed Metrics
              </h3>
              <span className="text-xs text-slate-400">
                Click Inspect to trace in Algorithm Lab
              </span>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#070d19] font-mono text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">Algorithm</th>
                    <th className="px-3 py-2.5">Total Movement</th>
                    <th className="px-3 py-2.5">Avg Seek</th>
                    <th className="px-3 py-2.5">Max Jump</th>
                    <th className="px-3 py-2.5">Starvation</th>
                    <th className="px-3 py-2.5">Completion Sequence</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {comparisonResults.map((res) => {
                    const meta = ALGORITHM_METADATA[res.algorithm];
                    const isBest = res.algorithm === best?.algorithm;
                    return (
                      <tr
                        key={res.algorithm}
                        className="hover:bg-slate-900/50 transition-colors"
                      >
                        <td className="px-3 py-2.5 font-mono font-semibold text-slate-100">
                          <span className="inline-flex items-center gap-1.5">
                            {res.algorithm}
                            {isBest && (
                              <span className="h-2 w-2 rounded-full bg-emerald-400" />
                            )}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-cyan-300">
                          {res.totalHeadMovement}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-200">
                          {res.averageSeekDistance}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-300">
                          {res.maxSingleSeek}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                              meta.starvationRisk === 'Possible'
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {meta.starvationRisk}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-300">
                          {res.serviceOrder.length > 0
                            ? res.serviceOrder.join(' -> ')
                            : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenInLab(res.algorithm)}
                            className="rounded border border-slate-700 bg-[#070d19] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:border-cyan-500/50 hover:text-cyan-200"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Performance Observations */}
          <div className="space-y-3 border-t border-slate-800/80 pt-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-slate-100">
                Performance Observations
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {observations.map((obs) => (
                <div
                  key={obs.title}
                  className="rounded-lg border border-slate-800/80 bg-[#070d19] p-3.5"
                >
                  <div className="text-xs font-semibold text-cyan-200">
                    {obs.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {obs.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Collapsible>
    </div>
  );
};
