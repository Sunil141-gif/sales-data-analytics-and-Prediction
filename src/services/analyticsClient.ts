import {
  DEFAULT_SECURITY_POSTURE,
  INITIAL_AUDIT_EVENTS,
  INITIAL_CONNECTORS,
  INITIAL_TRANSACTIONS,
  buildNewTransaction,
  computeForecastResponse,
  computeOverviewResponse,
  executeSqlQuery,
} from '../data/indianSalesEngine.ts';
import type {
  CloudAuditEvent,
  CloudConnector,
  CloudStatusResponse,
  ForecastRequest,
  ForecastResponse,
  IndianState,
  OverviewResponse,
  SalesTransaction,
  SqlExecuteResponse,
} from '../types/analytics.ts';

const STORAGE_KEYS = {
  ledger: 'meridian_india_ledger_v1',
  connectors: 'meridian_india_connectors_v1',
  audit: 'meridian_india_audit_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function getLocalLedger(): SalesTransaction[] {
  return readStorage<SalesTransaction[]>(STORAGE_KEYS.ledger, INITIAL_TRANSACTIONS);
}

function getLocalConnectors(): CloudConnector[] {
  return readStorage<CloudConnector[]>(STORAGE_KEYS.connectors, INITIAL_CONNECTORS);
}

function getLocalAuditEvents(): CloudAuditEvent[] {
  return readStorage<CloudAuditEvent[]>(STORAGE_KEYS.audit, INITIAL_AUDIT_EVENTS);
}

async function tryApiJson<T>(url: string, init?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; errorMessage?: string; isHttpError?: boolean }> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false };
    }
    const json = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        isHttpError: true,
        errorMessage: typeof json?.error === 'string' ? json.error : 'Request failed.',
      };
    }
    return { ok: true, data: json as T };
  } catch {
    return { ok: false };
  }
}

export async function fetchOverview(params: {
  state?: string;
  zone?: string;
  productLine?: string;
  timeframe?: string;
  channel?: string;
  segment?: string;
  quarter?: string;
  horizon?: number;
  scenario?: 'conservative' | 'baseline' | 'optimistic';
}): Promise<OverviewResponse> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined) qs.set(k, String(v));
  });

  const apiRes = await tryApiJson<OverviewResponse>(`/api/sales/overview?${qs.toString()}`);
  if (apiRes.ok) {
    return apiRes.data;
  }

  return computeOverviewResponse(getLocalLedger(), params);
}

export async function runForecastModel(req: Partial<ForecastRequest>): Promise<ForecastResponse> {
  const apiRes = await tryApiJson<ForecastResponse>('/api/forecast/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  if (apiRes.ok) {
    return apiRes.data;
  }

  return computeForecastResponse(getLocalLedger(), req);
}

export async function executeSql(query: string): Promise<SqlExecuteResponse> {
  const apiRes = await tryApiJson<SqlExecuteResponse>('/api/sql/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });

  if (apiRes.ok) {
    return apiRes.data;
  }

  if (apiRes.isHttpError && apiRes.errorMessage) {
    throw new Error(apiRes.errorMessage);
  }

  return executeSqlQuery(getLocalLedger(), query);
}

export async function fetchCloudStatus(): Promise<CloudStatusResponse> {
  const apiRes = await tryApiJson<CloudStatusResponse>('/api/cloud/status');
  if (apiRes.ok) {
    return apiRes.data;
  }

  return {
    connectors: getLocalConnectors(),
    auditEvents: getLocalAuditEvents(),
    securityPosture: DEFAULT_SECURITY_POSTURE,
  };
}

export async function syncCloudConnector(
  id: string
): Promise<{ connector: CloudConnector; event: CloudAuditEvent }> {
  const apiRes = await tryApiJson<{ connector: CloudConnector; event: CloudAuditEvent }>(
    `/api/cloud/sync/${id}`,
    { method: 'POST' }
  );
  if (apiRes.ok) {
    return apiRes.data;
  }

  const connectors = [...getLocalConnectors()];
  const idx = connectors.findIndex((c) => c.id === id);
  if (idx === -1) {
    throw new Error('Connector not found.');
  }

  const delta = Math.floor(Math.random() * 45) + 14;
  const updated: CloudConnector = {
    ...connectors[idx],
    recordsSynced: connectors[idx].recordsSynced + delta,
    lastSyncedAt: new Date().toISOString(),
    status: 'Connected',
  };
  connectors[idx] = updated;
  writeStorage(STORAGE_KEYS.connectors, connectors);

  const event: CloudAuditEvent = {
    id: `AUD-${Math.floor(915 + Math.random() * 800)}`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
    source: updated.name,
    action: 'Manual Cloud Sync',
    details: `Synchronized ${delta} incremental state warehouse records over encrypted tunnel.`,
    securityCheck: `${updated.encryption} · Verified`,
  };
  const events = [event, ...getLocalAuditEvents()].slice(0, 12);
  writeStorage(STORAGE_KEYS.audit, events);

  return { connector: updated, event };
}

export async function ingestCloudTransaction(body: {
  account: string;
  state: IndianState;
  city?: string;
  productLine: SalesTransaction['productLine'];
  channel: SalesTransaction['channel'];
  amount: number;
}): Promise<{ transaction: SalesTransaction; event: CloudAuditEvent }> {
  const apiRes = await tryApiJson<{ transaction: SalesTransaction; event: CloudAuditEvent }>(
    '/api/cloud/ingest',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );
  if (apiRes.ok) {
    return apiRes.data;
  }

  const ledger = [...getLocalLedger()];
  const { transaction, event } = buildNewTransaction(ledger.length, body);
  const updatedLedger = [transaction, ...ledger];
  writeStorage(STORAGE_KEYS.ledger, updatedLedger);

  const connectors = [...getLocalConnectors()];
  if (connectors.length > 0) {
    connectors[0] = {
      ...connectors[0],
      recordsSynced: connectors[0].recordsSynced + 1,
      lastSyncedAt: new Date().toISOString(),
    };
    writeStorage(STORAGE_KEYS.connectors, connectors);
  }

  const events = [event, ...getLocalAuditEvents()].slice(0, 12);
  writeStorage(STORAGE_KEYS.audit, events);

  return { transaction, event };
}
