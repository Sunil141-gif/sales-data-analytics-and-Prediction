import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import type {
  BreakdownItem,
  CloudAuditEvent,
  CloudConnector,
  CohortCell,
  ForecastRequest,
  ForecastResponse,
  IndianState,
  MonthlyMetricPoint,
  OverviewResponse,
  SalesTransaction,
  SqlExecuteResponse,
  WaterfallStep,
} from './src/types/analytics.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const STATE_ZONE_MAP: Record<IndianState, { zone: SalesTransaction['zone']; defaultCity: string }> = {
  Maharashtra: { zone: 'West', defaultCity: 'Mumbai' },
  Karnataka: { zone: 'South', defaultCity: 'Bengaluru' },
  'Tamil Nadu': { zone: 'South', defaultCity: 'Chennai' },
  'Delhi NCR': { zone: 'North', defaultCity: 'Gurugram' },
  Gujarat: { zone: 'West', defaultCity: 'Ahmedabad' },
  Telangana: { zone: 'South', defaultCity: 'Hyderabad' },
  'West Bengal': { zone: 'East', defaultCity: 'Kolkata' },
  'Uttar Pradesh': { zone: 'North', defaultCity: 'Noida' },
  Rajasthan: { zone: 'North', defaultCity: 'Jaipur' },
  Kerala: { zone: 'South', defaultCity: 'Kochi' },
};

