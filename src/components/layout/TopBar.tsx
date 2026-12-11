import React from 'react';
import { Disc, Microscope } from 'lucide-react';
import { useSimulation } from '../../state/SimulationContext';
import { NavSection, SimulationStatus, SlowMotionPhase } from '../../types/disk';

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Watch the Disk Head Move',
    subtitle: 'Observe how the OS scheduler guides the actuator across cylinders',
  },
  hardware: {
    title: 'HDD Hardware Explorer',
    subtitle: 'Rotate and click the 3D drive to see how platters, heads, and spindle work',
  },
  algorithms: {
    title: 'Algorithm Lab',
    subtitle: 'Trace seek paths step-by-step across all six OS scheduling algorithms',
  },
  performance: {
    title: 'Performance Comparison',
    subtitle: 'Compare total head travel across all six algorithms on the same input',
  },
};

const STATUS_BADGE: Record<
  SimulationStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  ready: {
    label: 'Ready',
    dotClass: 'bg-emerald-400',
    badgeClass: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
  },
  running: {
    label: 'Seeking',
    dotClass: 'bg-cyan-400 animate-pulse',
    badgeClass: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  },
  paused: {
    label: 'Paused',
    dotClass: 'bg-amber-400',
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  slow_motion: {
    label: 'Slow-Mo',
    dotClass: 'bg-sky-400 animate-ping',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  },
  completed: {
    label: 'Completed',
    dotClass: 'bg-blue-400',
    badgeClass: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
  },
};

const SLOW_MO_PHASE_LABELS: Record<SlowMotionPhase, string> = {
  idle: '',
  seeking: '1/5 Seeking Cylinder',
  surface_select: '2/5 Selecting Surface & Head',
  track_lock: '3/5 Highlighting Track',
  sector_approach: '4/5 Sector Approaching Head',
  data_transfer: '5/5 Transferring Data',
};

export const TopBar: React.FC = () => {
  const {
    activeSection,
    status,
    slowMotionPhase,
    detailLevel,
    setDetailLevel,
  } = useSimulation();
  const meta = SECTION_TITLES[activeSection];
  const badge = STATUS_BADGE[status];

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#080f1d] px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-800 bg-slate-900/90 text-cyan-400 lg:hidden">
          <Disc className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
            {meta.title}
          </h1>
          <p className="truncate text-xs text-slate-400">{meta.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {status === 'slow_motion' && slowMotionPhase !== 'idle' && (
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-200">
            <Microscope className="h-3.5 w-3.5 text-cyan-400" />
            {SLOW_MO_PHASE_LABELS[slowMotionPhase]}
          </span>
        )}

        {/* Simple / Advanced View Switch */}
        <div
          role="group"
          aria-label="Interface detail level"
          className="inline-flex rounded-lg border border-slate-800 bg-[#070d19] p-0.5"
        >
          <button
            type="button"
            onClick={() => setDetailLevel('simple')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              detailLevel === 'simple'
                ? 'bg-cyan-500/20 text-cyan-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Simple
          </button>
          <button
            type="button"
            onClick={() => setDetailLevel('advanced')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              detailLevel === 'advanced'
                ? 'bg-blue-600/80 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Advanced
          </button>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${badge.badgeClass}`}
        >
          <span className={`h-2 w-2 rounded-full ${badge.dotClass}`} />
          <span>{badge.label}</span>
        </div>
      </div>
    </header>
  );
};
