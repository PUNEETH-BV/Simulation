import React, { useMemo, useState } from 'react';
import {
  Award,
  Database,
  Download,
  HardDriveUpload,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { ALL_ALGORITHMS } from '../../engine/scheduler';
import { useSimulation } from '../../state/SimulationContext';
import { AlgorithmId } from '../../types/disk';
import { Collapsible } from '../ui/Collapsible';

type StudioTab = 'write' | 'stored' | 'output';

export const DiskDataStudio: React.FC = () => {
  const {
    detailLevel,
    config,
    diskStorage,
    extractedRecords,
    comparisonResults,
    bestAlgorithmResult,
    writeCustomDataToDisk,
    extractStoredBlocks,
    deleteStoredBlock,
    setActiveSection,
  } = useSimulation();

  const [tab, setTab] = useState<StudioTab>('write');
  const [keyName, setKeyName] = useState('');
  const [payload, setPayload] = useState('');
  const [cylinderInput, setCylinderInput] = useState('');

  const rankedAlgorithms = useMemo(
    () =>
      [...comparisonResults].sort(
        (a, b) => a.totalHeadMovement - b.totalHeadMovement
      ),
    [comparisonResults]
  );

  const handleWrite = (animateNow: boolean) => {
    const parsedCyl =
      cylinderInput.trim() === '' ? undefined : Number(cylinderInput.trim());
    writeCustomDataToDisk(
      keyName || `record_${diskStorage.length + 1}.txt`,
      payload || 'Custom user payload written to magnetic sector',
      Number.isFinite(parsedCyl) ? parsedCyl : undefined,
      animateNow
    );
    setKeyName('');
    setPayload('');
    setCylinderInput('');
    if (animateNow) setTab('output');
  };

  const handleExtractWithAlgorithm = (algo: AlgorithmId) => {
    extractStoredBlocks(undefined, algo);
    setTab('output');
  };

  return (
    <Collapsible
      title="Write & store your own data"
      subtitle={`${diskStorage.length} stored blocks · ${extractedRecords.length} transferred · Best: ${bestAlgorithmResult?.algorithm ?? '—'}`}
      icon={<Database className="h-4 w-4" />}
      defaultOpen={detailLevel === 'advanced'}
      syncKey={detailLevel}
    >
      <div className="space-y-3">
        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <p className="text-xs text-slate-400">
            Store custom data on disk cylinders, extract via any algorithm, and compare seek efficiency.
          </p>

          <div className="inline-flex rounded-lg border border-slate-800 bg-[#070d19] p-0.5">
            <button
              type="button"
              onClick={() => setTab('write')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                tab === 'write'
                  ? 'bg-blue-600/80 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1. Write Data
            </button>
          <button
            type="button"
            onClick={() => setTab('stored')}
            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              tab === 'stored'
                ? 'bg-blue-600/80 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            2. Stored ({diskStorage.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('output')}
            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              tab === 'output'
                ? 'bg-blue-600/80 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            3. Extracted ({extractedRecords.length})
          </button>
        </div>
      </div>

      {/* TAB 1: Write Custom Data to Disk */}
      {tab === 'write' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-slate-400">
                  File / Record Name
                </span>
                <input
                  type="text"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="e.g. lecture_notes.txt"
                  className="w-full rounded-lg border border-slate-700/80 bg-[#070d19] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500/60"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-400">
                  Cylinder ({config.minCylinder}–{config.maxCylinder})
                </span>
                <input
                  type="number"
                  min={config.minCylinder}
                  max={config.maxCylinder}
                  value={cylinderInput}
                  onChange={(e) => setCylinderInput(e.target.value)}
                  placeholder="Auto"
                  className="w-full rounded-lg border border-slate-700/80 bg-[#070d19] px-3 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500/60"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-400">
                Custom Information / Data to Store on Disk
              </span>
              <input
                type="text"
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
                placeholder="e.g. Student ID 2026-OS-01 | Disk Scheduling Benchmark"
                className="w-full rounded-lg border border-slate-700/80 bg-[#070d19] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500/60"
              />
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleWrite(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/20 px-3.5 py-1.5 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/30"
              >
                <HardDriveUpload className="h-3.5 w-3.5" />
                Write & Animate Head
              </button>
              <button
                type="button"
                onClick={() => handleWrite(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070d19] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/40 hover:text-cyan-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Add to Disk Storage
              </button>
              <button
                type="button"
                onClick={() => handleExtractWithAlgorithm(config.algorithm)}
                disabled={diskStorage.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/45 bg-blue-600/80 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" />
                Extract All ({config.algorithm})
              </button>
            </div>
          </div>

          {/* Efficiency Preview Box */}
          <div className="flex flex-col justify-between rounded-lg border border-slate-800 bg-[#070d19] p-3.5 lg:col-span-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <Award className="h-3.5 w-3.5" />
                  Most Efficient Algorithm
                </span>
                <span className="font-mono text-xs font-bold text-emerald-300">
                  {bestAlgorithmResult?.algorithm ?? '—'}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-400">
                On your current {config.requests.length}-block workload,{' '}
                <strong className="text-slate-200">
                  {bestAlgorithmResult?.algorithm}
                </strong>{' '}
                extracts all data in{' '}
                <strong className="font-mono text-cyan-300">
                  {bestAlgorithmResult?.totalHeadMovement ?? 0} tracks
                </strong>{' '}
                (avg {bestAlgorithmResult?.averageSeekDistance ?? 0} tracks/read).
              </p>

              <div className="space-y-1 pt-1">
                {rankedAlgorithms.slice(0, 3).map((res, idx) => (
                  <div
                    key={res.algorithm}
                    className="flex items-center justify-between rounded border border-slate-800/80 bg-[#0b1220] px-2.5 py-1 font-mono text-[11px]"
                  >
                    <span className="text-slate-300">
                      #{idx + 1} {res.algorithm}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-300">
                        {res.totalHeadMovement} cyl
                      </span>
                      <button
                        type="button"
                        onClick={() => handleExtractWithAlgorithm(res.algorithm)}
                        className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
                      >
                        Run
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('performance')}
              className="mt-2.5 w-full rounded border border-slate-700 bg-[#0b1220] py-1 text-[11px] font-medium text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200"
            >
              Open Full 6-Algorithm Comparison
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Stored Blocks Table & Extract by Algorithm */}
      {tab === 'stored' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Extract all {diskStorage.length} stored blocks using:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_ALGORITHMS.map((algo) => (
                <button
                  key={algo}
                  type="button"
                  onClick={() => handleExtractWithAlgorithm(algo)}
                  disabled={diskStorage.length === 0}
                  className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors disabled:opacity-40 ${
                    bestAlgorithmResult?.algorithm === algo
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'border-slate-700 bg-[#070d19] text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200'
                  }`}
                >
                  <Play className="h-2.5 w-2.5" />
                  {algo}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#070d19] font-mono text-[11px] text-slate-400">
                <tr>
                  <th className="px-3 py-2">Record</th>
                  <th className="px-3 py-2">Stored Data Payload</th>
                  <th className="px-3 py-2">Cylinder</th>
                  <th className="px-3 py-2">Physical CHS</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {diskStorage.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-4 text-center text-slate-500"
                    >
                      No blocks stored on disk yet. Use the Write Data tab to store custom data.
                    </td>
                  </tr>
                ) : (
                  diskStorage.map((blk) => (
                    <tr key={blk.id} className="hover:bg-slate-900/50">
                      <td className="px-3 py-1.5 font-mono font-medium text-cyan-200">
                        {blk.keyName}
                      </td>
                      <td className="max-w-xs truncate px-3 py-1.5 text-slate-300">
                        {blk.payload}
                      </td>
                      <td className="px-3 py-1.5 font-mono text-slate-200">
                        Cyl {blk.cylinder}
                      </td>
                      <td className="px-3 py-1.5 font-mono text-[11px] text-slate-400">
                        P{blk.hardware.platter + 1} · S{blk.hardware.surface} · Sec{' '}
                        {blk.hardware.sector}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              extractStoredBlocks([blk.id], config.algorithm);
                              setTab('output');
                            }}
                            className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-200 hover:bg-cyan-500/20"
                          >
                            Read
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteStoredBlock(blk.id)}
                            aria-label={`Delete ${blk.keyName}`}
                            className="rounded p-1 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Live Extracted Data Stream & Efficiency Comparison */}
      {tab === 'output' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-8">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">
                Extracted / Written Data Stream ({config.algorithm})
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {extractedRecords.length} / {config.requests.length} blocks transferred
              </span>
            </div>

            <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-lg border border-slate-800 bg-[#070d19] p-2.5">
              {extractedRecords.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Press <strong className="text-slate-300">Play</strong> or{' '}
                  <strong className="text-slate-300">Next</strong> to watch data blocks being read from or written to the platter.
                </div>
              ) : (
                extractedRecords.map((rec) => (
                  <div
                    key={`${rec.stepIndex}-${rec.cylinder}-${rec.keyName}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800/80 bg-[#0b1220] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-slate-500">
                          S{rec.stepIndex}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            rec.operation === 'WRITE'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {rec.operation}
                        </span>
                        <span className="font-mono font-semibold text-cyan-200">
                          {rec.keyName}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          Cyl {rec.cylinder} · P{rec.hardware.platter + 1}·S
                          {rec.hardware.surface}·Sec{rec.hardware.sector}
                        </span>
                      </div>
                      <div className="mt-1 truncate font-mono text-[11px] text-slate-300">
                        {rec.payload}
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-mono text-[11px] text-slate-400">
                      +{rec.seekDistance} cyl
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-2 lg:col-span-4">
            <div className="text-xs font-medium text-slate-300">
              All Algorithms Ranked (Same Data)
            </div>
            <div className="space-y-1.5 rounded-lg border border-slate-800 bg-[#070d19] p-2.5">
              {rankedAlgorithms.map((res, idx) => {
                const isCurrent = res.algorithm === config.algorithm;
                const isBest = idx === 0;
                return (
                  <button
                    key={res.algorithm}
                    type="button"
                    onClick={() => handleExtractWithAlgorithm(res.algorithm)}
                    className={`flex w-full items-center justify-between rounded border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                      isCurrent
                        ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
                        : 'border-slate-800 bg-[#0b1220] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="text-slate-500">#{idx + 1}</span>
                      <span>{res.algorithm}</span>
                      {isBest && (
                        <span className="rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] text-emerald-300">
                          BEST
                        </span>
                      )}
                    </span>
                    <span className="text-cyan-300">
                      {res.totalHeadMovement} cyl
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      </div>
    </Collapsible>
  );
};
