/**
 * CENTAVITO VOICE 4.0 — MOTOR CONVERSACIONAL DE VOZ FEMENINA LATINA / COLOMBIANA
 *
 * Arquitectura híbrida multi-proveedor compatible con despliegue web serverless (Vercel)
 * y servidor Express local:
 *  1. Prioridad Neuronal (si el servidor tiene credenciales configuradas en variables de entorno):
 *     POST /api/tts -> Azure AI Speech (es-CO-SalomeNeural), OpenAI TTS (nova/coral),
 *     ElevenLabs, Google Cloud TTS (es-US-Studio-B) o Fish Audio.
 *     Reproduce vía Web Audio API (AudioContext + AnalyserNode) midiendo amplitud RMS real
 *     para sincronización labial (Lip Sync) del avatar Centavito 3D.
 *  2. Respaldo Universal Inmediato ($0 costo): Web Speech API seleccionando la mejor voz
 *     femenina colombiana/latinoamericana disponible en el dispositivo, con normalización
 *     financiera especializada y envolvente silábica en tiempo real para Lip Sync.
 *
 * Principios obligatorios de seguridad y UX:
 *  - Micrófono DESACTIVADO por defecto; solo se activa tras acción explícita del usuario.
 *  - Barge-in inmediato: interrupción en <50 ms al hablar o pulsar Detener.
 *  - Prevención de eco: bloquea/pausa STT mientras Centavito está hablando.
 *  - Modo conversación continua estrictamente opcional (opt-in con consentimiento).
 *  - Degradación elegante a modo 100% textual si el navegador no soporta audio.
 */
import { splitIntoSpeechChunks, summarizeForVoice } from './centavitoSpeechNormalizer';

export type VoiceProviderPreference = 'auto' | 'server_neural' | 'web_speech';

export interface VoiceCapabilities {
  sttSupported: boolean;
  ttsSupported: boolean;
  webAudioSupported: boolean;
  mediaDevicesSupported: boolean;
}

export interface VoiceSettings {
  provider: VoiceProviderPreference;
  neuralVoiceId: string; // 'auto' | 'es-CO-SalomeNeural' | 'nova' | 'coral' | 'shimmer' | 'es-US-Studio-B'
  muted: boolean;
  rate: number; // 0.85 | 1.0 | 1.05 | 1.15 | 1.3
  volume: number; // 0.1 - 1.0
  voiceURI: string;
  lang: string; // 'es-CO' default
  textOnlyMode: boolean;
  continuousMode: boolean; // Opt-in explícito; false por defecto
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  provider: 'auto',
  neuralVoiceId: 'auto',
  muted: false,
  rate: 1.0,
  volume: 0.95,
  voiceURI: '',
  lang: 'es-CO',
  textOnlyMode: false,
  continuousMode: false,
};

const VOICE_PREFS_KEY = 'vafi_centavito_voice_prefs_v4';

export function loadVoiceSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(VOICE_PREFS_KEY);
    if (raw) return { ...DEFAULT_VOICE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_VOICE_SETTINGS };
}

