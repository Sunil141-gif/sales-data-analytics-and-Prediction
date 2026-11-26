import { useCallback, useEffect, useState } from 'react';
import { CloudSecurityHub } from './components/CloudSecurityHub.tsx';
import { OverviewDashboard } from './components/OverviewDashboard.tsx';
import { PowerBIModule } from './components/PowerBIModule.tsx';
import { PythonForecastLab } from './components/PythonForecastLab.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { SqlWorkbench } from './components/SqlWorkbench.tsx';
import { TopBar } from './components/TopBar.tsx';
import type {
  ForecastScenario,
  NavSection,
  OverviewResponse,
  ProductLineFilter,
  StateFilter,
  TimeframeFilter,
} from './types/analytics.ts';
import { exportTransactionsToCsv } from './utils/formatters.ts';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Global overview filters
  const [selectedState, setSelectedState] = useState<StateFilter>('All');
  const [productLine, setProductLine] = useState<ProductLineFilter>('All');
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('FULL_2026');
  const [horizon, setHorizon] = useState<3 | 6 | 12>(6);
  const [scenario, setScenario] = useState<ForecastScenario>('baseline');

  const [overviewData, setOverviewData] = useState<OverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const fetchOverview = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoadingOverview(true);
      }
      setErrorMessage(null);

      try {
        const params = new URLSearchParams({
          state: selectedState,
          productLine,
          timeframe,
          horizon: String(horizon),
          scenario,
        });
        const res = await fetch(`/api/sales/overview?${params.toString()}`);
        if (!res.ok) {
          throw new Error('Failed to load Indian states sales analytics data.');
        }
        const json = (await res.json()) as OverviewResponse;
        setOverviewData(json);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to connect to analytics service.'
        );
      } finally {
        setLoadingOverview(false);
        setRefreshing(false);
      }
    },
    [selectedState, productLine, timeframe, horizon, scenario]
  );

  useEffect(() => {
    fetchOverview(false);
  }, [fetchOverview]);

  const handleResetFilters = () => {
    setSelectedState('All');
    setProductLine('All');
    setTimeframe('FULL_2026');
    setHorizon(6);
    setScenario('baseline');
  };

  const handleExportCsv = () => {
    if (overviewData?.transactions) {
      exportTransactionsToCsv(overviewData.transactions, 'meridian-india-sales-ledger.csv');
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onExportCsv={handleExportCsv}
          onRefreshData={() => fetchOverview(true)}
          isRefreshing={refreshing}
        />

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-800 dark:text-rose-300 flex items-center justify-between gap-4">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => fetchOverview(true)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-700 text-white hover:bg-rose-800"
              >
                Retry
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewDashboard
              data={overviewData}
              loading={loadingOverview}
              selectedState={selectedState}
              productLine={productLine}
              timeframe={timeframe}
              horizon={horizon}
              scenario={scenario}
              onChangeState={setSelectedState}
              onChangeProductLine={setProductLine}
              onChangeTimeframe={setTimeframe}
              onChangeHorizon={setHorizon}
              onChangeScenario={setScenario}
              onResetFilters={handleResetFilters}
              onOpenModule={(m) => setActiveSection(m)}
            />
          )}

          {activeSection === 'powerbi' && <PowerBIModule initialData={overviewData} />}

          {activeSection === 'python' && <PythonForecastLab />}

          {activeSection === 'sql' && <SqlWorkbench />}

          {activeSection === 'cloud' && (
            <CloudSecurityHub onTransactionIngested={() => fetchOverview(true)} />
          )}
        </main>

        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveSection('python')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Python Models
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('powerbi')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Power BI Reports
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('sql')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                SQL Console
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('cloud')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Cloud Governance
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
