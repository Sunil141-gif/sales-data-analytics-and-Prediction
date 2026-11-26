import React, { useState } from 'react';
import {
  BarChart3,
  Cloud,
  Database,
  LayoutDashboard,
  TrendingUp,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/analytics.ts';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'overview',
    label: 'Overview Dashboard',
    subtitle: 'KPIs & Sales Trajectory',
    icon: LayoutDashboard,
  },
  {
    id: 'powerbi',
    label: 'Power BI Reports',
    subtitle: 'Cross-Filtered Modules',
    icon: BarChart3,
  },
  {
    id: 'python',
    label: 'Python Forecast Lab',
    subtitle: 'Prophet, XGBoost & SARIMAX',
    icon: TrendingUp,
  },
  {
    id: 'sql',
    label: 'SQL Workbench',
    subtitle: 'Live Query Analytics',
    icon: Database,
  },
  {
    id: 'cloud',
    label: 'Cloud & Security',
    subtitle: 'Real-Time Sync & RBAC',
    icon: Cloud,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div>
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onSelectSection('overview');
              onCloseMobile();
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            Meridian BI
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="px-3 py-5 space-y-1" aria-label="Workspace modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-lg text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-tight whitespace-nowrap truncate">
                    {item.label}
                  </span>
                  <span
                    className={`block text-xs mt-0.5 truncate ${
                      isActive
                        ? 'text-blue-700/80 dark:text-blue-300/80'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          {!avatarFailed ? (
            <img
              src="/src/assets/images/avatar_analyst_user_1795703937499.jpg"
              alt="Elena Vance, Lead Sales Analyst"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
              EV
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              Elena Vance
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Lead Revenue Analyst
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[260px] max-w-[80vw] h-full z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
