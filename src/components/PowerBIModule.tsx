import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, RotateCcw } from 'lucide-react';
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
        const params = new URLSearchParams({ zone, quarter, channel, segment });
        const res = await fetch(`/api/sales/overview?${params.toString()}`);
        if (res.ok && active) {
          const json = (await res.json()) as OverviewResponse;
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
      datasetName: 'Meridian_India_States_Executive_Model',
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
    link.setAttribute('download', 'powerbi-india-semantic-model.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasSlicers =
    zone !== 'All' || quarter !== 'All' || channel !== 'All' || segment !== 'All';

  return (
    <div className="space-y-6">
      {/* Power BI Slicer Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="pbi-zone" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              India Zone
            </label>
            <select
              id="pbi-zone"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="All">All Zones</option>
              <option value="West">West Zone</option>
              <option value="South">South Zone</option>
              <option value="North">North Zone</option>
              <option value="East">East Zone</option>
            </select>
          </div>

          <div>
            <label htmlFor="pbi-quarter" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Fiscal Quarter
            </label>
            <select
              id="pbi-quarter"
              value={quarter}
              onChange={(e) => setQuarter(e.target.value)}
              className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="All">All Quarters (2026)</option>
              <option value="2026-Q1">2026 Q1</option>
              <option value="2026-Q2">2026 Q2</option>
              <option value="2026-Q3">2026 Q3</option>
              <option value="2026-Q4">2026 Q4</option>
            </select>
          </div>

          <div>
            <label htmlFor="pbi-channel" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Sales Channel
            </label>
            <select
              id="pbi-channel"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="All">All Channels</option>
              <option value="Direct Enterprise">Direct Enterprise</option>
              <option value="Partner Network">Partner Network</option>
              <option value="Self-Serve Cloud">Self-Serve Cloud</option>
            </select>
          </div>

          <div>
            <label htmlFor="pbi-segment" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Customer Segment
            </label>
            <select
              id="pbi-segment"
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              className="h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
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
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset slicers</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportTransactionsToCsv(data.transactions, 'powerbi-india-sliced-export.csv')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Slice CSV</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadModelSpec}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Semantic Model</span>
          </button>
        </div>
      </section>

      {/* Sliced Summary Strip */}
      <section className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Filtered Net Revenue</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.totalRevenue, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {data.kpis.totalDeals} qualifying state contracts ({formatCurrency(data.kpis.totalRevenue)})
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Weighted Gross Margin</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {data.kpis.avgMarginPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            DAX Measure: DIVIDE(Profit, Revenue)
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Mean Deal Size</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(data.kpis.avgDealSize, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Central India DirectQuery Partition
          </p>
        </div>
      </section>

      {/* Power BI Visuals: Waterfall Variance Bridge + Channel Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Quarterly Revenue Bridge (Waterfall)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-6">
            Decomposing Q3 India baseline into Q4 projected INR revenue drivers
          </p>

          <div className="grid grid-cols-6 gap-3 items-end h-60 pt-6 pb-2 border-b border-slate-200 dark:border-slate-800">
            {data.waterfall.map((step) => {
              const barHeightPct = Math.max(12, Math.round((Math.abs(step.value) / maxWaterfall) * 100));
              const isTotal = step.type === 'base' || step.type === 'total';
              const isNeg = step.type === 'negative';
              const barColor = isTotal
                ? 'bg-blue-700 dark:bg-blue-500'
                : isNeg
                  ? 'bg-rose-600 dark:bg-rose-500'
                  : 'bg-teal-600 dark:bg-teal-500';

              return (
                <div key={step.label} className="flex flex-col items-center justify-end h-full">
                  <span className="text-[11px] font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300 mb-2">
                    {step.value >= 0 ? (isTotal ? '' : '+') : ''}
                    {formatCurrency(step.value, true)}
                  </span>
                  <div className="w-full max-w-[54px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${barColor}`}
                      style={{ height: `${barHeightPct}%` }}
                      title={`${step.label}: ${formatCurrency(step.value)}`}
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
                className="text-[11px] font-medium text-slate-600 dark:text-slate-400 leading-tight"
              >
                {step.label}
              </span>
            ))}
          </div>
        </div>

        {/* Channel Mix & Margin Table */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Channel Contribution Mix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
              Revenue share and unit economics across India acquisition paths
            </p>

            <div className="space-y-4">
              {data.byChannel.map((ch) => (
                <div key={ch.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {ch.name}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(ch.revenue, true)}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-600 dark:bg-amber-500 rounded-full transition-all duration-300"
                      style={{ width: `${ch.sharePct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{ch.sharePct}% of filtered volume</span>
                    <span>
                      {ch.marginPct}% margin · {ch.deals} deals
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">DAX Interpretation: </span>
            Direct Enterprise anchors high-ACV contracts across Maharashtra and Karnataka, while Self-Serve Cloud leads margin efficiency.
          </div>
        </div>
      </section>

      {/* Segment x Quarter Margin & Net Retention Matrix */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-5 sm:px-6 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Segment Gross Margin & Net Dollar Retention Matrix
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Quarterly margin progression across Indian enterprise, mid-market, and SMB cohorts
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6">Customer Segment</th>
                <th className="py-3 px-4 text-right">2026 Q1</th>
                <th className="py-3 px-4 text-right">2026 Q2</th>
                <th className="py-3 px-4 text-right">2026 Q3</th>
                <th className="py-3 px-4 text-right">2026 Q4</th>
                <th className="py-3 px-6 text-right">Net Retention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {data.cohorts.map((row) => (
                <tr key={row.segment} className="h-11 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-6 font-medium text-slate-900 dark:text-white">
                    {row.segment}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.q1.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.q2.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.q3.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {row.q4.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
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
