import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { fetchOverview } from '../services/analyticsClient.ts';
import type { OverviewResponse } from '../types/analytics.ts';
import { exportTransactionsToCsv, formatCurrency } from '../utils/formatters.ts';

interface PowerBIModuleProps {
  initialData: OverviewResponse | null;
}

export const PowerBIModule: React.FC<PowerBIModuleProps> = ({ initialData }) => {
  const [zone, setZone] = useState('All');
  const [quarter, setQuarter] = useState('All');
  const [channel, setChannel] = useState('All');
  const [segment, setSegment] = useState('All');
  const [reportData, setReportData] = useState<OverviewResponse | null>(initialData);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchSliced = async () => {
      setLoading(true);
      try {
        const json = await fetchOverview({ zone, quarter, channel, segment });
        if (active) {
          setReportData(json);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchSliced();
    return () => {
      active = false;
    };
  }, [zone, quarter, channel, segment]);

  const data = reportData ?? initialData;
  if (!data) return null;

  const maxWaterfall = Math.max(
    ...data.waterfall.map((w) => Math.max(Math.abs(w.runningTotal), Math.abs(w.value))),
    1
  );

  const handleDownloadModelSpec = () => {
    const spec = {
      datasetName: 'India_States_Sales_Model',
      currency: 'INR',
      generatedAt: new Date().toISOString(),
      activeSlicers: { zone, quarter, channel, segment },
      measures: {
        totalRevenueINR: data.kpis.totalRevenue,
        blendedMarginPct: data.kpis.avgMarginPct,
        projectedQ4CloseINR: data.kpis.forecastedQ4Close,
        dealCount: data.kpis.totalDeals,
      },
      daxExpressions: {
        TotalRevenueINR: 'SUM(sales_transactions[amount])',
        GrossMarginPct: 'DIVIDE(SUM(sales_transactions[amount]) - SUM(sales_transactions[cost]), SUM(sales_transactions[amount]), 0)',
        StateSharePct: 'DIVIDE([TotalRevenueINR], CALCULATE([TotalRevenueINR], ALL(DimGeography[State])), 0)',
      },
      waterfallBridge: data.waterfall,
      stateBreakdown: data.byState,
      cohorts: data.cohorts,
    };

    const blob = new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'powerbi-india-model.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasSlicers =
    zone !== 'All' || quarter !== 'All' || channel !== 'All' || segment !== 'All';

  return (
    <div className="space-y-6">
      {/* Header & Slicers */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900 dark:text-white">
            Power BI Report
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Slice by zone, quarter, channel, and customer segment
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportTransactionsToCsv(data.transactions, 'powerbi-india-slice.csv')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadModelSpec}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Model JSON</span>
          </button>
        </div>
      </div>

      {/* Slicers */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="pbi-zone" className="block text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
            Zone
          </label>
          <select
            id="pbi-zone"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
          >
            <option value="All">All Zones</option>
            <option value="West">West</option>
            <option value="South">South</option>
            <option value="North">North</option>
            <option value="East">East</option>
          </select>
        </div>

        <div>
          <label htmlFor="pbi-quarter" className="block text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
            Quarter
          </label>
          <select
            id="pbi-quarter"
            value={quarter}
            onChange={(e) => setQuarter(e.target.value)}
            className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
          >
            <option value="All">All Quarters</option>
            <option value="2026-Q1">2026 Q1</option>
            <option value="2026-Q2">2026 Q2</option>
            <option value="2026-Q3">2026 Q3</option>
            <option value="2026-Q4">2026 Q4</option>
          </select>
        </div>

        <div>
          <label htmlFor="pbi-channel" className="block text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
            Channel
          </label>
          <select
            id="pbi-channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
          >
            <option value="All">All Channels</option>
            <option value="Direct Enterprise">Direct Enterprise</option>
            <option value="Partner Network">Partner Network</option>
            <option value="Self-Serve Cloud">Self-Serve Cloud</option>
          </select>
        </div>

        <div>
          <label htmlFor="pbi-segment" className="block text-[11px] text-neutral-500 dark:text-neutral-400 mb-1">
            Segment
          </label>
          <select
            id="pbi-segment"
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            className="h-8 px-2.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
          >
            <option value="All">All Segments</option>
            <option value="Enterprise">Enterprise</option>
            <option value="Mid-Market">Mid-Market</option>
            <option value="SMB">SMB</option>
          </select>
        </div>

        {hasSlicers && (
          <button
            type="button"
            onClick={() => {
              setZone('All');
              setQuarter('All');
              setChannel('All');
              setSegment('All');
            }}
            className="h-8 inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline px-2"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </section>

      {/* Summary Strip */}
      <section className={`bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Net Revenue</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.totalRevenue, true)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {data.kpis.totalDeals} contracts
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Weighted Margin</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-white tabular-nums">
            {data.kpis.avgMarginPct}%
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Profit / Revenue
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Mean Deal Size</p>
          <p className="mt-1 text-2xl font-semibold text-neutral-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.avgDealSize, true)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Average contract value
          </p>
        </div>
      </section>

      {/* Waterfall & Channel Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Quarterly Revenue Bridge
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 mb-6">
            Q3 baseline to Q4 projected revenue
          </p>

          <div className="grid grid-cols-6 gap-3 items-end h-56 pt-4 pb-2 border-b border-neutral-200 dark:border-neutral-800">
            {data.waterfall.map((step) => {
              const barHeightPct = Math.max(12, Math.round((Math.abs(step.value) / maxWaterfall) * 100));
              const isTotal = step.type === 'base' || step.type === 'total';
              const isNeg = step.type === 'negative';
              const barColor = isTotal
                ? 'bg-neutral-800 dark:bg-neutral-200'
                : isNeg
                  ? 'bg-rose-600 dark:bg-rose-500'
                  : 'bg-blue-600 dark:bg-blue-400';

              return (
                <div key={step.label} className="flex flex-col items-center justify-end h-full">
                  <span className="text-[11px] font-mono tabular-nums text-neutral-700 dark:text-neutral-300 mb-2">
                    {step.value >= 0 ? (isTotal ? '' : '+') : ''}
                    {formatCurrency(step.value, true)}
                  </span>
                  <div className="w-full max-w-[48px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-xs transition-all duration-300 ${barColor}`}
                      style={{ height: `${barHeightPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-6 gap-3 pt-2.5 text-center">
            {data.waterfall.map((step) => (
              <span
                key={step.label}
                className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-tight"
              >
                {step.label}
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Channel Breakdown
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 mb-5">
            Revenue share and margin by channel
          </p>

          <div className="space-y-4">
            {data.byChannel.map((ch) => (
              <div key={ch.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {ch.name}
                  </span>
                  <span className="font-mono tabular-nums text-neutral-900 dark:text-white">
                    {formatCurrency(ch.revenue, true)}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-neutral-800 dark:bg-neutral-300 rounded-full"
                    style={{ width: `${ch.sharePct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                  <span>{ch.sharePct}% share</span>
                  <span>
                    {ch.marginPct}% margin · {ch.deals} deals
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Segment Matrix */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
        <div className="p-4 sm:px-5 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Segment Margin & Retention
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <th className="py-2.5 px-5">Segment</th>
                <th className="py-2.5 px-4 text-right">Q1</th>
                <th className="py-2.5 px-4 text-right">Q2</th>
                <th className="py-2.5 px-4 text-right">Q3</th>
                <th className="py-2.5 px-4 text-right">Q4</th>
                <th className="py-2.5 px-5 text-right">Net Retention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              {data.cohorts.map((row) => (
                <tr key={row.segment} className="h-10 hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                  <td className="py-2 px-5 font-medium text-neutral-900 dark:text-white">
                    {row.segment}
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
                    {row.q1.toFixed(1)}%
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
                    {row.q2.toFixed(1)}%
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
                    {row.q3.toFixed(1)}%
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums font-medium text-neutral-900 dark:text-white">
                    {row.q4.toFixed(1)}%
                  </td>
                  <td className="py-2 px-5 text-right font-mono tabular-nums font-medium text-neutral-900 dark:text-white">
                    {row.netRetentionPct.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
