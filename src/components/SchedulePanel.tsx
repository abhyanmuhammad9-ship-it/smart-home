import {useState, type FormEvent} from 'react';
import {
  CalendarClock,
  Clock,
  Power,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CountdownTimer,
  LampPowerState,
  LampSchedule,
  ScheduleExecutionLog,
  ScheduleTarget,
} from '../types/smartHome';
import {
  formatLocalClock,
  formatScheduleDays,
  formatScheduleTarget,
} from '../hooks/useLampScheduler';

interface SchedulePanelProps {
  nowMs: number;
  localClock: {
    timeStr: string;
    hhmm: string;
    dateStr: string;
  };
  isConnected: boolean;
  schedules: LampSchedule[];
  timers: CountdownTimer[];
  executionLogs: ScheduleExecutionLog[];
  onAddSchedule: (input: {
    label: string;
    target: ScheduleTarget;
    action: LampPowerState;
    time: string;
    days: number[];
  }) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
  onAddTimer: (target: ScheduleTarget, action: LampPowerState, durationMinutes: number) => void;
  onCancelTimer: (id: string) => void;
  onClearExecutionLogs: () => void;
}

const ORDERED_DAYS: {day: number; short: string}[] = [
  {day: 1, short: 'Sen'},
  {day: 2, short: 'Sel'},
  {day: 3, short: 'Rab'},
  {day: 4, short: 'Kam'},
  {day: 5, short: 'Jum'},
  {day: 6, short: 'Sab'},
  {day: 0, short: 'Min'},
];

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SchedulePanel({
  nowMs,
  localClock,
  isConnected,
  schedules,
  timers,
  executionLogs,
  onAddSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  onAddTimer,
  onCancelTimer,
  onClearExecutionLogs,
}: SchedulePanelProps) {
  // Daily schedule form state
  const [schedTarget, setSchedTarget] = useState<ScheduleTarget>('lampu1');
  const [schedAction, setSchedAction] = useState<LampPowerState>('ON');
  const [schedTime, setSchedTime] = useState<string>(() => localClock.hhmm);
  const [schedLabel, setSchedLabel] = useState<string>('');
  const [schedDays, setSchedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [schedError, setSchedError] = useState<string | null>(null);

  // Countdown timer form state
  const [timerTarget, setTimerTarget] = useState<ScheduleTarget>('lampu1');
  const [timerAction, setTimerAction] = useState<LampPowerState>('OFF');
  const [timerMinutes, setTimerMinutes] = useState<number>(15);

  const toggleDay = (day: number) => {
    setSchedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
    setSchedError(null);
  };

  const handleScheduleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!schedTime) {
      setSchedError('Silakan pilih jam eksekusi terlebih dahulu.');
      return;
    }
    if (schedDays.length === 0) {
      setSchedError('Pilih minimal satu hari aktif untuk jadwal.');
      return;
    }
    onAddSchedule({
      label: schedLabel,
      target: schedTarget,
      action: schedAction,
      time: schedTime,
      days: schedDays,
    });
    setSchedLabel('');
    setSchedError(null);
  };

  const handleTimerSubmit = (e: FormEvent) => {
    e.preventDefault();
    const safeMinutes = Number.isFinite(timerMinutes) ? Math.max(1, Math.min(720, timerMinutes)) : 15;
    onAddTimer(timerTarget, timerAction, safeMinutes);
  };

  const previewTargetTime = formatLocalClock(new Date(nowMs + Math.max(1, timerMinutes) * 60_000)).timeStr;

  return (
    <div className="space-y-5">
      {/* 1. Local Clock Overview */}
      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Waktu Lokal Perangkat · {localClock.dateStr}
            </p>
            <p
              data-testid="local-clock-display"
              className="font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums sm:text-3xl"
            >
              {localClock.timeStr}
            </p>
          </div>
        </div>

        <div className="text-xs font-medium">
          {isConnected ? (
            <span className="text-emerald-700 dark:text-emerald-400">
              Otomatisasi aktif · Broker siap menerima perintah
            </span>
          ) : (
            <span className="text-amber-700 dark:text-amber-400">
              Broker terputus · Jadwal akan berjalan saat terhubung
            </span>
          )}
        </div>
      </section>

      {/* 2. Creation Forms Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Form A: Jadwal Harian (Waktu Lokal) */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800/80">
            <CalendarClock className="h-4 w-4 text-slate-600 dark:text-slate-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Tambah Jadwal Harian
            </h2>
          </div>

          <form onSubmit={handleScheduleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="sched-target"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Perangkat
                </label>
                <select
                  id="sched-target"
                  value={schedTarget}
                  onChange={(e) => setSchedTarget(e.target.value as ScheduleTarget)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
                >
                  <option value="lampu1">Lampu 1</option>
                  <option value="lampu2">Lampu 2</option>
                  <option value="all">Semua Lampu</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sched-action"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Aksi Otomatis
                </label>
                <select
                  id="sched-action"
                  value={schedAction}
                  onChange={(e) => setSchedAction(e.target.value as LampPowerState)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
                >
                  <option value="ON">Nyalakan (ON)</option>
                  <option value="OFF">Matikan (OFF)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="sched-time"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Jam Lokal (WIB/Lokal)
                </label>
                <input
                  id="sched-time"
                  type="time"
                  value={schedTime}
                  onChange={(e) => setSchedTime(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sched-label"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Label (Opsional)
                </label>
                <input
                  id="sched-label"
                  type="text"
                  value={schedLabel}
                  onChange={(e) => setSchedLabel(e.target.value)}
                  placeholder="Mis. Lampu Malam"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-slate-400"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Hari Aktif
                </span>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSchedDays([0, 1, 2, 3, 4, 5, 6])}
                    className="text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    Setiap Hari
                  </button>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setSchedDays([1, 2, 3, 4, 5])}
                    className="text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    Hari Kerja
                  </button>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setSchedDays([0, 6])}
                    className="text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    Akhir Pekan
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {ORDERED_DAYS.map((d) => {
                  const active = schedDays.includes(d.day);
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => toggleDay(d.day)}
                      aria-pressed={active}
                      className={`min-h-[38px] rounded-lg border text-xs font-semibold transition-colors ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-600 dark:bg-emerald-600'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {schedError && (
              <p className="text-xs font-medium text-red-700 dark:text-red-400">{schedError}</p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
            >
              Simpan Jadwal
            </button>
          </form>
        </section>

        {/* Form B: Timer Hitung Mundur */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800/80">
              <Timer className="h-4 w-4 text-slate-600 dark:text-slate-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Timer Hitung Mundur
              </h2>
            </div>

            <form id="timer-form" onSubmit={handleTimerSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="timer-target"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Perangkat
                  </label>
                  <select
                    id="timer-target"
                    value={timerTarget}
                    onChange={(e) => setTimerTarget(e.target.value as ScheduleTarget)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
                  >
                    <option value="lampu1">Lampu 1</option>
                    <option value="lampu2">Lampu 2</option>
                    <option value="all">Semua Lampu</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="timer-action"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Aksi Setelah Selesai
                  </label>
                  <select
                    id="timer-action"
                    value={timerAction}
                    onChange={(e) => setTimerAction(e.target.value as LampPowerState)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
                  >
                    <option value="OFF">Matikan (OFF)</option>
                    <option value="ON">Nyalakan (ON)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Pilih Durasi Cepat
                </span>
                <div className="flex flex-wrap gap-2">
                  {[1, 5, 15, 30, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setTimerMinutes(mins)}
                      className={`min-h-[36px] rounded-lg border px-3 py-1 font-mono text-xs font-medium transition-colors ${
                        timerMinutes === mins
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {mins} mnt
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="timer-minutes"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Atau Masukkan Menit Kustom (1–720)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="timer-minutes"
                    type="number"
                    min={1}
                    max={720}
                    value={timerMinutes}
                    onChange={(e) => setTimerMinutes(Number.parseInt(e.target.value, 10) || 1)}
                    className="min-h-[42px] w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Eksekusi sekitar pukul <strong className="font-mono">{previewTargetTime}</strong>
                  </span>
                </div>
              </div>
            </form>
          </div>

          <button
            type="submit"
            form="timer-form"
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:hover:bg-emerald-500"
          >
            Mulai Timer
          </button>
        </section>
      </div>

      {/* 3. Active Countdown Timers */}
      {timers.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Timer Berjalan ({timers.length})
          </h3>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
            {timers.map((timer) => {
              const targetTime = formatLocalClock(new Date(timer.endsAt)).timeStr;
              const remaining = formatCountdown(timer.endsAt - nowMs);
              const isOn = timer.action === 'ON';

              return (
                <div
                  key={timer.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-lg font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {remaining}
                    </span>
                    <div className="space-y-0.5 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatScheduleTarget(timer.target)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                            isOn
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {timer.action}
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                        Berakhir pukul {targetTime} ({timer.durationMinutes} menit)
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCancelTimer(timer.id)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-red-50 hover:border-red-200 hover:text-red-700 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:border-red-800/70 dark:hover:text-red-300 whitespace-nowrap"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Batalkan
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Saved Daily Schedules */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daftar Jadwal Harian ({schedules.length})
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Disimpan lokal di peramban
          </span>
        </div>

        {schedules.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
            Belum ada jadwal otomatis tersimpan. Gunakan formulir Tambah Jadwal Harian di atas
            untuk menjadwalkan Lampu 1 atau Lampu 2.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
            {schedules.map((sched) => {
              const isOn = sched.action === 'ON';
              return (
                <div
                  key={sched.id}
                  className={`flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between ${
                    sched.enabled ? '' : 'opacity-55'
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="font-mono text-xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                      {sched.time}
                    </span>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {formatScheduleTarget(sched.target)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                            isOn
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <Power className="h-2.5 w-2.5" aria-hidden="true" />
                          {sched.action}
                        </span>
                        {sched.label && (
                          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            · {sched.label}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatScheduleDays(sched.days)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleSchedule(sched.id)}
                      aria-pressed={sched.enabled}
                      className={`inline-flex min-h-[36px] items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        sched.enabled
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {sched.enabled ? 'Aktif' : 'Nonaktif'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteSchedule(sched.id)}
                      aria-label={`Hapus jadwal ${sched.time}`}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:border-red-800/70 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Recent Automated Executions */}
      {executionLogs.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Riwayat Eksekusi Otomatis
            </h3>
            <button
              type="button"
              onClick={onClearExecutionLogs}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              Bersihkan
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {executionLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-baseline gap-2.5 text-xs"
              >
                <span className="font-mono text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                  {log.timestamp}
                </span>
                <span
                  className={
                    log.success
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-700 dark:text-red-400'
                  }
                >
                  {log.message}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