export function saveVoiceSettings(settings: VoiceSettings): void {
  try {
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}

export function detectVoiceCapabilities(): VoiceCapabilities {
  if (typeof window === 'undefined') {
    return { sttSupported: false, ttsSupported: false, webAudioSupported: false, mediaDevicesSupported: false };
  }
  const w = window as any;
  const sttSupported = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  const ttsSupported = Boolean(typeof w.speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined');
  const webAudioSupported = Boolean(w.AudioContext || w.webkitAudioContext);
  const mediaDevicesSupported = Boolean(navigator?.mediaDevices?.getUserMedia);
  return { sttSupported, ttsSupported, webAudioSupported, mediaDevicesSupported };
}

/** Nombres frecuentes de voces femeninas latinas/españolas para priorizar voz femenina cálida */
const FEMALE_VOICE_HINTS = [
  'salome', 'salomé', 'paulina', 'monica', 'mónica', 'sabina', 'paloma', 'dalia',
  'elena', 'sofia', 'sofía', 'lucia', 'lucía', 'carmen', 'laura', 'andrea', 'maria',
  'maría', 'camila', 'valentina', 'isabela', 'jimena', 'ximena', 'angelica', 'angélica',
  'francisca', 'esperanza', 'helena', 'conchita', 'penelope', 'lupe', 'mia', 'female', 'mujer',
];

const MALE_VOICE_HINTS = [
  'jorge', 'juan', 'diego', 'carlos', 'alvaro', 'álvaro', 'tomas', 'tomás', 'pablo',
  'raul', 'raúl', 'enrique', 'miguel', 'alonso', 'gonzalo', 'emilio', 'sebastian', 'male', 'hombre',
];

function scoreSpanishFemaleVoice(v: SpeechSynthesisVoice): number {
  const lang = v.lang.toLowerCase();
  const name = v.name.toLowerCase();
  let score = 50;

  // Preferencia regional: Colombia -> Latinoamérica -> EEUU español -> España
  if (lang === 'es-co') score -= 30;
  else if (lang === 'es-419' || lang === 'es-mx' || lang === 'es-us') score -= 20;
  else if (lang.startsWith('es-')) score -= 10;

  // Preferencia femenina natural
  if (FEMALE_VOICE_HINTS.some((h) => name.includes(h))) score -= 18;
  if (MALE_VOICE_HINTS.some((h) => name.includes(h))) score += 25;

  // Preferir voces neuronales / naturales / enhanced del sistema operativo
  if (/natural|neural|enhanced|premium|google|microsoft|siri/i.test(name)) score -= 8;

  return score;
}

export function listSpanishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  const all = window.speechSynthesis.getVoices() || [];
  const spanish = all.filter((v) => v.lang.toLowerCase().startsWith('es'));
  return spanish.sort((a, b) => scoreSpanishFemaleVoice(a) - scoreSpanishFemaleVoice(b));
}

// ============================================================================
// ESTADO ACTIVO DE REPRODUCCIÓN, ANÁLISIS DE AMPLITUD (LIP SYNC) Y BARGE-IN
// ============================================================================
let activeSessionId = 0;
let activeAbortController: AbortController | null = null;
let activeAudioContext: AudioContext | null = null;
let activeAudioSource: AudioBufferSourceNode | null = null;
let activeRafId: number | null = null;
let activeFallbackInterval: number | null = null;
let isCurrentlySpeaking = false;
let lastSpokenRawText = '';
let lastSpokenProvider: 'server_neural' | 'web_speech' | 'none' = 'none';

export function getVoiceRuntimeMeta() {
  return {
    isSpeaking: isCurrentlySpeaking,
    lastProvider: lastSpokenProvider,
    hasLastSpeech: Boolean(lastSpokenRawText),
  };
}

function clearVisualSyncTimers(): void {
  if (activeRafId !== null && typeof cancelAnimationFrame !== 'undefined') {
    cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }
  if (activeFallbackInterval !== null && typeof clearInterval !== 'undefined') {
    clearInterval(activeFallbackInterval);
    activeFallbackInterval = null;
  }
}

export function stopCentavitoSpeaking(): void {
  activeSessionId += 1;
  isCurrentlySpeaking = false;
  clearVisualSyncTimers();

  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      /* ignore */
    }
    activeAbortController = null;
  }
  if (activeAudioSource) {
    try {
      activeAudioSource.stop();
      activeAudioSource.disconnect();
    } catch {
      /* ignore */
    }
    activeAudioSource = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
}

export interface SpeakCallbacks {
  onStart?: (provider: 'server_neural' | 'web_speech') => void;
  onAmplitude?: (amplitude: number) => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}

/** Intenta sintetizar un fragmento vía proxy seguro del servidor (/api/tts) */
async function fetchServerNeuralAudio(
  text: string,
  settings: VoiceSettings,
  signal: AbortSignal
): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voice: settings.neuralVoiceId || 'auto',
        rate: settings.rate || 1.0,
        lang: settings.lang || 'es-CO',
      }),
      signal,
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('audio/')) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

