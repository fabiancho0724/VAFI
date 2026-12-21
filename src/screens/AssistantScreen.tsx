import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Mic,
  MicOff,
  Paperclip,
  Repeat,
  RotateCcw,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  analyzeUploadedFileSafely,
  CENTAVITO_TOOL_CATALOG,
  CentavitoAppContext,
  CentavitoDetailLevel,
  CentavitoProtocol9Response,
  executeCentavitoNavAction,
  loadCentavitoConfig,
  RAG_KB_VERSION,
  runCentavito2Query,
} from '../lib/centavito2CognitiveEngine';
import {
  detectVoiceCapabilities,
  listSpanishVoices,
  loadVoiceSettings,
  repeatLastCentavitoSpeech,
  saveVoiceSettings,
  speakCentavitoText,
  startCentavitoListening,
  stopCentavitoSpeaking,
  SttController,
  VoiceSettings,
} from '../lib/centavitoVoiceService';
import { fmtCOPM } from '../lib/cashFlowIntelligenceEngine';
import { getVafiFinancialTruth } from '../lib/vafiFinancialTruthEngine';
import { CentavitoAvatar, CentavitoAvatarState } from '../components/centavito/CentavitoAvatar';
import { WidgetRenderer } from '../components/centavito/CentavitoGlobalDrawer';

/**
 * MODO INMERSIVO — CENTAVITO AI 4.0 (JARVIS FINANCIAL INTELLIGENCE EDITION)
 *
 * Espacio dedicado de conversación financiera, voz femenina latina/colombiana con Lip Sync,
 * personaje animado original 3D de 9 estados, laboratorios interactivos (Monte Carlo,
 * sensibilidad R31, backtesting walk-forward, HHI, conciliación Numeral 11) y generación
 * de borradores de conceptos técnicos — 100% conectado a la Fuente Única de Verdad VAFI
 * y cero credenciales en el navegador.
 */

const IMMERSIVE_QUICK_LABS = [
  {
    id: 'cierre',
    title: 'Cierre Fiscal 2026',
    subtitle: 'Escenario Base + Evolución Mensual',
    prompt: '¿Cómo cerramos diciembre de 2026 a nivel consolidado?',
  },
  {
    id: 'montecarlo',
    title: 'Simulación Monte Carlo',
    subtitle: '1.000 iteraciones · Bandas P10–P90',
    prompt: 'Ejecuta una simulación Monte Carlo del cierre 2026 con bandas P10 y P90',
  },
  {
    id: 'r31',
    title: 'Sensibilidad Posgrados R31',
    subtitle: 'Regla 40% VAF / 60% Programas',
    prompt: 'Simula sensibilidad de Posgrados (R31) ante una caída del -15%',
  },
  {
    id: 'stats',
    title: 'Estadística, HHI & Backtesting',
    subtitle: 'Walk-forward SMA / SES / Holt',
    prompt: 'Muéstrame el análisis estadístico, índice HHI y backtesting de ingresos mensuales',
  },
  {
    id: 'num11',
    title: 'Numeral 11 Derecho Petición',
    subtitle: 'Conciliación Neta 4 Componentes',
    prompt: '¿Cuál es el resultado neto del Numeral 11 del Derecho de Petición?',
  },
  {
    id: 'nomina',
    title: 'Nómina Dic & Brecha 2.1.1',
    subtitle: 'Parámetro $76.000 M · Sin doble conteo',
    prompt: '¿Cómo cubre la nómina de diciembre de $76.000 M y la brecha 2.1.1?',
  },
  {
    id: 'normas',
    title: 'RAG Normativo UPTC',
    subtitle: 'Acuerdo 007 · Ley 30 Art. 86 · Ley 2307',
    prompt: '¿Qué establece el Acuerdo 007 y la Ley 30 sobre los recursos 31, 32, 33 y 35?',
  },
  {
    id: 'borrador',
    title: 'Borrador Concepto Financiero',
    subtitle: 'Documento descargable marcado borrador',
    prompt: 'Redacta un borrador de concepto financiero técnico de cierre 2026 y articulación 2027',
  },
];

