import React, { useCallback, useEffect, useState } from 'react';
import { Download, Play } from 'lucide-react';
import { executeSql } from '../services/analyticsClient.ts';
import type { SqlExecuteResponse } from '../types/analytics.ts';
import { formatCurrency } from '../utils/formatters.ts';

const PRESET_QUERIES: Array<{ label: string; sql: string }> = [
  {
    label: 'By State',
    sql: `SELECT state, zone, COUNT(*) AS deal_count, SUM(amount) AS total_revenue, AVG(margin_pct) AS avg_margin_pct
FROM sales_transactions
GROUP BY state, zone
ORDER BY total_revenue DESC`,
  },
  {
    label: 'By Zone',
    sql: `SELECT zone, COUNT(*) AS contracts, SUM(units) AS total_units, SUM(amount) AS revenue, AVG(margin_pct) AS margin_pct
FROM sales_transactions
GROUP BY zone
ORDER BY revenue DESC`,
  },
  {
    label: 'Deals > ₹50L',
    sql: `SELECT id, date, account, state, city, product_line, amount, margin_pct, status
FROM sales_transactions
WHERE amount >= 5000000
ORDER BY amount DESC
LIMIT 12`,
  },
  {
    label: 'By Product',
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
      const json = await executeSql(sqlText);
      setResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'SQL execution failed.');
      setResult(null);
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
      <div>
        <h1 className="text-xl font-semibold text-neutral-900 dark:text-white">
          SQL Query
        </h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Run SELECT queries against the <code className="font-mono">sales_transactions</code> table
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESET_QUERIES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setQuery(preset.sql);
                    executeQuery(preset.sql);
                  }}
                  className="px-2.5 py-1 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => executeQuery(query)}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 whitespace-nowrap disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? 'Running...' : 'Run'}</span>
            </button>
          </div>

          <div className="p-4">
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
              className="w-full p-3.5 font-mono text-xs sm:text-sm leading-relaxed rounded-md bg-neutral-950 text-neutral-100 border border-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500"
            />
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              Press Ctrl/Cmd + Enter to run. Supports SELECT, WHERE, GROUP BY, ORDER BY, SUM, AVG, COUNT, and LIMIT.
            </p>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
            <h2 className="text-xs font-semibold text-neutral-900 dark:text-white font-mono">
              sales_transactions
            </h2>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-[268px] overflow-y-auto">
            {SCHEMA_COLUMNS.map((col) => (
              <div
                key={col.name}
                className="px-4 py-2 flex items-center justify-between text-xs"
              >
                <span className="font-mono text-neutral-800 dark:text-neutral-200">
                  {col.name}
                </span>
                <span className="font-mono text-neutral-500 dark:text-neutral-400">
                  {col.type}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            <span className="font-semibold text-neutral-900 dark:text-white mr-2">Results</span>
            {result && `${result.rowCount} rows · ${result.executionMs} ms`}
          </div>
          {result && result.rows.length > 0 && (
            <button
              type="button"
              onClick={handleExportResults}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
        </div>

        {error && (
          <div className="p-4 text-xs text-rose-700 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/30">
            {error}
          </div>
        )}

        {!error && result && result.rows.length === 0 && (
          <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
            0 matching rows.
          </div>
        )}

        {!error && result && result.rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-mono font-medium text-neutral-500 dark:text-neutral-400">
                  {result.columns.map((col) => (
                    <th key={col} className="py-2.5 px-4 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                {result.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="h-9 hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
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
                          className={`py-2 px-4 whitespace-nowrap ${
                            isNumeric
                              ? 'font-mono tabular-nums text-neutral-900 dark:text-white'
                              : 'text-neutral-700 dark:text-neutral-300'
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