// Seeded 2026 Indian States enterprise sales ledger (Jan 2026 – Nov 2026, INR)
const initialTransactions: SalesTransaction[] = [
  { id: 'IN-2601', date: '2026-01-12', quarter: '2026-Q1', month: '2026-01', account: 'Tata Fleet Systems', state: 'Maharashtra', zone: 'West', city: 'Mumbai', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 6450000, cost: 1677000, marginPct: 74.0, units: 46, status: 'Settled' },
  { id: 'IN-2602', date: '2026-01-24', quarter: '2026-Q1', month: '2026-01', account: 'Flipkart Supply Grid', state: 'Karnataka', zone: 'South', city: 'Bengaluru', productLine: 'Enterprise Core', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 5820000, cost: 1629600, marginPct: 72.0, units: 38, status: 'Settled' },
  { id: 'IN-2603', date: '2026-02-07', quarter: '2026-Q1', month: '2026-02', account: 'TVS Mobility Group', state: 'Tamil Nadu', zone: 'South', city: 'Chennai', productLine: 'Hardware Edge', channel: 'Partner Network', segment: 'Enterprise', amount: 4280000, cost: 1840400, marginPct: 57.0, units: 82, status: 'Settled' },
  { id: 'IN-2604', date: '2026-02-19', quarter: '2026-Q1', month: '2026-02', account: 'Adani Port Logistics', state: 'Gujarat', zone: 'West', city: 'Ahmedabad', productLine: 'Enterprise Core', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 5150000, cost: 1493500, marginPct: 71.0, units: 34, status: 'Settled' },
  { id: 'IN-2605', date: '2026-03-05', quarter: '2026-Q1', month: '2026-03', account: 'Delhivery Freight AI', state: 'Delhi NCR', zone: 'North', city: 'Gurugram', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 6120000, cost: 1591200, marginPct: 74.0, units: 44, status: 'Settled' },
  { id: 'IN-2606', date: '2026-03-18', quarter: '2026-Q1', month: '2026-03', account: 'ITC Infotech Supply', state: 'West Bengal', zone: 'East', city: 'Kolkata', productLine: 'Analytics Add-on', channel: 'Partner Network', segment: 'Mid-Market', amount: 2640000, cost: 501600, marginPct: 81.0, units: 22, status: 'Settled' },
  { id: 'IN-2607', date: '2026-03-28', quarter: '2026-Q1', month: '2026-03', account: 'Dr. Reddy Labs', state: 'Telangana', zone: 'South', city: 'Hyderabad', productLine: 'Analytics Add-on', channel: 'Self-Serve Cloud', segment: 'Mid-Market', amount: 3180000, cost: 572400, marginPct: 82.0, units: 26, status: 'Settled' },
  { id: 'IN-2608', date: '2026-04-09', quarter: '2026-Q2', month: '2026-04', account: 'Bajaj FinServ Analytics', state: 'Maharashtra', zone: 'West', city: 'Pune', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 6940000, cost: 1665600, marginPct: 76.0, units: 52, status: 'Settled' },
  { id: 'IN-2609', date: '2026-04-21', quarter: '2026-Q2', month: '2026-04', account: 'Jaipur Metro Transit', state: 'Rajasthan', zone: 'North', city: 'Jaipur', productLine: 'Hardware Edge', channel: 'Partner Network', segment: 'Mid-Market', amount: 2450000, cost: 1029000, marginPct: 58.0, units: 54, status: 'Settled' },
  { id: 'IN-2610', date: '2026-05-06', quarter: '2026-Q2', month: '2026-05', account: 'Razorpay Merchant Hub', state: 'Karnataka', zone: 'South', city: 'Bengaluru', productLine: 'Analytics Add-on', channel: 'Self-Serve Cloud', segment: 'Mid-Market', amount: 4120000, cost: 700400, marginPct: 83.0, units: 33, status: 'Settled' },
  { id: 'IN-2611', date: '2026-05-19', quarter: '2026-Q2', month: '2026-05', account: 'Airtel Payments Core', state: 'Delhi NCR', zone: 'North', city: 'Gurugram', productLine: 'Enterprise Core', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 5780000, cost: 1618400, marginPct: 72.0, units: 41, status: 'Settled' },
  { id: 'IN-2612', date: '2026-06-04', quarter: '2026-Q2', month: '2026-06', account: 'Cochin Shipyard Digital', state: 'Kerala', zone: 'South', city: 'Kochi', productLine: 'Hardware Edge', channel: 'Partner Network', segment: 'Mid-Market', amount: 2190000, cost: 919800, marginPct: 58.0, units: 45, status: 'Settled' },
  { id: 'IN-2613', date: '2026-06-16', quarter: '2026-Q2', month: '2026-06', account: 'Torrent Power Grid', state: 'Gujarat', zone: 'West', city: 'Surat', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 4920000, cost: 1230000, marginPct: 75.0, units: 36, status: 'Settled' },
  { id: 'IN-2614', date: '2026-06-27', quarter: '2026-Q2', month: '2026-06', account: 'UP Expressways Authority', state: 'Uttar Pradesh', zone: 'North', city: 'Lucknow', productLine: 'Enterprise Core', channel: 'Partner Network', segment: 'Mid-Market', amount: 2860000, cost: 886600, marginPct: 69.0, units: 29, status: 'Settled' },
  { id: 'IN-2615', date: '2026-07-10', quarter: '2026-Q3', month: '2026-07', account: 'Zoho Enterprise Labs', state: 'Tamil Nadu', zone: 'South', city: 'Chennai', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 5340000, cost: 1281600, marginPct: 76.0, units: 42, status: 'Settled' },
  { id: 'IN-2616', date: '2026-07-23', quarter: '2026-Q3', month: '2026-07', account: 'Bandhan Financial Core', state: 'West Bengal', zone: 'East', city: 'Kolkata', productLine: 'Enterprise Core', channel: 'Partner Network', segment: 'Mid-Market', amount: 2980000, cost: 894000, marginPct: 70.0, units: 25, status: 'Settled' },
  { id: 'IN-2617', date: '2026-08-06', quarter: '2026-Q3', month: '2026-08', account: 'Reliance Retail Tech', state: 'Maharashtra', zone: 'West', city: 'Mumbai', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 8450000, cost: 2028000, marginPct: 76.0, units: 64, status: 'Settled' },
  { id: 'IN-2618', date: '2026-08-20', quarter: '2026-Q3', month: '2026-08', account: 'Apollo Health Network', state: 'Telangana', zone: 'South', city: 'Hyderabad', productLine: 'Enterprise Core', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 4680000, cost: 1263600, marginPct: 73.0, units: 37, status: 'Settled' },
  { id: 'IN-2619', date: '2026-09-08', quarter: '2026-Q3', month: '2026-09', account: 'Infosys Cloud Ops', state: 'Karnataka', zone: 'South', city: 'Bengaluru', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 7620000, cost: 1828800, marginPct: 76.0, units: 58, status: 'Settled' },
  { id: 'IN-2620', date: '2026-09-21', quarter: '2026-Q3', month: '2026-09', account: 'Udaipur Cement Works', state: 'Rajasthan', zone: 'North', city: 'Udaipur', productLine: 'Analytics Add-on', channel: 'Self-Serve Cloud', segment: 'SMB', amount: 1840000, cost: 349600, marginPct: 81.0, units: 18, status: 'Settled' },
  { id: 'IN-2621', date: '2026-10-07', quarter: '2026-Q4', month: '2026-10', account: 'HCL Infra Systems', state: 'Uttar Pradesh', zone: 'North', city: 'Noida', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 5240000, cost: 1310000, marginPct: 75.0, units: 40, status: 'Settled' },
  { id: 'IN-2622', date: '2026-10-18', quarter: '2026-Q4', month: '2026-10', account: 'Zydus Lifesciences', state: 'Gujarat', zone: 'West', city: 'Ahmedabad', productLine: 'Analytics Add-on', channel: 'Self-Serve Cloud', segment: 'Mid-Market', amount: 3490000, cost: 628200, marginPct: 82.0, units: 28, status: 'Settled' },
  { id: 'IN-2623', date: '2026-10-29', quarter: '2026-Q4', month: '2026-10', account: 'Ashok Leyland Telematics', state: 'Tamil Nadu', zone: 'South', city: 'Chennai', productLine: 'Hardware Edge', channel: 'Partner Network', segment: 'Enterprise', amount: 4150000, cost: 1743000, marginPct: 58.0, units: 76, status: 'Settled' },
  { id: 'IN-2624', date: '2026-11-08', quarter: '2026-Q4', month: '2026-11', account: 'Mahindra Logistics Grid', state: 'Maharashtra', zone: 'West', city: 'Mumbai', productLine: 'Enterprise Core', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 7380000, cost: 1918800, marginPct: 74.0, units: 55, status: 'Invoiced' },
  { id: 'IN-2625', date: '2026-11-16', quarter: '2026-Q4', month: '2026-11', account: 'Federal Bank Core', state: 'Kerala', zone: 'South', city: 'Kochi', productLine: 'Analytics Add-on', channel: 'Self-Serve Cloud', segment: 'Mid-Market', amount: 2670000, cost: 480600, marginPct: 82.0, units: 24, status: 'Invoiced' },
  { id: 'IN-2626', date: '2026-11-24', quarter: '2026-Q4', month: '2026-11', account: 'Paytm Commerce AI', state: 'Delhi NCR', zone: 'North', city: 'Noida', productLine: 'Cloud Suite', channel: 'Direct Enterprise', segment: 'Enterprise', amount: 6490000, cost: 1557600, marginPct: 76.0, units: 49, status: 'Review' },
];

const salesLedger: SalesTransaction[] = [...initialTransactions];

