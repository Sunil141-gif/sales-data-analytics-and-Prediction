import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  DEFAULT_SECURITY_POSTURE,
  INITIAL_AUDIT_EVENTS,
  INITIAL_CONNECTORS,
  INITIAL_TRANSACTIONS,
  buildNewTransaction,
  computeForecastResponse,
  computeOverviewResponse,
  executeSqlQuery,
} from './src/data/indianSalesEngine.ts';
import type {
  CloudAuditEvent,
  CloudConnector,
  ForecastRequest,
  IndianState,
  SalesTransaction,
} from './src/types/analytics.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const salesLedger: SalesTransaction[] = [...INITIAL_TRANSACTIONS];
const cloudConnectors: CloudConnector[] = [...INITIAL_CONNECTORS];
const auditEvents: CloudAuditEvent[] = [...INITIAL_AUDIT_EVENTS];

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/sales/overview', (req, res) => {
    const horizon = Number(req.query.horizon || 6);
    const scenario = String(req.query.scenario || 'baseline') as
      | 'conservative'
      | 'baseline'
      | 'optimistic';

    const payload = computeOverviewResponse(salesLedger, {
      state: String(req.query.state || 'All'),
      zone: String(req.query.zone || 'All'),
      productLine: String(req.query.productLine || 'All'),
      timeframe: String(req.query.timeframe || 'FULL_2026'),
      channel: String(req.query.channel || 'All'),
      segment: String(req.query.segment || 'All'),
      quarter: String(req.query.quarter || 'All'),
      horizon: horizon === 3 || horizon === 12 ? horizon : 6,
      scenario,
    });

    res.json(payload);
  });

  app.post('/api/forecast/run', (req, res) => {
    const body = req.body as Partial<ForecastRequest>;
    const response = computeForecastResponse(salesLedger, body);
    res.json(response);
  });

  app.post('/api/sql/execute', (req, res) => {
    const query = String(req.body?.query || '');
    if (!query.trim()) {
      res.status(400).json({ error: 'SQL query cannot be empty.' });
      return;
    }
    try {
      const result = executeSqlQuery(salesLedger, query);
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to execute SQL query.',
      });
    }
  });

  app.get('/api/cloud/status', (_req, res) => {
    res.json({
      connectors: cloudConnectors,
      auditEvents,
      securityPosture: DEFAULT_SECURITY_POSTURE,
    });
  });

  app.post('/api/cloud/sync/:id', (req, res) => {
    const connector = cloudConnectors.find((c) => c.id === req.params.id);
    if (!connector) {
      res.status(404).json({ error: 'Connector not found.' });
      return;
    }
    const delta = Math.floor(Math.random() * 45) + 14;
    connector.recordsSynced += delta;
    connector.lastSyncedAt = new Date().toISOString();
    connector.status = 'Connected';

    const event: CloudAuditEvent = {
      id: `AUD-${Math.floor(915 + Math.random() * 800)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      source: connector.name,
      action: 'Manual Cloud Sync',
      details: `Synchronized ${delta} incremental state warehouse records over encrypted tunnel.`,
      securityCheck: `${connector.encryption} · Verified`,
    };
    auditEvents.unshift(event);
    if (auditEvents.length > 12) auditEvents.pop();

    res.json({ connector, event });
  });

  app.post('/api/cloud/ingest', (req, res) => {
    const body = req.body as {
      account?: string;
      state?: IndianState;
      city?: string;
      productLine?: SalesTransaction['productLine'];
      channel?: SalesTransaction['channel'];
      segment?: SalesTransaction['segment'];
      amount?: number;
    };

    const { transaction, event } = buildNewTransaction(salesLedger.length, body);
    salesLedger.unshift(transaction);

    const primaryConnector = cloudConnectors[0];
    if (primaryConnector) {
      primaryConnector.recordsSynced += 1;
      primaryConnector.lastSyncedAt = new Date().toISOString();
    }

    auditEvents.unshift(event);
    if (auditEvents.length > 12) auditEvents.pop();

    res.status(201).json({ transaction, event });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian BI India server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