/** Reproduce un ArrayBuffer de audio en Web Audio API con AnalyserNode para Lip Sync real */
async function playAudioBufferWithLipSync(
  bufferData: ArrayBuffer,
  volume: number,
  sessionId: number,
  onAmplitude?: (amp: number) => void
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return false;

  if (!activeAudioContext || activeAudioContext.state === 'closed') {
    activeAudioContext = new AudioCtx();
  }
  if (activeAudioContext.state === 'suspended') {
    await activeAudioContext.resume().catch(() => undefined);
  }

  const decoded = await activeAudioContext.decodeAudioData(bufferData.slice(0));
  if (sessionId !== activeSessionId) return false;

  return new Promise<boolean>((resolve) => {
    if (!activeAudioContext || sessionId !== activeSessionId) {
      resolve(false);
      return;
    }
    const source = activeAudioContext.createBufferSource();
    const gain = activeAudioContext.createGain();
    const analyser = activeAudioContext.createAnalyser();

    source.buffer = decoded;
    gain.gain.value = Math.min(1, Math.max(0.05, volume));
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;

    source.connect(analyser);
    analyser.connect(gain);
    gain.connect(activeAudioContext.destination);
    activeAudioSource = source;

    const timeData = new Uint8Array(analyser.fftSize);
    const tick = () => {
      if (sessionId !== activeSessionId || !isCurrentlySpeaking) {
        onAmplitude?.(0);
        return;
      }
      analyser.getByteTimeDomainData(timeData);
      let sumSq = 0;
      for (let i = 0; i < timeData.length; i++) {
        const centered = (timeData[i] - 128) / 128;
        sumSq += centered * centered;
      }
      const rms = Math.sqrt(sumSq / timeData.length);
      const normalizedAmp = Math.min(1, rms * 3.8);
      onAmplitude?.(normalizedAmp);
      activeRafId = requestAnimationFrame(tick);
    };

    source.onended = () => {
      clearVisualSyncTimers();
      onAmplitude?.(0);
      if (activeAudioSource === source) activeAudioSource = null;
      resolve(sessionId === activeSessionId);
    };

    source.start(0);
    activeRafId = requestAnimationFrame(tick);
  });
}

/** Reproduce texto fragmentado en Web Speech API con envolvente de amplitud realista */
function speakViaWebSpeechChunks(
  chunks: string[],
  settings: VoiceSettings,
  sessionId: number,
  callbacks: SpeakCallbacks
): boolean {
  if (typeof window === 'undefined' || !window.speechSynthesis || chunks.length === 0) {
    return false;
  }

  const voices = listSpanishVoices();
  const chosen =
    (settings.voiceURI ? voices.find((v) => v.voiceURI === settings.voiceURI) : null) ||
    voices[0] ||
    null;

  let chunkIdx = 0;
  let phase = 0;
  let wordPulse = 0.65;

  const startSyntheticLipSync = () => {
    clearVisualSyncTimers();
    activeFallbackInterval = window.setInterval(() => {
      if (sessionId !== activeSessionId || !isCurrentlySpeaking) {
        clearVisualSyncTimers();
        callbacks.onAmplitude?.(0);
        return;
      }
      phase += 0.42;
      wordPulse = Math.max(0.22, wordPulse * 0.88);
      const wave = Math.abs(Math.sin(phase) * 0.55 + Math.sin(phase * 2.3) * 0.25);
      callbacks.onAmplitude?.(Math.min(1, wave * 0.65 + wordPulse * 0.45));
    }, 55);
  };

  const speakNext = () => {
    if (sessionId !== activeSessionId) {
      clearVisualSyncTimers();
      callbacks.onAmplitude?.(0);
      return;
    }
    if (chunkIdx >= chunks.length) {
      isCurrentlySpeaking = false;
      clearVisualSyncTimers();
      callbacks.onAmplitude?.(0);
      callbacks.onEnd?.();
      return;
    }

    const utter = new SpeechSynthesisUtterance(chunks[chunkIdx]);
    utter.lang = settings.lang || 'es-CO';
    utter.rate = Math.min(1.5, Math.max(0.75, settings.rate || 1.0));
    utter.volume = Math.min(1, Math.max(0.1, settings.volume ?? 0.95));
    utter.pitch = 1.03; // Timbre femenino cálido y natural
    if (chosen) utter.voice = chosen;

    utter.onstart = () => {
      if (sessionId !== activeSessionId) return;
      if (chunkIdx === 0) {
        isCurrentlySpeaking = true;
        lastSpokenProvider = 'web_speech';
        callbacks.onStart?.('web_speech');
        startSyntheticLipSync();
      }
    };
    utter.onboundary = () => {
      wordPulse = 0.95;
    };
    utter.onend = () => {
      if (sessionId !== activeSessionId) return;
      chunkIdx += 1;
      speakNext();
    };
    utter.onerror = () => {
      if (sessionId !== activeSessionId) return;
      isCurrentlySpeaking = false;
      clearVisualSyncTimers();
      callbacks.onAmplitude?.(0);
      callbacks.onEnd?.();
    };

    window.speechSynthesis.speak(utter);
  };

  speakNext();
  return true;
}

