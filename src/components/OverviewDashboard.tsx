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
}

type SortKey = 'date' | 'account' | 'amount' | 'marginPct';

const INDIAN_STATES: Array<Exclude<StateFilter, 'All' | 'Mumbai'>> = [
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
        <div className="h-10 rounded-lg bg-neutral-200/70 dark:bg-neutral-800" />
        <div className="h-24 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800" />
        <div className="h-80 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800" />
      </div>
    );
  }

  if (!data) return null;

  const maxStateRev = Math.max(...data.byState.map((r) => r.revenue), 1);
  const maxProductRev = Math.max(...data.byProductLine.map((p) => p.revenue), 1);

  return (
    <div className="space-y-6">
      {/* Page Title & Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900 dark:text-white">
            Sales Overview
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            State-wise sales revenue, margin performance, and forecast across India
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by state"
            value={selectedState}
            onChange={(e) => onChangeState(e.target.value as StateFilter)}
            className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100"
          >
            <option value="All">All States</option>
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by product"
            value={productLine}
            onChange={(e) => onChangeProductLine(e.target.value as ProductLineFilter)}
            className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100"
          >
            <option value="All">All Products</option>
            <option value="Cloud Suite">Cloud Suite</option>
            <option value="Enterprise Core">Enterprise Core</option>
            <option value="Analytics Add-on">Analytics Add-on</option>
            <option value="Hardware Edge">Hardware Edge</option>
          </select>

          <div className="inline-flex rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-0.5">
            <button
              type="button"
              onClick={() => onChangeTimeframe('6M')}
              className={`px-2.5 py-1 text-xs rounded-xs transition-colors ${
                timeframe === '6M'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              6M
            </button>
            <button
              type="button"
              onClick={() => onChangeTimeframe('FULL_2026')}
              className={`px-2.5 py-1 text-xs rounded-xs transition-colors ${
                timeframe === 'FULL_2026'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              2026 YTD
            </button>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Metric Summary Strip */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Total Revenue (YTD)</p>
          <p className="mt-1.5 text-2xl font-semibold text-neutral-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.totalRevenue, true)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            +{data.kpis.revenueGrowthPct}% YoY · {data.kpis.totalDeals} deals
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Q4 Forecast</p>
          <p className="mt-1.5 text-2xl font-semibold text-neutral-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.forecastedQ4Close, true)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {scenario.charAt(0).toUpperCase() + scenario.slice(1)} · {data.kpis.forecastAccuracyPct}% accuracy
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Gross Margin</p>
          <p className="mt-1.5 text-2xl font-semibold text-neutral-900 dark:text-white tabular-nums">
            {data.kpis.avgMarginPct}%
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            +{data.kpis.marginDeltaPts} pts vs prior period
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Average Deal Size</p>
          <p className="mt-1.5 text-2xl font-semibold text-neutral-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.avgDealSize, true)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {formatNumber(data.transactions.reduce((s, t) => s + t.units, 0))} total units
          </p>
        </div>
      </section>

      {/* Main Chart */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
              Monthly Revenue & Forecast
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-blue-600 dark:bg-blue-400 inline-block" />
                Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 dark:border-amber-400 inline-block" />
                Forecast
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-2 bg-amber-500/20 inline-block" />
                95% Range
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Forecast scenario"
              value={scenario}
              onChange={(e) => onChangeScenario(e.target.value as ForecastScenario)}
              className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100"
            >
              <option value="conservative">Conservative</option>
              <option value="baseline">Baseline</option>
              <option value="optimistic">Optimistic</option>
            </select>

            <div className="inline-flex rounded-md border border-neutral-200 dark:border-neutral-700 p-0.5">
              {([3, 6, 12] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => onChangeHorizon(h)}
                  className={`px-2.5 py-1 text-xs rounded-xs tabular-nums ${
                    horizon === h
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {h}M
                </button>
              ))}
            </div>
          </div>
        </div>

        <ForecastChart series={data.series} />

        <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-neutral-600 dark:text-neutral-400">
          {data.insights.map((line, i) => (
            <p key={i} className="leading-relaxed">
              {line}
            </p>
          ))}
        </div>
      </section>

      {/* State & Product Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
              Sales by State
            </h2>
            {selectedState !== 'All' && (
              <button
                type="button"
                onClick={() => onChangeState('All')}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                Show all
              </button>
            )}
          </div>

          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {data.byState.map((item) => {
              const active = selectedState === item.name;
              const pct = Math.round((item.revenue / maxStateRev) * 100);
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() =>
                    onChangeState(active ? 'All' : (item.name as StateFilter))
                  }
                  className={`w-full py-2.5 px-2 -mx-2 rounded-md text-left transition-colors ${
                    active
                      ? 'bg-neutral-100 dark:bg-neutral-800'
                      : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-neutral-900 dark:text-neutral-100">
                      {item.name} <span className="text-neutral-400 font-normal">· {item.sublabel}</span>
                    </span>
                    <span className="font-mono tabular-nums text-neutral-900 dark:text-white">
                      {formatCurrency(item.revenue, true)}{' '}
                      <span className="text-neutral-400">({item.sharePct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-neutral-800 dark:bg-neutral-300 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
                Sales by Product
              </h2>
              {productLine !== 'All' && (
                <button
                  type="button"
                  onClick={() => onChangeProductLine('All')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Show all
                </button>
              )}
            </div>

            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {data.byProductLine.map((item) => {
                const active = productLine === item.name;
                const pct = Math.round((item.revenue / maxProductRev) * 100);
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() =>
                      onChangeProductLine(active ? 'All' : (item.name as ProductLineFilter))
                    }
                    className={`w-full py-3 px-2 -mx-2 rounded-md text-left transition-colors ${
                      active
                        ? 'bg-neutral-100 dark:bg-neutral-800'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-neutral-900 dark:text-neutral-100">
                        {item.name}
                      </span>
                      <span className="font-mono tabular-nums text-neutral-900 dark:text-white">
                        {formatCurrency(item.revenue, true)}{' '}
                        <span className="text-neutral-400">· {item.marginPct}% margin</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-400 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-800">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">Zone Share</p>
            <div className="grid grid-cols-4 gap-2 text-xs tabular-nums">
              {data.byZone.map((z) => (
                <div key={z.name} className="p-2 rounded-md border border-neutral-100 dark:border-neutral-800">
                  <span className="block text-neutral-500 dark:text-neutral-400">{z.name}</span>
                  <span className="font-mono font-medium text-neutral-900 dark:text-white">
                    {z.sharePct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Transactions Table */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
        <div className="p-4 sm:px-5 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Transactions ({filteredTransactions.length})
          </h2>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter account, state, city..."
              aria-label="Filter transactions"
              className="w-full h-8 pl-8 pr-3 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400"
            />
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
            No matching transactions.{' '}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onResetFilters();
              }}
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  <th className="py-2.5 px-4 sm:px-5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-neutral-900 dark:hover:text-white"
                    >
                      <span>Date</span>
                      {sortKey === 'date' &&
                        (sortAsc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('account')}
                      className="inline-flex items-center gap-1 hover:text-neutral-900 dark:hover:text-white"
                    >
                      <span>Account</span>
                      {sortKey === 'account' &&
                        (sortAsc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap">State</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">City</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Product</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('amount')}
                      className="inline-flex items-center gap-1 ml-auto hover:text-neutral-900 dark:hover:text-white"
                    >
                      <span>Amount</span>
                      {sortKey === 'amount' &&
                        (sortAsc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('marginPct')}
                      className="inline-flex items-center gap-1 ml-auto hover:text-neutral-900 dark:hover:text-white"
                    >
                      <span>Margin</span>
                      {sortKey === 'marginPct' &&
                        (sortAsc ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 sm:px-5 text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                {filteredTransactions.slice(0, 14).map((tx) => (
                  <tr
                    key={tx.id}
                    className="h-9 hover:bg-neutral-50 dark:hover:bg-neutral-800/40"
                  >
                    <td className="py-2 px-4 sm:px-5 font-mono text-neutral-500 dark:text-neutral-400 tabular-nums whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="py-2 px-4 font-medium text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                      {tx.account}
                    </td>
                    <td className="py-2 px-4 text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                      {tx.state}
                    </td>
                    <td className="py-2 px-4 text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                      {tx.city}
                    </td>
                    <td className="py-2 px-4 text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                      {tx.productLine}
                    </td>
                    <td className="py-2 px-4 text-right font-mono font-medium text-neutral-900 dark:text-white tabular-nums whitespace-nowrap">
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-neutral-600 dark:text-neutral-300 tabular-nums whitespace-nowrap">
                      {tx.marginPct.toFixed(1)}%
                    </td>
                    <td className="py-2 px-4 sm:px-5 text-right text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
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
