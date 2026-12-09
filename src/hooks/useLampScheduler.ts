import {useCallback, useEffect, useRef, useState} from 'react';
import type {
  CountdownTimer,
  LampId,
  LampPowerState,
  LampSchedule,
  ScheduleExecutionLog,
  ScheduleTarget,
} from '../types/smartHome';

const STORAGE_KEY_SCHEDULES = 'smart_home_schedules_v1';
const STORAGE_KEY_TIMERS = 'smart_home_timers_v1';

const DAY_NAMES_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const FULL_DAY_NAMES_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];
const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatScheduleTarget(target: ScheduleTarget): string {
  if (target === 'lampu1') return 'Lampu 1';
  if (target === 'lampu2') return 'Lampu 2';
  return 'Semua Lampu';
}

export function formatScheduleDays(days: number[]): string {
  if (days.length === 7) return 'Setiap hari';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.join(',') === '1,2,3,4,5') return 'Hari kerja (Sen–Jum)';
  if (sorted.join(',') === '0,6') return 'Akhir pekan (Sab–Min)';
  // Order starting Monday -> Sunday for readable display
  const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => sorted.includes(d));
  return ordered.map((d) => DAY_NAMES_ID[d]).join(', ');
}

export function formatLocalClock(date: Date): {
  timeStr: string;
  hhmm: string;
  dateStr: string;
  minuteKey: string;
  dayOfWeek: number;
} {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const dayOfWeek = date.getDay();

  return {
    timeStr: `${hh}:${mm}:${ss}`,
    hhmm: `${hh}:${mm}`,
    dateStr: `${FULL_DAY_NAMES_ID[dayOfWeek]}, ${date.getDate()} ${MONTH_NAMES_ID[date.getMonth()]} ${year}`,
    minuteKey: `${year}-${month}-${day} ${hh}:${mm}`,
    dayOfWeek,
  };
}

function loadSchedules(): LampSchedule[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SCHEDULES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LampSchedule =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.time === 'string' &&
        Array.isArray(item.days)
    );
  } catch {
    return [];
  }
}

function loadTimers(): CountdownTimer[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TIMERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter(
      (item): item is CountdownTimer =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.endsAt === 'number' &&
        item.endsAt > now
    );
  } catch {
    return [];
  }
}

interface UseLampSchedulerOptions {
  isConnected: boolean;
  onPublishLamp: (lampId: LampId, target: LampPowerState) => void;
}

