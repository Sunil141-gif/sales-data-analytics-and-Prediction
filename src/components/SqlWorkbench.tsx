import React, { useCallback, useEffect, useState } from 'react';
import { Download, Play } from 'lucide-react';
import type { SqlExecuteResponse } from '../types/analytics.ts';
import { formatCurrency } from '../utils/formatters.ts';

const PRESET_QUERIES: Array<{ label: string; description: string; sql: string }> = [
  {
    label: 'Indian State Summary',
    description: 'Aggregate revenue, average margin, and contract count by Indian state',
    sql: `SELECT state, zone, COUNT(*) AS deal_count, SUM(amount) AS total_revenue, AVG(margin_pct) AS avg_margin_pct
FROM sales_transactions
GROUP BY state, zone
ORDER BY total_revenue DESC`,
  },
  {
    label: 'Zonal Performance',
    description: 'Compare West, South, North, and East India zone revenue',
    sql: `SELECT zone, COUNT(*) AS contracts, SUM(units) AS total_units, SUM(amount) AS revenue, AVG(margin_pct) AS margin_pct
FROM sales_transactions
GROUP BY zone
ORDER BY revenue DESC`,
  },
  {
    label: 'High-Value Deals (> ₹50L)',
    description: 'Filter Indian enterprise contracts above ₹50,00,000',
    sql: `SELECT id, date, account, state, city, product_line, amount, margin_pct, status
FROM sales_transactions
WHERE amount >= 5000000
ORDER BY amount DESC
LIMIT 12`,
  },
  {
    label: 'Product Line Mix',
    description: 'Evaluate revenue and gross margin across product suites',
    sql: `SELECT product_line, COUNT(*) AS deals, SUM(amount) AS total_revenue, AVG(margin_pct) AS avg_margin
FROM sales_transactions
GROUP BY product_line
ORDER BY total_revenue DESC`,
  },
];

const SCHEMA_COLUMNS = [
  { name: 'id', type: 'VARCHAR(16)' },
  { name: 'date', type: 'DATE' },
  { name: 'quarter', type: 'VARCHAR(10)' },
  { name: 'month', type: 'VARCHAR(7)' },
  { name: 'account', type: 'VARCHAR(120)' },
  { name: 'state', type: 'VARCHAR(40)' },
  { name: 'zone', type: 'VARCHAR(16)' },
  { name: 'city', type: 'VARCHAR(40)' },
  { name: 'product_line', type: 'VARCHAR(40)' },
  { name: 'channel', type: 'VARCHAR(40)' },
  { name: 'segment', type: 'VARCHAR(24)' },
  { name: 'amount', type: 'NUMERIC(14,2)' },
  { name: 'cost', type: 'NUMERIC(14,2)' },
  { name: 'margin_pct', type: 'NUMERIC(5,2)' },
  { name: 'units', type: 'INTEGER' },
  { name: 'status', type: 'VARCHAR(20)' },
];

export const SqlWorkbench: React.FC = () => {
  const [query, setQuery] = useState(PRESET_QUERIES[0].sql);
  const [result, setResult] = useState<SqlExecuteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const executeQuery = useCallback(async (sqlText: string) => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/sql/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: sqlText }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'SQL execution failed.');
        setResult(null);
      } else {
        setResult(json as SqlExecuteResponse);
      }
    } catch {
      setError('Unable to reach SQL execution endpoint.');
    } finally {
      setRunning(false);
    }
  }, []);

  useEffect(() => {
    executeQuery(PRESET_QUERIES[0].sql);
  }, [executeQuery]);

  const handleExportResults = () => {
    if (!result || result.rows.length === 0) return;
    const header = result.columns.join(',');
    const lines = result.rows.map((r) =>
      result.columns
        .map((c) => {
          const val = String(r[c] ?? '');
          return val.includes(',') ? `"${val}"` : val;
        })
        .join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'india-states-sql-results.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Query Editor & Presets */}
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Structured Query Language Console
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Execute live analytical queries against Indian state records in <code className="font-mono">sales_transactions</code>
              </p>
            </div>
            <button
              type="button"
              onClick={() => executeQuery(query)}
              disabled={running}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? 'Executing...' : 'Run Query'}</span>
            </button>
          </div>

          {/* Preset Templates */}
          <div className="px-4 sm:px-6 py-3 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
              Templates:
            </span>
            {PRESET_QUERIES.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setQuery(preset.sql);
                  executeQuery(preset.sql);
                }}
                title={preset.description}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-600 hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-6">
            <label htmlFor="sql-editor" className="sr-only">
              SQL Query Editor
            </label>
            <textarea
              id="sql-editor"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  executeQuery(query);
                }
              }}
              rows={6}
              spellCheck={false}
              className="w-full p-4 font-mono text-xs sm:text-sm leading-relaxed rounded-lg bg-slate-950 text-slate-100 border border-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Tip: Press <kbd className="font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">Ctrl/Cmd + Enter</kbd> to run. Supports SELECT, WHERE, GROUP BY, ORDER BY, SUM, AVG, COUNT, MIN, MAX, and LIMIT.
            </p>
          </div>
        </div>

        {/* Schema Reference */}
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Table Schema: <span className="font-mono">sales_transactions</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Indexed Indian state warehouse columns
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[296px] overflow-y-auto">
            {SCHEMA_COLUMNS.map((col) => (
              <div
                key={col.name}
                className="px-5 py-2 flex items-center justify-between text-xs"
              >
                <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                  {col.name}
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {col.type}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Query Execution Results */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Query Result Set
            </h3>
            {result && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {result.rowCount} rows returned · {result.executionMs} ms · {result.queryPlan}
              </p>
            )}
          </div>
          {result && result.rows.length > 0 && (
            <button
              type="button"
              onClick={handleExportResults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Result CSV</span>
            </button>
          )}
        </div>

        {error && (
          <div className="p-6 text-sm text-rose-700 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/30">
            <span className="font-semibold">SQL Error: </span>
            {error}
          </div>
        )}

        {!error && result && result.rows.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Query executed cleanly with 0 matching rows.
          </div>
        )}

        {!error && result && result.rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-mono font-medium text-slate-600 dark:text-slate-300">
                  {result.columns.map((col) => (
                    <th key={col} className="py-3 px-5 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                {result.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="h-10 hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    {result.columns.map((col) => {
                      const val = row[col];
                      const isNumeric = typeof val === 'number';
                      const formatted =
                        isNumeric && (col.includes('revenue') || col === 'amount' || col === 'cost')
                          ? formatCurrency(val)
                          : isNumeric
                            ? val.toLocaleString('en-IN')
                            : String(val ?? '');
                      return (
                        <td
                          key={col}
                          className={`py-2.5 px-5 whitespace-nowrap ${
                            isNumeric
                              ? 'font-mono tabular-nums text-slate-900 dark:text-white'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {formatted}
                        </td>
                      );
                    })}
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
