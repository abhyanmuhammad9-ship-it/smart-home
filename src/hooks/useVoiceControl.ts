import {useCallback, useEffect, useRef, useState} from 'react';
import type {DashboardTab, LampId, LampPowerState, TemperatureStatus} from '../types/smartHome';
import {parseVoiceCommand} from '../utils/voiceCommandParser';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export interface VoiceFeedbackState {
  status: 'idle' | 'success' | 'warning' | 'error';
  message: string;
}

interface UseVoiceControlOptions {
  isConnected: boolean;
  temperature: TemperatureStatus;
  onLampCommand: (lampId: LampId, target: LampPowerState) => void;
  onAcCommand?: (target?: LampPowerState, temperature?: number) => void;
  onThemeChange: (mode: 'light' | 'dark') => void;
  onNavigateTab: (tab: DashboardTab) => void;
}

export function useVoiceControl({
  isConnected,
  temperature,
  onLampCommand,
  onAcCommand,
  onThemeChange,
  onNavigateTab,
}: UseVoiceControlOptions) {
  const [isSupported] = useState<boolean>(() => getSpeechRecognitionCtor() !== null);
  const [isListening, setIsListening] = useState(false);
  const [continuousMode, setContinuousMode] = useState(false);
  const [speechOutputEnabled, setSpeechOutputEnabled] = useState(true);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [feedback, setFeedback] = useState<VoiceFeedbackState>({
    status: 'idle',
    message: 'Siap menerima perintah suara berbahasa Indonesia.',
  });

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const continuousRef = useRef(continuousMode);
  continuousRef.current = continuousMode;
  const manualStopRef = useRef(false);

  const latestPropsRef = useRef({
    isConnected,
    temperature,
    onLampCommand,
    onAcCommand,
    onThemeChange,
    onNavigateTab,
    speechOutputEnabled,
  });
  latestPropsRef.current = {
    isConnected,
    temperature,
    onLampCommand,
    onAcCommand,
    onThemeChange,
    onNavigateTab,
    speechOutputEnabled,
  };

  const speak = useCallback((text: string) => {
    if (!latestPropsRef.current.speechOutputEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.rate = 1.02;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore synthesis errors in restricted sandboxes
    }
  }, []);

  const executeTranscript = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      setLastTranscript(cleaned);

      const action = parseVoiceCommand(cleaned);
      const ctx = latestPropsRef.current;

      if (action.type === 'lamp') {
        if (!ctx.isConnected) {
          const msg = 'Broker MQTT belum terhubung. Perintah lampu tidak dapat dikirim.';
          setFeedback({status: 'error', message: msg});
          speak(msg);
          return;
        }
        action.lampIds.forEach((id) => ctx.onLampCommand(id, action.target));
        setFeedback({status: 'success', message: action.summary});
        const spokenTarget = action.target === 'ON' ? 'dinyalakan' : 'dimatikan';
        const spokenDevice =
          action.lampIds.length === 2
            ? 'Semua lampu'
            : action.lampIds[0] === 'lampu1'
              ? 'Lampu satu'
              : 'Lampu dua';
        speak(`Baik, ${spokenDevice} ${spokenTarget}.`);
        return;
      }

      if (action.type === 'query_temperature') {
        if (ctx.temperature.value === null) {
          const msg = 'Data suhu ruangan belum diterima dari sensor.';
          setFeedback({status: 'warning', message: msg});
          speak(msg);
        } else {
          const msg = `Suhu ruangan saat ini ${ctx.temperature.formatted} °C.`;
          setFeedback({status: 'success', message: msg});
          speak(`Suhu ruangan saat ini ${ctx.temperature.formatted} derajat Celsius.`);
        }
        return;
      }

      if (action.type === 'theme') {
        ctx.onThemeChange(action.mode);
        setFeedback({status: 'success', message: action.summary});
        speak(action.mode === 'dark' ? 'Mode gelap diaktifkan.' : 'Mode terang diaktifkan.');
        return;
      }

      if (action.type === 'ac') {
        ctx.onAcCommand?.(action.target, action.temperature);
        setFeedback({status: 'success', message: action.summary});
        speak(action.summary);
        return;
      }

      if (action.type === 'navigate') {
        ctx.onNavigateTab(action.tab);
        setFeedback({status: 'success', message: action.summary});
        speak(action.summary);
        return;
      }

      setFeedback({status: 'warning', message: action.summary});
      speak('Maaf, perintah belum dikenali.');
    },
    [speak]
  );

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore stop error if already inactive
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setFeedback({
        status: 'error',
        message:
          'Browser ini belum mendukung pengenalan suara Web Speech API. Gunakan kolom perintah teks di bawah.',
      });
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
    }

    manualStopRef.current = false;
    const recognition = new Ctor();
    recognition.lang = 'id-ID';
    recognition.continuous = continuousRef.current;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || '';
        if (result.isFinal) {
          finalChunk += `${transcript} `;
        } else {
          interim += transcript;
        }
      }

      setInterimTranscript(interim.trim());

      if (finalChunk.trim()) {
        setInterimTranscript('');
        executeTranscript(finalChunk.trim());
      }
    };

    recognition.onerror = (event) => {
      const code = event.error;
      if (code === 'aborted' && manualStopRef.current) {
        return;
      }

      let message = 'Terjadi gangguan pada pengenalan suara.';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        message =
          'Akses mikrofon ditolak. Izinkan mikrofon pada browser atau ketik perintah di kolom simulasi.';
      } else if (code === 'no-speech') {
        message = 'Tidak ada suara terdeteksi. Coba ucapkan perintah kembali.';
      } else if (code === 'audio-capture') {
        message = 'Mikrofon tidak terdeteksi pada perangkat ini.';
      } else if (code === 'network') {
        message =
          'Koneksi layanan suara browser bermasalah. Anda tetap bisa mengetik perintah di bawah.';
      }

      setFeedback({status: 'error', message});
      setIsListening(false);
      setInterimTranscript('');
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
      if (continuousRef.current && !manualStopRef.current) {
        try {
          recognition.start();
          setIsListening(true);
        } catch {
          setIsListening(false);
        }
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
      setInterimTranscript('');
      setFeedback({
        status: 'idle',
        message: 'Mendengarkan... Ucapkan perintah seperti "Nyalakan lampu 1".',
      });
    } catch {
      setIsListening(false);
      setFeedback({
        status: 'error',
        message: 'Gagal mengaktifkan mikrofon. Silakan coba lagi.',
      });
    }
  }, [executeTranscript]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    continuousMode,
    setContinuousMode,
    speechOutputEnabled,
    setSpeechOutputEnabled,
    interimTranscript,
    lastTranscript,
    feedback,
    toggleListening,
    stopListening,
    executeTranscript,
  };
}
