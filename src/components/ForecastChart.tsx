import React, { useMemo, useState } from 'react';
import type { MonthlyMetricPoint } from '../types/analytics.ts';
import { formatCurrency } from '../utils/formatters.ts';

interface ForecastChartProps {
  series: MonthlyMetricPoint[];
  height?: number;
  confidenceLabel?: string;
}

export const ForecastChart: React.FC<ForecastChartProps> = ({
  series,
  height = 290,
  confidenceLabel = '95% CI',
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 880;
  const pad = { top: 24, right: 24, bottom: 34, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxVal, yTicks, actualPath, forecastPath, bandPath, points } = useMemo(() => {
    if (series.length === 0) {
      return {
        maxVal: 100000,
        yTicks: [0, 25000, 50000, 75000, 100000],
        actualPath: '',
        forecastPath: '',
        bandPath: '',
        points: [],
      };
    }

    const rawMax = Math.max(
      ...series.map((d) => Math.max(d.actual ?? 0, d.upperBound, d.predicted, d.target)),
      100000
    );
    const niceStep = Math.pow(10, Math.floor(Math.log10(rawMax))) / 2;
    const roundedMax = Math.ceil((rawMax * 1.1) / niceStep) * niceStep;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(roundedMax * r));

    const getX = (i: number) =>
      series.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (series.length - 1)) * plotW;
    const getY = (v: number) => pad.top + plotH - (v / roundedMax) * plotH;

    const pts = series.map((d, i) => ({
      ...d,
      x: getX(i),
      yActual: d.actual !== null ? getY(d.actual) : null,
      yPred: getY(d.predicted),
      yUpper: getY(d.upperBound),
      yLower: getY(d.lowerBound),
    }));

    const actualPts = pts.filter((p) => p.yActual !== null);
    const aPath = actualPts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${(p.yActual as number).toFixed(1)}`)
      .join(' ');

    // Connect forecast smoothly from last actual point
    let lastActualIdx = -1;
    for (let i = pts.length - 1; i >= 0; i--) {
      if (pts[i].yActual !== null) {
        lastActualIdx = i;
        break;
      }
    }
    const forecastStartIdx = lastActualIdx >= 0 ? lastActualIdx : 0;
    const forecastSlice = pts.slice(forecastStartIdx);
    const fPath = forecastSlice
      .map((p, idx) => {
        const y = idx === 0 && p.yActual !== null ? p.yActual : p.yPred;
        return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

    const bandSlice = pts.filter((p) => p.isForecast || pts[pts.indexOf(p) + 1]?.isForecast);
    let bPath = '';
    if (bandSlice.length > 1) {
      const upper = bandSlice
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yUpper.toFixed(1)}`)
        .join(' ');
      const lower = [...bandSlice]
        .reverse()
        .map((p) => `L ${p.x.toFixed(1)} ${p.yLower.toFixed(1)}`)
        .join(' ');
      bPath = `${upper} ${lower} Z`;
    }

    return {
      maxVal: roundedMax,
      yTicks: ticks,
      actualPath: aPath,
      forecastPath: fPath,
      bandPath: bPath,
      points: pts,
    };
  }, [series, plotH, plotW, pad.left, pad.top]);

  const activePoint = hoverIndex !== null ? points[hoverIndex] : null;
  const firstForecastIdx = points.findIndex((p) => p.isForecast);

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Sales revenue actuals and Python forecast chart"
        onMouseLeave={() => setHoverIndex(null)}
      >
        {/* Horizontal gridlines & Y labels */}
        {yTicks.map((tick) => {
          const y = pad.top + plotH - (tick / maxVal) * plotH;
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                className="stroke-neutral-200 dark:stroke-neutral-800"
                strokeWidth={1}
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-neutral-500 dark:fill-neutral-400 text-[11px] font-mono tabular-nums"
              >
                {formatCurrency(tick, true)}
              </text>
            </g>
          );
        })}

        {/* Forecast horizon divider */}
        {firstForecastIdx > 0 && (
          <g>
            <line
              x1={points[firstForecastIdx - 1].x}
              x2={points[firstForecastIdx - 1].x}
              y1={pad.top}
              y2={pad.top + plotH}
              className="stroke-neutral-300 dark:stroke-neutral-700"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <text
              x={points[firstForecastIdx - 1].x + 6}
              y={pad.top + 12}
              className="fill-amber-700 dark:fill-amber-400 text-[10px] font-medium"
            >
              Forecast
            </text>
          </g>
        )}

        {/* Confidence interval band */}
        {bandPath && (
          <path
            d={bandPath}
            className="fill-amber-500/12 dark:fill-amber-400/15"
          />
        )}

        {/* Historical actuals line */}
        {actualPath && (
          <path
            d={actualPath}
            fill="none"
            className="stroke-blue-600 dark:stroke-blue-400"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Predicted forecast line */}
        {forecastPath && (
          <path
            d={forecastPath}
            fill="none"
            className="stroke-amber-600 dark:stroke-amber-400"
            strokeWidth={2}
            strokeDasharray="5 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Data points & interactive hover columns */}
        {points.map((pt, idx) => {
          const isHovered = hoverIndex === idx;
          const colWidth = points.length > 1 ? plotW / (points.length - 1) : plotW;
          return (
            <g key={pt.month}>
              {pt.yActual !== null && (
                <circle
                  cx={pt.x}
                  cy={pt.yActual}
                  r={isHovered ? 4.5 : 2.5}
                  className="fill-blue-600 dark:fill-blue-400 stroke-white dark:stroke-neutral-900"
                  strokeWidth={1.5}
                />
              )}
              {pt.isForecast && (
                <circle
                  cx={pt.x}
                  cy={pt.yPred}
                  r={isHovered ? 4.5 : 2.5}
                  className="fill-amber-600 dark:fill-amber-400 stroke-white dark:stroke-neutral-900"
                  strokeWidth={1.5}
                />
              )}
              <rect
                x={pt.x - colWidth / 2}
                y={pad.top}
                width={colWidth}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIndex(idx)}
              />
              {(idx % (points.length > 14 ? 2 : 1) === 0 || idx === points.length - 1) && (
                <text
                  x={pt.x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[11px] font-mono tabular-nums ${
                    isHovered
                      ? 'fill-neutral-900 dark:fill-white font-semibold'
                      : 'fill-neutral-500 dark:fill-neutral-400'
                  }`}
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Active vertical crosshair */}
        {activePoint && (
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={pad.top}
            y2={pad.top + plotH}
            className="stroke-neutral-400 dark:stroke-neutral-500 pointer-events-none"
            strokeWidth={1}
          />
        )}
      </svg>

      {/* Hover Tooltip */}
      {activePoint && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 shadow-xs text-xs"
          style={{
            left: `${Math.min(72, Math.max(8, (activePoint.x / width) * 100))}%`,
          }}
        >
          <div className="font-medium text-neutral-900 dark:text-neutral-100 mb-1">
            {activePoint.label} · {activePoint.isForecast ? 'Forecast' : 'Actual'}
          </div>
          <div className="space-y-1 tabular-nums font-mono">
            {activePoint.actual !== null && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-neutral-500 dark:text-neutral-400 font-sans">Actual</span>
                <span className="font-medium text-blue-600 dark:text-blue-400">
                  {formatCurrency(activePoint.actual)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-4">
              <span className="text-neutral-500 dark:text-neutral-400 font-sans">
                {activePoint.isForecast ? 'Forecast' : 'Fit'}
              </span>
              <span className="font-medium text-amber-700 dark:text-amber-400">
                {formatCurrency(activePoint.predicted)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-neutral-500 dark:text-neutral-400 font-sans">{confidenceLabel}</span>
              <span className="text-neutral-700 dark:text-neutral-300">
                {formatCurrency(activePoint.lowerBound, true)} – {formatCurrency(activePoint.upperBound, true)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
