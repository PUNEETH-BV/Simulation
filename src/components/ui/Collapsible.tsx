import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface CollapsibleProps {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  /** When provided, syncs open state when detailLevel switches (still toggleable manually). */
  syncKey?: string;
  children: React.ReactNode;
  className?: string;
}

export const Collapsible: React.FC<CollapsibleProps> = ({
  title,
  subtitle,
  badge,
  icon,
  defaultOpen = false,
  syncKey,
  children,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  useEffect(() => {
    setIsOpen(defaultOpen);
  }, [defaultOpen, syncKey]);

  return (
    <div
      className={`rounded-xl border border-slate-800/90 bg-[#0b1220] ${className}`}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-900/40 rounded-xl"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && <span className="shrink-0 text-cyan-400">{icon}</span>}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight text-slate-100">
              {title}
            </div>
            {subtitle && (
              <div className="truncate text-[11px] text-slate-400">
                {subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {badge}
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-slate-800/80 p-4">{children}</div>
      )}
    </div>
  );
};
