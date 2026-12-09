import type {DashboardTab, LampId, LampPowerState} from '../types/smartHome';

export type ParsedVoiceAction =
  | {
      type: 'lamp';
      lampIds: LampId[];
      target: LampPowerState;
      summary: string;
    }
  | {
      type: 'query_temperature';
      summary: string;
    }
  | {
      type: 'theme';
      mode: 'light' | 'dark';
      summary: string;
    }
  | {
      type: 'navigate';
      tab: DashboardTab;
      summary: string;
    }
  | {
      type: 'ac';
      target?: LampPowerState;
      temperature?: number;
      summary: string;
    }
  | {
      type: 'unknown';
      summary: string;
    };

function normalizeTranscript(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[.,!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseVoiceCommand(rawTranscript: string): ParsedVoiceAction {
  const text = normalizeTranscript(rawTranscript);

  if (!text) {
    return {
      type: 'unknown',
      summary: 'Tidak ada ucapan yang terdeteksi.',
    };
  }

  // 1. Check theme commands
  const asksDark =
    /\b(gelap|malam|dark)\b/.test(text) &&
    /\b(mode|tema|tampilan|aktifkan|ganti|ubah|ke)\b/.test(text);
  const asksLight =
    /\b(terang|siang|cerah|light)\b/.test(text) &&
    /\b(mode|tema|tampilan|aktifkan|ganti|ubah|ke)\b/.test(text);

  if (asksDark || text === 'mode gelap' || text === 'dark mode') {
    return {
      type: 'theme',
      mode: 'dark',
      summary: 'Mengaktifkan Mode Gelap.',
    };
  }

  if (asksLight || text === 'mode terang' || text === 'light mode') {
    return {
      type: 'theme',
      mode: 'light',
      summary: 'Mengaktifkan Mode Terang.',
    };
  }

  // 2. Check tab navigation commands
  if (/\b(jadwal|timer|otomatis|schedule|penjadwalan)\b/.test(text)) {
    return {
      type: 'navigate',
      tab: 'schedule',
      summary: 'Membuka tab Jadwal & Timer.',
    };
  }

  if (/\b(kode|arduino|wiring|pinout|skema|esp32|esp8266|perangkat)\b/.test(text)) {
    return {
      type: 'navigate',
      tab: 'hardware',
      summary: 'Membuka tab Kode & Wiring.',
    };
  }

  if (/\b(3d|ruangan|simulasi|model)\b/.test(text) && !/\b(topik|prefix|log|simulator)\b/.test(text)) {
    return {
      type: 'navigate',
      tab: 'simulation',
      summary: 'Membuka tab Simulasi 3D.',
    };
  }

  if (/\b(simulator|pengaturan|prefix|log|topik)\b/.test(text)) {
    return {
      type: 'navigate',
      tab: 'simulator',
      summary: 'Membuka tab Simulator & Topik.',
    };
  }

  if (/\b(beranda|halaman utama|dashboard|dasbor|kontrol utama)\b/.test(text)) {
    return {
      type: 'navigate',
      tab: 'control',
      summary: 'Membuka tab Kontrol & Suhu.',
    };
  }

  // 3. Check AC control commands (before generic temperature query)
  if (/\b(ac|pendingin|air conditioner)\b/.test(text)) {
    const wantsAcOn =
      /\b(nyala|nyalakan|nyalain|hidup|hidupkan|hidupin|on|buka|aktifkan|turn on)\b/.test(text);
    const wantsAcOff =
      /\b(mati|matikan|matiin|padam|padamkan|off|tutup|nonaktifkan|turn off)\b/.test(text);
    const tempMatch = text.match(/\b(1[6-9]|2[0-9]|30)\b/);
    const parsedTemp = tempMatch ? Number.parseInt(tempMatch[1], 10) : undefined;

    if (wantsAcOff && !wantsAcOn) {
      return {
        type: 'ac',
        target: 'OFF',
        summary: 'Mematikan AC Ruangan (OFF).',
      };
    }

    if (wantsAcOn || parsedTemp !== undefined) {
      return {
        type: 'ac',
        target: 'ON',
        temperature: parsedTemp,
        summary:
          parsedTemp !== undefined
            ? `Menyalakan AC Ruangan ke ${parsedTemp}°C.`
            : 'Menyalakan AC Ruangan (ON).',
      };
    }
  }

  // 4. Check temperature query
  if (/\b(suhu|temperatur|temperature|panas|dingin)\b/.test(text)) {
    return {
      type: 'query_temperature',
      summary: 'Membaca suhu ruangan saat ini.',
    };
  }

  // 4. Lamp controls (Indonesian & English variations)
  const wantsOn =
    /\b(nyala|nyalakan|nyalain|hidup|hidupkan|hidupin|on|buka|aktifkan|turn on)\b/.test(text);
  const wantsOff =
    /\b(mati|matikan|matiin|padam|padamkan|off|tutup|nonaktifkan|turn off)\b/.test(text);

  if (wantsOn || wantsOff) {
    const target: LampPowerState = wantsOn && !wantsOff ? 'ON' : 'OFF';
    const actionLabel = target === 'ON' ? 'menyalakan' : 'mematikan';

    const mentionsAll = /\b(semua|seluruh|keduanya|dua duanya|all)\b/.test(text);
    const mentionsLamp1 =
      /\b(1|satu|pertama|utama|ruang utama|one|first)\b/.test(text) ||
      /\blampu\s*1\b/.test(text);
    const mentionsLamp2 =
      /\b(2|dua|kedua|kerja|area kerja|belajar|two|second)\b/.test(text) ||
      /\blampu\s*2\b/.test(text);

    if (mentionsAll || (mentionsLamp1 && mentionsLamp2)) {
      return {
        type: 'lamp',
        lampIds: ['lampu1', 'lampu2'],
        target,
        summary: `Perintah ${actionLabel} Lampu 1 dan Lampu 2 (${target}).`,
      };
    }

    if (mentionsLamp1) {
      return {
        type: 'lamp',
        lampIds: ['lampu1'],
        target,
        summary: `Perintah ${actionLabel} Lampu 1 (${target}).`,
      };
    }

    if (mentionsLamp2) {
      return {
        type: 'lamp',
        lampIds: ['lampu2'],
        target,
        summary: `Perintah ${actionLabel} Lampu 2 (${target}).`,
      };
    }
  }

  return {
    type: 'unknown',
    summary: `Perintah "${rawTranscript.trim()}" belum dikenali. Coba ucapkan "Nyalakan lampu 1" atau "Cek suhu".`,
  };
}
