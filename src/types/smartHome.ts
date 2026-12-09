export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export type LampId = 'lampu1' | 'lampu2';

export type LampPowerState = 'ON' | 'OFF';

export type DashboardTab = 'control' | 'simulation' | 'schedule' | 'hardware' | 'simulator';

export interface LampStatus {
  state: LampPowerState | null;
  pendingTarget: LampPowerState | null;
  lastUpdated: string | null;
}

export interface TemperaturePoint {
  value: number;
  timestamp: string;
}

export interface TemperatureStatus {
  value: number | null;
  formatted: string;
  lastUpdated: string | null;
  invalidWarning: string | null;
  history: TemperaturePoint[];
}

export interface TopicMap {
  lampu1: string;
  lampu2: string;
  suhu: string;
}

export interface MqttLogEntry {
  id: string;
  timestamp: string;
  direction: 'in' | 'out' | 'system';
  topic: string;
  payload: string;
}

export interface HardwareConfig {
  board: 'esp32' | 'esp8266';
  sensor: 'DHT11' | 'DHT22';
  wifiMode: 'STA' | 'AP_STA';
  ssid: string;
  password: string;
  pinLamp1: string;
  pinLamp2: string;
  pinDht: string;
}

export type ScheduleTarget = 'lampu1' | 'lampu2' | 'all';

export interface LampSchedule {
  id: string;
  label: string;
  target: ScheduleTarget;
  action: LampPowerState;
  time: string; // 24-hour "HH:MM"
  days: number[]; // 0 (Minggu) .. 6 (Sabtu)
  enabled: boolean;
  lastTriggeredKey: string | null;
}

export interface CountdownTimer {
  id: string;
  target: ScheduleTarget;
  action: LampPowerState;
  durationMinutes: number;
  endsAt: number;
}

export interface ScheduleExecutionLog {
  id: string;
  timestamp: string;
  message: string;
  success: boolean;
}
