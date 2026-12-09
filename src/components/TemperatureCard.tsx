import {useId} from 'react';
import {AlertTriangle, Thermometer} from 'lucide-react';
import type {TemperaturePoint, TemperatureStatus} from '../types/smartHome';

interface TemperatureCardProps {
  temperature: TemperatureStatus;
  topic: string;
}

function TemperatureHistoryChart({history}: {history: TemperaturePoint[]}) {
  const gradientId = useId();
  const count = history.length;

  if (count === 0) {
    return (
      <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
        Menunggu data suhu masuk dari broker untuk menampilkan grafik riwayat.
      </div>
    );
  }

  const svgWidth = 640;
  const svgHeight = 148;
  const padLeft = 42;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 26;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const values = history.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin;
  const padding = span < 1 ? 0.5 : span * 0.2;
  const yMin = rawMin - padding;
  const yMax = rawMax + padding;
  const yRange = Math.max(0.1, yMax - yMin);

  const coords = history.map((point, index) => {
    const x =
      count === 1 ? padLeft + plotW / 2 : padLeft + (index / (count - 1)) * plotW;
    const y = padTop + (1 - (point.value - yMin) / yRange) * plotH;
    return {x, y, ...point};
  });

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    count >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const yMid = (yMin + yMax) / 2;
  const gridTicks = [
    {val: yMax, y: padTop},
    {val: yMid, y: padTop + plotH / 2},
    {val: yMin, y: padTop + plotH},
  ];

  const firstTime = history[0].timestamp;
  const lastTime = history[history.length - 1].timestamp;

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role="img"
        aria-label="Grafik riwayat suhu ruangan"
        className="w-full h-auto overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {gridTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={svgWidth - padRight}
              y2={tick.y}
              stroke="currentColor"
              strokeDasharray="3 4"
              className="text-slate-200 dark:text-slate-800"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={tick.y + 3.5}
              textAnchor="end"
              className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
            >
              {tick.val.toFixed(1)}°
            </text>
          </g>
        ))}

        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {count >= 2 && (
          <path
            d={linePath}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-emerald-600 dark:text-emerald-400"
          />
        )}

        {coords.map((pt, idx) => {
          const isLatest = idx === coords.length - 1;
          return (
            <circle
              key={`${pt.timestamp}-${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={isLatest ? 4.5 : 2.5}
              className={
                isLatest
                  ? 'fill-emerald-600 stroke-white dark:fill-emerald-400 dark:stroke-slate-900'
                  : 'fill-emerald-500/70 dark:fill-emerald-400/70'
              }
              strokeWidth={isLatest ? 2 : 0}
            >
              <title>{`${pt.value.toFixed(1)} °C · ${pt.timestamp}`}</title>
            </circle>
          );
        })}

        <text
          x={padLeft}
          y={svgHeight - 4}
          textAnchor="start"
          className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
        >
          {firstTime}
        </text>
        {count >= 2 && (
          <text
            x={svgWidth - padRight}
            y={svgHeight - 4}
            textAnchor="end"
            className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
          >
            {lastTime}
          </text>
        )}
      </svg>

      {count === 1 && (
        <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
          Menunggu pembacaan kedua untuk menghubungkan garis tren suhu.
        </p>
      )}
    </div>
  );
}

export function TemperatureCard({temperature, topic}: TemperatureCardProps) {
  const hasReading = temperature.value !== null;
  const history = temperature.history;

  const stats =
    history.length > 0
      ? {
          min: Math.min(...history.map((p) => p.value)).toFixed(1),
          avg: (history.reduce((sum, p) => sum + p.value, 0) / history.length).toFixed(1),
          max: Math.max(...history.map((p) => p.value)).toFixed(1),
        }
      : null;

  return (
    <section
      aria-labelledby="heading-suhu"
      className="rounded-xl border border-slate-200 bg-white p-6 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Thermometer className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <h2 id="heading-suhu" className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Monitoring Suhu Ruangan
          </h2>
        </div>

        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {hasReading ? 'Sensor Aktif · QoS 0' : 'Menunggu Data · QoS 0'}
        </span>
      </div>

      {/* Primary temperature readout + Min/Avg/Max summary */}
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-baseline gap-2">
          <span
            data-testid="temperature-value"
            className={`font-mono text-[44px] font-semibold leading-none tracking-tight tabular-nums sm:text-[52px] ${
              hasReading ? 'text-slate-900 dark:text-slate-50' : 'text-slate-400 dark:text-slate-600'
            }`}
          >
            {temperature.formatted}
          </span>
          <span
            className={`font-mono text-2xl font-medium sm:text-3xl ${
              hasReading ? 'text-slate-500 dark:text-slate-400' : 'text-slate-300 dark:text-slate-700'
            }`}
          >
            °C
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          <div>
            <span className="text-slate-400 dark:text-slate-500">Min </span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {stats ? `${stats.min}°` : '--'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 dark:text-slate-500">Rata-rata </span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {stats ? `${stats.avg}°` : '--'}
            </span>
          </div>
          <div>
            <span className="text-slate-400 dark:text-slate-500">Maks </span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {stats ? `${stats.max}°` : '--'}
            </span>
          </div>
        </div>
      </div>

      {/* Real-time Temperature History Chart */}
      <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600 dark:text-slate-300">
            Grafik Riwayat Suhu ({history.length} pembacaan)
          </span>
          {hasReading && temperature.lastUpdated && (
            <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {temperature.formatted} °C · {temperature.lastUpdated}
            </span>
          )}
        </div>

        <TemperatureHistoryChart history={history} />
      </div>

      {/* Footer metadata */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
        <span className="font-mono text-slate-600 dark:text-slate-300 break-all">{topic}</span>
        <span className="tabular-nums">
          {temperature.lastUpdated
            ? `Terakhir diperbarui: ${temperature.lastUpdated}`
            : 'Terakhir diperbarui: --:--:--'}
        </span>
      </div>

      {temperature.invalidWarning && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
          <span>{temperature.invalidWarning}</span>
        </div>
      )}
    </section>
  );
}
