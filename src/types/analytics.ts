export type NavSection =
  | 'overview'
  | 'powerbi'
  | 'python'
  | 'sql'
  | 'cloud';

export type IndianState =
  | 'Maharashtra'
  | 'Karnataka'
  | 'Tamil Nadu'
  | 'Delhi NCR'
  | 'Gujarat'
  | 'Telangana'
  | 'West Bengal'
  | 'Uttar Pradesh'
  | 'Rajasthan'
  | 'Kerala';

export type StateFilter = 'All' | IndianState | 'Mumbai';

export type ZoneFilter = 'All' | 'West' | 'South' | 'North' | 'East';

export type ProductLineFilter =
  | 'All'
  | 'Cloud Suite'
  | 'Enterprise Core'
  | 'Analytics Add-on'
  | 'Hardware Edge';

export type TimeframeFilter = '6M' | 'YTD' | 'FULL_2026';

export type ForecastModelType = 'prophet' | 'xgboost' | 'sarimax';
export type ForecastScenario = 'conservative' | 'baseline' | 'optimistic';

export interface SalesTransaction {
  id: string;
  date: string;
  quarter: string;
  month: string;
  account: string;
  state: IndianState;
  zone: Exclude<ZoneFilter, 'All'>;
  city: string;
  productLine: Exclude<ProductLineFilter, 'All'>;
  channel: 'Direct Enterprise' | 'Partner Network' | 'Self-Serve Cloud';
  segment: 'Enterprise' | 'Mid-Market' | 'SMB';
  amount: number;
  cost: number;
  marginPct: number;
  units: number;
  status: 'Settled' | 'Invoiced' | 'Review';
}

export interface MonthlyMetricPoint {
  month: string;
  label: string;
  actual: number | null;
  predicted: number;
  lowerBound: number;
  upperBound: number;
  target: number;
  isForecast: boolean;
}

export interface BreakdownItem {
  name: string;
  sublabel?: string;
  revenue: number;
  marginPct: number;
  deals: number;
  growthPct: number;
  sharePct: number;
}

export interface WaterfallStep {
  label: string;
  value: number;
  type: 'base' | 'positive' | 'negative' | 'total';
  runningTotal: number;
}

export interface CohortCell {
  segment: string;
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  netRetentionPct: number;
}

export interface OverviewResponse {
  kpis: {
    totalRevenue: number;
    revenueGrowthPct: number;
    forecastedQ4Close: number;
    forecastConfidencePct: number;
    avgMarginPct: number;
    marginDeltaPts: number;
    totalDeals: number;
    avgDealSize: number;
    forecastAccuracyPct: number;
  };
  series: MonthlyMetricPoint[];
  byState: BreakdownItem[];
  byZone: BreakdownItem[];
  byProductLine: BreakdownItem[];
  byChannel: BreakdownItem[];
  waterfall: WaterfallStep[];
  cohorts: CohortCell[];
  transactions: SalesTransaction[];
  insights: string[];
  lastUpdated: string;
}

export interface ForecastRequest {
  model: ForecastModelType;
  horizonMonths: 3 | 6 | 12;
  seasonalityWeight: number;
  promoLiftPct: number;
  confidencePct: 80 | 90 | 95;
  state: StateFilter;
  productLine: ProductLineFilter;
  scenario: ForecastScenario;
}

export interface ForecastResponse {
  modelName: string;
  algorithmSummary: string;
  metrics: {
    mape: number;
    rmse: number;
    mae: number;
    r2: number;
  };
  projectedTotal: number;
  projectedGrowthPct: number;
  series: MonthlyMetricPoint[];
  featureImportance: Array<{ feature: string; weightPct: number }>;
  pythonCode: string;
}

export interface SqlExecuteResponse {
  columns: string[];
  rows: Array<Record<string, string | number>>;
  rowCount: number;
  executionMs: number;
  queryPlan: string;
}

export interface CloudConnector {
  id: string;
  name: string;
  provider: string;
  region: string;
  protocol: string;
  encryption: string;
  syncCadence: string;
  recordsSynced: number;
  lastSyncedAt: string;
  status: 'Connected' | 'Syncing' | 'Attention';
}

export interface CloudAuditEvent {
  id: string;
  timestamp: string;
  source: string;
  action: string;
  details: string;
  securityCheck: string;
}

export interface CloudStatusResponse {
  connectors: CloudConnector[];
  auditEvents: CloudAuditEvent[];
  securityPosture: {
    transport: string;
    storage: string;
    rowLevelSecurity: string;
    tokenRotation: string;
  };
}
