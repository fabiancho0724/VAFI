/**
 * CENTAVITO VOICE — SERVICIO CONVERSACIONAL POR VOZ (STT + TTS EN ESPAÑOL COLOMBIANO/LATAM)
 * Nivel 1: Web Speech API nativa del navegador (cero costos externos, cero transmisión de audio a terceros).
 * Cumple Sección 7 de VAFI GOD MODE:
 *  - Nunca activa el micrófono automáticamente ni graba en segundo plano.
 *  - Reconocimiento es-CO con transcripción en tiempo real (interim).
 *  - Síntesis de voz con selector de voz en español, velocidad, silencio e interrupción inmediata.
 *  - Degradación elegante a modo 100% textual cuando el navegador no soporta STT/TTS.
 */

export interface VoiceCapabilities {
  sttSupported: boolean;
  ttsSupported: boolean;
}

export interface VoiceSettings {
  muted: boolean;
  rate: number; // 0.85 | 1.0 | 1.15 | 1.3
  voiceURI: string;
  lang: string; // 'es-CO' default
  textOnlyMode: boolean;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  muted: false,
  rate: 1.05,
  voiceURI: '',
  lang: 'es-CO',
  textOnlyMode: false,
};

export function detectVoiceCapabilities(): VoiceCapabilities {
  if (typeof window === 'undefined') return { sttSupported: false, ttsSupported: false };
  const w = window as any;
  const sttSupported = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  const ttsSupported = Boolean(typeof w.speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined');
  return { sttSupported, ttsSupported };
}

export function listSpanishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  const all = window.speechSynthesis.getVoices() || [];
  const spanish = all.filter((v) => v.lang.toLowerCase().startsWith('es'));
  // Priorizar es-CO, luego es-419 / es-MX / es-US, luego es-ES
  return spanish.sort((a, b) => {
    const score = (l: string) => {
      const low = l.toLowerCase();
      if (low === 'es-co') return 0;
      if (low === 'es-419' || low === 'es-mx' || low === 'es-us') return 1;
      return 2;
    };
    return score(a.lang) - score(b.lang);
  });
}

export function stopCentavitoSpeaking(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch { /* ignore */ }
  }
}

export function speakCentavitoText(
  text: string,
  settings: VoiceSettings,
  onStart?: () => void,
  onEnd?: () => void
): boolean {
  if (settings.muted || settings.textOnlyMode || typeof window === 'undefined' || !window.speechSynthesis) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const clean = text
      .replace(/[#*_`>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 650);
    if (!clean) return false;

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = settings.lang || 'es-CO';
    utter.rate = Math.min(1.5, Math.max(0.75, settings.rate || 1.0));
    utter.pitch = 1.0;

    const voices = listSpanishVoices();
    const chosen =
      (settings.voiceURI ? voices.find((v) => v.voiceURI === settings.voiceURI) : null) ||
      voices[0] ||
      null;
    if (chosen) utter.voice = chosen;

    utter.onstart = () => onStart?.();
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

export interface SttController {
  stop: () => void;
}

/** Inicia reconocimiento de voz explícitamente tras clic del usuario (nunca automático) */
export function startCentavitoListening(
  lang: string,
  callbacks: {
    onInterim: (transcript: string) => void;
    onFinal: (transcript: string) => void;
    onError: (msg: string) => void;
    onEnd: () => void;
  }
): SttController | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!SR) {
    callbacks.onError('Este navegador no soporta reconocimiento de voz (Web Speech API). Use el modo textual.');
    callbacks.onEnd();
    return null;
  }

  try {
    // Interrumpir cualquier lectura TTS activa para evitar eco
    stopCentavitoSpeaking();
    const rec = new SR();
    rec.lang = lang || 'es-CO';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalText = '';

    rec.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalText += chunk + ' ';
        } else {
          interim += chunk;
        }
      }
      if (interim.trim()) callbacks.onInterim((finalText + interim).trim());
      if (finalText.trim()) callbacks.onInterim(finalText.trim());
    };

    rec.onerror = (event: any) => {
      const code = event?.error || 'unknown';
      const friendly =
        code === 'not-allowed'
          ? 'Permiso de micrófono denegado por el usuario. Puede continuar en modo textual.'
          : code === 'no-speech'
            ? 'No se detectó voz. Intente nuevamente o escriba su consulta.'
            : `Error de reconocimiento de voz (${code}). Modo textual disponible.`;
      callbacks.onError(friendly);
    };

    rec.onend = () => {
      if (finalText.trim()) {
        callbacks.onFinal(finalText.trim());
      }
      callbacks.onEnd();
    };

    rec.start();
    return {
      stop: () => {
        try {
          rec.stop();
        } catch { /* ignore */ }
      },
    };
  } catch {
    callbacks.onError('No fue posible iniciar el micrófono. Continúe en modo textual.');
    callbacks.onEnd();
    return null;
  }
}
