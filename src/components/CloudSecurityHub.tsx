import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import {
  fetchCloudStatus,
  ingestCloudTransaction,
  syncCloudConnector,
} from '../services/analyticsClient.ts';
import type { CloudStatusResponse, IndianState, SalesTransaction } from '../types/analytics.ts';
import { formatCurrency, formatNumber } from '../utils/formatters.ts';

interface CloudSecurityHubProps {
  onTransactionIngested: () => void;
}

const INDIAN_STATES: IndianState[] = [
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

export const CloudSecurityHub: React.FC<CloudSecurityHubProps> = ({
  onTransactionIngested,
}) => {
  const [statusData, setStatusData] = useState<CloudStatusResponse | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const [account, setAccount] = useState('Larsen & Toubro Digital');
  const [selectedState, setSelectedState] = useState<IndianState>('Maharashtra');
  const [productLine, setProductLine] = useState<SalesTransaction['productLine']>('Cloud Suite');
  const [channel, setChannel] = useState<SalesTransaction['channel']>('Direct Enterprise');
  const [amount, setAmount] = useState(4850000);
  const [ingesting, setIngesting] = useState(false);
  const [ingestNotice, setIngestNotice] = useState<string | null>(null);

  const loadCloudStatus = useCallback(async () => {
    const json = await fetchCloudStatus();
    setStatusData(json);
  }, []);

  useEffect(() => {
    loadCloudStatus();
  }, [loadCloudStatus]);

  const handleSyncConnector = async (id: string) => {
    setSyncingId(id);
    try {
      await syncCloudConnector(id);
      await loadCloudStatus();
    } finally {
      setSyncingId(null);
    }
  };

  const handleIngestWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setIngesting(true);
    setIngestNotice(null);
    try {
      const json = await ingestCloudTransaction({
        account,
        state: selectedState,
        productLine,
        channel,
        amount,
      });
      setIngestNotice(
        `Added ${json.transaction.id} (${json.transaction.state}, ${formatCurrency(json.transaction.amount, true)}) to the live ledger.`
      );
      await loadCloudStatus();
      onTransactionIngested();
    } finally {
      setIngesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900 dark:text-white">
          Cloud Sync & Security
        </h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Manage cloud data connections, stream new transactions, and view audit logs
        </p>
      </div>

      {/* Connectors */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Data Connections
          </h2>
        </div>

        <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {statusData?.connectors.map((conn) => (
            <div
              key={conn.id}
              className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-medium text-neutral-900 dark:text-white">
                  {conn.name} <span className="text-xs font-normal text-emerald-700 dark:text-emerald-400">· {conn.status}</span>
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {conn.region} · {conn.protocol} · {conn.encryption}
                </p>
              </div>

              <div className="flex items-center gap-5">
                <div className="text-left sm:text-right text-xs">
                  <p className="font-mono tabular-nums font-medium text-neutral-900 dark:text-white">
                    {formatNumber(conn.recordsSynced)} rows
                  </p>
                  <p className="text-neutral-500 dark:text-neutral-400">{conn.syncCadence}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSyncConnector(conn.id)}
                  disabled={syncingId === conn.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingId === conn.id ? 'animate-spin' : ''}`} />
                  <span>{syncingId === conn.id ? 'Syncing...' : 'Sync'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add Transaction & Security Settings */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleIngestWebhook}
          className="lg:col-span-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5 space-y-4"
        >
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
              Add Live Transaction
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Stream a new deal directly into the dashboard, SQL table, and reports
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="ingest-account" className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                Account Name
              </label>
              <input
                id="ingest-account"
                type="text"
                required
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full h-8 px-2.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="ingest-state" className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                State
              </label>
              <select
                id="ingest-state"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value as IndianState)}
                className="w-full h-8 px-2 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ingest-product" className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                Product
              </label>
              <select
                id="ingest-product"
                value={productLine}
                onChange={(e) => setProductLine(e.target.value as SalesTransaction['productLine'])}
                className="w-full h-8 px-2 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white"
              >
                <option value="Cloud Suite">Cloud Suite</option>
                <option value="Enterprise Core">Enterprise Core</option>
                <option value="Analytics Add-on">Analytics Add-on</option>
                <option value="Hardware Edge">Hardware Edge</option>
              </select>
            </div>

            <div>
              <label htmlFor="ingest-channel" className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                Channel
              </label>
              <select
                id="ingest-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as SalesTransaction['channel'])}
                className="w-full h-8 px-2 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white"
              >
                <option value="Direct Enterprise">Direct Enterprise</option>
                <option value="Partner Network">Partner Network</option>
                <option value="Self-Serve Cloud">Self-Serve Cloud</option>
              </select>
            </div>

            <div>
              <label htmlFor="ingest-amount" className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                Amount (INR)
              </label>
              <input
                id="ingest-amount"
                type="number"
                min={100000}
                max={50000000}
                step={50000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full h-8 px-2.5 text-xs font-mono tabular-nums rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={ingesting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{ingesting ? 'Saving...' : 'Add Transaction'}</span>
          </button>

          {ingestNotice && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{ingestNotice}</p>
          )}
        </form>

        <div className="lg:col-span-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Security & Access
          </h2>

          {statusData && (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-neutral-500 dark:text-neutral-400">Transport</span>
                <span className="font-medium text-neutral-900 dark:text-white text-right">
                  {statusData.securityPosture.transport}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-neutral-500 dark:text-neutral-400">Storage</span>
                <span className="font-medium text-neutral-900 dark:text-white text-right">
                  {statusData.securityPosture.storage}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-neutral-500 dark:text-neutral-400">Row-Level Security</span>
                <span className="font-medium text-neutral-900 dark:text-white text-right">
                  {statusData.securityPosture.rowLevelSecurity}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-neutral-500 dark:text-neutral-400">Credentials</span>
                <span className="font-medium text-neutral-900 dark:text-white text-right">
                  {statusData.securityPosture.tokenRotation}
                </span>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs space-y-1.5">
            <p className="font-medium text-neutral-900 dark:text-white">Roles</p>
            <p className="text-neutral-500 dark:text-neutral-400">
              Zonal Director (Reports) · Revenue Analyst (Forecast & SQL) · Data Engineer (Connectors)
            </p>
          </div>
        </div>
      </section>

      {/* Audit Log */}
      <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Sync History
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <th className="py-2.5 px-5">Timestamp</th>
                <th className="py-2.5 px-4">Source</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Details</th>
                <th className="py-2.5 px-5 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
              {statusData?.auditEvents.map((ev) => (
                <tr key={ev.id} className="h-9 hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                  <td className="py-2 px-5 font-mono tabular-nums text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                    {ev.timestamp}
                  </td>
                  <td className="py-2 px-4 font-medium text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                    {ev.source}
                  </td>
                  <td className="py-2 px-4 text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                    {ev.action}
                  </td>
                  <td className="py-2 px-4 text-neutral-600 dark:text-neutral-400 min-w-[240px]">
                    {ev.details}
                  </td>
                  <td className="py-2 px-5 text-right text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    {ev.securityCheck}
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
