import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  History,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CentavitoAvatar, CentavitoAvatarState } from '../centavito/CentavitoAvatar';
import { CoverDataPayload, fmtCopMillions, fmtPercent } from '../../lib/coverDataService';
import { FinancialStatusBadge } from './CoverPrimitives';

export interface CoverCentavitoHeroProps {
  payload: CoverDataPayload;
  onNavigate: (route: string) => void;
  externalPrompt?: string | null;
  onClearExternalPrompt?: () => void;
}

interface CoverChatEntry {
  key: string;
  question: string;
  answerSummary: string;
  keyFacts: string[];
  sourceLabel: string;
  epistemic: string;
  toolsUsed: string[];
  targetRoute: string;
  targetLabel: string;
  timestamp: string;
}

const COVER_SUGGESTIONS: string[] = [
  '¿Cómo está la ejecución financiera de la Universidad?',
  '¿Cuál es el recaudo acumulado?',
  '¿Qué recursos presentan mayor ejecución?',
  '¿Qué compromisos se encuentran pendientes de pago?',
  '¿Cómo se proyecta el flujo de caja?',
  '¿Cuál es la situación financiera del recurso R31?',
  '¿Qué escenarios de ingresos se pueden simular?',
  '¿Cómo se comporta el presupuesto de la siguiente vigencia?',
];

