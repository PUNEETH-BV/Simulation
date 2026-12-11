import React from 'react';
import {
  BarChart3,
  Cpu,
  HardDrive,
  LayoutDashboard,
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
    sublabel: 'Watch head movement',
    icon: LayoutDashboard,
  },
  {
    id: 'hardware',
    label: 'Hardware Explorer',
    sublabel: '3D drive anatomy',
    icon: HardDrive,
  },
  {
    id: 'algorithms',
    label: 'Algorithm Lab',
    sublabel: 'Seek trace & steps',
    icon: Cpu,
  },
  {
    id: 'performance',
    label: 'Performance',
    sublabel: 'Compare all 6',
    icon: BarChart3,
  },
];

export const Sidebar: React.FC = () => {
  const { activeSection, setActiveSection } = useSimulation();

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col border-r border-slate-800/80 bg-[#070d19]">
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
            Views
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
