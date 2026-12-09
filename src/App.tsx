import {useState} from 'react';
import {ConnectionBanner} from './components/ConnectionBanner';
import {TemperatureCard} from './components/TemperatureCard';
import {LampControlCard} from './components/LampControlCard';
import {HardwareStudio} from './components/HardwareStudio';
import {SimulatorPanel} from './components/SimulatorPanel';
import {useSmartHomeMqtt} from './hooks/useSmartHomeMqtt';
import {useTheme} from './hooks/useTheme';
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

  const {isDark, toggleTheme} = useTheme();
  const [activeTab, setActiveTab] = useState<DashboardTab>('control');
  const isConnected = connectionStatus === 'connected';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-150">
      <main className="mx-auto w-full max-w-[920px] px-4 py-6 sm:px-6 sm:py-10">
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
            </div>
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
