import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, RotateCcw, Search } from 'lucide-react';
import type {
  ForecastScenario,
  OverviewResponse,
  ProductLineFilter,
  StateFilter,
  TimeframeFilter,
} from '../types/analytics.ts';
import { formatCurrency, formatNumber } from '../utils/formatters.ts';
import { ForecastChart } from './ForecastChart.tsx';

interface OverviewDashboardProps {
  data: OverviewResponse | null;
  loading: boolean;
  selectedState: StateFilter;
  productLine: ProductLineFilter;
  timeframe: TimeframeFilter;
  horizon: 3 | 6 | 12;
  scenario: ForecastScenario;
  onChangeState: (s: StateFilter) => void;
  onChangeProductLine: (p: ProductLineFilter) => void;
  onChangeTimeframe: (t: TimeframeFilter) => void;
  onChangeHorizon: (h: 3 | 6 | 12) => void;
  onChangeScenario: (s: ForecastScenario) => void;
  onResetFilters: () => void;
  onOpenModule: (module: 'powerbi' | 'python' | 'sql' | 'cloud') => void;
}

type SortKey = 'date' | 'account' | 'amount' | 'marginPct';

const INDIAN_STATES: Array<Exclude<StateFilter, 'All'>> = [
  'Maharashtra',
  'Karnataka',
  'Tamil Nadu',
  'Delhi NCR',
  'Gujarat',
  'Telangana',
  'West Bengal',
  'Uttar Pradesh',
  'Rajasthan',
  'Kerala',
];

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  data,
  loading,
  selectedState,
  productLine,
  timeframe,
  horizon,
  scenario,
  onChangeState,
  onChangeProductLine,
  onChangeTimeframe,
  onChangeHorizon,
  onChangeScenario,
  onResetFilters,
  onOpenModule,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortAsc, setSortAsc] = useState(false);

  const filteredTransactions = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? data.transactions.filter(
          (tx) =>
            tx.account.toLowerCase().includes(q) ||
            tx.id.toLowerCase().includes(q) ||
            tx.state.toLowerCase().includes(q) ||
            tx.city.toLowerCase().includes(q) ||
            tx.productLine.toLowerCase().includes(q)
        )
      : data.transactions;

    return [...list].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [data, searchQuery, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const hasActiveFilter =
    selectedState !== 'All' || productLine !== 'All' || timeframe !== 'FULL_2026';

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
        <div className="h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
        <div className="h-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
      </div>
    );
  }

  if (!data) return null;

  const maxStateRev = Math.max(...data.byState.map((r) => r.revenue), 1);
  const maxProductRev = Math.max(...data.byProductLine.map((p) => p.revenue), 1);

  return (
    <div className="space-y-6">
      {/* Global Filter Bar */}
      <section
        aria-label="Dashboard filters"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="state-select" className="sr-only">
              Filter by Indian state
            </label>
            <select
              id="state-select"
              value={selectedState}
              onChange={(e) => onChangeState(e.target.value as StateFilter)}
              className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <option value="All">All Indian States</option>
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="product-select" className="sr-only">
              Filter by product line
            </label>
            <select
              id="product-select"
              value={productLine}
              onChange={(e) => onChangeProductLine(e.target.value as ProductLineFilter)}
              className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <option value="All">All Product Lines</option>
              <option value="Cloud Suite">Cloud Suite</option>
              <option value="Enterprise Core">Enterprise Core</option>
              <option value="Analytics Add-on">Analytics Add-on</option>
              <option value="Hardware Edge">Hardware Edge</option>
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeTimeframe('6M')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                timeframe === '6M'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Last 6 Months
            </button>
            <button
              type="button"
              onClick={() => onChangeTimeframe('FULL_2026')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                timeframe === 'FULL_2026'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              2026 YTD
            </button>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset filters</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>India Cloud SQL & Power BI</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums font-mono">
            {new Date(data.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </section>

      {/* Unified 4-Column KPI Strip */}
      <section
        aria-label="Key sales performance indicators"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Recognized Revenue YTD
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.totalRevenue, true)}
          </p>
          <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            +{data.kpis.revenueGrowthPct}% YoY · {data.kpis.totalDeals} deals ({formatCurrency(data.kpis.totalRevenue)})
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Projected Q4 Close (Python)
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.forecastedQ4Close, true)}
          </p>
          <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400 tabular-nums">
            {scenario.charAt(0).toUpperCase() + scenario.slice(1)} case · {data.kpis.forecastAccuracyPct}% accuracy
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Blended Gross Margin
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {data.kpis.avgMarginPct}%
          </p>
          <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            +{data.kpis.marginDeltaPts} pts expansion across India zones
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Contract Value
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.avgDealSize, true)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatNumber(data.transactions.reduce((s, t) => s + t.units, 0))} enterprise units
          </p>
        </div>
      </section>

      {/* Primary Focal Anchor: Sales Actuals & Python Forecast Chart + Insights */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                India Revenue Trajectory & Python Prediction
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-blue-700 dark:bg-blue-400 inline-block" />
                  Actual Closed (INR)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 dark:border-amber-400 inline-block" />
                  Python Forecast
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 bg-amber-500/20 inline-block rounded-xs" />
                  95% Confidence Band
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['conservative', 'baseline', 'optimistic'] as ForecastScenario[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => onChangeScenario(sc)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                      scenario === sc
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {([3, 6, 12] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onChangeHorizon(h)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      horizon === h
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {h}M
                  </button>
                ))}
              </div>
            </div>
          </div>

          <ForecastChart series={data.series} />
        </div>

        {/* Executive Interpretation & Quick Module Links */}
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Executive Interpretation
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Automated findings from Indian states SQL & forecast slice
            </p>

            <ol className="mt-5 space-y-4">
              {data.insights.map((text, idx) => (
                <li
                  key={idx}
                  className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0"
                >
                  <p className="text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                    0{idx + 1}. Key Takeaway
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {text}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenModule('python')}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-center whitespace-nowrap"
            >
              Tune Python Model
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('powerbi')}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-center whitespace-nowrap"
            >
              Open Power BI View
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('sql')}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-center whitespace-nowrap"
            >
              Run SQL Query
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('cloud')}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-center whitespace-nowrap"
            >
              Cloud Stream Setup
            </button>
          </div>
        </div>
      </section>

      {/* Cross-Filtering Breakdown: Indian States & Product Line */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Revenue by Indian State
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any state row to cross-filter KPIs, forecast curve, and ledger
              </p>
            </div>
            {selectedState !== 'All' && (
              <button
                type="button"
                onClick={() => onChangeState('All')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Clear ({selectedState})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.byState.map((item) => {
              const isSelected = selectedState === item.name;
              const barPct = Math.round((item.revenue / maxStateRev) * 100);
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() =>
                    onChangeState(isSelected ? 'All' : (item.name as StateFilter))
                  }
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 dark:border-blue-500'
                      : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white ml-2 shrink-0">
                      {formatCurrency(item.revenue, true)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-1.5">
                    <div
                      className="h-full bg-blue-700 dark:bg-blue-500 rounded-full transition-all duration-300"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {item.sublabel} · {item.sharePct}%
                    </span>
                    <span>
                      {item.marginPct}% margin · +{item.growthPct}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Performance by Product Line
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any line to isolate margin & demand
                </p>
              </div>
              {productLine !== 'All' && (
                <button
                  type="button"
                  onClick={() => onChangeProductLine('All')}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Clear ({productLine})
                </button>
              )}
            </div>

            <div className="space-y-3">
              {data.byProductLine.map((item) => {
                const isSelected = productLine === item.name;
                const barPct = Math.round((item.revenue / maxProductRev) * 100);
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() =>
                      onChangeProductLine(isSelected ? 'All' : (item.name as ProductLineFilter))
                    }
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      isSelected
                        ? 'border-teal-600 bg-teal-50/50 dark:bg-teal-950/40 dark:border-teal-500'
                        : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {item.name}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(item.revenue, true)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-1.5">
                      <div
                        className="h-full bg-teal-700 dark:bg-teal-500 rounded-full transition-all duration-300"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {item.deals} contracts · {item.sharePct}% share
                      </span>
                      <span>
                        Margin {item.marginPct}% · +{item.growthPct}% YoY
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Zonal Split (West / South / North / East)
            </p>
            <div className="grid grid-cols-4 gap-2 text-xs tabular-nums">
              {data.byZone.map((z) => (
                <div key={z.name} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="block text-slate-500 dark:text-slate-400">{z.name}</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {z.sharePct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Live SQL Transaction Ledger */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-5 sm:px-6 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Indian States Sales Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Showing {filteredTransactions.length} verified state records from SQL cloud warehouse
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search account, state, city..."
              aria-label="Search Indian sales transactions"
              className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            />
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No state sales records match your current search or filter selection.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onResetFilters();
              }}
              className="mt-3 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 sm:px-6 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Date</span>
                      {sortKey === 'date' &&
                        (sortAsc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('account')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Account</span>
                      {sortKey === 'account' &&
                        (sortAsc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">State</th>
                  <th className="py-3 px-4 whitespace-nowrap">City / Zone</th>
                  <th className="py-3 px-4 whitespace-nowrap">Product Line</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('amount')}
                      className="inline-flex items-center gap-1 ml-auto hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Revenue</span>
                      {sortKey === 'amount' &&
                        (sortAsc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('marginPct')}
                      className="inline-flex items-center gap-1 ml-auto hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Margin</span>
                      {sortKey === 'marginPct' &&
                        (sortAsc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="py-3 px-4 sm:px-6 text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                {filteredTransactions.slice(0, 14).map((tx) => (
                  <tr
                    key={tx.id}
                    className="h-10 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-4 sm:px-6 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {tx.account}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {tx.state}
                    </td>
                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {tx.city} · {tx.zone}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {tx.productLine}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-medium text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {tx.marginPct.toFixed(1)}%
                    </td>
                    <td
                      className={`py-2.5 px-4 sm:px-6 text-right font-medium whitespace-nowrap ${
                        tx.status === 'Settled'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : tx.status === 'Invoiced'
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {tx.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