/**
 * Función principal de síntesis de voz de Centavito 4.0.
 * Aplica normalización financiera colombiana, intenta TTS neuronal del servidor si está
 * habilitado/configurado y degrada limpiamente a Web Speech API femenina.
 *
 * Compatible con la firma anterior (callbacks o funciones onStart/onEnd).
 */
export function speakCentavitoText(
  text: string,
  settings: VoiceSettings,
  onStartOrCallbacks?: (() => void) | SpeakCallbacks,
  onEndLegacy?: () => void
): boolean {
  const callbacks: SpeakCallbacks =
    typeof onStartOrCallbacks === 'function'
      ? { onStart: () => onStartOrCallbacks(), onEnd: onEndLegacy }
      : onStartOrCallbacks || {};

  if (settings.muted || settings.textOnlyMode || typeof window === 'undefined') {
    return false;
  }

  const spokenSummary = summarizeForVoice(text, 560);
  const chunks = splitIntoSpeechChunks(spokenSummary, 220);
  if (chunks.length === 0) return false;

  stopCentavitoSpeaking();
  const sessionId = activeSessionId;
  lastSpokenRawText = text;

  const tryServer = settings.provider === 'auto' || settings.provider === 'server_neural';

  if (tryServer) {
    const controller = new AbortController();
    activeAbortController = controller;

    (async () => {
      let startedNeural = false;
      for (let i = 0; i < chunks.length; i++) {
        if (sessionId !== activeSessionId) return;
        const audioBuf = await fetchServerNeuralAudio(chunks[i], settings, controller.signal);
        if (sessionId !== activeSessionId) return;

        if (!audioBuf) {
          // Si falló el primer chunk neuronal, degradar limpiamente a Web Speech API
          if (!startedNeural && settings.provider !== 'server_neural') {
            speakViaWebSpeechChunks(chunks, settings, sessionId, callbacks);
            return;
          }
          if (!startedNeural && settings.provider === 'server_neural') {
            callbacks.onError?.('TTS neuronal no configurado en el servidor; usando voz del navegador.');
            speakViaWebSpeechChunks(chunks, settings, sessionId, callbacks);
            return;
          }
          break;
        }

        if (!startedNeural) {
          startedNeural = true;
          isCurrentlySpeaking = true;
          lastSpokenProvider = 'server_neural';
          callbacks.onStart?.('server_neural');
        }
        const ok = await playAudioBufferWithLipSync(audioBuf, settings.volume ?? 0.95, sessionId, callbacks.onAmplitude);
        if (!ok) return;
      }

      if (startedNeural && sessionId === activeSessionId) {
        isCurrentlySpeaking = false;
        callbacks.onAmplitude?.(0);
        callbacks.onEnd?.();
      }
    })().catch(() => {
      if (sessionId === activeSessionId) {
        speakViaWebSpeechChunks(chunks, settings, sessionId, callbacks);
      }
    });

    return true;
  }

  return speakViaWebSpeechChunks(chunks, settings, sessionId, callbacks);
}

/** Repite la última respuesta hablada de Centavito */
export function repeatLastCentavitoSpeech(settings: VoiceSettings, callbacks?: SpeakCallbacks): boolean {
  if (!lastSpokenRawText) return false;
  return speakCentavitoText(lastSpokenRawText, settings, callbacks);
}

