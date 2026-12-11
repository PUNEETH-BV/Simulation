import React, { useEffect, useRef } from 'react';
import { Terminal } from 'lucide-react';
import { useSimulation } from '../../state/SimulationContext';
import { ExecutionLogEntry } from '../../types/disk';

const LEVEL_STYLES: Record<ExecutionLogEntry['level'], string> = {
  info: 'bg-sky-400',
  move: 'bg-blue-400',
  service: 'bg-emerald-400',
  slowmo: 'bg-cyan-300',
  done: 'bg-indigo-400',
};

export const ExecutionLog: React.FC = () => {
  const { logs } = useSimulation();
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [logs.length]);

  return (
    <div className="flex flex-col rounded-xl border border-slate-800/90 bg-[#0b1220] p-4">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-semibold tracking-tight text-slate-100">
            Execution Log
          </h2>
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          {logs.length} events
        </span>
      </div>

      <div className="mt-2.5 max-h-56 space-y-2 overflow-y-auto pr-1">
        {logs.map((entry) => (
          <div
            key={entry.id}
            className="flex items-start gap-2.5 rounded-md border border-slate-800/50 bg-[#070d19]/80 px-2.5 py-2 text-xs"
          >
            <span
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${LEVEL_STYLES[entry.level]}`}
            />
            <span className="shrink-0 font-mono text-[11px] text-slate-500">
              {entry.timestamp}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-slate-200 leading-snug">{entry.message}</div>
              {entry.detail && (
                <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                  {entry.detail}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
};
