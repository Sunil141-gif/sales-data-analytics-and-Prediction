import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import { runForecastModel } from '../services/analyticsClient.ts';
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
  'Mumbai',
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
      const json = await runForecastModel({
        model,
        horizonMonths,
        seasonalityWeight,
        promoLiftPct,
        confidencePct,
        state: selectedState,
        productLine,
        scenario,
      });
      setResult(json);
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
      <div>
        <h1 className="text-xl font-semibold text-neutral-900 dark:text-white">
          Python Sales Forecast
        </h1>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
          Adjust model parameters and inspect forecast error metrics and Python code
        </p>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Model Settings
          </h2>

          <div>
            <span className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1.5">
              Algorithm
            </span>
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md border border-neutral-200 dark:border-neutral-700">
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
                  className={`py-1.5 text-xs rounded-xs transition-colors ${
                    model === m.id
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="py-state" className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                Location
              </label>
              <select
                id="py-state"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value as StateFilter)}
                className="w-full h-8 px-2 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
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
              <label htmlFor="py-product" className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                Product
              </label>
              <select
                id="py-product"
                value={productLine}
                onChange={(e) => setProductLine(e.target.value as ProductLineFilter)}
                className="w-full h-8 px-2 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
              >
                <option value="All">All Products</option>
                <option value="Cloud Suite">Cloud Suite</option>
                <option value="Enterprise Core">Enterprise Core</option>
                <option value="Analytics Add-on">Analytics Add-on</option>
                <option value="Hardware Edge">Hardware Edge</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="seasonality-slider" className="text-neutral-600 dark:text-neutral-400">
                Seasonality Weight
              </label>
              <span className="font-mono tabular-nums text-neutral-900 dark:text-white">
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
              className="w-full accent-neutral-900 dark:accent-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="promo-slider" className="text-neutral-600 dark:text-neutral-400">
                Promo Lift
              </label>
              <span className="font-mono tabular-nums text-neutral-900 dark:text-white">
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
              className="w-full accent-neutral-900 dark:accent-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                Horizon
              </span>
              <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-md border border-neutral-200 dark:border-neutral-700">
                {([3, 6, 12] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHorizonMonths(h)}
                    className={`py-1 text-xs rounded-xs tabular-nums ${
                      horizonMonths === h
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                        : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {h}M
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
                Interval
              </span>
              <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-md border border-neutral-200 dark:border-neutral-700">
                {([80, 90, 95] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setConfidencePct(c)}
                    className={`py-1 text-xs rounded-xs tabular-nums ${
                      confidencePct === c
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-medium'
                        : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {c}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="py-scenario" className="block text-xs text-neutral-600 dark:text-neutral-400 mb-1">
              Scenario
            </label>
            <select
              id="py-scenario"
              value={scenario}
              onChange={(e) => setScenario(e.target.value as ForecastScenario)}
              className="w-full h-8 px-2 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
            >
              <option value="conservative">Conservative</option>
              <option value="baseline">Baseline</option>
              <option value="optimistic">Optimistic</option>
            </select>
          </div>

          <button
            type="button"
            onClick={runForecast}
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-medium rounded-md bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-900 transition-colors disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{running ? 'Running...' : 'Run Forecast'}</span>
          </button>
        </div>

        <div className="lg:col-span-8 space-y-6">
          {result && (
            <>
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
                <div className="p-4">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {horizonMonths}M Projected
                  </p>
                  <p className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white tabular-nums">
                    {formatCurrency(result.projectedTotal, true)}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {result.projectedGrowthPct >= 0 ? '+' : ''}
                    {result.projectedGrowthPct}%
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">MAPE</p>
                  <p className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white tabular-nums">
                    {result.metrics.mape}%
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    Validation error
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">RMSE</p>
                  <p className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white tabular-nums">
                    {formatCurrency(result.metrics.rmse, true)}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    MAE {formatCurrency(result.metrics.mae, true)}
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">R² Score</p>
                  <p className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white tabular-nums">
                    {result.metrics.r2.toFixed(3)}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    Fit score
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                    {result.modelName}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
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

      {result && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white mb-4">
              Feature Weights
            </h3>

            <div className="space-y-3.5">
              {result.featureImportance.map((item) => (
                <div key={item.feature}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-neutral-700 dark:text-neutral-300">
                      {item.feature}
                    </span>
                    <span className="font-mono tabular-nums text-neutral-900 dark:text-white">
                      {item.weightPct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-neutral-800 dark:bg-neutral-300 rounded-full"
                      style={{ width: `${item.weightPct * 2.2}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                Python Script
              </h3>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto bg-neutral-950 text-neutral-100 flex-1">
              <code>{result.pythonCode}</code>
            </pre>
          </div>
        </section>
      )}
    </div>
  );
};
