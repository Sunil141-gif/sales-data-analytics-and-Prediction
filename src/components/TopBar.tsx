import React from 'react';
import { Download, Moon, RefreshCw, Sun } from 'lucide-react';
import type { NavSection } from '../types/analytics.ts';

interface TopBarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onExportCsv: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
}

const NAV_TABS: Array<{ id: NavSection; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'powerbi', label: 'Power BI' },
  { id: 'python', label: 'Forecast' },
  { id: 'sql', label: 'SQL' },
  { id: 'cloud', label: 'Cloud' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectSection,
  darkMode,
  onToggleDarkMode,
  onExportCsv,
  onRefreshData,
  isRefreshing,
}) => {
  return (
    <header className="bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
        <div className="flex items-center gap-8 min-w-0">
          <button
            type="button"
            onClick={() => onSelectSection('overview')}
            className="text-sm font-semibold tracking-tight text-neutral-900 dark:text-white whitespace-nowrap shrink-0"
          >
            India Sales
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
            {NAV_TABS.map((tab) => {
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectSection(tab.id)}
                  className={`h-14 inline-flex items-center text-sm border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-medium'
                      : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-md text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onRefreshData}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        className="md:hidden border-t border-neutral-100 dark:border-neutral-800 px-4 flex items-center gap-5 overflow-x-auto"
        aria-label="Mobile sections"
      >
        {NAV_TABS.map((tab) => {
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectSection(tab.id)}
              className={`py-2.5 text-xs border-b-2 whitespace-nowrap shrink-0 ${
                active
                  ? 'border-neutral-900 dark:border-white text-neutral-900 dark:text-white font-medium'
                  : 'border-transparent text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
