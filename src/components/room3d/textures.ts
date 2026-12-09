import * as THREE from 'three';

function configureColorTexture(texture: THREE.CanvasTexture, maxAnisotropy: number) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;
  return texture;
}

export function createOakFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c9b396';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const rows = 8;
  const plankH = canvas.height / rows;
  const plankColors = ['#cbb598', '#c3ac8e', '#d1bc9f', '#bfa788', '#ccb79a'];

  for (let r = 0; r < rows; r++) {
    const y = r * plankH;
    const offset = (r % 2) * 240 + ((r * 97) % 120);
    const cols = 3;
    const plankW = canvas.width / cols;

    for (let c = -1; c <= cols; c++) {
      const x = c * plankW + offset;
      const tone = plankColors[(r * 3 + c + 10) % plankColors.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, plankW, plankH);

      // Subtle longitudinal wood grain lines
      ctx.strokeStyle = 'rgba(110, 86, 58, 0.14)';
      ctx.lineWidth = 1.5;
      for (let g = 0; g < 9; g++) {
        const gy = y + 10 + ((g * 13 + r * 7) % (plankH - 20));
        ctx.beginPath();
        ctx.moveTo(x + 4, gy);
        ctx.bezierCurveTo(
          x + plankW * 0.35,
          gy + ((g % 3) - 1) * 4,
          x + plankW * 0.7,
          gy - ((g % 2) - 0.5) * 4,
          x + plankW - 4,
          gy,
        );
        ctx.stroke();
      }

      // Vertical plank joint seam
      ctx.fillStyle = 'rgba(72, 56, 38, 0.28)';
      ctx.fillRect(x, y, 2, plankH);
    }

    // Horizontal plank seam
    ctx.fillStyle = 'rgba(72, 56, 38, 0.3)';
    ctx.fillRect(0, y, canvas.width, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.4, 2.0);
  return configureColorTexture(texture, maxAnisotropy);
}

export function createRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Soft architectural slate-stone weave base
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven fiber grain
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(100, 116, 139, 0.08)' : 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(0, y, 512, 2);
  }
  for (let x = 0; x < 512; x += 6) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.05)';
    ctx.fillRect(x, 0, 2, 512);
  }

  // Outer emerald-slate border frame
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, 428, 428);

  // Minimalist Bauhaus architectural lines
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(72, 72, 168, 368);

  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.beginPath();
  ctx.arc(320, 256, 98, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(240, 72);
  ctx.lineTo(240, 440);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  return configureColorTexture(texture, maxAnisotropy);
}

export function createArtCanvasTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 384);

  // Architectural geometric print
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(176, 196, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(320, 148, 64, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(246, 212, 152, 82);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 312);
  ctx.lineTo(448, 312);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  return configureColorTexture(texture, maxAnisotropy);
}

export function createLaptopScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle dashboard UI preview on laptop screen
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(20, 20, 472, 38);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(34, 32, 74, 14);

  // Graph panel
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(20, 74, 300, 150);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(36, 190);
  ctx.lineTo(95, 160);
  ctx.lineTo(154, 174);
  ctx.lineTo(220, 118);
  ctx.lineTo(298, 134);
  ctx.stroke();

  // Status cards
  ctx.fillStyle = '#334155';
  ctx.fillRect(336, 74, 156, 68);
  ctx.fillRect(336, 156, 156, 68);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(352, 92, 54, 12);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(352, 176, 82, 10);

  // Bottom bar
  ctx.fillStyle = '#334155';
  ctx.fillRect(20, 240, 472, 56);

  const texture = new THREE.CanvasTexture(canvas);
  return configureColorTexture(texture, maxAnisotropy);
}

export interface ThermostatDisplayController {
  texture: THREE.CanvasTexture;
  update: (tempFormatted: string, isConnected: boolean, isDark: boolean) => void;
}

