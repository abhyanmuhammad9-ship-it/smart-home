import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Mic,
  MicOff,
  Minus,
  Plus,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  buildSmartHomeStudio,
  CAMERA_PRESETS,
  type CameraPresetId,
  type InteractiveDeviceId,
} from './room3d/roomBuilder';
import type {LampId, LampPowerState, LampStatus, TemperatureStatus} from '../types/smartHome';

interface SmartHome3DViewProps {
  isConnected: boolean;
  isDark: boolean;
  temperature: TemperatureStatus;
  lamps: Record<LampId, LampStatus>;
  onLampCommand: (lampId: LampId, target: LampPowerState) => void;
  acOn: boolean;
  acTargetTemp: number;
  onToggleAc: () => void;
  onChangeAcTemp: (delta: number) => void;
  voiceIsSupported: boolean;
  voiceIsListening: boolean;
  voiceTranscript: string;
  onToggleVoice: () => void;
}

const SOFTWARE_GL_RE = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererName = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
    return SOFTWARE_GL_RE.test(rendererName);
  } catch {
    return false;
  }
}

export function SmartHome3DView({
  isConnected,
  isDark,
  temperature,
  lamps,
  onLampCommand,
  acOn,
  acTargetTemp,
  onToggleAc,
  onChangeAcTemp,
  voiceIsSupported,
  voiceIsListening,
  voiceTranscript,
  onToggleVoice,
}: SmartHome3DViewProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('isometric');
  const [dockVisible, setDockVisible] = useState(true);
  const [hoveredDevice, setHoveredDevice] = useState<InteractiveDeviceId | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced from React props so Three.js loop never triggers scene teardown
  const propsRef = useRef({
    isConnected,
    isDark,
    tempFormatted: temperature.formatted,
    lamp1On: lamps.lampu1.state === 'ON',
    lamp2On: lamps.lampu2.state === 'ON',
    acOn,
    acTargetTemp,
    onLampCommand,
    onToggleAc,
  });

  propsRef.current = {
    isConnected,
    isDark,
    tempFormatted: temperature.formatted,
    lamp1On: lamps.lampu1.state === 'ON',
    lamp2On: lamps.lampu2.state === 'ON',
    acOn,
    acTargetTemp,
    onLampCommand,
    onToggleAc,
  };

  // Camera transition target ref
  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
  });

  const handleSelectPreset = (presetId: CameraPresetId) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePreset(presetId);
    cameraGoalRef.current.pos.set(...preset.position);
    cameraGoalRef.current.target.set(...preset.target);
    cameraGoalRef.current.active = true;
  };

  // Keyboard shortcut 'H' to toggle dock
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key.toLowerCase() === 'h' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setDockVisible((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Main Three.js WebGL lifecycle
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgLight = new THREE.Color(0xe2e8f0);
    const bgDark = new THREE.Color(0x090f1c);
    scene.background = (propsRef.current.isDark ? bgDark : bgLight).clone();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTex.texture;
    scene.environmentIntensity = propsRef.current.isDark ? 0.36 : 0.72;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 45);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.2;
    controls.minDistance = 2.8;
    controls.maxDistance = 11.5;
    controls.update();

    const cancelPresetTransition = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelPresetTransition);

    const studio = buildSmartHomeStudio({
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      shadowsEnabled: !isSoftwareGl,
    });
    scene.add(studio.root);

    // Raycaster & pre-allocated helpers (zero GC inside frame loop)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: {x: number; y: number} | null = null;

    const pickDevice = (clientX: number, clientY: number): InteractiveDeviceId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(studio.interactiveMeshes, false);
      if (hits.length === 0) return null;
      const deviceId = hits[0].object.userData.deviceId as InteractiveDeviceId | undefined;
      return deviceId === 'lampu1' || deviceId === 'lampu2' || deviceId === 'ac'
        ? deviceId
        : null;
    };

    const onPointerMove = (event: PointerEvent) => {
      const hit = pickDevice(event.clientX, event.clientY);
      studio.setHoveredDevice(hit);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      setHoveredDevice((prev) => (prev === hit ? prev : hit));
    };

    const onPointerDown = (event: PointerEvent) => {
      pointerDownPos = {x: event.clientX, y: event.clientY};
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!pointerDownPos) return;
      const dx = event.clientX - pointerDownPos.x;
      const dy = event.clientY - pointerDownPos.y;
      const dist = Math.hypot(dx, dy);
      pointerDownPos = null;

      const hit = pickDevice(event.clientX, event.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';

      if (dist < 6 && hit) {
        if (hit === 'ac') {
          propsRef.current.onToggleAc();
        } else if (propsRef.current.isConnected) {
          const currentIsOn = hit === 'lampu1' ? propsRef.current.lamp1On : propsRef.current.lamp2On;
          propsRef.current.onLampCommand(hit, currentIsOn ? 'OFF' : 'ON');
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Context loss handling
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver for responsive container
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(Math.floor(entry.contentRect.width), 280);
      const nextH = Math.max(Math.floor(entry.contentRect.height), 280);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(container);

    // Software-WebGL fenceSync helper
    const gl2 = renderer.getContext() as WebGL2RenderingContext;
    const afterDraw = (cb: () => void) => {
      if (isSoftwareGl && typeof gl2.fenceSync === 'function') {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              setTimeout(poll, 16);
            } else {
              gl2.deleteSync(sync);
              cb();
            }
          };
          setTimeout(poll, 0);
          return;
        }
      }
      rafId = requestAnimationFrame(cb);
    };

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const {
        isConnected: connectedNow,
        isDark: darkNow,
        tempFormatted,
        lamp1On,
        lamp2On,
        acOn: acNow,
        acTargetTemp: acTempNow,
      } = propsRef.current;

      // Background & environment blend
      const bgTarget = darkNow ? bgDark : bgLight;
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(bgTarget, Math.min(1, dt * 6));
      }
      scene.environmentIntensity = THREE.MathUtils.damp(
        scene.environmentIntensity,
        darkNow ? 0.34 : 0.72,
        6,
        dt,
      );

      // Update procedural scene animations & live thermostat/AC textures
      studio.updateTheme(darkNow, dt);
      studio.updateLamps(lamp1On, lamp2On, dt);
      studio.updateAc(acNow, acTempNow, dt);
      studio.updateThermostat(tempFormatted, connectedNow, darkNow);

      // Smooth damped camera preset transition
      if (cameraGoalRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraGoalRef.current.pos.x,
          6.5,
          dt,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraGoalRef.current.pos.y,
          6.5,
          dt,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraGoalRef.current.pos.z,
          6.5,
          dt,
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          cameraGoalRef.current.target.x,
          6.5,
          dt,
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          cameraGoalRef.current.target.y,
          6.5,
          dt,
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          cameraGoalRef.current.target.z,
          6.5,
          dt,
        );

        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.02 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.02
        ) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelPresetTransition);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      studio.dispose();
      envTex.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, []);

  const lamp1IsOn = lamps.lampu1.state === 'ON';
  const lamp2IsOn = lamps.lampu2.state === 'ON';
  const lamp1Pending = lamps.lampu1.pendingTarget !== null;
  const lamp2Pending = lamps.lampu2.pendingTarget !== null;

  const toggleLamp = (lampId: LampId) => {
    const currentlyOn = lampId === 'lampu1' ? lamp1IsOn : lamp2IsOn;
    onLampCommand(lampId, currentlyOn ? 'OFF' : 'ON');
  };

  return (
    <section
      aria-label="Simulasi Studio Smart Home 3D"
      className="relative h-[560px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-950 sm:h-[620px]"
    >
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        className="h-full w-full select-none"
        aria-label="Kanvas 3D Interaktif"
      />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 p-6 text-center text-sm text-slate-200">
          Konteks WebGL terputus sementara. Memuat ulang tampilan 3D...
        </div>
      )}

      {/* Top-Left Compact Architectural Hint */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-2">
        <div className="rounded-xl border border-slate-300/80 bg-white/95 px-3.5 py-2.5 shadow-sm dark:border-slate-700/80 dark:bg-slate-900/95">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <span>Studio Arsitektural 3D</span>
            <span aria-hidden="true" className="text-slate-400">
              ·
            </span>
            <span className="text-emerald-700 dark:text-emerald-400">
              {hoveredDevice === 'lampu1'
                ? 'Klik untuk ubah Lampu 1 (Ruang Utama)'
                : hoveredDevice === 'lampu2'
                  ? 'Klik untuk ubah Lampu 2 (Area Kerja)'
                  : hoveredDevice === 'ac'
                    ? `Klik untuk ${acOn ? 'mematikan' : 'menyalakan'} AC Ruangan`
                    : `${lamp1IsOn || lamp2IsOn ? 'Lampu Aktif' : 'Lampu Padam'} · AC ${
                        acOn ? `${acTargetTemp}°C` : 'OFF'
                      }`}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Seret untuk memutar · Gulir untuk zoom · Klik lampu atau unit AC langsung pada model 3D
          </p>
        </div>
      </div>

      {/* Bottom Collapsible Control Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center px-3 sm:bottom-4 sm:px-4">
        <button
          type="button"
          onClick={() => setDockVisible((prev) => !prev)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-t-xl border border-b-0 border-slate-300/90 bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {dockVisible ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sembunyikan Kontrol (H)</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tampilkan Kontrol (H)</span>
            </>
          )}
        </button>

        {dockVisible && (
          <div className="pointer-events-auto w-full max-w-[900px] rounded-2xl border border-slate-300/90 bg-white/95 p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900/95 sm:p-3.5">
            <div className="flex flex-col gap-3">
              {/* Top Row: Live Temperature + Lamp & AC Controls + Voice Control */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Temperature & MQTT Status */}
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-emerald-400">
                    <Thermometer className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {temperature.formatted === '--' ? '-- °C' : `${temperature.formatted} °C`}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isConnected ? 'MQTT Terhubung' : 'MQTT Terputus'}
                    </div>
                  </div>
                </div>

                {/* Device Toggles + AC Temp Stepper + Voice Button */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!isConnected}
                    onClick={() => toggleLamp('lampu1')}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      lamp1IsOn
                        ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-500 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                        : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Lampu 1: {lamp1Pending ? '...' : lamp1IsOn ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!isConnected}
                    onClick={() => toggleLamp('lampu2')}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      lamp2IsOn
                        ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-500 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                        : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Lampu 2: {lamp2Pending ? '...' : lamp2IsOn ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  {/* AC Toggle + Target Temp Stepper */}
                  <div className="inline-flex min-h-[40px] items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={onToggleAc}
                      className={`inline-flex h-full min-h-[40px] items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-colors ${
                        acOn
                          ? 'bg-sky-600 text-white hover:bg-sky-700 dark:bg-sky-600 dark:hover:bg-sky-500'
                          : 'text-slate-700 hover:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="tabular-nums">
                        AC: {acOn ? `ON · ${acTargetTemp}°C` : 'OFF'}
                      </span>
                    </button>
                    {acOn && (
                      <div className="flex items-center border-l border-sky-500/40 bg-white px-1 dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() => onChangeAcTemp(-1)}
                          disabled={acTargetTemp <= 16}
                          aria-label="Turunkan suhu AC"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeAcTemp(1)}
                          disabled={acTargetTemp >= 30}
                          aria-label="Naikkan suhu AC"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  {voiceIsSupported && (
                    <button
                      type="button"
                      onClick={onToggleVoice}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        voiceIsListening
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {voiceIsListening ? (
                        <Mic className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{voiceIsListening ? 'Mendengarkan...' : 'Kontrol Suara'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Row: Camera Presets & Live Voice Transcript */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Sudut Kamera:
                  </span>
                  {CAMERA_PRESETS.map((preset) => {
                    const isSelected = activePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {voiceIsListening && voiceTranscript && (
                  <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                    “{voiceTranscript}”
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