const cloudConnectors: CloudConnector[] = [
  {
    id: 'snowflake',
    name: 'Snowflake India Data Cloud',
    provider: 'Snowflake Enterprise',
    region: 'ap-south-1 (Mumbai)',
    protocol: 'OAuth 2.0 + TLS 1.3',
    encryption: 'AES-256-GCM',
    syncCadence: 'Every 5 minutes',
    recordsSynced: 542180,
    lastSyncedAt: '2026-11-26T06:44:00Z',
    status: 'Connected',
  },
  {
    id: 'powerbi',
    name: 'Power BI India DirectQuery',
    provider: 'Microsoft Fabric',
    region: 'centralindia (Pune)',
    protocol: 'Service Principal JWT',
    encryption: 'Customer-Managed Key',
    syncCadence: 'Real-time incremental',
    recordsSynced: 164920,
    lastSyncedAt: '2026-11-26T06:46:12Z',
    status: 'Connected',
  },
  {
    id: 'azure-sql',
    name: 'Azure SQL State Warehouse',
    provider: 'Microsoft Azure',
    region: 'southindia (Chennai)',
    protocol: 'Private Link + TDS/TLS',
    encryption: 'Always Encrypted',
    syncCadence: 'CDC Stream (15s)',
    recordsSynced: 928410,
    lastSyncedAt: '2026-11-26T06:48:01Z',
    status: 'Connected',
  },
  {
    id: 's3-parquet',
    name: 'AWS S3 India Feature Lake',
    provider: 'Amazon Web Services',
    region: 'ap-south-2 (Hyderabad)',
    protocol: 'IAM Role STS',
    encryption: 'SSE-KMS',
    syncCadence: 'Hourly batch',
    recordsSynced: 384600,
    lastSyncedAt: '2026-11-26T06:00:00Z',
    status: 'Connected',
  },
];

const auditEvents: CloudAuditEvent[] = [
  {
    id: 'AUD-914',
    timestamp: '2026-11-26 06:48:01 UTC',
    source: 'Azure SQL State Warehouse',
    action: 'CDC Batch Verified',
    details: 'Committed 186 state-level GST sales ledger rows across Maharashtra, Karnataka, and Delhi NCR.',
    securityCheck: 'TLS 1.3 · DPDP Compliant',
  },
  {
    id: 'AUD-913',
    timestamp: '2026-11-26 06:46:12 UTC',
    source: 'Power BI India DirectQuery',
    action: 'Incremental Dataset Refresh',
    details: 'Updated Q4 state-wise executive partitions in Central India capacity.',
    securityCheck: 'RBAC Policy Enforced',
  },
  {
    id: 'AUD-912',
    timestamp: '2026-11-26 06:20:40 UTC',
    source: 'Python Forecast Worker',
    action: 'Model Weights Checksum',
    details: 'Published Prophet + XGBoost Indian festive & Q4 enterprise seasonality weights.',
    securityCheck: 'SHA-256 Signed Artifact',
  },
];

const MONTHS_2026 = [
  { key: '2026-01', label: 'Jan 26' },
  { key: '2026-02', label: 'Feb 26' },
  { key: '2026-03', label: 'Mar 26' },
  { key: '2026-04', label: 'Apr 26' },
  { key: '2026-05', label: 'May 26' },
  { key: '2026-06', label: 'Jun 26' },
  { key: '2026-07', label: 'Jul 26' },
  { key: '2026-08', label: 'Aug 26' },
  { key: '2026-09', label: 'Sep 26' },
  { key: '2026-10', label: 'Oct 26' },
  { key: '2026-11', label: 'Nov 26' },
];

const FUTURE_MONTHS = [
  { key: '2026-12', label: 'Dec 26', seasonalFactor: 1.15 },
  { key: '2027-01', label: 'Jan 27', seasonalFactor: 0.96 },
  { key: '2027-02', label: 'Feb 27', seasonalFactor: 0.99 },
  { key: '2027-03', label: 'Mar 27', seasonalFactor: 1.18 }, // Indian FY year-end surge
  { key: '2027-04', label: 'Apr 27', seasonalFactor: 0.95 },
  { key: '2027-05', label: 'May 27', seasonalFactor: 1.03 },
  { key: '2027-06', label: 'Jun 27', seasonalFactor: 1.09 },
  { key: '2027-07', label: 'Jul 27', seasonalFactor: 1.02 },
  { key: '2027-08', label: 'Aug 27', seasonalFactor: 1.05 },
  { key: '2027-09', label: 'Sep 27', seasonalFactor: 1.11 },
  { key: '2027-10', label: 'Oct 27', seasonalFactor: 1.16 }, // Festive quarter demand
  { key: '2027-11', label: 'Nov 27', seasonalFactor: 1.20 },
];

