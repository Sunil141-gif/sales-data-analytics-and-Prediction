import { useCallback, useEffect, useState } from 'react';
import { CloudSecurityHub } from './components/CloudSecurityHub.tsx';
import { OverviewDashboard } from './components/OverviewDashboard.tsx';
import { PowerBIModule } from './components/PowerBIModule.tsx';
import { PythonForecastLab } from './components/PythonForecastLab.tsx';
import { SqlWorkbench } from './components/SqlWorkbench.tsx';
import { TopBar } from './components/TopBar.tsx';
import { fetchOverview as fetchOverviewApi } from './services/analyticsClient.ts';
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
  const [darkMode, setDarkMode] = useState(false);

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
        const json = await fetchOverviewApi({
          state: selectedState,
          productLine,
          timeframe,
          horizon,
          scenario,
        });
        setOverviewData(json);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to load sales analytics data.'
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
      exportTransactionsToCsv(overviewData.transactions, 'india-sales-ledger.csv');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onExportCsv={handleExportCsv}
        onRefreshData={() => fetchOverview(true)}
        isRefreshing={refreshing}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {errorMessage && (
          <div className="mb-6 p-3.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-300 flex items-center justify-between gap-4">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => fetchOverview(true)}
              className="px-3 py-1 rounded bg-rose-700 text-white hover:bg-rose-800"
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
          />
        )}

        {activeSection === 'powerbi' && <PowerBIModule initialData={overviewData} />}

        {activeSection === 'python' && <PythonForecastLab />}

        {activeSection === 'sql' && <SqlWorkbench />}

        {activeSection === 'cloud' && (
          <CloudSecurityHub onTransactionIngested={() => fetchOverview(true)} />
        )}
      </main>

      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 sm:px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-end gap-5 text-xs text-neutral-500 dark:text-neutral-400">
          <button
            type="button"
            onClick={() => setActiveSection('python')}
            className="hover:text-neutral-900 dark:hover:text-white transition-colors"
          >
            Forecast
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('powerbi')}
            className="hover:text-neutral-900 dark:hover:text-white transition-colors"
          >
            Power BI
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('sql')}
            className="hover:text-neutral-900 dark:hover:text-white transition-colors"
          >
            SQL
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('cloud')}
            className="hover:text-neutral-900 dark:hover:text-white transition-colors"
          >
            Cloud Sync
          </button>
        </div>
      </footer>
    </div>
  );
}
