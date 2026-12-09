import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import mqtt, {type MqttClient} from 'mqtt';
import type {
  ConnectionStatus,
  LampId,
  LampPowerState,
  LampStatus,
  MqttLogEntry,
  TemperatureStatus,
} from '../types/smartHome';
import {
  BROKER_URL,
  DEFAULT_TOPIC_PREFIX,
  buildTopics,
  formatTimeNow,
  loadStoredTopicPrefix,
  parseTemperaturePayload,
  sanitizeTopicPrefix,
  saveStoredTopicPrefix,
} from '../utils/mqttHelpers';

const MAX_TEMP_HISTORY = 30;

const INITIAL_TEMPERATURE: TemperatureStatus = {
  value: null,
  formatted: '--',
  lastUpdated: null,
  invalidWarning: null,
  history: [],
};

const INITIAL_LAMPS: Record<LampId, LampStatus> = {
  lampu1: {state: null, pendingTarget: null, lastUpdated: null},
  lampu2: {state: null, pendingTarget: null, lastUpdated: null},
};

const MAX_LOG_ENTRIES = 25;

export function useSmartHomeMqtt() {
  const [topicPrefix, setTopicPrefix] = useState<string>(() => loadStoredTopicPrefix());
  const topics = useMemo(() => buildTopics(topicPrefix), [topicPrefix]);
  const topicsRef = useRef(topics);
  topicsRef.current = topics;

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [temperature, setTemperature] = useState<TemperatureStatus>(INITIAL_TEMPERATURE);
  const [lamps, setLamps] = useState<Record<LampId, LampStatus>>(INITIAL_LAMPS);
  const [logs, setLogs] = useState<MqttLogEntry[]>([]);

  const clientRef = useRef<MqttClient | null>(null);
  const pendingTimersRef = useRef<Partial<Record<LampId, number>>>({});
  const isUnmountingRef = useRef(false);

  const appendLog = useCallback(
    (direction: MqttLogEntry['direction'], topic: string, payload: string) => {
      const entry: MqttLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: formatTimeNow(),
        direction,
        topic,
        payload,
      };
      setLogs((prev) => [entry, ...prev].slice(0, MAX_LOG_ENTRIES));
    },
    []
  );

  const subscribeToCurrentTopics = useCallback(
    (client: MqttClient) => {
      const active = topicsRef.current;
      client.subscribe(active.lampu1, {qos: 1}, (err) => {
        if (err) {
          appendLog('system', active.lampu1, `Gagal subscribe: ${err.message}`);
        }
      });
      client.subscribe(active.lampu2, {qos: 1}, (err) => {
        if (err) {
          appendLog('system', active.lampu2, `Gagal subscribe: ${err.message}`);
        }
      });
      client.subscribe(active.suhu, {qos: 0}, (err) => {
        if (err) {
          appendLog('system', active.suhu, `Gagal subscribe: ${err.message}`);
        }
      });
    },
    [appendLog]
  );

  useEffect(() => {
    isUnmountingRef.current = false;
    const clientId = `smarthome_web_${Math.random().toString(16).slice(2, 10)}`;

    setConnectionStatus('connecting');
    setErrorMessage(null);

    const client = mqtt.connect(BROKER_URL, {
      clientId,
      clean: true,
      reconnectPeriod: 3000, // Auto-reconnect every 3 seconds (FR-01.3)
      connectTimeout: 6000,
      keepalive: 30,
      resubscribe: false,
    });

    clientRef.current = client;

    client.on('connect', () => {
      if (isUnmountingRef.current) return;
      setConnectionStatus('connected');
      setErrorMessage(null);
      appendLog('system', BROKER_URL, 'Terhubung ke broker MQTT');
      subscribeToCurrentTopics(client);
    });

    client.on('reconnect', () => {
      if (isUnmountingRef.current) return;
      setConnectionStatus('connecting');
      setErrorMessage(null);
    });

    client.on('offline', () => {
      if (isUnmountingRef.current) return;
      setConnectionStatus('disconnected');
    });

    client.on('close', () => {
      if (isUnmountingRef.current) return;
      setConnectionStatus((prev) => (prev === 'error' ? 'error' : 'disconnected'));
    });

    client.on('error', (err) => {
      if (isUnmountingRef.current) return;
      setConnectionStatus('error');
      setErrorMessage(err?.message || 'Gagal terhubung ke broker MQTT');
      appendLog('system', BROKER_URL, `Error koneksi: ${err?.message || 'Tidak diketahui'}`);
    });

    client.on('message', (incomingTopic, payloadBuffer) => {
      if (isUnmountingRef.current) return;
      const rawPayload = payloadBuffer.toString();
      const active = topicsRef.current;
      const timestamp = formatTimeNow();

      appendLog('in', incomingTopic, rawPayload || '(kosong)');

      if (incomingTopic === active.lampu1 || incomingTopic === active.lampu2) {
        const lampId: LampId = incomingTopic === active.lampu1 ? 'lampu1' : 'lampu2';
        const normalized = rawPayload.trim().toUpperCase();

        if (normalized === 'ON' || normalized === 'OFF') {
          const timerId = pendingTimersRef.current[lampId];
          if (timerId) {
            window.clearTimeout(timerId);
            delete pendingTimersRef.current[lampId];
          }
          setLamps((prev) => ({
            ...prev,
            [lampId]: {
              state: normalized,
              pendingTarget: null,
              lastUpdated: timestamp,
            },
          }));
        }
        return;
      }

      if (incomingTopic === active.suhu) {
        const parsed = parseTemperaturePayload(rawPayload);
        if (parsed.valid && parsed.numericValue !== undefined && parsed.formatted) {
          const numericVal = parsed.numericValue;
          const formattedVal = parsed.formatted;
          setTemperature((prev) => ({
            value: numericVal,
            formatted: formattedVal,
            lastUpdated: timestamp,
            invalidWarning: null,
            history: [...prev.history, {value: numericVal, timestamp}].slice(-MAX_TEMP_HISTORY),
          }));
        } else {
          const preview = rawPayload.trim() ? `"${rawPayload.trim().slice(0, 24)}"` : '(kosong)';
          setTemperature((prev) => ({
            ...prev,
            invalidWarning: `Payload suhu tidak valid (${preview}) pada ${timestamp}. Nilai terakhir dipertahankan.`,
          }));
        }
      }
    });

    return () => {
      isUnmountingRef.current = true;
      Object.values(pendingTimersRef.current).forEach((id) => {
        if (id) window.clearTimeout(id);
      });
      pendingTimersRef.current = {};
      client.end(true);
      clientRef.current = null;
    };
  }, [appendLog, subscribeToCurrentTopics]);

  const publishLampCommand = useCallback(
    (lampId: LampId, targetState: LampPowerState) => {
      const client = clientRef.current;
      if (!client || !client.connected) {
        return;
      }

      const targetTopic = topicsRef.current[lampId];

      const existingTimer = pendingTimersRef.current[lampId];
      if (existingTimer) {
        window.clearTimeout(existingTimer);
      }

      setLamps((prev) => ({
        ...prev,
        [lampId]: {
          ...prev[lampId],
          pendingTarget: targetState,
        },
      }));

      // Safety timeout in case broker feedback fails to arrive
      pendingTimersRef.current[lampId] = window.setTimeout(() => {
        setLamps((prev) => ({
          ...prev,
          [lampId]: {
            ...prev[lampId],
            pendingTarget: null,
          },
        }));
        delete pendingTimersRef.current[lampId];
      }, 6000);

      client.publish(targetTopic, targetState, {qos: 1, retain: true}, (err) => {
        if (err) {
          const timerId = pendingTimersRef.current[lampId];
          if (timerId) {
            window.clearTimeout(timerId);
            delete pendingTimersRef.current[lampId];
          }
          setLamps((prev) => ({
            ...prev,
            [lampId]: {
              ...prev[lampId],
              pendingTarget: null,
            },
          }));
          appendLog('system', targetTopic, `Gagal kirim perintah ${targetState}: ${err.message}`);
          return;
        }
        appendLog('out', targetTopic, targetState);
      });
    },
    [appendLog]
  );

  const publishTestTemperature = useCallback(
    (rawPayload: string): boolean => {
      const client = clientRef.current;
      if (!client || !client.connected) {
        return false;
      }

      const suhuTopic = topicsRef.current.suhu;
      client.publish(suhuTopic, rawPayload, {qos: 0, retain: true}, (err) => {
        if (err) {
          appendLog('system', suhuTopic, `Gagal kirim uji suhu: ${err.message}`);
          return;
        }
        appendLog('out', suhuTopic, rawPayload || '(kosong)');
      });
      return true;
    },
    [appendLog]
  );

  const updateTopicPrefix = useCallback(
    (nextRawPrefix: string): {ok: boolean; error?: string} => {
      const checked = sanitizeTopicPrefix(nextRawPrefix);
      if (!checked.valid) {
        return {ok: false, error: checked.error};
      }

      const nextPrefix = checked.value;
      if (nextPrefix === topicPrefix) {
        return {ok: true};
      }

      const previousTopics = topicsRef.current;
      const nextTopics = buildTopics(nextPrefix);
      topicsRef.current = nextTopics;

      const client = clientRef.current;
      if (client && client.connected) {
        client.unsubscribe([previousTopics.lampu1, previousTopics.lampu2, previousTopics.suhu]);
      }

      Object.values(pendingTimersRef.current).forEach((id) => {
        if (id) window.clearTimeout(id);
      });
      pendingTimersRef.current = {};

      setTemperature(INITIAL_TEMPERATURE);
      setLamps(INITIAL_LAMPS);
      setTopicPrefix(nextPrefix);
      saveStoredTopicPrefix(nextPrefix);

      appendLog('system', nextPrefix, `Prefix topik diubah ke "${nextPrefix}"`);

      if (client && client.connected) {
        subscribeToCurrentTopics(client);
      }

      return {ok: true};
    },
    [appendLog, subscribeToCurrentTopics, topicPrefix]
  );

  const resetTopicPrefix = useCallback(() => {
    return updateTopicPrefix(DEFAULT_TOPIC_PREFIX);
  }, [updateTopicPrefix]);

  const manualReconnect = useCallback(() => {
    const client = clientRef.current;
    if (!client) return;
    setConnectionStatus('connecting');
    setErrorMessage(null);
    appendLog('system', BROKER_URL, 'Mencoba menghubungkan ulang secara manual...');
    client.reconnect();
  }, [appendLog]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  return {
    brokerUrl: BROKER_URL,
    connectionStatus,
    errorMessage,
    topicPrefix,
    topics,
    temperature,
    lamps,
    logs,
    publishLampCommand,
    publishTestTemperature,
    updateTopicPrefix,
    resetTopicPrefix,
    manualReconnect,
    clearLogs,
  };
}