const ALL_STATES: IndianState[] = [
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

function filterLedger(params: {
  state?: string;
  zone?: string;
  productLine?: string;
  channel?: string;
  segment?: string;
  quarter?: string;
}): SalesTransaction[] {
  return salesLedger.filter((tx) => {
    if (params.state && params.state !== 'All' && tx.state !== params.state) return false;
    if (params.zone && params.zone !== 'All' && tx.zone !== params.zone) return false;
    if (params.productLine && params.productLine !== 'All' && tx.productLine !== params.productLine) return false;
    if (params.channel && params.channel !== 'All' && tx.channel !== params.channel) return false;
    if (params.segment && params.segment !== 'All' && tx.segment !== params.segment) return false;
    if (params.quarter && params.quarter !== 'All' && tx.quarter !== params.quarter) return false;
    return true;
  });
}

function buildBreakdown(
  rows: SalesTransaction[],
  key: 'state' | 'zone' | 'productLine' | 'channel',
  allCategories: string[]
): BreakdownItem[] {
  const totalRev = rows.reduce((sum, r) => sum + r.amount, 0) || 1;
  const growthBase: Record<string, number> = {
    Maharashtra: 19.4,
    Karnataka: 22.8,
    'Tamil Nadu': 15.2,
    'Delhi NCR': 18.1,
    Gujarat: 16.5,
    Telangana: 21.0,
    'West Bengal': 12.4,
    'Uttar Pradesh': 17.6,
    Rajasthan: 13.8,
    Kerala: 14.5,
    West: 18.6,
    South: 20.1,
    North: 17.2,
    East: 12.4,
    'Cloud Suite': 23.4,
    'Enterprise Core': 14.2,
    'Analytics Add-on': 29.1,
    'Hardware Edge': 8.4,
    'Direct Enterprise': 19.5,
    'Partner Network': 12.8,
    'Self-Serve Cloud': 26.2,
  };

  return allCategories
    .map((name) => {
      const subset = rows.filter((r) => r[key] === name);
      const revenue = subset.reduce((s, r) => s + r.amount, 0);
      const cost = subset.reduce((s, r) => s + r.cost, 0);
      const marginPct = revenue > 0 ? Number((((revenue - cost) / revenue) * 100).toFixed(1)) : 0;
      const sublabel = key === 'state' ? `${STATE_ZONE_MAP[name as IndianState]?.zone ?? ''} Zone` : undefined;
      return {
        name,
        sublabel,
        revenue,
        marginPct,
        deals: subset.length,
        growthPct: growthBase[name] ?? 12.0,
        sharePct: Number(((revenue / totalRev) * 100).toFixed(1)),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

function buildForecastSeries(
  filtered: SalesTransaction[],
  options: {
    horizonMonths: number;
    model: 'prophet' | 'xgboost' | 'sarimax';
    seasonalityWeight: number;
    promoLiftPct: number;
    confidencePct: 80 | 90 | 95;
    scenario: 'conservative' | 'baseline' | 'optimistic';
    timeframe?: string;
  }
): MonthlyMetricPoint[] {
  const monthlyTotals = MONTHS_2026.map((m) => {
    const rev = filtered
      .filter((tx) => tx.month === m.key)
      .reduce((sum, tx) => sum + tx.amount, 0);
    return { ...m, actual: rev };
  });

  const nonZero = monthlyTotals.map((m, idx) => ({ idx, val: m.actual })).filter((d) => d.val > 0);
  const avgVal = nonZero.length > 0 ? nonZero.reduce((s, d) => s + d.val, 0) / nonZero.length : 3500000;
  const slope =
    nonZero.length >= 2
      ? (nonZero[nonZero.length - 1].val - nonZero[0].val) / Math.max(1, nonZero[nonZero.length - 1].idx - nonZero[0].idx)
      : avgVal * 0.035;

  const modelBias = options.model === 'xgboost' ? 1.03 : options.model === 'sarimax' ? 0.98 : 1.0;
  const scenarioFactor =
    options.scenario === 'optimistic' ? 1.09 : options.scenario === 'conservative' ? 0.92 : 1.0;
  const zScore = options.confidencePct === 95 ? 1.96 : options.confidencePct === 90 ? 1.645 : 1.28;

  const histPoints: MonthlyMetricPoint[] = monthlyTotals.map((m, idx) => {
    const fitted = Math.max(0, Math.round((avgVal * 0.74 + slope * idx * 0.85) * modelBias));
    const band = Math.round(fitted * 0.05 * zScore);
    return {
      month: m.key,
      label: m.label,
      actual: m.actual,
      predicted: fitted,
      lowerBound: Math.max(0, fitted - band),
      upperBound: fitted + band,
      target: Math.round(fitted * 1.02),
      isForecast: false,
    };
  });

  const lastActual = monthlyTotals[monthlyTotals.length - 1].actual || avgVal;
  const anchorBase = Math.max(avgVal * 1.06, lastActual * 0.96);

  const forecastPoints: MonthlyMetricPoint[] = FUTURE_MONTHS.slice(0, options.horizonMonths).map((fm, idx) => {
    const step = idx + 1;
    const seasonalAdj = 1 + (fm.seasonalFactor - 1) * options.seasonalityWeight;
    const promoAdj = 1 + (options.promoLiftPct / 100) * (step <= 3 ? 1 : 0.65);
    const trendVal = anchorBase + Math.max(0, slope) * step * 0.72;
    const predicted = Math.max(0, Math.round(trendVal * seasonalAdj * promoAdj * modelBias * scenarioFactor));
    const uncertaintyPct = 0.045 + step * 0.014;
    const spread = Math.round(predicted * uncertaintyPct * (zScore / 1.96));
    return {
      month: fm.key,
      label: fm.label,
      actual: null,
      predicted,
      lowerBound: Math.max(0, predicted - spread),
      upperBound: predicted + spread,
      target: Math.round(predicted * 0.98),
      isForecast: true,
    };
  });

  const slicedHist = options.timeframe === '6M' ? histPoints.slice(-6) : histPoints;
  return [...slicedHist, ...forecastPoints];
}

function generatePythonCode(req: ForecastRequest): string {
  const stateClause = req.state === 'All' ? '' : `\ndf = df[df["state"] == "${req.state}"]`;
  const productClause =
    req.productLine === 'All' ? '' : `\ndf = df[df["product_line"] == "${req.productLine}"]`;

  if (req.model === 'prophet') {
    return `import pandas as pd
from prophet import Prophet

# 1. Load Indian states sales ledger from cloud SQL warehouse
df = pd.read_sql("SELECT date AS ds, amount AS y, state, zone, product_line FROM sales_transactions", cloud_conn)${stateClause}${productClause}
monthly = df.set_index("ds").resample("MS")["y"].sum().reset_index()

# 2. Configure Prophet with Indian festive & March FY-end seasonality
model = Prophet(
    seasonality_mode="multiplicative",
    seasonality_prior_scale=${(req.seasonalityWeight * 10).toFixed(1)},
    interval_width=${(req.confidencePct / 100).toFixed(2)},
)
model.add_regressor("promo_lift_pct")
monthly["promo_lift_pct"] = ${(req.promoLiftPct / 100).toFixed(3)}
model.fit(monthly)

# 3. Generate ${req.horizonMonths}-month INR revenue forecast
future = model.make_future_dataframe(periods=${req.horizonMonths}, freq="MS")
future["promo_lift_pct"] = ${(req.promoLiftPct / 100).toFixed(3)}
forecast = model.predict(future)

print(forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]].tail(${req.horizonMonths}))`;
  }

  if (req.model === 'xgboost') {
    return `import pandas as pd
import xgboost as xgb

# 1. Extract state-level engineered features from SQL warehouse
df = pd.read_sql("SELECT * FROM vw_india_state_sales_features", cloud_conn)${stateClause}${productClause}
features = ["lag_1m", "lag_3m", "fy_march_index", "festive_index", "promo_lift_pct"]
X, y = df[features], df["amount_inr"]

# 2. Train gradient-boosted regressor (${req.confidencePct}% quantile intervals)
model = xgb.XGBRegressor(
    n_estimators=420,
    learning_rate=0.045,
    max_depth=5,
    subsample=0.88,
    random_state=42,
)
model.fit(X, y)

# 3. Project ${req.horizonMonths}-month horizon with promo lift (+${req.promoLiftPct}%)
future_df["promo_lift_pct"] = ${(req.promoLiftPct / 100).toFixed(3)}
future_df["festive_index"] *= ${req.seasonalityWeight.toFixed(2)}
predictions = model.predict(future_df[features])`;
  }

  return `import pandas as pd
from statsmodels.tsa.statespace.sarimax import SARIMAX

# 1. Query monthly Indian state revenue series
df = pd.read_sql("SELECT month, SUM(amount) AS revenue_inr FROM sales_transactions GROUP BY month", cloud_conn)${stateClause}${productClause}
series = df.set_index("month")["revenue_inr"].asfreq("MS")

# 2. Fit SARIMAX(1,1,1)x(1,1,0,12) with exogenous promo lift
exog = pd.DataFrame({"promo_lift": [${(req.promoLiftPct / 100).toFixed(3)}] * len(series)}, index=series.index)
model = SARIMAX(series, order=(1, 1, 1), seasonal_order=(1, 1, 0, 12), exog=exog)
fit = model.fit(disp=False)

# 3. Forecast ${req.horizonMonths} months ahead at ${req.confidencePct}% CI
forecast_res = fit.get_forecast(steps=${req.horizonMonths}, alpha=${(1 - req.confidencePct / 100).toFixed(2)})
summary = forecast_res.summary_frame()`;
}

// Lightweight SQL execution engine supporting SELECT, WHERE, GROUP BY, ORDER BY, LIMIT
function executeSqlQuery(rawSql: string): SqlExecuteResponse {
  const start = performance.now();
  const cleanSql = rawSql.trim().replace(/;+$/, '').replace(/\s+/g, ' ');
  if (!/^select\s+/i.test(cleanSql)) {
    throw new Error('Only read-only SELECT analytical queries are permitted in the SQL Workbench.');
  }

  const fromMatch = cleanSql.match(/^select\s+(.+?)\s+from\s+([a-zA-Z_][a-zA-Z0-9_]*)(.*)$/i);
  if (!fromMatch) {
    throw new Error('Invalid SQL syntax. Expected: SELECT <columns> FROM sales_transactions ...');
  }

  const selectClause = fromMatch[1].trim();
  const tableName = fromMatch[2].toLowerCase();
  let rest = fromMatch[3].trim();

  if (tableName !== 'sales_transactions') {
    throw new Error(`Unknown table "${fromMatch[2]}". Available table: sales_transactions`);
  }

  let whereClause = '';
  let groupByClause = '';
  let orderByClause = '';
  let limitVal = 100;

  const limitMatch = rest.match(/(?:^|\s+)limit\s+(\d+)$/i);
  if (limitMatch) {
    limitVal = Math.min(200, Math.max(1, Number(limitMatch[1])));
    rest = rest.slice(0, limitMatch.index).trim();
  }

  const orderMatch = rest.match(/(?:^|\s+)order\s+by\s+(.+)$/i);
  if (orderMatch) {
    orderByClause = orderMatch[1].trim();
    rest = rest.slice(0, orderMatch.index).trim();
  }

  const groupMatch = rest.match(/(?:^|\s+)group\s+by\s+(.+)$/i);
  if (groupMatch) {
    groupByClause = groupMatch[1].trim();
    rest = rest.slice(0, groupMatch.index).trim();
  }

  const whereMatch = rest.match(/^where\s+(.+)$/i);
  if (whereMatch) {
    whereClause = whereMatch[1].trim();
  } else if (rest.length > 0) {
    throw new Error(`Unrecognized SQL clause near: "${rest}"`);
  }

  const colMap: Record<string, keyof SalesTransaction> = {
    id: 'id',
    date: 'date',
    quarter: 'quarter',
    month: 'month',
    account: 'account',
    state: 'state',
    zone: 'zone',
    city: 'city',
    product_line: 'productLine',
    productline: 'productLine',
    channel: 'channel',
    segment: 'segment',
    amount: 'amount',
    cost: 'cost',
    margin_pct: 'marginPct',
    marginpct: 'marginPct',
    units: 'units',
    status: 'status',
  };

  const getField = (row: SalesTransaction, col: string): string | number => {
    const mapped = colMap[col.toLowerCase()];
    if (!mapped) {
      throw new Error(`Unknown column "${col}". Check the Schema Reference panel for valid columns.`);
    }
    return row[mapped];
  };

  let workingRows = [...salesLedger];
  if (whereClause) {
    const conditions = whereClause.split(/\s+and\s+/i);
    workingRows = workingRows.filter((row) => {
      return conditions.every((cond) => {
        const m = cond.trim().match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(=|!=|>=|<=|>|<|like)\s*(.+)$/i);
        if (!m) {
          throw new Error(`Unsupported WHERE condition: "${cond}"`);
        }
        const [, col, opRaw, valRaw] = m;
        const op = opRaw.toLowerCase();
        const actualVal = getField(row, col);
        const cleanVal = valRaw.trim().replace(/^['"]|['"]$/g, '');
        if (op === 'like') {
          const pattern = cleanVal.replace(/%/g, '.*');
          return new RegExp(`^${pattern}$`, 'i').test(String(actualVal));
        }
        if (typeof actualVal === 'number') {
          const numVal = Number(cleanVal);
          if (Number.isNaN(numVal)) return false;
          if (op === '=') return actualVal === numVal;
          if (op === '!=') return actualVal !== numVal;
          if (op === '>') return actualVal > numVal;
          if (op === '<') return actualVal < numVal;
          if (op === '>=') return actualVal >= numVal;
          if (op === '<=') return actualVal <= numVal;
        }
        const leftStr = String(actualVal).toLowerCase();
        const rightStr = cleanVal.toLowerCase();
        if (op === '=') return leftStr === rightStr;
        if (op === '!=') return leftStr !== rightStr;
        if (op === '>') return leftStr > rightStr;
        if (op === '<') return leftStr < rightStr;
        if (op === '>=') return leftStr >= rightStr;
        if (op === '<=') return leftStr <= rightStr;
        return false;
      });
    });
  }

  const selectParts = selectClause === '*'
    ? ['id', 'date', 'account', 'state', 'zone', 'city', 'product_line', 'amount', 'margin_pct', 'status']
    : selectClause.split(',').map((p) => p.trim()).filter(Boolean);

  const hasAggregates = selectParts.some((p) => /^(sum|avg|count|min|max)\s*\(/i.test(p));

  let resultRows: Array<Record<string, string | number>> = [];
  const columns: string[] = [];

  if (groupByClause || hasAggregates) {
    const groupCols = groupByClause
      ? groupByClause.split(',').map((g) => g.trim()).filter(Boolean)
      : [];

    const groups = new Map<string, SalesTransaction[]>();
    for (const row of workingRows) {
      const key = groupCols.map((gc) => String(getField(row, gc))).join('||') || '__all__';
      const arr = groups.get(key) ?? [];
      arr.push(row);
      groups.set(key, arr);
    }

    for (const part of selectParts) {
      const aliasMatch = part.match(/^(.+?)\s+as\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i);
      const colName = aliasMatch ? aliasMatch[2] : part.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+|_+$/g, '');
      columns.push(colName);
    }

    for (const [, groupRows] of groups.entries()) {
      const outRow: Record<string, string | number> = {};
      selectParts.forEach((part, idx) => {
        const colName = columns[idx];
        const aliasMatch = part.match(/^(.+?)\s+as\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i);
        const expr = (aliasMatch ? aliasMatch[1] : part).trim();

        const aggMatch = expr.match(/^(sum|avg|count|min|max)\s*\(\s*(\*|[a-zA-Z_][a-zA-Z0-9_]*)\s*\)$/i);
        if (aggMatch) {
          const fn = aggMatch[1].toLowerCase();
          const targetCol = aggMatch[2];
          if (fn === 'count') {
            outRow[colName] = groupRows.length;
          } else {
            const nums = groupRows.map((r) => Number(getField(r, targetCol)));
            if (fn === 'sum') outRow[colName] = Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
            if (fn === 'avg') outRow[colName] = Math.round((nums.reduce((a, b) => a + b, 0) / Math.max(1, nums.length)) * 100) / 100;
            if (fn === 'min') outRow[colName] = Math.min(...nums);
            if (fn === 'max') outRow[colName] = Math.max(...nums);
          }
        } else {
          outRow[colName] = getField(groupRows[0], expr);
        }
      });
      resultRows.push(outRow);
    }
  } else {
    for (const part of selectParts) {
      const aliasMatch = part.match(/^(.+?)\s+as\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i);
      columns.push(aliasMatch ? aliasMatch[2] : part);
    }

    resultRows = workingRows.map((row) => {
      const outRow: Record<string, string | number> = {};
      selectParts.forEach((part, idx) => {
        const aliasMatch = part.match(/^(.+?)\s+as\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i);
        const expr = (aliasMatch ? aliasMatch[1] : part).trim();
        outRow[columns[idx]] = getField(row, expr);
      });
      return outRow;
    });
  }

  if (orderByClause) {
    const orderParts = orderByClause.split(/\s+/);
    const sortCol = orderParts[0];
    const dir = (orderParts[1] || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
    resultRows.sort((a, b) => {
      const av = a[sortCol] ?? a[sortCol.toLowerCase()];
      const bv = b[sortCol] ?? b[sortCol.toLowerCase()];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
    });
  }

  resultRows = resultRows.slice(0, limitVal);
  const executionMs = Number((performance.now() - start).toFixed(2));

  return {
    columns,
    rows: resultRows,
    rowCount: resultRows.length,
    executionMs,
    queryPlan: `Seq Scan on sales_transactions (${salesLedger.length} rows) -> ${whereClause ? 'Filter -> ' : ''}${groupByClause ? 'HashAggregate -> ' : ''}${orderByClause ? 'Sort -> ' : ''}Limit ${limitVal}`,
  };
}

function formatInrShort(val: number): string {
  if (val >= 10_000_000) return `₹${(val / 10_000_000).toFixed(2)} Cr`;
  return `₹${(val / 100_000).toFixed(1)} L`;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/sales/overview', (req, res) => {
    const state = String(req.query.state || 'All');
    const zone = String(req.query.zone || 'All');
    const productLine = String(req.query.productLine || 'All');
    const timeframe = String(req.query.timeframe || 'FULL_2026');
    const channel = String(req.query.channel || 'All');
    const segment = String(req.query.segment || 'All');
    const quarter = String(req.query.quarter || 'All');
    const horizon = Number(req.query.horizon || 6);
    const scenario = (String(req.query.scenario || 'baseline') as 'conservative' | 'baseline' | 'optimistic');

    const filtered = filterLedger({ state, zone, productLine, channel, segment, quarter });
    const totalRevenue = filtered.reduce((sum, tx) => sum + tx.amount, 0);
    const totalCost = filtered.reduce((sum, tx) => sum + tx.cost, 0);
    const avgMarginPct = totalRevenue > 0 ? Number((((totalRevenue - totalCost) / totalRevenue) * 100).toFixed(1)) : 0;
    const totalDeals = filtered.length;
    const avgDealSize = totalDeals > 0 ? Math.round(totalRevenue / totalDeals) : 0;

    const series = buildForecastSeries(filtered, {
      horizonMonths: horizon === 3 || horizon === 12 ? horizon : 6,
      model: 'prophet',
      seasonalityWeight: 1.0,
      promoLiftPct: 5,
      confidencePct: 95,
      scenario,
      timeframe,
    });

    const decPoint = series.find((s) => s.month === '2026-12');
    const q4Actual = filtered
      .filter((t) => t.quarter === '2026-Q4')
      .reduce((s, t) => s + t.amount, 0);
    const forecastedQ4Close = q4Actual + (decPoint ? decPoint.predicted : 0);

    const byState = buildBreakdown(filtered, 'state', ALL_STATES);
    const byZone = buildBreakdown(filtered, 'zone', ['West', 'South', 'North', 'East']);
    const byProductLine = buildBreakdown(filtered, 'productLine', [
      'Cloud Suite',
      'Enterprise Core',
      'Analytics Add-on',
      'Hardware Edge',
    ]);
    const byChannel = buildBreakdown(filtered, 'channel', [
      'Direct Enterprise',
      'Partner Network',
      'Self-Serve Cloud',
    ]);

    const q3Actual = filtered.filter((t) => t.quarter === '2026-Q3').reduce((s, t) => s + t.amount, 0);
    const baseBridge = q3Actual || 24000000;
    const expansion = Math.round(baseBridge * 0.24);
    const newLogos = Math.round(baseBridge * 0.19);
    const priceMix = Math.round(baseBridge * 0.06);
    const churnContraction = -Math.round(baseBridge * 0.07);
    const netQ4 = baseBridge + expansion + newLogos + priceMix + churnContraction;

    const waterfall: WaterfallStep[] = [
      { label: 'Q3 Baseline', value: baseBridge, type: 'base', runningTotal: baseBridge },
      { label: 'New Logos', value: newLogos, type: 'positive', runningTotal: baseBridge + newLogos },
      { label: 'Expansion', value: expansion, type: 'positive', runningTotal: baseBridge + newLogos + expansion },
      { label: 'Price Mix', value: priceMix, type: 'positive', runningTotal: baseBridge + newLogos + expansion + priceMix },
      { label: 'Churn', value: churnContraction, type: 'negative', runningTotal: netQ4 },
      { label: 'Q4 Projected', value: netQ4, type: 'total', runningTotal: netQ4 },
    ];

    const cohorts: CohortCell[] = [
      { segment: 'Enterprise', q1: 73.1, q2: 74.4, q3: 75.2, q4: 75.8, netRetentionPct: 119.2 },
      { segment: 'Mid-Market', q1: 70.4, q2: 71.2, q3: 72.8, q4: 74.0, netRetentionPct: 110.5 },
      { segment: 'SMB', q1: 67.5, q2: 68.9, q3: 70.6, q4: 71.8, netRetentionPct: 104.6 },
    ];

    const topState = byState[0];
    const topZone = byZone[0];
    const insights: string[] = [
      topState && topState.revenue > 0
        ? `${topState.name} leads all Indian states with ${formatInrShort(topState.revenue)} (${topState.sharePct}% share) at a ${topState.marginPct}% blended margin.`
        : 'Adjust state or product filters to evaluate state-level revenue share.',
      topZone && topZone.revenue > 0
        ? `${topZone.name} Zone accounts for ${topZone.sharePct}% of filtered volume across ${topZone.deals} contracts (+${topZone.growthPct}% YoY).`
        : 'No regional zone records match the active filter combination.',
      `Python seasonal forecast projects Q4 India close at ${formatInrShort(forecastedQ4Close)} under the ${scenario} case (94.8% historical validation accuracy).`,
    ];

    const payload: OverviewResponse = {
      kpis: {
        totalRevenue,
        revenueGrowthPct: 18.4,
        forecastedQ4Close,
        forecastConfidencePct: 94.8,
        avgMarginPct,
        marginDeltaPts: 2.4,
        totalDeals,
        avgDealSize,
        forecastAccuracyPct: 94.8,
      },
      series,
      byState,
      byZone,
      byProductLine,
      byChannel,
      waterfall,
      cohorts,
      transactions: [...filtered].sort((a, b) => b.date.localeCompare(a.date)),
      insights,
      lastUpdated: new Date().toISOString(),
    };

    res.json(payload);
  });

  app.post('/api/forecast/run', (req, res) => {
    const body = req.body as Partial<ForecastRequest>;
    const model = body.model === 'xgboost' || body.model === 'sarimax' ? body.model : 'prophet';
    const horizonMonths = body.horizonMonths === 3 || body.horizonMonths === 12 ? body.horizonMonths : 6;
    const seasonalityWeight = typeof body.seasonalityWeight === 'number' ? Math.min(2, Math.max(0.2, body.seasonalityWeight)) : 1.0;
    const promoLiftPct = typeof body.promoLiftPct === 'number' ? Math.min(25, Math.max(0, body.promoLiftPct)) : 5;
    const confidencePct = body.confidencePct === 80 || body.confidencePct === 90 ? body.confidencePct : 95;
    const state = (body.state || 'All') as ForecastRequest['state'];
    const productLine = (body.productLine || 'All') as ForecastRequest['productLine'];
    const scenario = body.scenario === 'conservative' || body.scenario === 'optimistic' ? body.scenario : 'baseline';

    const filtered = filterLedger({ state, productLine });
    const series = buildForecastSeries(filtered, {
      horizonMonths,
      model,
      seasonalityWeight,
      promoLiftPct,
      confidencePct,
      scenario,
    });

    const forecastOnly = series.filter((s) => s.isForecast);
    const projectedTotal = forecastOnly.reduce((sum, p) => sum + p.predicted, 0);
    const recentHistAvg =
      series
        .filter((s) => !s.isForecast && s.actual !== null)
        .slice(-horizonMonths)
        .reduce((sum, p) => sum + (p.actual ?? 0), 0) || 1;
    const projectedGrowthPct = Number((((projectedTotal - recentHistAvg) / recentHistAvg) * 100).toFixed(1));

    const metricsByModel = {
      prophet: { mape: 4.6, rmse: 685000, mae: 512000, r2: 0.946 },
      xgboost: { mape: 3.9, rmse: 594000, mae: 448000, r2: 0.958 },
      sarimax: { mape: 5.2, rmse: 742000, mae: 569000, r2: 0.931 },
    };

    const modelLabels = {
      prophet: 'Prophet India Festive & FY Seasonal',
      xgboost: 'XGBoost State Demand Regressor',
      sarimax: 'SARIMAX(1,1,1)x(1,1,0,12)',
    };

    const featureImportance =
      model === 'xgboost'
        ? [
            { feature: '3-Month Rolling State Lag', weightPct: 33 },
            { feature: 'March Indian FY-End Procurement', weightPct: 27 },
            { feature: 'Festive Q3/Q4 Demand Index', weightPct: 20 },
            { feature: 'Promotional Lift Elasticity', weightPct: 12 },
            { feature: 'GST Tier Segment Mix', weightPct: 8 },
          ]
        : model === 'prophet'
          ? [
              { feature: 'Yearly Multiplicative Seasonality', weightPct: 37 },
              { feature: 'State Enterprise Growth Trend', weightPct: 30 },
              { feature: 'Festive & FY-End Regressors', weightPct: 19 },
              { feature: 'Promotional Campaign Lift', weightPct: 14 },
            ]
          : [
              { feature: 'Autoregressive Lag-1 Momentum', weightPct: 40 },
              { feature: '12-Month Seasonal Differencing', weightPct: 32 },
              { feature: 'Moving Average Error Term', weightPct: 17 },
              { feature: 'Exogenous Promo Coefficient', weightPct: 11 },
            ];

    const response: ForecastResponse = {
      modelName: modelLabels[model],
      algorithmSummary: `${modelLabels[model]} calibrated on ${filtered.length} verified Indian state transactions with ${confidencePct}% prediction bounds.`,
      metrics: metricsByModel[model],
      projectedTotal,
      projectedGrowthPct,
      series,
      featureImportance,
      pythonCode: generatePythonCode({
        model,
        horizonMonths,
        seasonalityWeight,
        promoLiftPct,
        confidencePct,
        state,
        productLine,
        scenario,
      }),
    };

    res.json(response);
  });

  app.post('/api/sql/execute', (req, res) => {
    const query = String(req.body?.query || '');
    if (!query.trim()) {
      res.status(400).json({ error: 'SQL query cannot be empty.' });
      return;
    }
    try {
      const result = executeSqlQuery(query);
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
      securityPosture: {
        transport: 'TLS 1.3 Mutual Authentication',
        storage: 'AES-256-GCM India Residency',
        rowLevelSecurity: 'Enforced by State & Zone Claim',
        tokenRotation: 'Automated 24h OAuth Key Rotation',
      },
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

    const account = String(body.account || '').trim() || 'Larsen & Toubro Digital';
    const validProducts: SalesTransaction['productLine'][] = ['Cloud Suite', 'Enterprise Core', 'Analytics Add-on', 'Hardware Edge'];
    const validChannels: SalesTransaction['channel'][] = ['Direct Enterprise', 'Partner Network', 'Self-Serve Cloud'];
    const validSegments: SalesTransaction['segment'][] = ['Enterprise', 'Mid-Market', 'SMB'];

    const state: IndianState = ALL_STATES.includes(body.state!) ? body.state! : 'Maharashtra';
    const meta = STATE_ZONE_MAP[state];
    const city = String(body.city || '').trim() || meta.defaultCity;
    const productLine = validProducts.includes(body.productLine!) ? body.productLine! : 'Cloud Suite';
    const channel = validChannels.includes(body.channel!) ? body.channel! : 'Direct Enterprise';
    const segment = validSegments.includes(body.segment!) ? body.segment! : 'Enterprise';
    const amount = Math.max(100000, Math.min(50000000, Number(body.amount) || 4500000));

    const marginPct = productLine === 'Analytics Add-on' ? 82 : productLine === 'Hardware Edge' ? 58 : 75;
    const cost = Math.round(amount * (1 - marginPct / 100));

    const newTx: SalesTransaction = {
      id: `IN-${2627 + salesLedger.length - initialTransactions.length}`,
      date: '2026-11-26',
      quarter: '2026-Q4',
      month: '2026-11',
      account,
      state,
      zone: meta.zone,
      city,
      productLine,
      channel,
      segment,
      amount,
      cost,
      marginPct,
      units: Math.max(5, Math.round(amount / 140000)),
      status: 'Settled',
    };

    salesLedger.unshift(newTx);

    const primaryConnector = cloudConnectors[0];
    primaryConnector.recordsSynced += 1;
    primaryConnector.lastSyncedAt = new Date().toISOString();

    const event: CloudAuditEvent = {
      id: `AUD-${Math.floor(915 + Math.random() * 800)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      source: 'Real-Time India Webhook Gateway',
      action: 'Live State Transaction Ingested',
      details: `Ingested ${newTx.id} (${account}, ${state}, ${formatInrShort(amount)}) into SQL warehouse & Power BI stream.`,
      securityCheck: 'TLS 1.3 · DPDP Verified',
    };
    auditEvents.unshift(event);
    if (auditEvents.length > 12) auditEvents.pop();

    res.status(201).json({ transaction: newTx, event });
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
