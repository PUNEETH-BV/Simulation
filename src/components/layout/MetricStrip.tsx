import React from 'react';
import {
  Activity,
  ArrowLeftRight,
  CheckCircle2,
  Cpu,
  Crosshair,
  ListOrdered,
} from 'lucide-react';
import { useSimulation } from '../../state/SimulationContext';

export const MetricStrip: React.FC = () => {
  const {
    currentStep,
    pendingRequests,
    completedRequestIds,
    config,
    status,
  } = useSimulation();

  const totalRequests = config.requests.length;
  const completedCount = completedRequestIds.size;

  const statusText =
    status === 'ready'
      ? 'Ready'
      : status === 'running'
        ? 'Seeking'
        : status === 'slow_motion'
          ? 'Slow-Mo'
          : status === 'paused'
            ? 'Paused'
            : 'Done';

  const metrics = [
    {
      label: 'Current Head Position',
      value: `${currentStep.toCylinder}`,
      unit: `Cyl (${config.minCylinder}–${config.maxCylinder})`,
      icon: Crosshair,
      accent: 'text-cyan-400',
    },
    {
      label: 'Pending Requests',
      value: `${pendingRequests.length}`,
      unit: 'in queue',
      icon: ListOrdered,
      accent: 'text-blue-400',
    },
    {
      label: 'Completed Requests',
      value: `${completedCount} / ${totalRequests}`,
      unit: `${totalRequests > 0 ? Math.round((completedCount / totalRequests) * 100) : 0}% serviced`,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
    },
    {
      label: 'Total Head Movement',
      value: `${currentStep.cumulativeMovement}`,
      unit: 'cylinders',
      icon: ArrowLeftRight,
      accent: 'text-cyan-300',
    },
    {
      label: 'Scheduling Algorithm',
      value: config.algorithm,
      unit: `Dir: ${config.initialDirection === 'up' ? 'Out -> In' : 'In -> Out'}`,
      icon: Cpu,
      accent: 'text-sky-400',
    },
    {
      label: 'Simulation Status',
      value: statusText,
      unit: `${config.speed.toFixed(2)}x speed`,
      icon: Activity,
      accent: status === 'slow_motion' ? 'text-cyan-300' : 'text-slate-300',
    },
  ];

  return (
    <section
      aria-label="Simulation telemetry metrics"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
    >
      {metrics.map((m) => {
        const Icon = m.icon;
        return (
          <div
            key={m.label}
            className="rounded-xl border border-slate-800/90 bg-[#0b1220] px-3.5 py-3 shadow-sm transition-colors hover:border-cyan-500/25"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[11px] font-medium text-slate-400">
                {m.label}
              </span>
              <Icon className={`h-3.5 w-3.5 shrink-0 ${m.accent}`} />
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-xl font-semibold tracking-tight text-slate-100">
                {m.value}
              </span>
            </div>
            <div className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
              {m.unit}
            </div>
          </div>
        );
      })}
    </section>
  );
};
