import {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Cable,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import type {HardwareConfig, TopicMap} from '../types/smartHome';
import {DEFAULT_HARDWARE_CONFIG, generateArduinoSketch} from '../utils/arduinoGenerator';

interface HardwareStudioProps {
  topics: TopicMap;
}

export function HardwareStudio({topics}: HardwareStudioProps) {
  const [config, setConfig] = useState<HardwareConfig>(DEFAULT_HARDWARE_CONFIG.esp32);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  const sketchCode = useMemo(() => generateArduinoSketch(config, topics), [config, topics]);
  const filename = `smart_home_${config.board}_mqtt.ino`;

  const boardLabel = config.board.toUpperCase();
  const pinPrefix = config.board === 'esp32' ? 'GPIO ' : '';
  const powerPin = config.board === 'esp32' ? 'VIN (5V)' : 'VU / VIN (5V)';

  const handleBoardChange = (nextBoard: 'esp32' | 'esp8266') => {
    if (nextBoard === config.board) return;
    const defaults = DEFAULT_HARDWARE_CONFIG[nextBoard];
    setConfig((prev) => ({
      ...prev,
      board: nextBoard,
      pinLamp1: defaults.pinLamp1,
      pinLamp2: defaults.pinLamp2,
      pinDht: defaults.pinDht,
    }));
  };

  const handleReset = () => {
    setConfig(DEFAULT_HARDWARE_CONFIG[config.board]);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sketchCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownload = () => {
    const blob = new Blob([sketchCode], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const pinoutRows = [
    {
      component: 'Modul Relay 2 Channel',
      modulePin: 'VCC',
      boardPin: powerPin,
      wireName: 'Merah',
      wireColor: 'bg-red-500',
      purpose: 'Suplai daya 5V untuk koil relay',
    },
    {
      component: 'Modul Relay 2 Channel',
      modulePin: 'GND',
      boardPin: 'GND',
      wireName: 'Hitam',
      wireColor: 'bg-slate-800 dark:bg-slate-300',
      purpose: 'Ground bersama rangkaian',
    },
    {
      component: 'Relay Channel 1 (Lampu 1)',
      modulePin: 'IN1',
      boardPin: `${pinPrefix}${config.pinLamp1 || '-'}`,
      wireName: 'Kuning',
      wireColor: 'bg-amber-500',
      purpose: `Sinyal kontrol topik ${topics.lampu1}`,
    },
    {
      component: 'Relay Channel 2 (Lampu 2)',
      modulePin: 'IN2',
      boardPin: `${pinPrefix}${config.pinLamp2 || '-'}`,
      wireName: 'Biru',
      wireColor: 'bg-sky-500',
      purpose: `Sinyal kontrol topik ${topics.lampu2}`,
    },
    {
      component: `Sensor Suhu ${config.sensor}`,
      modulePin: 'VCC (+)',
      boardPin: '3V3 (3.3V)',
      wireName: 'Oranye',
      wireColor: 'bg-orange-500',
      purpose: 'Daya sensor 3.3V stabil',
    },
    {
      component: `Sensor Suhu ${config.sensor}`,
      modulePin: 'DATA (OUT)',
      boardPin: `${pinPrefix}${config.pinDht || '-'}`,
      wireName: 'Hijau',
      wireColor: 'bg-emerald-500',
      purpose: `Pembacaan data suhu topik ${topics.suhu}`,
    },
    {
      component: `Sensor Suhu ${config.sensor}`,
      modulePin: 'GND (-)',
      boardPin: 'GND',
      wireName: 'Hitam',
      wireColor: 'bg-slate-800 dark:bg-slate-300',
      purpose: 'Ground sensor suhu',
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Generator Kode Mikrokontroler */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/80">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Generator Kode Mikrokontroler
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hasilkan kode Arduino (.ino) yang tersinkronisasi otomatis dengan topik MQTT aktif.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Default
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* WiFi Mode & Credentials */}
          <div className="space-y-3">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Konfigurasi Jaringan WiFi
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setConfig((prev) => ({...prev, wifiMode: 'STA'}))}
                className={`min-h-[42px] rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                  config.wifiMode === 'STA'
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Hubungkan ke Router / Access Point (STA)
              </button>
              <button
                type="button"
                onClick={() => setConfig((prev) => ({...prev, wifiMode: 'AP_STA'}))}
                className={`min-h-[42px] rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                  config.wifiMode === 'AP_STA'
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Mode Ganda SoftAP + WiFi (AP_STA)
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="ino-ssid"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Nama WiFi (SSID)
                </label>
                <input
                  id="ino-ssid"
                  type="text"
                  value={config.ssid}
                  onChange={(e) => setConfig((prev) => ({...prev, ssid: e.target.value}))}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ino-password"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Password WiFi
                </label>
                <div className="relative">
                  <input
                    id="ino-password"
                    type={showPassword ? 'text' : 'password'}
                    value={config.password}
                    onChange={(e) => setConfig((prev) => ({...prev, password: e.target.value}))}
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-10 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Board, Sensor & Pins */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800/80 sm:grid-cols-2">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Target Board
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['esp32', 'esp8266'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => handleBoardChange(b)}
                    className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      config.board === b
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {b.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ino-sensor"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Sumber Sensor Suhu
              </label>
              <select
                id="ino-sensor"
                value={config.sensor}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sensor: e.target.value as 'DHT11' | 'DHT22',
                  }))
                }
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
              >
                <option value="DHT11">Sensor DHT11</option>
                <option value="DHT22">Sensor DHT22</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="pin-lamp1"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Pin Lampu 1
              </label>
              <input
                id="pin-lamp1"
                type="text"
                value={config.pinLamp1}
                onChange={(e) => setConfig((prev) => ({...prev, pinLamp1: e.target.value}))}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="pin-lamp2"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Pin Lampu 2
              </label>
              <input
                id="pin-lamp2"
                type="text"
                value={config.pinLamp2}
                onChange={(e) => setConfig((prev) => ({...prev, pinLamp2: e.target.value}))}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="pin-dht"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Pin Sensor Suhu
              </label>
              <input
                id="pin-dht"
                type="text"
                value={config.pinDht}
                onChange={(e) => setConfig((prev) => ({...prev, pinDht: e.target.value}))}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-400"
              />
            </div>
          </div>

          {/* Code Output Block */}
          <div className="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-300">
                {filename}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Salin Kode</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unduh .ino</span>
                </button>
              </div>
            </div>

            <pre className="max-h-80 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              <code>{sketchCode}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* 2. Panduan Wiring & Skema Pinout Dinamis */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800/80">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-300">
              <Cable className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Skema Wiring & Tabel Pinout
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pin otomatis mengikuti pengaturan di atas ({boardLabel} · Lampu 1 {pinPrefix}
                {config.pinLamp1 || '-'} · Lampu 2 {pinPrefix}
                {config.pinLamp2 || '-'} · {config.sensor} {pinPrefix}
                {config.pinDht || '-'}).
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic SVG Wiring Diagram */}
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70">
          <svg
            viewBox="0 0 680 280"
            role="img"
            aria-label={`Skema jalur pin ${boardLabel} ke modul relay 2 channel dan sensor ${config.sensor}`}
            className="min-w-[540px] w-full h-auto"
          >
            {/* Microcontroller Block */}
            <rect
              x="20"
              y="32"
              width="165"
              height="216"
              rx="10"
              className="fill-slate-900 stroke-slate-700 dark:fill-slate-900 dark:stroke-slate-700"
              strokeWidth="1.5"
            />
            <text
              x="102"
              y="56"
              textAnchor="middle"
              className="fill-slate-100 font-mono text-[12px] font-semibold"
            >
              {boardLabel} BOARD
            </text>
            <text
              x="102"
              y="72"
              textAnchor="middle"
              className="fill-slate-400 font-mono text-[9px]"
            >
              {config.ssid || 'WiFi_Rumah'}
            </text>

            {[
              {y: 94, label: powerPin},
              {y: 122, label: 'GND'},
              {y: 150, label: `${pinPrefix}${config.pinLamp1 || '-'}`},
              {y: 178, label: `${pinPrefix}${config.pinLamp2 || '-'}`},
              {y: 206, label: '3V3 (3.3V)'},
              {y: 232, label: `${pinPrefix}${config.pinDht || '-'}`},
            ].map((pin) => (
              <g key={pin.label + pin.y}>
                <rect
                  x="98"
                  y={pin.y - 10}
                  width="76"
                  height="18"
                  rx="4"
                  className="fill-slate-800 stroke-slate-600"
                  strokeWidth="1"
                />
                <text
                  x="136"
                  y={pin.y + 3}
                  textAnchor="middle"
                  className="fill-slate-200 font-mono text-[9.5px]"
                >
                  {pin.label}
                </text>
              </g>
            ))}

            {/* Relay Module Block */}
            <rect
              x="275"
              y="26"
              width="180"
              height="136"
              rx="10"
              className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700"
              strokeWidth="1.5"
            />
            <text
              x="365"
              y="48"
              textAnchor="middle"
              className="fill-slate-900 dark:fill-slate-100 font-sans text-[11.5px] font-semibold"
            >
              Modul Relay 2 Channel (5V)
            </text>
            {[
              {y: 72, label: 'VCC (5V)'},
              {y: 94, label: 'GND'},
              {y: 118, label: 'IN1 (Lampu 1)'},
              {y: 142, label: 'IN2 (Lampu 2)'},
            ].map((pin) => (
              <g key={pin.label}>
                <circle cx="286" cy={pin.y - 3} r="3" className="fill-slate-400" />
                <text
                  x="296"
                  y={pin.y}
                  className="fill-slate-600 dark:fill-slate-300 font-mono text-[9.5px]"
                >
                  {pin.label}
                </text>
              </g>
            ))}

            {/* Sensor DHT Block */}
            <rect
              x="275"
              y="182"
              width="180"
              height="82"
              rx="10"
              className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700"
              strokeWidth="1.5"
            />
            <text
              x="365"
              y="202"
              textAnchor="middle"
              className="fill-slate-900 dark:fill-slate-100 font-sans text-[11.5px] font-semibold"
            >
              Sensor Suhu ({config.sensor})
            </text>
            {[
              {y: 222, label: 'VCC (3.3V)'},
              {y: 238, label: 'DATA (OUT)'},
              {y: 254, label: 'GND'},
            ].map((pin) => (
              <g key={pin.label}>
                <circle cx="286" cy={pin.y - 3} r="3" className="fill-slate-400" />
                <text
                  x="296"
                  y={pin.y}
                  className="fill-slate-600 dark:fill-slate-300 font-mono text-[9.5px]"
                >
                  {pin.label}
                </text>
              </g>
            ))}

            {/* Lampu 1 & Lampu 2 Output Blocks */}
            <rect
              x="530"
              y="34"
              width="130"
              height="54"
              rx="8"
              className="fill-emerald-50 stroke-emerald-300 dark:fill-emerald-950/50 dark:stroke-emerald-800"
              strokeWidth="1.5"
            />
            <text
              x="595"
              y="56"
              textAnchor="middle"
              className="fill-emerald-900 dark:fill-emerald-200 font-sans text-[11px] font-semibold"
            >
              Lampu 1
            </text>
            <text
              x="595"
              y="72"
              textAnchor="middle"
              className="fill-emerald-700 dark:fill-emerald-400 font-mono text-[9px]"
            >
              COM + NO (Relay 1)
            </text>

            <rect
              x="530"
              y="108"
              width="130"
              height="54"
              rx="8"
              className="fill-slate-100 stroke-slate-300 dark:fill-slate-800/80 dark:stroke-slate-700"
              strokeWidth="1.5"
            />
            <text
              x="595"
              y="130"
              textAnchor="middle"
              className="fill-slate-900 dark:fill-slate-100 font-sans text-[11px] font-semibold"
            >
              Lampu 2
            </text>
            <text
              x="595"
              y="146"
              textAnchor="middle"
              className="fill-slate-600 dark:fill-slate-400 font-mono text-[9px]"
            >
              COM + NO (Relay 2)
            </text>

            {/* Colored Signal Wires */}
            {/* 5V -> Relay VCC (Red) */}
            <path
              d="M 174 93 C 225 93, 225 69, 283 69"
              fill="none"
              stroke="#ef4444"
              strokeWidth="2"
            />
            {/* GND -> Relay GND (Slate) */}
            <path
              d="M 174 121 C 225 121, 225 91, 283 91"
              fill="none"
              stroke="#64748b"
              strokeWidth="2"
            />
            {/* Pin Lamp 1 -> IN1 (Amber) */}
            <path
              d="M 174 149 C 225 149, 225 115, 283 115"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
            />
            {/* Pin Lamp 2 -> IN2 (Blue) */}
            <path
              d="M 174 177 C 225 177, 225 139, 283 139"
              fill="none"
              stroke="#0ea5e9"
              strokeWidth="2"
            />
            {/* 3V3 -> DHT VCC (Orange) */}
            <path
              d="M 174 205 C 225 205, 225 219, 283 219"
              fill="none"
              stroke="#f97316"
              strokeWidth="2"
            />
            {/* Pin DHT -> DHT DATA (Emerald) */}
            <path
              d="M 174 231 C 225 231, 225 235, 283 235"
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
            />
            {/* GND -> DHT GND (Dashed Slate) */}
            <path
              d="M 174 121 C 205 121, 205 251, 283 251"
              fill="none"
              stroke="#64748b"
              strokeDasharray="4 3"
              strokeWidth="1.6"
            />
            {/* Relay -> Lampu 1 & 2 */}
            <path
              d="M 455 72 L 530 61"
              fill="none"
              stroke="#10b981"
              strokeDasharray="4 3"
              strokeWidth="1.8"
            />
            <path
              d="M 455 128 L 530 135"
              fill="none"
              stroke="#64748b"
              strokeDasharray="4 3"
              strokeWidth="1.8"
            />
          </svg>
        </div>

        {/* Pinout Table */}
        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Komponen</th>
                <th className="px-4 py-3 font-semibold">Pin Modul</th>
                <th className="px-4 py-3 font-semibold">Pin {boardLabel}</th>
                <th className="px-4 py-3 font-semibold">Kabel</th>
                <th className="px-4 py-3 font-semibold">Fungsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {pinoutRows.map((row) => (
                <tr
                  key={`${row.component}-${row.modulePin}`}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    {row.component}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300">
                    {row.modulePin}
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    {row.boardPin}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rounded-full ${row.wireColor}`}
                      />
                      {row.wireName}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{row.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Electrical Safety Notice */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold">
              Keselamatan Perakitan Jalur Relay &amp; Listrik AC 220V
            </p>
            <p className="opacity-90">
              Pastikan sumber listrik utama dalam keadaan mati saat memasang kabel fasa ke terminal{' '}
              <span className="font-mono font-semibold">COM</span> dan{' '}
              <span className="font-mono font-semibold">NO</span> pada modul relay. Untuk pengujian
              awal yang aman, gunakan lampu DC 5V/12V terlebih dahulu sebelum menghubungkan beban AC
              220V.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
