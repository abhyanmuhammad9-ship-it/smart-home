import {useCallback, useEffect, useState} from 'react';
import {Clock} from 'lucide-react';
import {ConnectionBanner} from './components/ConnectionBanner';
import {VoiceControlCard} from './components/VoiceControlCard';
import {TemperatureCard} from './components/TemperatureCard';
import {LampControlCard} from './components/LampControlCard';
import {SmartHome3DView} from './components/SmartHome3DView';
import {SchedulePanel} from './components/SchedulePanel';
import {HardwareStudio} from './components/HardwareStudio';
import {SimulatorPanel} from './components/SimulatorPanel';
import {useSmartHomeMqtt} from './hooks/useSmartHomeMqtt';
import {useTheme} from './hooks/useTheme';
import {useVoiceControl} from './hooks/useVoiceControl';
import {useLampScheduler} from './hooks/useLampScheduler';
import type {DashboardTab} from './types/smartHome';

export default function App() {
  const {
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
  } = useSmartHomeMqtt();

  const {isDark, toggleTheme, setThemeMode} = useTheme();
  const [activeTab, setActiveTab] = useState<DashboardTab>('control');
  const isConnected = connectionStatus === 'connected';

  // Local state for 3D Room AC simulation (keeps MQTT topics strictly aligned with Lampu 1, Lampu 2, Suhu)
  const [acState, setAcState] = useState<{on: boolean; temp: number}>(() => {
    try {
      const saved = window.localStorage.getItem('smart_home_3d_ac_state_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as {on?: boolean; temp?: number};
        return {
          on: Boolean(parsed.on),
          temp:
            typeof parsed.temp === 'number' && parsed.temp >= 16 && parsed.temp <= 30
              ? Math.round(parsed.temp)
              : 22,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return {on: false, temp: 22};
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('smart_home_3d_ac_state_v1', JSON.stringify(acState));
    } catch {
      // Ignore storage errors
    }
  }, [acState]);

  const handleToggleAc = useCallback(() => {
    setAcState((prev) => ({...prev, on: !prev.on}));
  }, []);

  const handleChangeAcTemp = useCallback((delta: number) => {
    setAcState((prev) => ({
      ...prev,
      temp: Math.min(30, Math.max(16, prev.temp + delta)),
    }));
  }, []);

  const handleAcVoiceCommand = useCallback(
    (target?: 'ON' | 'OFF', temp?: number) => {
      setAcState((prev) => ({
        on: target ? target === 'ON' : prev.on,
        temp: temp !== undefined ? Math.min(30, Math.max(16, temp)) : prev.temp,
      }));
    },
    [],
  );

  const voice = useVoiceControl({
    isConnected,
    temperature,
    onLampCommand: publishLampCommand,
    onAcCommand: handleAcVoiceCommand,
    onThemeChange: setThemeMode,
    onNavigateTab: setActiveTab,
  });

  const scheduler = useLampScheduler({
    isConnected,
    onPublishLamp: publishLampCommand,
  });

  const activeAutomationCount = scheduler.activeScheduleCount + scheduler.timers.length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-150">
      <main className="mx-auto w-full max-w-[960px] px-4 py-6 sm:px-6 sm:py-10">
        <div className="space-y-5">
          {/* Header, Tab Navigation & Banner Status Koneksi */}
          <ConnectionBanner
            status={connectionStatus}
            errorMessage={errorMessage}
            topicPrefix={topicPrefix}
            onReconnect={manualReconnect}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />

          {/* Kontrol Berbasis Suara (Terintegrasi di dock pada mode 3D) */}
          {activeTab !== 'simulation' && (
            <VoiceControlCard
              isSupported={voice.isSupported}
              isListening={voice.isListening}
              continuousMode={voice.continuousMode}
              onContinuousChange={voice.setContinuousMode}
              speechOutputEnabled={voice.speechOutputEnabled}
              onSpeechOutputChange={voice.setSpeechOutputEnabled}
              interimTranscript={voice.interimTranscript}
              lastTranscript={voice.lastTranscript}
              feedback={voice.feedback}
              onToggleListening={voice.toggleListening}
              onExecuteText={voice.executeTranscript}
            />
          )}

          {activeTab === 'control' && (
            <div className="space-y-5">
              {/* Kartu Utama: Monitoring Suhu & Grafik Riwayat */}
              <TemperatureCard temperature={temperature} topic={topics.suhu} />

              {/* Grid 2 Kolom: Kontrol Lampu 1 & Lampu 2 */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <LampControlCard
                  lampId="lampu1"
                  label="Lampu 1"
                  subtitle="Ruang Utama"
                  topic={topics.lampu1}
                  status={lamps.lampu1}
                  isConnected={isConnected}
                  onCommand={publishLampCommand}
                />

                <LampControlCard
                  lampId="lampu2"
                  label="Lampu 2"
                  subtitle="Area Kerja"
                  topic={topics.lampu2}
                  status={lamps.lampu2}
                  isConnected={isConnected}
                  onCommand={publishLampCommand}
                />
              </div>

              {/* Quick Schedule / Local Clock Status Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
                  <Clock className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                  <span className="font-mono tabular-nums font-medium">
                    {scheduler.localClock.timeStr}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span>
                    {activeAutomationCount > 0
                      ? `${scheduler.activeScheduleCount} jadwal aktif · ${scheduler.timers.length} timer berjalan`
                      : 'Belum ada jadwal atau timer otomatis aktif'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="font-semibold text-slate-900 underline-offset-4 hover:underline dark:text-emerald-400 whitespace-nowrap"
                >
                  Atur Jadwal &amp; Timer
                </button>
              </div>
            </div>
          )}

          {activeTab === 'simulation' && (
            <SmartHome3DView
              isConnected={isConnected}
              isDark={isDark}
              temperature={temperature}
              lamps={lamps}
              onLampCommand={publishLampCommand}
              acOn={acState.on}
              acTargetTemp={acState.temp}
              onToggleAc={handleToggleAc}
              onChangeAcTemp={handleChangeAcTemp}
              voiceIsSupported={voice.isSupported}
              voiceIsListening={voice.isListening}
              voiceTranscript={voice.interimTranscript || voice.lastTranscript}
              onToggleVoice={voice.toggleListening}
            />
          )}

          {activeTab === 'schedule' && (
            <SchedulePanel
              nowMs={scheduler.nowMs}
              localClock={scheduler.localClock}
              isConnected={isConnected}
              schedules={scheduler.schedules}
              timers={scheduler.timers}
              executionLogs={scheduler.executionLogs}
              onAddSchedule={scheduler.addSchedule}
              onToggleSchedule={scheduler.toggleSchedule}
              onDeleteSchedule={scheduler.deleteSchedule}
              onAddTimer={scheduler.addTimer}
              onCancelTimer={scheduler.cancelTimer}
              onClearExecutionLogs={scheduler.clearExecutionLogs}
            />
          )}

          {activeTab === 'hardware' && <HardwareStudio topics={topics} />}

          {activeTab === 'simulator' && (
            <SimulatorPanel
              topicPrefix={topicPrefix}
              topics={topics}
              isConnected={isConnected}
              logs={logs}
              onUpdatePrefix={updateTopicPrefix}
              onResetPrefix={resetTopicPrefix}
              onPublishTestTemp={publishTestTemperature}
              onClearLogs={clearLogs}
            />
          )}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
            <span className="font-mono">broker.hivemq.com · MQTT over WSS</span>
            <span className="font-mono">Prefix aktif: {topicPrefix}</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
