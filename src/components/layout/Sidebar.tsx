import React from 'react';
import {
  Activity,
  BarChart3,
  Cpu,
  HardDrive,
  LayoutDashboard,
  Microscope,
} from 'lucide-react';
import { useSimulation } from '../../state/SimulationContext';
import { NavSection } from '../../types/disk';

interface NavItem {
  id: NavSection;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    sublabel: 'Overview & telemetry',
    icon: LayoutDashboard,
  },
  {
    id: 'hardware',
    label: 'Hardware Explorer',
    sublabel: '3D drive & platter geometry',
    icon: HardDrive,
  },
  {
    id: 'algorithms',
    label: 'Algorithm Lab',
    sublabel: 'Seek scheduling & trace',
    icon: Cpu,
  },
  {
    id: 'performance',
    label: 'Performance Analysis',
    sublabel: 'Comparative benchmarks',
    icon: BarChart3,
  },
];

export const Sidebar: React.FC = () => {
  const { activeSection, setActiveSection, config, updateConfig } = useSimulation();

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-slate-800/80 bg-[#070d19]">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800/70">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-wider text-slate-100">
                DISKLAB
              </span>
              <span className="rounded border border-cyan-500/25 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-cyan-300">
                v1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400">OS Storage Workbench</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Main navigation">
          <p className="px-3 pb-1 font-mono text-[10px] uppercase tracking-widest text-slate-500">
            Modules
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'border border-cyan-500/30 bg-cyan-500/10 text-slate-100 shadow-[inset_0_1px_0_rgba(34,211,238,0.12)]'
                    : 'border border-transparent text-slate-400 hover:border-slate-800 hover:bg-slate-900/60 hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    active ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium">{item.label}</div>
                  <div className="truncate text-[11px] text-slate-500">{item.sublabel}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Educational Slow-Motion Quick Switch */}
        <div className="border-t border-slate-800/70 p-4 space-y-3">
          <div className="rounded-lg border border-slate-800 bg-[#0b1324] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Microscope className="h-4 w-4 text-cyan-400" />
                <span className="text-xs font-medium text-slate-200">
                  Slow-Mo Lab
                </span>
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
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              Pauses at each target cylinder to illustrate surface selection, track lock, and sector arrival.
            </p>
          </div>

          <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              3 Platters · 6 Heads
            </span>
            <span className="font-mono">7200 RPM</span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-slate-800 bg-[#070d19]/95 px-2 py-1.5 backdrop-blur lg:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-md px-2.5 py-1 text-[11px] transition-colors ${
                active ? 'text-cyan-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="font-medium">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
