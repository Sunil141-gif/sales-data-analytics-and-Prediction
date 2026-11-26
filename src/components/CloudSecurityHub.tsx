import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send, ShieldCheck } from 'lucide-react';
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

  // Live webhook ingestion form state
  const [account, setAccount] = useState('Larsen & Toubro Digital');
  const [selectedState, setSelectedState] = useState<IndianState>('Maharashtra');
  const [productLine, setProductLine] = useState<SalesTransaction['productLine']>('Cloud Suite');
  const [channel, setChannel] = useState<SalesTransaction['channel']>('Direct Enterprise');
  const [amount, setAmount] = useState(4850000);
  const [ingesting, setIngesting] = useState(false);
  const [ingestNotice, setIngestNotice] = useState<string | null>(null);

  const loadCloudStatus = useCallback(async () => {
    const res = await fetch('/api/cloud/status');
    if (res.ok) {
      const json = (await res.json()) as CloudStatusResponse;
      setStatusData(json);
    }
  }, []);

  useEffect(() => {
    loadCloudStatus();
  }, [loadCloudStatus]);

  const handleSyncConnector = async (id: string) => {
    setSyncingId(id);
    try {
      const res = await fetch(`/api/cloud/sync/${id}`, { method: 'POST' });
      if (res.ok) {
        await loadCloudStatus();
      }
    } finally {
      setSyncingId(null);
    }
  };

  const handleIngestWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setIngesting(true);
    setIngestNotice(null);
    try {
      const res = await fetch('/api/cloud/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account,
          state: selectedState,
          productLine,
          channel,
          amount,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setIngestNotice(
          `Ingested ${json.transaction.id} (${json.transaction.state}, ${formatCurrency(json.transaction.amount, true)}) into SQL warehouse and Power BI stream.`
        );
        await loadCloudStatus();
        onTransactionIngested();
      }
    } finally {
      setIngesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cloud Connectors Grid */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Connected India Cloud Data Pipelines
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Encrypted real-time synchronization across Mumbai, Pune, Chennai, and Hyderabad regions
            </p>
          </div>
          {statusData && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>{statusData.securityPosture.transport}</span>
            </div>
          )}
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {statusData?.connectors.map((conn) => (
            <div
              key={conn.id}
              className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {conn.name}
                  </h3>
                  <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    {conn.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {conn.provider} · {conn.region} · {conn.protocol} · {conn.encryption}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <div className="text-left sm:text-right">
                  <p className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatNumber(conn.recordsSynced)} rows
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {conn.syncCadence}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSyncConnector(conn.id)}
                  disabled={syncingId === conn.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingId === conn.id ? 'animate-spin' : ''}`} />
                  <span>{syncingId === conn.id ? 'Syncing...' : 'Sync Now'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Real-Time Webhook Ingestion & Security Governance */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleIngestWebhook}
          className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Stream Live Indian State Transaction
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Push a verified INR contract through the secure webhook gateway to update KPIs, SQL tables, and forecasts immediately
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="ingest-account" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Enterprise Customer Account
              </label>
              <input
                id="ingest-account"
                type="text"
                required
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="ingest-state" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Indian State
              </label>
              <select
                id="ingest-state"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value as IndianState)}
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ingest-product" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Product Line
              </label>
              <select
                id="ingest-product"
                value={productLine}
                onChange={(e) => setProductLine(e.target.value as SalesTransaction['productLine'])}
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="Cloud Suite">Cloud Suite</option>
                <option value="Enterprise Core">Enterprise Core</option>
                <option value="Analytics Add-on">Analytics Add-on</option>
                <option value="Hardware Edge">Hardware Edge</option>
              </select>
            </div>

            <div>
              <label htmlFor="ingest-channel" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Channel
              </label>
              <select
                id="ingest-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as SalesTransaction['channel'])}
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="Direct Enterprise">Direct Enterprise</option>
                <option value="Partner Network">Partner Network</option>
                <option value="Self-Serve Cloud">Self-Serve Cloud</option>
              </select>
            </div>

            <div>
              <label htmlFor="ingest-amount" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Contract Value (INR)
              </label>
              <input
                id="ingest-amount"
                type="number"
                min={100000}
                max={50000000}
                step={50000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full h-9 px-3 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={ingesting}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{ingesting ? 'Streaming Event...' : 'Ingest Live Transaction'}</span>
          </button>

          {ingestNotice && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {ingestNotice}
            </p>
          )}
        </form>

        {/* Security Controls & RBAC Summary */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Cloud Security & India Data Residency
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Zero-trust data pipeline controls compliant with DPDP Act & state-level RBAC
            </p>
          </div>

          {statusData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Transport Security</p>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                  {statusData.securityPosture.transport}
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Storage Encryption</p>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                  {statusData.securityPosture.storage}
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Row-Level Security</p>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                  {statusData.securityPosture.rowLevelSecurity}
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Credential Hygiene</p>
                <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
                  {statusData.securityPosture.tokenRotation}
                </p>
              </div>
            </div>
          )}

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
              Role-Based Access Matrix
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Zonal Director</span>
                <span className="text-slate-500 dark:text-slate-400">Power BI Reports · State KPIs</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Revenue Analyst</span>
                <span className="text-slate-500 dark:text-slate-400">Python Forecast Lab · Read-Only SQL</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">Data Engineer</span>
                <span className="text-slate-500 dark:text-slate-400">Cloud Connectors · Webhook Gateways</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cloud Sync Audit Log */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Verified Cloud Sync Audit Log
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Recent encrypted ingestion and dataset refresh events
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">Timestamp</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-5 text-right">Security Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {statusData?.auditEvents.map((ev) => (
                <tr key={ev.id} className="h-10 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-5 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {ev.timestamp}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {ev.source}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {ev.action}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 min-w-[260px]">
                    {ev.details}
                  </td>
                  <td className="py-2.5 px-5 text-right font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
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