export function AssistantScreen({ onNavigate }: { onNavigate?: (s: string) => void }) {
  const truth = getVafiFinancialTruth();
  const baseKpis = truth.cierre2026.escenarios.base.kpis;
  const cfg = loadCentavitoConfig();
  const voiceCaps = detectVoiceCapabilities();

  const [responses, setResponses] = useState<CentavitoProtocol9Response[]>([]);
  const [input, setInput] = useState('');
  const [detailLevel, setDetailLevel] = useState<CentavitoDetailLevel>(cfg.detailLevel);
  const [expandedProtocol, setExpandedProtocol] = useState<Record<string, boolean>>({});
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTtsProvider, setActiveTtsProvider] = useState<'server_neural' | 'web_speech' | null>(null);
  const [avatarState, setAvatarState] = useState<CentavitoAvatarState>('idle');
  const [audioAmplitude, setAudioAmplitude] = useState(0);
  const [interimText, setInterimText] = useState('');
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [r31Shock, setR31Shock] = useState<number>(-15);

  const sttRef = useRef<SttController | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  const updateVoice = (patch: Partial<VoiceSettings>) => {
    setVoiceSettings((prev) => {
      const next = { ...prev, ...patch };
      saveVoiceSettings(next);
      return next;
    });
  };

  const resetSleepTimer = () => {
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setAvatarState((cur) => (cur === 'speaking' || cur === 'listening' ? cur : 'sleep'));
    }, 90_000);
  };

  useEffect(() => {
    resetSleepTimer();
    const syncVoices = () => setVoices(listSpanishVoices());
    syncVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = syncVoices;
    }
    return () => {
      sttRef.current?.stop();
      stopCentavitoSpeaking();
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  const ctx: CentavitoAppContext = {
    currentScreen: 'assistant',
    vigencia: '2026',
    fechaCorte: truth.fechaCorte,
    userRole: 'DIRECTIVO_VAFI',
  };

  const triggerSpeech = (text: string, postMood: CentavitoAvatarState) => {
    if (!cfg.enableVoice || voiceSettings.muted || voiceSettings.textOnlyMode) {
      setAvatarState(postMood);
      return;
    }
    speakCentavitoText(text, voiceSettings, {
      onStart: (prov) => {
        setIsSpeaking(true);
        setActiveTtsProvider(prov);
        setAvatarState('speaking');
      },
      onAmplitude: (amp) => setAudioAmplitude(amp),
      onEnd: () => {
        setIsSpeaking(false);
        setAudioAmplitude(0);
        setAvatarState(postMood);
        resetSleepTimer();
        if (voiceSettings.continuousMode && voiceCaps.sttSupported) {
          setTimeout(() => handleToggleMic(true), 350);
        }
      },
      onError: (msg) => setVoiceError(msg),
    });
  };

  const handleSubmit = (qText: string, fromVoice = false) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    resetSleepTimer();
    setAvatarState('analyzing');
    const ans = runCentavito2Query(trimmed, ctx, { fromVoice, detailLevel });
    setResponses((prev) => [ans, ...prev]);
    setInput('');
    setInterimText('');
    const mood: CentavitoAvatarState = ans.blockedBySecurity
      ? 'error'
      : ans.suggestedAvatarState || 'positive';
    triggerSpeech(ans.speechSummary, mood);
  };

  const handleToggleMic = (forceStart = false) => {
    resetSleepTimer();
    if (isListening && !forceStart) {
      sttRef.current?.stop();
      setIsListening(false);
      setAudioAmplitude(0);
      setAvatarState('idle');
      return;
    }
    setVoiceError(null);
    setInterimText('');
    setIsListening(true);
    setAvatarState('listening');
    sttRef.current = startCentavitoListening(voiceSettings.lang, {
      onInterim: (t) => setInterimText(t),
      onMicLevel: (lvl) => setAudioAmplitude(lvl),
      onFinal: (t) => {
        setIsListening(false);
        setAudioAmplitude(0);
        setAvatarState('understanding');
        handleSubmit(t, true);
      },
      onError: (msg) => {
        setVoiceError(msg);
        setIsListening(false);
        setAudioAmplitude(0);
        setAvatarState('error');
      },
      onEnd: () => {
        setIsListening(false);
        setAudioAmplitude(0);
      },
    });
  };

  const handleFileUpload = async (file: File) => {
    resetSleepTimer();
    setAvatarState('analyzing');
    const ans = await analyzeUploadedFileSafely(file);
    setResponses((prev) => [ans, ...prev]);
    setAvatarState(ans.blockedBySecurity ? 'error' : 'positive');
  };

  const handleCopy = async (r: CentavitoProtocol9Response) => {
    const plain = [
      `Consulta: ${r.question}`,
      `Respuesta Ejecutiva: ${r.respuestaEjecutiva.replace(/\*\*/g, '')}`,
      `Fecha de corte: ${r.fechaCorte}`,
      `Fuente: ${r.fuenteInformacion}`,
      `Análisis técnico: ${r.analisisTecnico}`,
      `Riesgos: ${r.riesgosIdentificados.join(' | ')}`,
      `Recomendaciones: ${r.recomendaciones.join(' | ')}`,
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(plain);
      setCopiedId(r.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setStatusToast('No fue posible copiar al portapapeles.');
    }
  };

  const handleExportSessionMd = () => {
    if (responses.length === 0) {
      setStatusToast('Realice al menos una consulta para exportar la sesión.');
      return;
    }
    const md = [
      `# Sesión de Inteligencia Financiera — CENTAVITO AI 4.0 (UPTC VAFI)`,
      `- **Fecha de generación:** ${new Date().toLocaleString('es-CO')}`,
      `- **Fecha de corte de datos:** ${truth.fechaCorte}`,
      `- **Base RAG:** ${RAG_KB_VERSION} · **Herramientas disponibles:** ${CENTAVITO_TOOL_CATALOG.length}`,
      ``,
      ...responses.flatMap((r, i) => [
        `## ${i + 1}. ${r.question}`,
        `- **Ruta:** ${r.modelRoute} (${r.latencyMs} ms) · **Herramientas:** ${r.toolsExecuted.join(', ')}`,
        ``,
        r.respuestaEjecutiva,
        ``,
        `**Análisis técnico:** ${r.analisisTecnico}`,
        `**Riesgos:** ${r.riesgosIdentificados.join('; ')}`,
        `**Recomendaciones:** ${r.recomendaciones.join('; ')}`,
        `**Supuestos y limitaciones:** ${r.supuestosYLimitaciones}`,
        ``,
        `---`,
      ]),
    ].join('\n');

    const blob = new Blob(['\uFEFF' + md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Centavito4_Sesion_UPTC_${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusToast('Sesión exportada en Markdown (.md).');
  };

  const latestTrace = responses[0]?.executionTrace || [];

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto">
      {/* Banner superior institucional */}
      <div className="glass-card p-4 sm:p-5 border border-[#ffcc29]/35 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-[#ffcc29]/20 text-[#ffcc29] border border-[#ffcc29]/40 text-[10px] font-mono font-bold">
              MODO INMERSIVO · CENTAVITO AI 4.0
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
              {CENTAVITO_TOOL_CATALOG.length} Herramientas Determinísticas · {RAG_KB_VERSION}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-on-surface tracking-tight">
            Centavito — Copiloto de Inteligencia Financiera Institucional (UPTC)
          </h1>
          <p className="text-xs text-on-surface-variant">
            Fuente Única de Verdad ({truth.fechaCorte}, excl. UNISALUD) · Secretos exclusivamente en servidor · Voz femenina colombiana + Lip Sync en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Nivel de detalle de explicación"
            value={detailLevel}
            onChange={(e) => setDetailLevel(e.target.value as CentavitoDetailLevel)}
            className="bg-surface-container border border-outline-variant rounded-xl px-3 py-2 text-xs text-on-surface"
          >
            <option value="ejecutivo">Detalle: Ejecutivo</option>
            <option value="estandar">Detalle: Estándar</option>
            <option value="exhaustivo">Detalle: Exhaustivo</option>
          </select>
          <button
            type="button"
            onClick={handleExportSessionMd}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-on-surface border border-outline-variant inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} /> Exportar Sesión
          </button>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="px-3 py-2 rounded-xl bg-[#ffcc29]/15 hover:bg-[#ffcc29]/25 text-xs font-bold text-[#ffcc29] border border-[#ffcc29]/35 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders size={14} /> Panel Admin IA
            </button>
          )}
        </div>
      </div>

      {statusToast && (
        <div className="px-4 py-2 rounded-xl bg-sky-500/15 border border-sky-500/35 text-xs text-sky-200 flex items-center justify-between">
          <span>{statusToast}</span>
          <button type="button" onClick={() => setStatusToast(null)} className="text-sky-300 font-bold cursor-pointer">×</button>
        </div>
      )}

      {voiceError && (
        <div className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200 flex items-center justify-between">
          <span>{voiceError}</span>
          <button type="button" onClick={() => setVoiceError(null)} className="text-amber-300 font-bold cursor-pointer">×</button>
        </div>
      )}

      {/* Grid principal: Escenario Avatar + Controles Vocales (izq) | Conversación + Widgets (der) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Columna Izquierda: Personaje 3D + Estudio de Voz + Simulador R31 rápido */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-card p-5 border border-[#ffcc29]/30 flex flex-col items-center text-center space-y-4">
            <CentavitoAvatar
              state={avatarState}
              audioAmplitude={audioAmplitude}
              size="immersive"
              animationLevel={cfg.avatarAnimationLevel}
              showStateLabel
            />

            {/* Indicador visual de señal de audio en vivo */}
            <div className="w-full max-w-[240px] space-y-1">
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#ffcc29] via-emerald-400 to-sky-400 transition-all duration-75"
                  style={{ width: `${Math.round(Math.max(4, audioAmplitude * 100))}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-on-surface-variant">
                <span>{activeTtsProvider === 'server_neural' ? 'TTS Neuronal' : 'Voz Femenina es-CO'}</span>
                <span>{isSpeaking ? 'Lip Sync activo' : isListening ? 'Micrófono activo' : 'Micrófono apagado'}</span>
              </div>
            </div>

            {/* Controles reales de conversación por voz */}
            <div className="flex flex-wrap items-center justify-center gap-2 w-full">
              <button
                type="button"
                onClick={() => handleToggleMic()}
                disabled={!voiceCaps.sttSupported || voiceSettings.textOnlyMode}
                className={`px-3.5 py-2 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 border cursor-pointer transition-all ${
                  isListening
                    ? 'bg-emerald-500 text-black border-emerald-300'
                    : 'bg-[#ffcc29] hover:bg-amber-400 text-black border-amber-300 disabled:opacity-40'
                }`}
              >
                {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                {isListening ? 'Detener Escucha' : 'Hablar con Centavito'}
              </button>

              {isSpeaking && (
                <button
                  type="button"
                  onClick={() => {
                    stopCentavitoSpeaking();
                    setIsSpeaking(false);
                    setAudioAmplitude(0);
                    setAvatarState('idle');
                  }}
                  className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Square size={12} /> Interrumpir
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  stopCentavitoSpeaking();
                  setIsSpeaking(false);
                  updateVoice({ muted: !voiceSettings.muted });
                }}
                aria-label="Silenciar o activar voz"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-outline-variant text-on-surface cursor-pointer"
              >
                {voiceSettings.muted ? <VolumeX size={15} className="text-rose-400" /> : <Volume2 size={15} className="text-sky-300" />}
              </button>

              <button
                type="button"
                onClick={() =>
                  repeatLastCentavitoSpeech(voiceSettings, {
                    onStart: (prov) => {
                      setIsSpeaking(true);
                      setActiveTtsProvider(prov);
                      setAvatarState('speaking');
                    },
                    onAmplitude: (amp) => setAudioAmplitude(amp),
                    onEnd: () => {
                      setIsSpeaking(false);
                      setAudioAmplitude(0);
                      setAvatarState('idle');
                    },
                  })
                }
                title="Repetir última respuesta"
                aria-label="Repetir última respuesta hablada"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-outline-variant text-on-surface cursor-pointer"
              >
                <Repeat size={15} />
              </button>
            </div>

            {/* Ajustes rápidos de voz */}
            <div className="w-full pt-3 border-t border-outline-variant space-y-2 text-left text-[11px]">
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-on-surface-variant text-[10px]">Velocidad</span>
                  <select
                    value={voiceSettings.rate}
                    onChange={(e) => updateVoice({ rate: Number(e.target.value) })}
                    className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1 text-xs text-on-surface"
                  >
                    <option value={0.85}>0.85x Pausada</option>
                    <option value={1.0}>1.0x Natural</option>
                    <option value={1.05}>1.05x Fluida</option>
                    <option value={1.15}>1.15x Ágil</option>
                    <option value={1.3}>1.3x Rápida</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-on-surface-variant text-[10px]">Modo continuo</span>
                  <button
                    type="button"
                    onClick={() => updateVoice({ continuousMode: !voiceSettings.continuousMode })}
                    className={`mt-0.5 w-full px-2 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                      voiceSettings.continuousMode
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-surface-container text-on-surface-variant border-outline-variant'
                    }`}
                  >
                    {voiceSettings.continuousMode ? 'Activo (Opt-in)' : 'Desactivado'}
                  </button>
                </label>
              </div>
              {voices.length > 0 && (
                <label className="block">
                  <span className="text-on-surface-variant text-[10px]">Voz española del dispositivo (respaldo)</span>
                  <select
                    value={voiceSettings.voiceURI}
                    onChange={(e) => updateVoice({ voiceURI: e.target.value })}
                    className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1 text-xs text-on-surface"
                  >
                    <option value="">Automática (Femenina Colombia / LatAm)</option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>

          {/* Mini-simulador interactivo de Sensibilidad R31 Posgrados */}
          <div className="glass-card p-4 border border-outline-variant space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                <BarChart3 size={14} className="text-[#ffcc29]" /> Simulador Rápido Posgrados (R31)
              </h2>
              <span className="text-xs font-mono font-bold text-[#ffcc29]">{r31Shock > 0 ? `+${r31Shock}%` : `${r31Shock}%`}</span>
            </div>
            <input
              type="range"
              aria-label="Porcentaje de choque de recaudo en Posgrados R31"
              min={-30}
              max={25}
              step={5}
              value={r31Shock}
              onChange={(e) => setR31Shock(Number(e.target.value))}
              className="w-full accent-[#ffcc29]"
            />
            <button
              type="button"
              onClick={() => handleSubmit(`Simula sensibilidad de Posgrados (R31) ante una variación del ${r31Shock}%`)}
              className="w-full py-2 rounded-xl bg-[#ffcc29]/15 hover:bg-[#ffcc29]/25 text-[#ffcc29] border border-[#ffcc29]/35 text-xs font-bold cursor-pointer"
            >
              Ejecutar Simulación R31 ({r31Shock > 0 ? `+${r31Shock}%` : `${r31Shock}%`})
            </button>
          </div>

          {/* Trazabilidad en vivo de herramientas ejecutadas */}
          <div className="glass-card p-4 border border-outline-variant space-y-2">
            <h2 className="text-xs font-bold text-on-surface flex items-center gap-1.5">
              <Activity size={14} className="text-sky-400" /> Traza Cognitiva de Herramientas
            </h2>
            {latestTrace.length === 0 ? (
              <p className="text-[11px] text-on-surface-variant">
                Resumen base verificado: Recaudo {fmtCOPM(baseKpis.recaudoAcumulado)} · Caja Tabla 2 {fmtCOPM(truth.dimensiones.saldosBancariosGlobalesTabla2)} · Post-Rezago Base {fmtCOPM(baseKpis.dispNetaPostRezago)}.
              </p>
            ) : (
              <div className="space-y-1.5">
                {latestTrace.map((t, idx) => (
                  <div key={idx} className="flex items-center justify-between text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10">
                    <span className="text-sky-300">{t.tool}()</span>
                    <span className="text-emerald-300">{t.status} · {t.durationMs}ms</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Columna Derecha: Laboratorios Rápidos + Conversación Analítica + Barra de Entrada */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Tarjetas rápidas de laboratorios analíticos */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {IMMERSIVE_QUICK_LABS.map((lab) => (
              <button
                key={lab.id}
                type="button"
                onClick={() => handleSubmit(lab.prompt)}
                className="text-left p-3 rounded-xl glass-card border border-outline-variant hover:border-[#ffcc29]/50 hover:bg-[#ffcc29]/10 transition-all cursor-pointer"
              >
                <div className="text-xs font-bold text-on-surface leading-snug">{lab.title}</div>
                <div className="text-[10px] text-on-surface-variant mt-0.5">{lab.subtitle}</div>
              </button>
            ))}
          </div>

          {/* Barra de entrada principal */}
          <div className="glass-card p-3 border border-[#ffcc29]/30 flex flex-wrap sm:flex-nowrap items-center gap-2">
            <label
              title="Inspeccionar archivo CSV/JSON/TXT (máx 2 MB, solo lectura)"
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-on-surface-variant border border-outline-variant cursor-pointer"
            >
              <Paperclip size={16} />
              <input
                type="file"
                accept=".csv,.txt,.json"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />
            </label>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit(input)}
              placeholder="Consulta a Centavito 4.0: cierre 2026, Monte Carlo, sensibilidad R31, HHI, normas UPTC, borrador concepto..."
              className="flex-1 min-w-[200px] bg-surface-container border border-outline-variant rounded-xl px-3.5 py-2.5 text-sm text-on-surface focus:outline-none focus:border-[#ffcc29]"
            />
            {responses.length > 0 && (
              <button
                type="button"
                onClick={() => setResponses([])}
                title="Limpiar conversación"
                aria-label="Limpiar conversación"
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-on-surface-variant border border-outline-variant cursor-pointer"
              >
                <Trash2 size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSubmit(input)}
              className="px-4 py-2.5 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send size={15} /> Analizar
            </button>
          </div>

          {isListening && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-200 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Escuchando en español colombiano ({voiceSettings.lang})... {interimText || 'Hable ahora'}
              </span>
              <button type="button" onClick={() => handleToggleMic()} className="font-bold underline cursor-pointer">Detener</button>
            </div>
          )}

          {/* Historial de respuestas analíticas */}
          <div className="space-y-4">
            {responses.length === 0 ? (
              <div className="glass-card p-6 border border-outline-variant space-y-3">
                <div className="flex items-center gap-2 text-[#ffcc29] font-extrabold text-sm">
                  <Sparkles size={16} /> Bienvenido al Estudio Inmersivo de Centavito AI 4.0
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Soy tu copiloto financiero institucional de la Universidad Pedagógica y Tecnológica de Colombia. Selecciona cualquiera de los 8 laboratorios superiores, pulsa <strong>Hablar con Centavito</strong> para iniciar una conversación con voz femenina natural, o escribe tu consulta financiera, estadística o normativa.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-xs">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[10px] text-on-surface-variant uppercase font-mono">Recaudo Acumulado 2026</div>
                    <div className="text-base font-extrabold text-on-surface mt-0.5">{fmtCOPM(baseKpis.recaudoAcumulado)}</div>
                    <div className="text-[10px] text-sky-400">{baseKpis.ejecucionIngresosPct}% del aforo vigente</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[10px] text-on-surface-variant uppercase font-mono">Bancos Tabla 2 / Habilitada</div>
                    <div className="text-base font-extrabold text-on-surface mt-0.5">{fmtCOPM(truth.dimensiones.saldosBancariosGlobalesTabla2)}</div>
                    <div className="text-[10px] text-amber-400">Habilitada: {fmtCOPM(truth.dimensiones.disponibilidadTesoreriaTabla2Habilitada)}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[10px] text-on-surface-variant uppercase font-mono">Proyecto 2027 (sin UNISALUD)</div>
                    <div className="text-base font-extrabold text-on-surface mt-0.5">{fmtCOPM(truth.dimensiones.presupuestoProyecto2027SinUnisalud)}</div>
                    <div className="text-[10px] text-emerald-400">Afectación 2026: $0 (Art. 9)</div>
                  </div>
                </div>
              </div>
            ) : (
              responses.map((r) => {
                const isExp = Boolean(expandedProtocol[r.id]);
                return (
                  <div
                    key={r.id}
                    className={`glass-card p-5 border space-y-3 ${
                      r.blockedBySecurity ? 'border-rose-500/45 bg-rose-950/20' : 'border-outline-variant'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                      <div className="font-bold text-sm text-on-surface flex items-center gap-2">
                        <FileText size={15} className="text-[#ffcc29]" /> {r.question}
                      </div>
                      <span className="text-[10px] font-mono text-sky-300 inline-flex items-center gap-1">
                        <ShieldCheck size={12} /> {r.modelRoute} · {r.latencyMs}ms · {r.toolsExecuted.length} tools
                      </span>
                    </div>

                    <p className="text-sm text-on-surface leading-relaxed">
                      {r.respuestaEjecutiva.split(/(\*\*.*?\*\*)/g).map((p, idx) =>
                        p.startsWith('**') && p.endsWith('**') ? (
                          <strong key={idx} className="text-[#ffcc29]">{p.slice(2, -2)}</strong>
                        ) : (
                          <React.Fragment key={idx}>{p}</React.Fragment>
                        )
                      )}
                    </p>

                    {r.widgets.map((w, wi) => (
                      <WidgetRenderer key={wi} widget={w} onNavigate={(s) => onNavigate?.(s)} />
                    ))}

                    {r.navActions.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {r.navActions.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => {
                              const msg = executeCentavitoNavAction(act, onNavigate);
                              setStatusToast(msg);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/35 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <ExternalLink size={12} /> {act.label}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                      <button
                        type="button"
                        onClick={() => setExpandedProtocol((prev) => ({ ...prev, [r.id]: !prev[r.id] }))}
                        className="text-xs text-amber-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <BookOpen size={13} />
                        {isExp ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        {isExp ? 'Ocultar Protocolo Técnico (9 partes)' : 'Ver Protocolo Técnico y Evidencia'}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerSpeech(r.speechSummary, r.suggestedAvatarState || 'idle')}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-mono text-on-surface-variant border border-outline-variant inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 size={12} /> Escuchar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(r)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-mono text-on-surface-variant border border-outline-variant inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === r.id ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />}
                          {copiedId === r.id ? 'Copiado' : 'Copiar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSubmit(r.question)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-mono text-on-surface-variant border border-outline-variant inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw size={12} /> Regenerar
                        </button>
                      </div>
                    </div>

                    {isExp && (
                      <div className="p-3.5 rounded-xl bg-slate-950/75 border border-white/10 space-y-2 text-xs text-slate-300">
                        <div><b className="text-white">2. Datos utilizados:</b> {r.datosUtilizados.map((d) => `${d.label}: ${d.valor} [${d.tag}]`).join(' · ')}</div>
                        <div><b className="text-white">3. Fecha de corte:</b> {r.fechaCorte}</div>
                        <div><b className="text-white">4. Fuente oficial:</b> {r.fuenteInformacion}</div>
                        <div><b className="text-white">5. Análisis técnico:</b> {r.analisisTecnico}</div>
                        <div><b className="text-white">6. Interpretación:</b> {r.interpretacion}</div>
                        <div><b className="text-rose-300">7. Riesgos:</b> {r.riesgosIdentificados.join(' | ')}</div>
                        <div><b className="text-sky-300">8. Recomendaciones:</b> {r.recomendaciones.join(' | ')}</div>
                        <div><b className="text-amber-300">9. Supuestos y limitaciones:</b> {r.supuestosYLimitaciones}</div>
                      </div>
                    )}

                    {r.suggestedFollowUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {r.suggestedFollowUps.map((sf, si) => (
                          <button
                            key={si}
                            type="button"
                            onClick={() => handleSubmit(sf)}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#ffcc29]/15 hover:text-[#ffcc29] text-on-surface-variant border border-outline-variant cursor-pointer"
                          >
                            {sf}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
