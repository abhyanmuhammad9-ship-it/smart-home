import {useEffect, useState, type FormEvent} from 'react';
import {FlaskConical, RotateCcw, Send, SlidersHorizontal, Trash2} from 'lucide-react';
import type {MqttLogEntry, TopicMap} from '../types/smartHome';
import {DEFAULT_TOPIC_PREFIX} from '../utils/mqttHelpers';

interface SimulatorPanelProps {
  topicPrefix: string;
  topics: TopicMap;
  isConnected: boolean;
  logs: MqttLogEntry[];
  onUpdatePrefix: (nextPrefix: string) => {ok: boolean; error?: string};
  onResetPrefix: () => {ok: boolean; error?: string};
  onPublishTestTemp: (rawPayload: string) => boolean;
  onClearLogs: () => void;
}

export function SimulatorPanel({
  topicPrefix,
  topics,
  isConnected,
  logs,
  onUpdatePrefix,
  onResetPrefix,
  onPublishTestTemp,
  onClearLogs,
}: SimulatorPanelProps) {
  const [prefixInput, setPrefixInput] = useState(topicPrefix);
  const [prefixFeedback, setPrefixFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [testTempInput, setTestTempInput] = useState('28.5');

  useEffect(() => {
    setPrefixInput(topicPrefix);
  }, [topicPrefix]);

  const handlePrefixSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = onUpdatePrefix(prefixInput);
    if (result.ok) {
      setPrefixFeedback({
        type: 'success',
        text: 'Prefix topik diperbarui, disubscribe ulang, dan disinkronkan ke generator kode.',
      });
    } else {
      setPrefixFeedback({
        type: 'error',
        text: result.error || 'Prefix topik tidak valid.',
      });
    }
  };

  const handlePrefixReset = () => {
    const result = onResetPrefix();
    if (result.ok) {
      setPrefixInput(DEFAULT_TOPIC_PREFIX);
      setPrefixFeedback({
        type: 'success',
        text: `Dikembalikan ke prefix bawaan (${DEFAULT_TOPIC_PREFIX}).`,
      });
    }
  };

  const handleTestTempSubmit = (e: FormEvent) => {
    e.preventDefault();
    onPublishTestTemp(testTempInput);
  };

  return (
    <div className="space-y-5">
      {/* 1. Pengaturan Prefix Topik */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/80">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Pengaturan Prefix Topik MQTT
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gunakan prefix unik agar pesan pada broker publik tidak bercampur dengan pengguna lain.
            </p>
          </div>
        </div>

        <form onSubmit={handlePrefixSubmit} className="mt-5 space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <label htmlFor="topic-prefix-input" className="sr-only">
              Prefix Topik MQTT
            </label>
            <input
              id="topic-prefix-input"
              type="text"
              value={prefixInput}
              onChange={(e) => {
                setPrefixInput(e.target.value);
                if (prefixFeedback) setPrefixFeedback(null);
              }}
              placeholder={DEFAULT_TOPIC_PREFIX}
              className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-slate-400"
            />
            <div className="flex gap-2 shrink-0">
              <button
                type="submit"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white dark:focus-visible:outline-slate-200 sm:flex-initial whitespace-nowrap"
              >
                Terapkan Prefix
              </button>
              <button
                type="button"
                onClick={handlePrefixReset}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:outline-slate-200 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {prefixFeedback && (
            <p
              className={`text-xs font-medium ${
                prefixFeedback.type === 'error'
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {prefixFeedback.text}
            </p>
          )}
        </form>

        <div className="mt-4 grid grid-cols-1 gap-2 rounded-lg border border-slate-200/80 bg-slate-50 p-3.5 font-mono text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300 sm:grid-cols-3">
          <div className="space-y-0.5 min-w-0">
            <span className="block text-[11px] text-slate-400 dark:text-slate-500">Topik Lampu 1</span>
            <span className="block truncate">{topics.lampu1}</span>
          </div>
          <div className="space-y-0.5 min-w-0">
            <span className="block text-[11px] text-slate-400 dark:text-slate-500">Topik Lampu 2</span>
            <span className="block truncate">{topics.lampu2}</span>
          </div>
          <div className="space-y-0.5 min-w-0">
            <span className="block text-[11px] text-slate-400 dark:text-slate-500">Topik Suhu</span>
            <span className="block truncate">{topics.suhu}</span>
          </div>
        </div>
      </section>

      {/* 2. Simulator Sensor & Log Aktivitas MQTT */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/80">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
            <FlaskConical className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Simulator Sensor &amp; Log Aktivitas MQTT
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Simulasikan pembacaan sensor suhu ke broker untuk menguji grafik riwayat dan validasi
              payload.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-5">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {['24.5', '26.8', '29.4', '32.0'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={!isConnected}
                  onClick={() => onPublishTestTemp(preset)}
                  className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Kirim {preset} °C
                </button>
              ))}
              <button
                type="button"
                disabled={!isConnected}
                onClick={() => onPublishTestTemp('DATA_ERROR_#1')}
                className="inline-flex min-h-[38px] items-center rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/50 whitespace-nowrap"
              >
                Uji Payload Rusak
              </button>
            </div>

            <form onSubmit={handleTestTempSubmit} className="flex gap-2">
              <label htmlFor="test-temp-input" className="sr-only">
                Nilai Suhu Uji Coba
              </label>
              <input
                id="test-temp-input"
                type="text"
                value={testTempInput}
                onChange={(e) => setTestTempInput(e.target.value)}
                placeholder="Contoh: 27.6"
                className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-slate-400"
              />
              <button
                type="submit"
                disabled={!isConnected}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white dark:focus-visible:outline-slate-200 whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Kirim Suhu
              </button>
            </form>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Log Aktivitas MQTT Terbaru
              </span>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLogs}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Bersihkan
                </button>
              )}
            </div>

            {logs.length === 0 ? (
              <p className="rounded-lg border border-slate-200/80 bg-slate-50 px-3.5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
                Belum ada log pesan MQTT pada sesi ini.
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 divide-y divide-slate-200/70 dark:border-slate-800 dark:bg-slate-950/70 dark:divide-slate-800">
                {logs.map((entry) => {
                  const dirLabel =
                    entry.direction === 'in'
                      ? 'MASUK'
                      : entry.direction === 'out'
                        ? 'KELUAR'
                        : 'SISTEM';
                  const dirClass =
                    entry.direction === 'in'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : entry.direction === 'out'
                        ? 'text-slate-900 dark:text-slate-100'
                        : 'text-amber-700 dark:text-amber-400';

                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-0.5 px-3 py-2 font-mono text-[11px] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                          {entry.timestamp}
                        </span>
                        <span className={`font-semibold shrink-0 ${dirClass}`}>{dirLabel}</span>
                        <span className="text-slate-600 dark:text-slate-400 truncate">
                          {entry.topic}
                        </span>
                      </div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 break-all sm:text-right shrink-0">
                        {entry.payload}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
