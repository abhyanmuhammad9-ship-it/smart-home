import type {TopicMap} from '../types/smartHome';

export const BROKER_URL = 'wss://broker.hivemq.com:8884/mqtt';
export const DEFAULT_TOPIC_PREFIX = 'iot_rumah_2026/rumah';
export const STORAGE_KEY_PREFIX = 'smart_home_mqtt_topic_prefix_v1';

export function sanitizeTopicPrefix(rawInput: string): {
  valid: boolean;
  value: string;
  error?: string;
} {
  const cleaned = rawInput
    .trim()
    .replace(/\/+/g, '/')
    .replace(/^\/+|\/+$/g, '');

  if (!cleaned) {
    return {
      valid: false,
      value: '',
      error: 'Prefix topik tidak boleh kosong.',
    };
  }

  if (cleaned.includes('#') || cleaned.includes('+')) {
    return {
      valid: false,
      value: cleaned,
      error: 'Prefix topik tidak boleh mengandung karakter wildcard MQTT (# atau +).',
    };
  }

  if (/\s/.test(cleaned)) {
    return {
      valid: false,
      value: cleaned,
      error: 'Prefix topik tidak boleh mengandung spasi.',
    };
  }

  return {
    valid: true,
    value: cleaned,
  };
}

export function buildTopics(prefix: string): TopicMap {
  return {
    lampu1: `${prefix}/lampu1`,
    lampu2: `${prefix}/lampu2`,
    suhu: `${prefix}/suhu`,
  };
}

export function parseTemperaturePayload(rawPayload: string): {
  valid: boolean;
  numericValue?: number;
  formatted?: string;
} {
  const trimmed = rawPayload.trim();
  if (!trimmed) {
    return {valid: false};
  }

  // Strict numeric check (optional leading sign, digits, optional decimal)
  const strictNumberRegex = /^[+-]?\d+(\.\d+)?$/;
  if (!strictNumberRegex.test(trimmed)) {
    return {valid: false};
  }

  const parsed = Number.parseFloat(trimmed);
  if (!Number.isFinite(parsed)) {
    return {valid: false};
  }

  return {
    valid: true,
    numericValue: parsed,
    formatted: parsed.toFixed(1),
  };
}

export function formatTimeNow(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

export function loadStoredTopicPrefix(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_PREFIX);
    if (!saved) return DEFAULT_TOPIC_PREFIX;
    const checked = sanitizeTopicPrefix(saved);
    return checked.valid ? checked.value : DEFAULT_TOPIC_PREFIX;
  } catch {
    return DEFAULT_TOPIC_PREFIX;
  }
}

export function saveStoredTopicPrefix(prefix: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_PREFIX, prefix);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}
