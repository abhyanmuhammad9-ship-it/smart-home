import {Lightbulb, Loader2, Power} from 'lucide-react';
import type {LampId, LampPowerState, LampStatus} from '../types/smartHome';

interface LampControlCardProps {
  lampId: LampId;
  label: string;
  subtitle?: string;
  topic: string;
  status: LampStatus;
  isConnected: boolean;
  onCommand: (lampId: LampId, target: LampPowerState) => void;
}

export function LampControlCard({
  lampId,
  label,
  subtitle,
  topic,
  status,
  isConnected,
  onCommand,
}: LampControlCardProps) {
  const isOn = status.state === 'ON';
  const isOff = status.state === 'OFF';
  const isPending = status.pendingTarget !== null;

  const badgeStyles = isOn
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
    : isOff
      ? 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
      : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400';

  const badgeText = isOn ? 'ON' : isOff ? 'OFF' : 'BELUM ADA';

  return (
    <section
      aria-labelledby={`heading-${lampId}`}
      className="flex flex-col justify-between gap-5 rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      {/* Top: Device identity, status badge, and topic metadata */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            aria-hidden="true"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 ${
              isOn
                ? 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-400'
                : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-500'
            }`}
          >
            <Lightbulb className="h-5 w-5" />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id={`heading-${lampId}`}
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                {label}
              </h2>
              {subtitle && (
                <span className="text-xs text-slate-500 dark:text-slate-400">· {subtitle}</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono break-all">{topic}</span>
              {isPending ? (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    Konfirmasi ({status.pendingTarget})...
                  </span>
                </>
              ) : status.lastUpdated ? (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="tabular-nums">{status.lastUpdated}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <span
          data-testid={`status-badge-${lampId}`}
          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs font-semibold tracking-wide ${badgeStyles}`}
        >
          <Power className="h-3 w-3" aria-hidden="true" />
          {badgeText}
        </span>
      </div>

      {/* Bottom: Separate ON and OFF action buttons (FR-02.1) */}
      <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800/80">
        <button
          type="button"
          disabled={!isConnected || isPending}
          onClick={() => onCommand(lampId, 'ON')}
          aria-pressed={isOn}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap ${
            isOn
              ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500'
              : 'border border-slate-300 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300'
          }`}
        >
          {status.pendingTarget === 'ON' && (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          )}
          ON
        </button>

        <button
          type="button"
          disabled={!isConnected || isPending}
          onClick={() => onCommand(lampId, 'OFF')}
          aria-pressed={isOff}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:focus-visible:outline-slate-200 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap ${
            isOff
              ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white'
              : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          {status.pendingTarget === 'OFF' && (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          )}
          OFF
        </button>
      </div>
    </section>
  );
}