export function CoverCentavitoHero({
  payload,
  onNavigate,
  externalPrompt,
  onClearExternalPrompt,
}: CoverCentavitoHeroProps) {
  const [query, setQuery] = useState('');
  const [avatarState, setAvatarState] = useState<CentavitoAvatarState>('idle');
  const [audioAmp, setAudioAmp] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(false); // Opt-in estricto: nunca reproduce audio sin acción del usuario
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<CoverChatEntry[]>(() => {
    const r32 = payload.resources.find((r) => r.code === '32');
    return [
      {
        key: 'welcome-r32',
        question: '¿Cuál es el estado de ejecución consolidada y del recurso 32-Extensión en Resumen Hoy?',
        answerSummary: r32
          ? `Al corte de ${payload.cutoffLabel} (excl. UNISALUD), la UPTC registra un recaudo de ${fmtCopMillions(payload.totals.recaudo)} sobre un aforo de ${fmtCopMillions(payload.totals.aforo)} (${fmtPercent(payload.totals.pctRecaudo)}). En particular, 32-Extensión presenta aforo por ${fmtCopMillions(r32.aforo)}, recaudo de ${fmtCopMillions(r32.recaudo)} (exceso sujeto a reaforo CSU) y Disponible Hoy de ${fmtCopMillions(r32.disponibleHoy)}.`
          : `Recaudo consolidado de ${fmtCopMillions(payload.totals.recaudo)} (${fmtPercent(payload.totals.pctRecaudo)}) sobre 22 recursos institucionales.`,
        keyFacts: [
          `Recaudo consolidado: ${fmtCopMillions(payload.totals.recaudo)} (${fmtPercent(payload.totals.pctRecaudo)})`,
          `Compromisos: ${fmtCopMillions(payload.totals.compromiso)} · CxP: ${fmtCopMillions(payload.totals.cxp)}`,
          `Caja Teórica: ${fmtCopMillions(payload.totals.cajaTeorica)} · Disponible Hoy: ${fmtCopMillions(payload.totals.disponibleHoy)}`,
        ],
        sourceLabel: 'Resumen Hoy.csv · Corte Diciembre 2026',
        epistemic: 'DATO_VERIFICADO',
        toolsUsed: ['getIngresos', 'getRecursos', 'calcularIndicadores'],
        targetRoute: 'inteligencia-caja',
        targetLabel: 'Ampliar en Inteligencia de Caja',
        timestamp: payload.loadedAt,
      },
    ];
  });

  const sttControllerRef = useRef<{ stop: () => void } | null>(null);
  const voiceModRef = useRef<typeof import('../../lib/centavitoVoiceService') | null>(null);
  const currentEntry = history[0];

  useEffect(() => {
    if (externalPrompt && externalPrompt.trim()) {
      void handleAsk(externalPrompt);
      onClearExternalPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt]);

  useEffect(() => {
    return () => {
      try {
        voiceModRef.current?.stopCentavitoSpeaking();
        sttControllerRef.current?.stop();
      } catch {
        /* ignore cleanup */
      }
    };
  }, []);

  const ensureVoiceModule = async () => {
    if (!voiceModRef.current) {
      voiceModRef.current = await import('../../lib/centavitoVoiceService');
    }
    return voiceModRef.current;
  };

  const inferTargetRoute = (q: string, tools: string[]): { route: string; label: string } => {
    const low = q.toLowerCase();
    if (low.includes('r31') || low.includes('posgrado') || low.includes('vbci') || low.includes('vcap')) {
      return { route: 'simulador-posgrados', label: 'Abrir Simulador Posgrados 360°' };
    }
    if (low.includes('2027') || low.includes('siguiente vigencia') || low.includes('compar')) {
      return { route: 'presupuesto-comparativo', label: 'Ver Comparación 2025–2027' };
    }
    if (low.includes('flujo') || low.includes('caja') || low.includes('pendiente') || low.includes('cxp')) {
      return { route: 'inteligencia-caja', label: 'Abrir Inteligencia de Caja' };
    }
    if (low.includes('escenario') || low.includes('simular') || low.includes('proyec')) {
      return { route: 'predictive', label: 'Abrir Proyección Financiera' };
    }
    if (tools.some((t) => t.includes('Posgrados') || t.includes('VBCI'))) {
      return { route: 'simulador-posgrados', label: 'Abrir Simulador Posgrados 360°' };
    }
    return { route: 'dashboard', label: 'Abrir Tablero Ejecutivo' };
  };

  const handleAsk = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q) return;

    setVoiceError(null);
    setQuery('');
    setAvatarState('understanding');

    try {
      // Carga diferida del motor cognitivo real de 50 herramientas (preserva LCP rápido en portada)
      const engine = await import('../../lib/centavito2CognitiveEngine');
      setAvatarState('analyzing');

      const response = engine.runCentavito2Query(
        q,
        {
          currentScreen: 'cover',
          vigencia: '2026',
          fechaCorte: payload.cutoffLabel,
          recursoActivo: 'Todos',
          userRole: 'CONSULTA',
        },
        { detailLevel: 'ejecutivo' }
      );

      const toolsList = response.toolsExecuted || [];
      const navFirst = response.navActions?.find((a) => a.type === 'NAVIGATE' && a.targetScreen);
      const inferred = inferTargetRoute(q, toolsList);
      const target = navFirst?.targetScreen
        ? { route: navFirst.targetScreen, label: navFirst.label }
        : inferred;

      const facts: string[] = (response.datosUtilizados || [])
        .slice(0, 3)
        .map((d) => `${d.label}: ${d.valor}`);

      const cleanSummary = (response.respuestaEjecutiva || response.speechSummary || '')
        .replace(/\*\*/g, '')
        .slice(0, 560);

      const primaryTag = response.datosUtilizados?.[0]?.tag || 'CALCULO_DETERMINISTICO';

      const newEntry: CoverChatEntry = {
        key: `q-${Date.now()}`,
        question: q,
        answerSummary: cleanSummary || 'Consulta ejecutada con el motor determinístico VAFI.',
        keyFacts: facts,
        sourceLabel: response.fuenteInformacion || 'Fuentes oficiales VAFI UPTC',
        epistemic: primaryTag,
        toolsUsed: toolsList.length ? toolsList : ['calcularIndicadores'],
        targetRoute: target.route,
        targetLabel: target.label,
        timestamp: response.timestamp || new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
      };

      setHistory((prev) => [newEntry, ...prev].slice(0, 8));
      const mood = response.suggestedAvatarState || 'positive';
      setAvatarState(mood === 'alert' ? 'alert' : mood === 'error' ? 'error' : 'positive');

      if (voiceEnabled && (response.speechSummary || cleanSummary)) {
        try {
          const vMod = await ensureVoiceModule();
          const settings = { ...vMod.loadVoiceSettings(), muted: false, textOnlyMode: false };
          setAvatarState('speaking');
          vMod.speakCentavitoText(response.speechSummary || cleanSummary, settings, {
            onAmplitude: (amp: number) => setAudioAmp(amp),
            onEnd: () => {
              setAudioAmp(0);
              setAvatarState('idle');
            },
            onError: () => {
              setAudioAmp(0);
              setAvatarState('idle');
            },
          });
        } catch {
          setAudioAmp(0);
          setAvatarState('idle');
        }
      }
    } catch (err: any) {
      setAvatarState('error');
      setVoiceError(err?.message || 'No se pudo procesar la consulta en este momento. Intente nuevamente.');
    }
  };

  const handleToggleMic = async () => {
    setVoiceError(null);
    try {
      const vMod = await ensureVoiceModule();
      if (isListening) {
        sttControllerRef.current?.stop();
        sttControllerRef.current = null;
        setIsListening(false);
        setAudioAmp(0);
        setAvatarState('idle');
        return;
      }
      setIsListening(true);
      setAvatarState('listening');
      sttControllerRef.current = vMod.startCentavitoListening('es-CO', {
        onInterim: (transcript) => setQuery(transcript),
        onFinal: (transcript) => {
          setIsListening(false);
          setAudioAmp(0);
          sttControllerRef.current = null;
          if (transcript.trim()) {
            void handleAsk(transcript);
          } else {
            setAvatarState('idle');
          }
        },
        onError: (errMsg) => {
          setIsListening(false);
          setAudioAmp(0);
          sttControllerRef.current = null;
          setAvatarState('idle');
          setVoiceError(errMsg || 'Reconocimiento de voz no disponible en este navegador.');
        },
        onEnd: () => {
          setIsListening(false);
          setAudioAmp(0);
        },
        onMicLevel: (lvl) => setAudioAmp(lvl),
      });
    } catch {
      setIsListening(false);
      setAudioAmp(0);
      setAvatarState('idle');
      setVoiceError('El navegador actual no habilita dictado por micrófono. Puede escribir su consulta.');
    }
  };

  const handleToggleVoice = async () => {
    if (voiceEnabled) {
      try {
        voiceModRef.current?.stopCentavitoSpeaking();
      } catch {
        /* ignore */
      }
      setAudioAmp(0);
      setAvatarState('idle');
      setVoiceEnabled(false);
    } else {
      setVoiceEnabled(true);
    }
  };

  return (
    <section
      id="centavito-cover-section"
      aria-labelledby="centavito-cover-heading"
      className="glass-card rounded-[28px] p-6 sm:p-8 lg:p-10 border border-white/15 relative overflow-hidden space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Columna izquierda: Avatar original + estado real + presentación */}
        <div className="lg:col-span-5 space-y-5">
          <div className="flex items-center gap-4">
            <div className="shrink-0">
              <CentavitoAvatar state={avatarState} audioAmplitude={audioAmp} size="copilot" showStateLabel />
            </div>
            <div className="space-y-1.5 min-w-0">
              <FinancialStatusBadge tone="ai" label="Centavito IA 4.0 · 50 Herramientas" size="xs" />
              <h2 id="centavito-cover-heading" className="text-2xl font-display font-extrabold text-white tracking-tight">
                Copiloto Financiero Institucional
              </h2>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Consulta indicadores reales de la UPTC, analiza desviaciones presupuestales y ejecuta herramientas determinísticas directamente desde la portada.
              </p>
            </div>
          </div>

          {/* Sugerencias rápidas de consulta */}
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
              Consultas ejecutivas sugeridas
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COVER_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void handleAsk(s)}
                  className="text-left px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-[#ffcc29]/15 border border-white/10 hover:border-[#ffcc29]/40 text-[11px] text-slate-200 transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="px-4 py-2.5 rounded-xl bg-[#ffc400] hover:bg-amber-400 text-black font-mono font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Sparkles size={14} />
              Abrir conversación ampliada
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              onClick={() => setShowHistory((h) => !h)}
              aria-expanded={showHistory}
              className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <History size={13} />
              Historial ({history.length})
            </button>
          </div>
        </div>

        {/* Columna derecha: Barra de consulta + respuesta verificada en vivo */}
        <div className="lg:col-span-7 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk(query);
            }}
            className="flex items-center gap-2 p-2 rounded-2xl bg-slate-950/75 border border-white/15 focus-within:border-[#ffcc29]/60 transition-colors"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pregúntale a Centavito sobre las finanzas de la UPTC"
              aria-label="Pregúntale a Centavito sobre las finanzas de la UPTC"
              className="flex-1 bg-transparent border-none outline-none px-3 py-2 text-sm text-white placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => void handleToggleMic()}
              aria-label={isListening ? 'Detener dictado por voz' : 'Activar micrófono para preguntar'}
              title={isListening ? 'Detener micrófono' : 'Dictar consulta (opcional)'}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                isListening
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
              }`}
            >
              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
            <button
              type="button"
              onClick={() => void handleToggleVoice()}
              aria-label={voiceEnabled ? 'Silenciar respuesta por voz' : 'Activar lectura por voz femenina'}
              title={voiceEnabled ? 'Voz activada (clic para silenciar)' : 'Activar respuesta por voz (opcional)'}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                voiceEnabled
                  ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
              }`}
            >
              {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
            <button
              type="submit"
              disabled={!query.trim() || avatarState === 'analyzing'}
              aria-label="Enviar consulta a Centavito"
              className="px-4 py-2.5 rounded-xl bg-[#ffc400] hover:bg-amber-400 text-black font-bold text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              <span className="hidden sm:inline">Consultar</span>
            </button>
          </form>

          {voiceError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/30 text-xs text-amber-200"
            >
              {voiceError}
            </div>
          )}

          {/* Tarjeta de respuesta estructurada */}
          {currentEntry && (
            <div className="p-5 rounded-2xl bg-slate-950/75 border border-white/15 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <span className="text-[11px] font-mono font-bold text-[#ffcc29] truncate max-w-[70%]">
                  «{currentEntry.question}»
                </span>
                <div className="flex items-center gap-2">
                  <FinancialStatusBadge tone="positive" label={currentEntry.epistemic.replace(/_/g, ' ')} size="xs" />
                  <span className="text-[10px] font-mono text-on-surface-variant">{currentEntry.timestamp}</span>
                </div>
              </div>

              <p className="text-sm text-white leading-relaxed">{currentEntry.answerSummary}</p>

              {currentEntry.keyFacts.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {currentEntry.keyFacts.map((f, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] font-mono text-slate-200 num-tabular"
                    >
                      {f}
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[10px] font-mono text-on-surface-variant">
                  <span>Fuente: {currentEntry.sourceLabel}</span>
                  {currentEntry.toolsUsed.length > 0 && (
                    <span className="ml-2 text-purple-300">
                      · Herramientas: {currentEntry.toolsUsed.slice(0, 3).join(', ')}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(currentEntry.targetRoute)}
                  className="inline-flex items-center gap-1 text-xs font-mono font-bold text-sky-300 hover:underline cursor-pointer"
                >
                  {currentEntry.targetLabel} <ArrowRight size={13} />
                </button>
              </div>
            </div>
          )}

          {/* Historial de consultas de la sesión */}
          {showHistory && history.length > 1 && (
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
                Consultas recientes de esta sesión
              </span>
              {history.slice(1).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => void handleAsk(item.question)}
                  className="w-full text-left p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer"
                >
                  <span className="truncate">{item.question}</span>
                  <span className="text-[10px] font-mono text-on-surface-variant shrink-0">{item.timestamp}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
