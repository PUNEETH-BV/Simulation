import React, { useEffect, useRef } from 'react';
import { Terminal } from 'lucide-react';
import { useSimulation } from '../../state/SimulationContext';
import { ExecutionLogEntry } from '../../types/disk';
import { Collapsible } from '../ui/Collapsible';

const LEVEL_STYLES: Record<ExecutionLogEntry['level'], string> = {
  info: 'bg-sky-400',
  move: 'bg-blue-400',
  service: 'bg-emerald-400',
  slowmo: 'bg-cyan-300',
  done: 'bg-indigo-400',
};

export const ExecutionLog: React.FC = () => {
  const { logs, detailLevel } = useSimulation();
  const endRef = useRef<HTMLDivElement | null>(null);
  const lastEvent = logs[logs.length - 1];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [logs.length]);

  return (
    <Collapsible
      title="Execution Log"
      subtitle={
        lastEvent
          ? `${lastEvent.timestamp} · ${lastEvent.message}`
          : 'No events yet'
      }
      icon={<Terminal className="h-4 w-4" />}
      badge={
        <span className="font-mono text-[11px] text-slate-500">
          {logs.length}
        </span>
      }
      defaultOpen={detailLevel === 'advanced'}
      syncKey={detailLevel}
    >
      <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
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
    </Collapsible>
  );
};
