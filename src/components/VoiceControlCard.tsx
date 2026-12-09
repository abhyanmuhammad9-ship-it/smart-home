import {useState, type FormEvent} from 'react';
import {
  ChevronDown,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {VoiceFeedbackState} from '../hooks/useVoiceControl';

interface VoiceControlCardProps {
  isSupported: boolean;
  isListening: boolean;
  continuousMode: boolean;
  onContinuousChange: (next: boolean) => void;
  speechOutputEnabled: boolean;
  onSpeechOutputChange: (next: boolean) => void;
  interimTranscript: string;
  lastTranscript: string;
  feedback: VoiceFeedbackState;
  onToggleListening: () => void;
  onExecuteText: (text: string) => void;
}

const SAMPLE_COMMANDS = [
  'Nyalakan lampu 1',
  'Matikan lampu 1',
  'Nyalakan lampu 2',
  'Matikan semua lampu',
  'Cek suhu ruangan',
  'Mode gelap',
];

export function VoiceControlCard({
  isSupported,
  isListening,
  continuousMode,
  onContinuousChange,
  speechOutputEnabled,
  onSpeechOutputChange,
  interimTranscript,
  lastTranscript,
  feedback,
  onToggleListening,
  onExecuteText,
}: VoiceControlCardProps) {
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [manualText, setManualText] = useState('');

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    onExecuteText(manualText);
    setManualText('');
  };

  const feedbackColor =
    feedback.status === 'success'
      ? 'text-emerald-700 dark:text-emerald-400'
      : feedback.status === 'error'
        ? 'text-red-700 dark:text-red-400'
        : feedback.status === 'warning'
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-slate-600 dark:text-slate-400';

  return (
    <section
      aria-label="Kontrol Berbasis Suara"
      className="rounded-xl border border-slate-200 bg-white transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        {/* Left: Primary Mic Trigger + Live Transcript / Feedback */}
        <div className="flex items-start gap-3.5 sm:items-center min-w-0">
          <button
            type="button"
            onClick={onToggleListening}
            aria-pressed={isListening}
            className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap ${
              isListening
                ? 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600'
                : 'bg-slate-900 text-white hover:bg-slate-800 focus-visible:outline-slate-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:focus-visible:outline-emerald-500'
            }`}
          >
            {isListening ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-white animate-pulse"
                />
                <MicOff className="h-4 w-4" aria-hidden="true" />
                <span>Hentikan</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>Kontrol Suara</span>
              </>
            )}
          </button>

          <div className="min-w-0 space-y-0.5">
            {isListening && interimTranscript ? (
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                Mendengarkan: <span className="font-mono">&ldquo;{interimTranscript}&rdquo;</span>
              </p>
            ) : (
              <p className={`text-xs font-medium ${feedbackColor}`}>{feedback.message}</p>
            )}

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span>{isSupported ? 'Bahasa Indonesia (id-ID)' : 'Speech API tidak didukung'}</span>
              {lastTranscript && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="font-mono truncate max-w-[240px]">
                    Terakhir: &ldquo;{lastTranscript}&rdquo;
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Speech Feedback Toggle, Continuous Mode & Guide Toggle */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSpeechOutputChange(!speechOutputEnabled)}
            aria-pressed={speechOutputEnabled}
            title={speechOutputEnabled ? 'Matikan respon suara' : 'Aktifkan respon suara'}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              speechOutputEnabled
                ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
                : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-500'
            }`}
          >
            {speechOutputEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Respon Suara</span>
          </button>

          <button
            type="button"
            onClick={() => onContinuousChange(!continuousMode)}
            aria-pressed={continuousMode}
            title="Mode mendengarkan terus-menerus"
            className={`inline-flex min-h-[38px] items-center rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              continuousMode
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            Kontinu
          </button>

          <button
            type="button"
            onClick={() => setIsGuideOpen((prev) => !prev)}
            aria-expanded={isGuideOpen}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <span>Panduan</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                isGuideOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Collapsible Voice Command Guide & Text Fallback */}
      {isGuideOpen && (
        <div className="border-t border-slate-100 px-4 py-4 space-y-4 dark:border-slate-800/80 sm:px-5">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Contoh Perintah Suara (klik untuk langsung uji)
            </span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_COMMANDS.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => onExecuteText(phrase)}
                  className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  &ldquo;{phrase}&rdquo;
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <label htmlFor="voice-fallback-input" className="sr-only">
              Uji Perintah Suara via Teks
            </label>
            <input
              id="voice-fallback-input"
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder='Ketik perintah jika tanpa mikrofon, mis. "Matikan lampu 2"...'
              className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-slate-400"
            />
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Jalankan
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
