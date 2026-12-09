import {
  AlertCircle,
  Box,
  Clock,
  Cpu,
  LayoutDashboard,
  Loader2,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Wifi,
} from 'lucide-react';
import type {ConnectionStatus, DashboardTab} from '../types/smartHome';

interface ConnectionBannerProps {
  status: ConnectionStatus;
  errorMessage: string | null;
  topicPrefix: string;
  onReconnect: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
}

const TABS: {id: DashboardTab; label: string; icon: typeof LayoutDashboard}[] = [
  {id: 'control', label: 'Kontrol & Suhu', icon: LayoutDashboard},
  {id: 'simulation', label: 'Simulasi 3D', icon: Box},
  {id: 'schedule', label: 'Jadwal & Timer', icon: Clock},
  {id: 'hardware', label: 'Kode & Wiring', icon: Cpu},
  {id: 'simulator', label: 'Simulator & Topik', icon: SlidersHorizontal},
];

export function ConnectionBanner({
  status,
  errorMessage,
  topicPrefix,
  onReconnect,
  isDark,
  onToggleTheme,
  activeTab,
  onTabChange,
}: ConnectionBannerProps) {
  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting';

  const bannerStyles = isConnected
    ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800/70 dark:text-emerald-200'
    : isConnecting
      ? 'bg-amber-50/90 border-amber-200 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800/70 dark:text-amber-200'
      : 'bg-red-50/90 border-red-200 text-red-950 dark:bg-red-950/40 dark:border-red-800/70 dark:text-red-200';

  const statusLabel = isConnected
    ? 'Terhubung'
    : isConnecting
      ? 'Menghubungkan'
      : 'Terputus / Error';

  const statusDetail = isConnected
    ? `wss://broker.hivemq.com:8884/mqtt · Prefix: ${topicPrefix}`
    : isConnecting
      ? 'Menyambung ke wss://broker.hivemq.com:8884/mqtt...'
      : errorMessage
        ? `${errorMessage} · Mencoba sambung ulang setiap 3 detik`
        : 'Koneksi terputus · Mencoba sambung ulang otomatis setiap 3 detik';

  return (
    <header className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl whitespace-nowrap">
            Panel Kontrol Smart Home
          </h1>

          {/* Mobile theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden whitespace-nowrap"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" aria-hidden="true" />
            )}
            <span>{isDark ? 'Terang' : 'Gelap'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Studio Navigation */}
          <nav
            aria-label="Navigasi Dasbor"
            className="flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900 lg:w-auto"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:focus-visible:outline-slate-200 lg:flex-initial whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Desktop theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            className="hidden min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:outline-slate-200 lg:inline-flex whitespace-nowrap"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Mode Terang</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                <span>Mode Gelap</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Full-width MQTT Connection Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-col gap-3 rounded-xl border px-4 py-3 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between ${bannerStyles}`}
      >
        <div className="flex items-start gap-3 sm:items-center min-w-0">
          <div className="mt-0.5 shrink-0 sm:mt-0">
            {isConnected ? (
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse"
                />
                <Wifi
                  className="h-4 w-4 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
              </div>
            ) : isConnecting ? (
              <Loader2
                className="h-4 w-4 animate-spin text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 text-red-700 dark:text-red-400"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-sm font-semibold">{statusLabel}</span>
              <span aria-hidden="true" className="text-xs opacity-40">
                ·
              </span>
              <span className="font-mono text-xs opacity-85 break-all">{statusDetail}</span>
            </div>
          </div>
        </div>

        {!isConnected && !isConnecting && (
          <button
            type="button"
            onClick={onReconnect}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:border-red-800/80 dark:bg-red-950/70 dark:text-red-200 dark:hover:bg-red-900/60 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Hubungkan Ulang
          </button>
        )}
      </div>
    </header>
  );
}