/** Prueba de voz financiera verificada para el Panel Administrativo IA */
export function testCentavitoFinancialVoice(settings: VoiceSettings, callbacks?: SpeakCallbacks): boolean {
  const sample =
    'Hola, soy Centavito, copiloto financiero de la UPTC. El recaudo acumulado asciende a $565.247,6 M, equivalente al 96,76 % del aforo, con prioridad en R10.5 y rubro 2.1.1.';
  return speakCentavitoText(sample, { ...settings, muted: false, textOnlyMode: false }, callbacks);
}

// ============================================================================
// RECONOCIMIENTO DE VOZ (STT) CON BARGE-IN, ECO-SHIELD Y MONITOR DE NIVEL MIC
// ============================================================================
export interface SttController {
  stop: () => void;
}

/** Inicia reconocimiento de voz explícitamente tras acción del usuario (nunca automático) */
export function startCentavitoListening(
  lang: string,
  callbacks: {
    onInterim: (transcript: string) => void;
    onFinal: (transcript: string) => void;
    onError: (msg: string) => void;
    onEnd: () => void;
    onMicLevel?: (level: number) => void;
  }
): SttController | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!SR) {
    callbacks.onError('Este navegador no soporta reconocimiento de voz (Web Speech API). Puede continuar en modo textual.');
    callbacks.onEnd();
    return null;
  }

  // Barge-in inmediato: interrumpe TTS activo para evitar escuchar la propia voz (anti-eco)
  stopCentavitoSpeaking();

  let micStream: MediaStream | null = null;
  let micCtx: AudioContext | null = null;
  let micRaf: number | null = null;
  let stopped = false;

  const cleanupMicMeter = () => {
    if (micRaf !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(micRaf);
      micRaf = null;
    }
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (micCtx) {
      micCtx.close().catch(() => undefined);
      micCtx = null;
    }
    callbacks.onMicLevel?.(0);
  };

  // Monitor opcional de amplitud del micrófono para ondas reactivas del avatar
  if (callbacks.onMicLevel && navigator?.mediaDevices?.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .then((stream) => {
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStream = stream;
        const AudioCtx = w.AudioContext || w.webkitAudioContext;
        if (!AudioCtx) return;
        micCtx = new AudioCtx();
        const src = micCtx.createMediaStreamSource(stream);
        const analyser = micCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        const loop = () => {
          if (stopped || !micCtx) return;
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          callbacks.onMicLevel?.(Math.min(1, rms * 4.5));
          micRaf = requestAnimationFrame(loop);
        };
        micRaf = requestAnimationFrame(loop);
      })
      .catch(() => {
        // Si no se otorga stream de nivel visual, continuar sin bloquear STT
      });
  }

  try {
    const rec = new SR();
    rec.lang = lang || 'es-CO';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalText = '';
    let delivered = false;

    rec.onresult = (event: any) => {
      if (isCurrentlySpeaking) return; // Doble protección anti-eco
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) finalText += chunk + ' ';
        else interim += chunk;
      }
      const combined = (finalText + interim).trim();
      if (combined) callbacks.onInterim(combined);
    };

    rec.onerror = (event: any) => {
      const code = event?.error || 'unknown';
      const friendly =
        code === 'not-allowed'
          ? 'Permiso de micrófono denegado. Puede continuar consultando por texto sin limitaciones.'
          : code === 'no-speech'
            ? 'No se detectó voz. Intente nuevamente o escriba su consulta.'
            : code === 'aborted'
              ? ''
              : `Reconocimiento de voz interrumpido (${code}). Modo textual disponible.`;
      if (friendly) callbacks.onError(friendly);
    };

    rec.onend = () => {
      stopped = true;
      cleanupMicMeter();
      if (!delivered && finalText.trim()) {
        delivered = true;
        callbacks.onFinal(finalText.trim());
      }
      callbacks.onEnd();
    };

    rec.start();
    return {
      stop: () => {
        stopped = true;
        cleanupMicMeter();
        try {
          rec.stop();
        } catch {
          /* ignore */
        }
      },
    };
  } catch {
    stopped = true;
    cleanupMicMeter();
    callbacks.onError('No fue posible iniciar el micrófono. Continúe en modo textual.');
    callbacks.onEnd();
    return null;
  }
}