export function createThermostatDisplay(maxAnisotropy: number): ThermostatDisplayController {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy);

  let lastKey = '';

  const update = (tempFormatted: string, isConnected: boolean, isDark: boolean) => {
    const key = `${tempFormatted}|${isConnected}|${isDark}`;
    if (key === lastKey) return;
    lastKey = key;

    // OLED studio thermostat screen
    ctx.fillStyle = isDark ? '#020617' : '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle accent border
    ctx.strokeStyle = isConnected ? '#10b981' : '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    // Header label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 26px "DM Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SUHU RUANGAN', 38, 62);

    // Status pill text
    ctx.fillStyle = isConnected ? '#34d399' : '#fbbf24';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(isConnected ? 'MQTT LIVE' : 'OFFLINE', 474, 62);

    // Main temperature readout
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 118px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const displayVal = tempFormatted === '--' ? '--.- °C' : `${tempFormatted} °C`;
    ctx.fillText(displayVal, canvas.width / 2, 208);

    // Footer bar
    ctx.fillStyle = '#64748b';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('SENSOR DHT · HIVEMQ', canvas.width / 2, 274);

    texture.needsUpdate = true;
  };

  update('--', false, false);

  return {texture, update};
}

export interface WindowSkyController {
  texture: THREE.CanvasTexture;
  update: (isDark: boolean) => void;
}

export function createWindowSkyTexture(maxAnisotropy: number): WindowSkyController {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy);

  let lastDark: boolean | null = null;

  const update = (isDark: boolean) => {
    if (lastDark === isDark) return;
    lastDark = isDark;

    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    if (isDark) {
      grad.addColorStop(0, '#020617');
      grad.addColorStop(0.65, '#0f172a');
      grad.addColorStop(1, '#1e293b');
    } else {
      grad.addColorStop(0, '#7dd3fc');
      grad.addColorStop(0.6, '#bae6fd');
      grad.addColorStop(1, '#e0f2fe');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (isDark) {
      // Subtle stars & crescent moon
      ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
      const stars = [
        [68, 54, 2.2],
        [142, 92, 1.6],
        [218, 44, 2.0],
        [288, 114, 1.5],
        [345, 62, 2.2],
        [432, 86, 1.8],
        [110, 152, 1.4],
        [392, 146, 1.5],
      ];
      for (const [sx, sy, sr] of stars) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(408, 92, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#071124';
      ctx.beginPath();
      ctx.arc(420, 84, 24, 0, Math.PI * 2);
      ctx.fill();

      // Distant city silhouette
      ctx.fillStyle = '#09101f';
      ctx.fillRect(0, 310, 512, 74);
      ctx.fillStyle = '#111b30';
      ctx.fillRect(36, 268, 72, 116);
      ctx.fillRect(130, 284, 96, 100);
      ctx.fillRect(264, 252, 86, 132);
      ctx.fillRect(382, 276, 94, 108);
    } else {
      // Soft daylight sun glow & minimalist cloud bands
      const sunGrad = ctx.createRadialGradient(390, 96, 8, 390, 96, 110);
      sunGrad.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
      sunGrad.addColorStop(1, 'rgba(255, 251, 235, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(260, 0, 252, 220);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(150, 140, 74, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(205, 136, 54, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft architectural horizon
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 326, 512, 58);
    }

    texture.needsUpdate = true;
  };

  update(false);

  return {texture, update};
}

export interface AcDisplayController {
  texture: THREE.CanvasTexture;
  update: (acOn: boolean, targetTemp: number) => void;
}

export function createAcDisplayTexture(maxAnisotropy: number): AcDisplayController {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  configureColorTexture(texture, maxAnisotropy);

  let lastKey = '';

  const update = (acOn: boolean, targetTemp: number) => {
    const key = `${acOn}|${targetTemp}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.fillStyle = '#090f1c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = acOn ? '#0ea5e9' : '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (acOn) {
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 48px "JetBrains Mono", monospace';
      ctx.fillText(`${targetTemp}°C`, canvas.width / 2, canvas.height / 2 + 2);
    } else {
      ctx.fillStyle = '#475569';
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.fillText('OFF', canvas.width / 2, canvas.height / 2 + 2);
    }

    texture.needsUpdate = true;
  };

  update(false, 22);

  return {texture, update};
}

export function createMistParticleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
  grad.addColorStop(0.5, 'rgba(125, 211, 252, 0.45)');
  grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  return configureColorTexture(texture, maxAnisotropy);
}