export function useLampScheduler({isConnected, onPublishLamp}: UseLampSchedulerOptions) {
  const [schedules, setSchedules] = useState<LampSchedule[]>(loadSchedules);
  const [timers, setTimers] = useState<CountdownTimer[]>(loadTimers);
  const [executionLogs, setExecutionLogs] = useState<ScheduleExecutionLog[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const stateRef = useRef({
    schedules,
    timers,
    isConnected,
    onPublishLamp,
  });
  stateRef.current = {schedules, timers, isConnected, onPublishLamp};

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(schedules));
    } catch {
      // Ignore storage errors
    }
  }, [schedules]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_TIMERS, JSON.stringify(timers));
    } catch {
      // Ignore storage errors
    }
  }, [timers]);

  const dispatchTarget = useCallback(
    (target: ScheduleTarget, action: LampPowerState, sourceLabel: string, timeStr: string) => {
      const ctx = stateRef.current;
      const targetName = formatScheduleTarget(target);
      const actionVerb = action === 'ON' ? 'dinyalakan' : 'dimatikan';

      if (!ctx.isConnected) {
        setExecutionLogs((prev) =>
          [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              timestamp: timeStr,
              message: `${sourceLabel}: Gagal ${actionVerb === 'dinyalakan' ? 'menyalakan' : 'mematikan'} ${targetName} (broker MQTT terputus).`,
              success: false,
            },
            ...prev,
          ].slice(0, 12)
        );
        return;
      }

      if (target === 'lampu1' || target === 'all') {
        ctx.onPublishLamp('lampu1', action);
      }
      if (target === 'lampu2' || target === 'all') {
        ctx.onPublishLamp('lampu2', action);
      }

      setExecutionLogs((prev) =>
        [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: timeStr,
            message: `${sourceLabel}: ${targetName} ${actionVerb} otomatis (${action}).`,
            success: true,
          },
          ...prev,
        ].slice(0, 12)
      );
    },
    []
  );

  useEffect(() => {
    const tick = () => {
      const currentNowMs = Date.now();
      setNowMs(currentNowMs);

      const nowDate = new Date(currentNowMs);
      const clock = formatLocalClock(nowDate);
      const {schedules: currentSchedules, timers: currentTimers} = stateRef.current;

      // 1. Evaluate daily schedules matching local day & HH:MM
      const dueSchedules = currentSchedules.filter(
        (s) =>
          s.enabled &&
          s.days.includes(clock.dayOfWeek) &&
          s.time === clock.hhmm &&
          s.lastTriggeredKey !== clock.minuteKey
      );

      if (dueSchedules.length > 0) {
        const dueIds = new Set(dueSchedules.map((s) => s.id));
        setSchedules((prev) =>
          prev.map((s) =>
            dueIds.has(s.id) ? {...s, lastTriggeredKey: clock.minuteKey} : s
          )
        );

        dueSchedules.forEach((sched) => {
          const label = sched.label.trim() ? `Jadwal "${sched.label}"` : `Jadwal ${sched.time}`;
          dispatchTarget(sched.target, sched.action, label, clock.timeStr);
        });
      }

      // 2. Evaluate active countdown timers
      const expiredTimers = currentTimers.filter((t) => currentNowMs >= t.endsAt);
      if (expiredTimers.length > 0) {
        const expiredIds = new Set(expiredTimers.map((t) => t.id));
        setTimers((prev) => prev.filter((t) => !expiredIds.has(t.id)));

        expiredTimers.forEach((timer) => {
          dispatchTarget(
            timer.target,
            timer.action,
            `Timer ${timer.durationMinutes} menit`,
            clock.timeStr
          );
        });
      }
    };

    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [dispatchTarget]);

  const addSchedule = useCallback(
    (input: {
      label: string;
      target: ScheduleTarget;
      action: LampPowerState;
      time: string;
      days: number[];
    }) => {
      const next: LampSchedule = {
        id: `sched_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: input.label.trim(),
        target: input.target,
        action: input.action,
        time: input.time,
        days: input.days.length > 0 ? input.days : [0, 1, 2, 3, 4, 5, 6],
        enabled: true,
        lastTriggeredKey: null,
      };
      setSchedules((prev) =>
        [...prev, next].sort((a, b) => a.time.localeCompare(b.time))
      );
    },
    []
  );

  const toggleSchedule = useCallback((id: string) => {
    setSchedules((prev) =>
      prev.map((s) => (s.id === id ? {...s, enabled: !s.enabled} : s))
    );
  }, []);

  const deleteSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const addTimer = useCallback(
    (target: ScheduleTarget, action: LampPowerState, durationMinutes: number) => {
      const clampedMinutes = Math.max(1, Math.min(720, Math.round(durationMinutes)));
      const next: CountdownTimer = {
        id: `timer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        target,
        action,
        durationMinutes: clampedMinutes,
        endsAt: Date.now() + clampedMinutes * 60_000,
      };
      setTimers((prev) => [...prev, next].sort((a, b) => a.endsAt - b.endsAt));
    },
    []
  );

  const cancelTimer = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearExecutionLogs = useCallback(() => {
    setExecutionLogs([]);
  }, []);

  const localClock = formatLocalClock(new Date(nowMs));
  const activeScheduleCount = schedules.filter((s) => s.enabled).length;

  return {
    nowMs,
    localClock,
    schedules,
    timers,
    executionLogs,
    activeScheduleCount,
    addSchedule,
    toggleSchedule,
    deleteSchedule,
    addTimer,
    cancelTimer,
    clearExecutionLogs,
  };
}
