import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import type {
  ForecastModelType,
  ForecastResponse,
  ForecastScenario,
  ProductLineFilter,
  StateFilter,
} from '../types/analytics.ts';
import { formatCurrency } from '../utils/formatters.ts';
import { ForecastChart } from './ForecastChart.tsx';

const INDIAN_STATES: Array<Exclude<StateFilter, 'All'>> = [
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

export const PythonForecastLab: React.FC = () => {
  const [model, setModel] = useState<ForecastModelType>('prophet');
  const [horizonMonths, setHorizonMonths] = useState<3 | 6 | 12>(6);
  const [seasonalityWeight, setSeasonalityWeight] = useState(1.0);
  const [promoLiftPct, setPromoLiftPct] = useState(5);
  const [confidencePct, setConfidencePct] = useState<80 | 90 | 95>(95);
  const [selectedState, setSelectedState] = useState<StateFilter>('All');
  const [productLine, setProductLine] = useState<ProductLineFilter>('All');
  const [scenario, setScenario] = useState<ForecastScenario>('baseline');

  const [result, setResult] = useState<ForecastResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const runForecast = useCallback(async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/forecast/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          horizonMonths,
          seasonalityWeight,
          promoLiftPct,
          confidencePct,
          state: selectedState,
          productLine,
          scenario,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as ForecastResponse;
        setResult(json);
      }
    } finally {
      setRunning(false);
    }
  }, [
    model,
    horizonMonths,
    seasonalityWeight,
    promoLiftPct,
    confidencePct,
    selectedState,
    productLine,
    scenario,
  ]);

  useEffect(() => {
    runForecast();
  }, [runForecast]);

  const handleCopyCode = () => {
    if (!result?.pythonCode) return;
    navigator.clipboard.writeText(result.pythonCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Model Parameters & Live Execution */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Python Model Parameters
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Calibrate Indian state demand & festive/FY-end seasonality
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Forecasting Algorithm
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(
                  [
                    { id: 'prophet', label: 'Prophet' },
                    { id: 'xgboost', label: 'XGBoost' },
                    { id: 'sarimax', label: 'SARIMAX' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setModel(m.id)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      model === m.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="py-state" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Indian State Scope
                </label>
                <select
                  id="py-state"
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value as StateFilter)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="All">All States</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="py-product" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Product Scope
                </label>
                <select
                  id="py-product"
                  value={productLine}
                  onChange={(e) => setProductLine(e.target.value as ProductLineFilter)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="All">All Lines</option>
                  <option value="Cloud Suite">Cloud Suite</option>
                  <option value="Enterprise Core">Enterprise Core</option>
                  <option value="Analytics Add-on">Analytics Add-on</option>
                  <option value="Hardware Edge">Hardware Edge</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="seasonality-slider" className="font-medium text-slate-700 dark:text-slate-300">
                  Seasonality Weight
                </label>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white font-semibold">
                  {seasonalityWeight.toFixed(1)}x
                </span>
              </div>
              <input
                id="seasonality-slider"
                type="range"
                min={0.4}
                max={1.8}
                step={0.1}
                value={seasonalityWeight}
                onChange={(e) => setSeasonalityWeight(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="promo-slider" className="font-medium text-slate-700 dark:text-slate-300">
                  Promotional Demand Lift
                </label>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white font-semibold">
                  +{promoLiftPct}%
                </span>
              </div>
              <input
                id="promo-slider"
                type="range"
                min={0}
                max={20}
                step={1}
                value={promoLiftPct}
                onChange={(e) => setPromoLiftPct(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Horizon
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {([3, 6, 12] as const).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHorizonMonths(h)}
                      className={`py-1 text-xs font-medium rounded-md tabular-nums ${
                        horizonMonths === h
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {h}M
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Confidence
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {([80, 90, 95] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setConfidencePct(c)}
                      className={`py-1 text-xs font-medium rounded-md tabular-nums ${
                        confidencePct === c
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {c}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Scenario Case
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['conservative', 'baseline', 'optimistic'] as ForecastScenario[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setScenario(sc)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md capitalize ${
                      scenario === sc
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={runForecast}
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{running ? 'Running Forecast...' : 'Recompute Forecast'}</span>
          </button>
        </div>

        {/* Forecast Output Chart & Metrics */}
        <div className="xl:col-span-8 space-y-6">
          {result && (
            <>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {horizonMonths}-Month Forecast Sum
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(result.projectedTotal, true)}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {result.projectedGrowthPct >= 0 ? '+' : ''}
                    {result.projectedGrowthPct}% vs prior window
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Validation MAPE</p>
                  <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {result.metrics.mape}%
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Mean absolute % error
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">RMSE</p>
                  <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(result.metrics.rmse, true)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    MAE: {formatCurrency(result.metrics.mae, true)}
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">R² Fit Score</p>
                  <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {result.metrics.r2.toFixed(3)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Cross-validated fit
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
                <div className="mb-4">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {result.modelName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {result.algorithmSummary}
                  </p>
                </div>
                <ForecastChart
                  series={result.series}
                  confidenceLabel={`${confidencePct}% CI`}
                />
              </div>
            </>
          )}
        </div>
      </section>

      {/* Feature Importance + Reproducible Python Pipeline */}
      {result && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Feature Importance Drivers
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
              Relative weight of predictive signals in active model
            </p>

            <div className="space-y-4">
              {result.featureImportance.map((item) => (
                <div key={item.feature}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.feature}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {item.weightPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 dark:bg-blue-500 rounded-full transition-all duration-300"
                      style={{ width: `${item.weightPct * 2.2}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Reproducible Python Script
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Generated from active hyperparameters & Indian States SQL warehouse
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Script'}</span>
              </button>
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed overflow-x-auto bg-slate-950 text-slate-100 flex-1">
              <code>{result.pythonCode}</code>
            </pre>
          </div>
        </section>
      )}
    </div>
  );
};
