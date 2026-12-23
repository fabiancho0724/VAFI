import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  History,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Paperclip,
  Pin,
  Repeat,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  analyzeUploadedFileSafely,
  CentavitoAppContext,
  CentavitoMemoryItem,
  CentavitoProtocol9Response,
  CentavitoRichWidget,
  clearCentavitoMemory,
  deleteCentavitoMemoryItem,
  executeCentavitoNavAction,
  loadCentavitoConfig,
  loadCentavitoMemory,
  runCentavito2Query,
  updateCentavitoMemoryNote,
} from '../../lib/centavito2CognitiveEngine';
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
} from '../../lib/centavitoVoiceService';
import { getVafiFinancialTruth } from '../../lib/vafiFinancialTruthEngine';
import { CentavitoAvatar, CentavitoAvatarState } from './CentavitoAvatar';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentScreen: string;
  onNavigate: (screen: string) => void;
}

const SCREEN_NAMES: Record<string, string> = {
  dashboard: 'Tablero Ejecutivo',
  'inteligencia-caja': 'Inteligencia de Caja (Cierre 2026)',
  'informe-flujo-caja': 'Informes & Derecho de Petición',
  'caja-hoy': 'Informe de Caja Hoy',
  cashflow: 'Flujo de Caja',
  tesoreria: 'Tesorería',
  predictive: 'Proyección Financiera',
  multiyear: 'Proyección Multivigencia',
  presupuesto: 'Presupuesto',
  'presupuesto-comparativo': 'Comparación Presupuesto 2025–2027',
  posgrados: 'Posgrados (R31)',
  'simulador-posgrados': 'Simulador de Posgrados (360°)',
  nomina: 'Nómina',
  catedra: 'Horas Cátedra',
  poa: 'POA Disponible',
  insights: 'Insights & Alertas',
  calendar: 'Calendario Fiscal',
  assistant: 'Centavito Inmersivo 4.0',
  settings: 'Configuración & IA Admin',
};

function getContextualPrompts(screen: string): string[] {
  if (screen === 'inteligencia-caja' || screen === 'cashflow' || screen === 'informe-flujo-caja') {
    return [
      '¿Cómo cerramos diciembre de 2026?',
      'Ejecuta una simulación Monte Carlo del cierre 2026',
      '¿Cuál es el resultado neto del Numeral 11 del Derecho de Petición?',
      '¿Cuál es el rezago presupuestal (CxP y Reservas)?',
      'Redacta un borrador de concepto financiero de cierre',
    ];
  }
  if (screen === 'presupuesto' || screen === 'presupuesto-comparativo' || screen === 'poa') {
    return [
      '¿Qué recursos requieren reaforo y qué dice la norma?',
      'Verifica el equilibrio presupuestal y la conciliación con tesorería',
      '¿Cómo se compara el Proyecto 2027 ($523.290 M) frente a 2026?',
      '¿Qué establece el Acuerdo 007 sobre los recursos 31, 32, 33 y 35?',
      'Detecta los riesgos financieros y fuentes en déficit',
    ];
  }
  if (screen === 'caja-hoy' || screen === 'tesoreria') {
    return [
      'Concilia la Caja Bancaria Tabla 2 ($139.541 M) frente a la Caja Teórica',
      '¿Qué es el Comprobante 3550 y por qué no debe duplicarse?',
      '¿Qué fuentes tienen disponibilidad negativa hoy (R10.5, R16.0, R34)?',
      '¿Cómo cubre la nómina de diciembre de $76.000 M?',
    ];
  }
  if (screen === 'simulador-posgrados') {
    return [
      '¿Qué ocurriría si aumentamos el valor del crédito en un 5 %?',
      '¿Cuál es el riesgo de no alcanzar la meta de $41.000 millones en Monte Carlo?',
      '¿Cuántos créditos necesita vender una maestría para alcanzar su punto de equilibrio?',
      '¿Cuál es el impacto de un incremento extraordinario del salario mínimo (+23 %)?',
      '¿Cómo cambia el VAN 2027–2030 ante una reducción del 15 % en los ingresos?',
    ];
  }
  if (screen === 'predictive' || screen === 'multiyear' || screen === 'posgrados') {
    return [
      'Simula sensibilidad de Posgrados (R31) ante una caída del -15%',
      'Muéstrame el análisis estadístico, HHI y backtesting de ingresos',
      'Ejecuta una simulación Monte Carlo del cierre 2026',
      '¿Cómo impactan los Recursos del Balance al Presupuesto 2027?',
    ];
  }
  return [
    '¿Cómo cerramos diciembre de 2026?',
    'Ejecuta una simulación Monte Carlo del cierre 2026',
    'Simula sensibilidad de Posgrados (R31) ante una caída del -15%',
    'Muéstrame el análisis estadístico, HHI y backtesting de ingresos',
    '¿Cuál es el resultado neto del Numeral 11 del Derecho de Petición?',
    'Redacta un borrador de concepto financiero de cierre',
  ];
}

const tagClass = (tag: string) => {
  if (tag === 'DATO_VERIFICADO') return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
  if (tag === 'CALCULO_DETERMINISTICO') return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
  if (tag === 'PROYECCION_ESTADISTICA') return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  if (tag === 'ESCENARIO_HIPOTETICO') return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
  return 'bg-white/10 text-slate-300 border-white/15';
};

export const WidgetRenderer: React.FC<{ widget: CentavitoRichWidget; onNavigate: (s: string) => void }> = ({ widget, onNavigate }) => {
  if (widget.type === 'kpi_grid' && widget.kpis) {
    return (
      <div className="mt-2 p-2.5 rounded-xl bg-slate-900/70 border border-white/10 space-y-2">
        <div className="text-[11px] font-bold text-amber-300">{widget.title}</div>
        <div className="grid grid-cols-2 gap-2">
          {widget.kpis.map((k, i) => (
            <div key={i} className="p-2 rounded-lg bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400">{k.label}</div>
              <div className="text-xs font-extrabold text-white mt-0.5">{k.value}</div>
              <span className={`inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded border ${tagClass(k.tag)}`}>{k.tag}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (widget.type === 'chart' && widget.chartData) {
    return (
      <div className="mt-2 p-2.5 rounded-xl bg-slate-900/70 border border-white/10">
        <div className="text-[11px] font-bold text-sky-300 mb-2">{widget.title}</div>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            {widget.chartType === 'line' ? (
              <LineChart data={widget.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }} />
                <Line type="monotone" dataKey="value" name="Ingresos ($M)" stroke="#38bdf8" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="secondary" name="Pagos ($M)" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            ) : (
              <BarChart data={widget.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }} />
                <Bar dataKey="value" name="Principal" fill="#ffcc29" radius={[3, 3, 0, 0]} />
                {widget.chartData.some((d) => d.secondary !== undefined) && (
                  <Bar dataKey="secondary" name="Secundario" fill="#a855f7" radius={[3, 3, 0, 0]} />
                )}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    );
  }
  if (widget.type === 'table' && widget.columns && widget.rows) {
    return (
      <div className="mt-2 p-2.5 rounded-xl bg-slate-900/70 border border-white/10 overflow-x-auto">
        <div className="text-[11px] font-bold text-amber-300 mb-1.5">{widget.title}</div>
        <table className="w-full text-[10px] text-left">
          <thead>
            <tr className="border-b border-white/15 text-slate-400">
              {widget.columns.map((c, i) => <th key={i} className="py-1 pr-2">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {widget.rows.map((r, ri) => (
              <tr key={ri} className="border-b border-white/5">
                {r.map((cell, ci) => <td key={ci} className="py-1 pr-2 text-slate-200">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (widget.type === 'alerts' && widget.alerts) {
    return (
      <div className="mt-2 space-y-1.5">
        <div className="text-[11px] font-bold text-rose-300">{widget.title}</div>
        {widget.alerts.slice(0, 4).map((a) => (
          <div key={a.id} className="p-2 rounded-lg bg-rose-950/25 border border-rose-500/30 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-white">{a.hallazgo}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono">{a.prioridad}</span>
            </div>
            <p className="text-slate-300 mt-0.5">{a.evidencia}</p>
            <button
              type="button"
              onClick={() => onNavigate(a.moduloDestino)}
              className="mt-1 text-[10px] text-sky-300 hover:underline cursor-pointer"
            >
              Ir al módulo →
            </button>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const CentavitoGlobalDrawer: React.FC<Props> = ({ isOpen, onClose, currentScreen, onNavigate }) => {
  const [input, setInput] = useState('');
  const [responses, setResponses] = useState<CentavitoProtocol9Response[]>([]);
  const [expandedProtocol, setExpandedProtocol] = useState<Record<string, boolean>>({});
  const [showMemory, setShowMemory] = useState(false);
  const [memoryItems, setMemoryItems] = useState<CentavitoMemoryItem[]>(() => loadCentavitoMemory());
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTtsProvider, setActiveTtsProvider] = useState<'server_neural' | 'web_speech' | null>(null);
  const [avatarState, setAvatarState] = useState<CentavitoAvatarState>('idle');
  const [audioAmplitude, setAudioAmplitude] = useState(0);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [navToast, setNavToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isWide, setIsWide] = useState(false);
  const sttRef = useRef<SttController | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  const voiceCaps = detectVoiceCapabilities();
  const cfg = loadCentavitoConfig();

  const updateVoice = (patch: Partial<VoiceSettings>) => {
    setVoiceSettings((prev) => {
      const next = { ...prev, ...patch };
      saveVoiceSettings(next);
      return next;
    });
  };

  // Temporizador real de inactividad (pasa avatar a 'sleep' tras 90s sin interacción)
  const resetSleepTimer = () => {
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setAvatarState((cur) => (cur === 'speaking' || cur === 'listening' ? cur : 'sleep'));
    }, 90_000);
  };

  useEffect(() => {
    if (!isOpen) return;
    resetSleepTimer();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopCentavitoSpeaking();
        sttRef.current?.stop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    const syncVoices = () => setVoices(listSpanishVoices());
    syncVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = syncVoices;
    }
    return () => {
      sttRef.current?.stop();
      stopCentavitoSpeaking();
    };
  }, []);

  if (!isOpen) return null;

  const truth = getVafiFinancialTruth();
  const ctx: CentavitoAppContext = {
    currentScreen,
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
        // Conversación continua únicamente cuando el usuario la activó explícitamente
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
    const ans = runCentavito2Query(trimmed, ctx, { fromVoice });
    setResponses((prev) => [ans, ...prev]);
    setMemoryItems(loadCentavitoMemory());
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

  const handleCopyResponse = async (r: CentavitoProtocol9Response) => {
    const text = [
      `Pregunta: ${r.question}`,
      `Respuesta Ejecutiva: ${r.respuestaEjecutiva.replace(/\*\*/g, '')}`,
      `Fecha de corte: ${r.fechaCorte}`,
      `Fuente: ${r.fuenteInformacion}`,
      `Análisis técnico: ${r.analisisTecnico}`,
      `Riesgos: ${r.riesgosIdentificados.join(' | ')}`,
      `Recomendaciones: ${r.recomendaciones.join(' | ')}`,
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(r.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setNavToast('No fue posible copiar al portapapeles.');
    }
  };

  const handleExportResponseMd = (r: CentavitoProtocol9Response) => {
    const md = [
      `# Análisis Financiero — CENTAVITO AI 4.0 (UPTC VAFI)`,
      `- **Módulo de contexto:** ${SCREEN_NAMES[currentScreen] || currentScreen}`,
      `- **Fecha de corte:** ${r.fechaCorte}`,
      `- **Fuente:** ${r.fuenteInformacion}`,
      `- **Herramientas ejecutadas:** ${r.toolsExecuted.join(', ') || 'Seguridad'}`,
      ``,
      `## Consulta`,
      r.question,
      ``,
      `## 1. Respuesta Ejecutiva`,
      r.respuestaEjecutiva,
      ``,
      `## 2. Datos Utilizados`,
      ...r.datosUtilizados.map((d) => `- **${d.label}:** ${d.valor} \`[${d.tag}]\``),
      ``,
      `## 3. Análisis Técnico`,
      r.analisisTecnico,
      ``,
      `## 4. Interpretación`,
      r.interpretacion,
      ``,
      `## 5. Riesgos Identificados`,
      ...r.riesgosIdentificados.map((x) => `- ${x}`),
      ``,
      `## 6. Recomendaciones`,
      ...r.recomendaciones.map((x) => `- ${x}`),
      ``,
      `## 7. Supuestos y Limitaciones`,
      r.supuestosYLimitaciones,
    ].join('\n');

    const blob = new Blob(['\uFEFF' + md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Centavito4_Analisis_${r.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setNavToast('Análisis exportado en formato Markdown (.md)');
  };

  const contextualPrompts = getContextualPrompts(currentScreen);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Copiloto Financiero Centavito AI 4.0"
      className={`fixed inset-y-0 right-0 z-50 w-full ${
        isWide ? 'max-w-3xl' : 'max-w-xl'
      } bg-[#090d16]/96 backdrop-blur-2xl border-l border-white/15 shadow-2xl flex flex-col transition-all duration-200 print:hidden`}
    >
      {/* Header contextual con Avatar 3D en vivo */}
      <div className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2 bg-slate-950/75">
        <div className="flex items-center gap-3 min-w-0">
          <CentavitoAvatar
            state={avatarState}
            audioAmplitude={audioAmplitude}
            size="copilot"
            animationLevel={cfg.avatarAnimationLevel}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-extrabold text-white">CENTAVITO AI 4.0</h2>
              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {activeTtsProvider === 'server_neural' ? 'Voz Neuronal' : '38 Tools · es-CO'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-0.5">
              Módulo: <span className="text-amber-300 font-semibold">{SCREEN_NAMES[currentScreen] || currentScreen}</span> · {truth.alertasProactivas.length} alertas
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              stopCentavitoSpeaking();
              sttRef.current?.stop();
              onClose();
              onNavigate('assistant');
            }}
            title="Abrir Modo Inmersivo Pantalla Completa"
            aria-label="Abrir Modo Inmersivo"
            className="px-2 py-1.5 rounded-lg bg-[#ffcc29]/15 hover:bg-[#ffcc29]/25 text-[#ffcc29] border border-[#ffcc29]/35 text-[10px] font-bold cursor-pointer hidden sm:inline-flex items-center gap-1"
          >
            <Sparkles size={12} /> Inmersivo
          </button>
          {responses.length > 0 && (
            <button
              type="button"
              onClick={() => setResponses([])}
              title="Limpiar conversación actual"
              aria-label="Limpiar conversación actual"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10 cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsWide((w) => !w)}
            title={isWide ? 'Reducir ancho del panel' : 'Expandir ancho del panel'}
            aria-label={isWide ? 'Reducir ancho del panel' : 'Expandir ancho del panel'}
            className="hidden sm:flex p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10 cursor-pointer"
          >
            {isWide ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          <button
            type="button"
            onClick={() => {
              setMemoryItems(loadCentavitoMemory());
              setShowMemory((s) => !s);
            }}
            title="Memoria multinivel controlada"
            aria-label="Ver memoria conversacional"
            className={`p-2 rounded-lg border text-xs cursor-pointer ${showMemory ? 'bg-[#ffcc29] text-black border-[#ffcc29]' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'}`}
          >
            <History size={15} />
          </button>
          <button
            type="button"
            onClick={() => {
              stopCentavitoSpeaking();
              sttRef.current?.stop();
              onClose();
            }}
            aria-label="Cerrar Centavito"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 border border-white/10 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Barra de controles de Centavito Voice 4.0 */}
      <div className="px-4 py-2 border-b border-white/10 bg-slate-900/55 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => updateVoice({ textOnlyMode: !voiceSettings.textOnlyMode })}
            className={`px-2 py-1 rounded border cursor-pointer ${voiceSettings.textOnlyMode ? 'bg-slate-700 text-white border-white/20' : 'bg-amber-500/15 text-amber-300 border-amber-500/30'}`}
          >
            {voiceSettings.textOnlyMode ? 'Solo texto' : 'Voz femenina'}
          </button>
          <button
            type="button"
            onClick={() => {
              stopCentavitoSpeaking();
              setIsSpeaking(false);
              setAudioAmplitude(0);
              updateVoice({ muted: !voiceSettings.muted });
            }}
            title="Silenciar / activar lectura"
            aria-label="Silenciar o activar lectura por voz"
            className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 cursor-pointer"
          >
            {voiceSettings.muted ? <VolumeX size={13} className="text-rose-400" /> : <Volume2 size={13} className="text-sky-300" />}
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
            title="Repetir última respuesta hablada"
            aria-label="Repetir última respuesta"
            className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 cursor-pointer"
          >
            <Repeat size={13} />
          </button>
          <button
            type="button"
            onClick={() => updateVoice({ continuousMode: !voiceSettings.continuousMode })}
            title="Conversación continua por voz (requiere consentimiento activo)"
            className={`px-2 py-1 rounded border cursor-pointer text-[10px] ${
              voiceSettings.continuousMode
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-white/5 text-slate-400 border-white/10'
            }`}
          >
            {voiceSettings.continuousMode ? 'Continua: ON' : 'Continua: OFF'}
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
              className="px-2 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 cursor-pointer"
            >
              <Square size={10} /> Interrumpir
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Velocidad de voz"
            value={voiceSettings.rate}
            onChange={(e) => updateVoice({ rate: Number(e.target.value) })}
            className="bg-slate-950 border border-white/15 rounded px-1.5 py-0.5 text-[10px] text-slate-200"
          >
            <option value={0.85}>0.85x</option>
            <option value={1.0}>1.0x</option>
            <option value={1.05}>1.05x</option>
            <option value={1.15}>1.15x</option>
            <option value={1.3}>1.3x</option>
          </select>
          {voices.length > 0 && (
            <select
              aria-label="Voz femenina en español"
              value={voiceSettings.voiceURI}
              onChange={(e) => updateVoice({ voiceURI: e.target.value })}
              className="bg-slate-950 border border-white/15 rounded px-1.5 py-0.5 text-[10px] text-slate-200 max-w-[130px]"
            >
              <option value="">Auto (Femenina CO)</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {navToast && (
        <div className="px-4 py-1.5 bg-sky-500/20 border-b border-sky-500/30 text-[11px] text-sky-200 flex items-center justify-between">
          <span>{navToast}</span>
          <button type="button" onClick={() => setNavToast(null)} className="text-sky-300 cursor-pointer">×</button>
        </div>
      )}

      {voiceError && (
        <div className="px-4 py-1.5 bg-amber-500/20 border-b border-amber-500/30 text-[11px] text-amber-200 flex items-center justify-between">
          <span>{voiceError}</span>
          <button type="button" onClick={() => setVoiceError(null)} className="text-amber-300 cursor-pointer">×</button>
        </div>
      )}

      {/* Panel desplegable de Memoria Multinivel Editable y Eliminable */}
      {showMemory && (
        <div className="p-3 border-b border-white/10 bg-slate-900/95 space-y-2 max-h-56 overflow-y-auto text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-300">Memoria Histórica Aislada ({memoryItems.length})</span>
            <button
              type="button"
              onClick={() => {
                clearCentavitoMemory();
                setMemoryItems([]);
                setShowMemory(false);
              }}
              className="text-[11px] text-rose-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Trash2 size={11} /> Borrar toda
            </button>
          </div>
          {memoryItems.length === 0 ? (
            <p className="text-[11px] text-slate-400">Sin historial guardado. Aislada por usuario; nunca almacena credenciales ni PII.</p>
          ) : (
            memoryItems.slice(0, 8).map((m) => (
              <div key={m.id} className="p-2 rounded bg-white/5 border border-white/10 flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleSubmit(m.question);
                    setShowMemory(false);
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-[11px] font-semibold text-white truncate">{m.question}</div>
                  <div className="text-[10px] text-slate-400">{m.timestamp} · {m.screen} {m.pinned ? '· Fijada' : ''}</div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMemoryItems(updateCentavitoMemoryNote(m.id, m.note || '', !m.pinned))}
                    title={m.pinned ? 'Desfijar' : 'Fijar en memoria'}
                    aria-label="Fijar elemento de memoria"
                    className={`p-1 rounded cursor-pointer ${m.pinned ? 'text-amber-300 bg-amber-500/15' : 'text-slate-400 hover:text-white'}`}
                  >
                    <Pin size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMemoryItems(deleteCentavitoMemoryItem(m.id))}
                    title="Eliminar registro de memoria"
                    aria-label="Eliminar registro de memoria"
                    className="p-1 rounded text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Cuerpo de conversación */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {responses.length === 0 && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-slate-200 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[#ffcc29] font-bold">
                <Sparkles size={14} /> Centavito AI 4.0 · Copiloto Financiero UPTC (38 herramientas)
              </div>
              <p className="text-slate-300 leading-relaxed">
                Hola, soy Centavito. Puedo explicarte con cifras verificadas el cierre fiscal 2026, ejecutar simulaciones Monte Carlo y sensibilidad de Posgrados (<code>R31</code>), analizar series con backtesting, consultar 10 normas UPTC y redactar borradores de conceptos financieros.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Sugerencias para {SCREEN_NAMES[currentScreen] || currentScreen}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {contextualPrompts.map((qp, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSubmit(qp)}
                    className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-[#ffcc29]/15 hover:text-[#ffcc29] text-slate-200 border border-white/10 transition-all cursor-pointer"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {responses.map((r) => {
          const isExp = Boolean(expandedProtocol[r.id]);
          return (
            <div key={r.id} className="space-y-2">
              <div className="flex justify-end">
                <div className="px-3 py-2 rounded-2xl rounded-tr-sm bg-[#ffcc29]/20 border border-[#ffcc29]/35 text-xs text-white max-w-[85%]">
                  {r.question}
                </div>
              </div>

              <div className={`p-3.5 rounded-2xl rounded-tl-sm border text-xs space-y-2.5 ${r.blockedBySecurity ? 'bg-rose-950/30 border-rose-500/40' : 'bg-white/5 border-white/10'}`}>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-slate-400">
                  <span className="flex items-center gap-1 text-sky-300">
                    <ShieldCheck size={11} /> {r.modelRoute} · {r.latencyMs}ms {r.cached ? '· CACHÉ' : ''}
                  </span>
                  <span>Tools ({r.toolsExecuted.length}): {r.toolsExecuted.join(', ') || 'Seguridad'}</span>
                </div>

                <p className="text-slate-100 leading-relaxed">
                  {r.respuestaEjecutiva.split(/(\*\*.*?\*\*)/g).map((p, idx) =>
                    p.startsWith('**') && p.endsWith('**') ? (
                      <strong key={idx} className="text-[#ffcc29]">{p.slice(2, -2)}</strong>
                    ) : (
                      <React.Fragment key={idx}>{p}</React.Fragment>
                    )
                  )}
                </p>

                {r.widgets.map((w, wi) => (
                  <WidgetRenderer key={wi} widget={w} onNavigate={onNavigate} />
                ))}

                {r.navActions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.navActions.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => {
                          const msg = executeCentavitoNavAction(act, onNavigate);
                          setNavToast(msg);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/30 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ExternalLink size={11} /> {act.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setExpandedProtocol((prev) => ({ ...prev, [r.id]: !prev[r.id] }))}
                    className="text-[11px] text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {isExp ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    {isExp ? 'Ocultar protocolo (9 partes)' : 'Ver protocolo técnico'}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerSpeech(r.speechSummary, r.suggestedAvatarState || 'idle')}
                      title="Escuchar esta respuesta"
                      className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[10px] font-mono text-slate-300 border border-white/10 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 size={11} /> Leer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyResponse(r)}
                      title="Copiar análisis al portapapeles"
                      className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[10px] font-mono text-slate-300 border border-white/10 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === r.id ? <Check size={11} className="text-emerald-300" /> : <Copy size={11} />}
                      {copiedId === r.id ? 'Copiado' : 'Copiar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportResponseMd(r)}
                      title="Exportar análisis en Markdown (.md)"
                      className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[10px] font-mono text-slate-300 border border-white/10 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download size={11} /> Exportar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSubmit(r.question)}
                      title="Regenerar análisis"
                      className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[10px] font-mono text-slate-300 border border-white/10 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={11} />
                    </button>
                  </div>
                </div>

                {isExp && (
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-white/10 space-y-2 text-[11px] text-slate-300">
                    <div><b className="text-white">2. Datos utilizados:</b> {r.datosUtilizados.map((d) => `${d.label}: ${d.valor} [${d.tag}]`).join(' · ')}</div>
                    <div><b className="text-white">3. Fecha de corte:</b> {r.fechaCorte}</div>
                    <div><b className="text-white">4. Fuente:</b> {r.fuenteInformacion}</div>
                    <div><b className="text-white">5. Análisis técnico:</b> {r.analisisTecnico}</div>
                    <div><b className="text-white">6. Interpretación:</b> {r.interpretacion}</div>
                    <div><b className="text-rose-300">7. Riesgos:</b> {r.riesgosIdentificados.join(' | ')}</div>
                    <div><b className="text-sky-300">8. Recomendaciones:</b> {r.recomendaciones.join(' | ')}</div>
                    <div><b className="text-amber-300">9. Supuestos y limitaciones:</b> {r.supuestosYLimitaciones}</div>
                  </div>
                )}

                {r.suggestedFollowUps.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-white/10">
                    {r.suggestedFollowUps.map((sf, si) => (
                      <button
                        key={si}
                        type="button"
                        onClick={() => handleSubmit(sf)}
                        className="text-[10px] px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 cursor-pointer"
                      >
                        {sf}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Transcripción en tiempo real si el micrófono está activo */}
      {isListening && (
        <div className="px-4 py-2 bg-emerald-500/15 border-t border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Escuchando ({voiceSettings.lang})... {interimText || 'Hable ahora'}
          </span>
          <button type="button" onClick={() => handleToggleMic()} className="text-[11px] font-bold underline cursor-pointer">Detener</button>
        </div>
      )}

      {/* Barra de entrada con Voz + Carga segura de archivos + Envío */}
      <div className="p-3 border-t border-white/10 bg-slate-950/85 flex items-center gap-2">
        <label
          title="Inspeccionar archivo CSV/JSON/TXT (máx 2 MB, solo lectura)"
          className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 cursor-pointer"
        >
          <Paperclip size={16} />
          <input
            type="file"
            accept=".csv,.txt,.json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
          />
        </label>

        {cfg.enableVoice && !voiceSettings.textOnlyMode && (
          <button
            type="button"
            onClick={() => handleToggleMic()}
            disabled={!voiceCaps.sttSupported}
            title={voiceCaps.sttSupported ? 'Activar/detener consulta por voz (es-CO)' : 'STT no soportado en este navegador'}
            aria-label="Activar o detener micrófono"
            className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
              isListening
                ? 'bg-emerald-500 text-black border-emerald-300'
                : 'bg-white/5 hover:bg-white/10 text-amber-300 border-white/10 disabled:opacity-40'
            }`}
          >
            {isListening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>
        )}

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit(input)}
          placeholder="Pregunte sobre cierre 2026, Monte Carlo, R31, Numeral 11..."
          className="flex-1 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#ffcc29]"
        />

        <button
          type="button"
          onClick={() => handleSubmit(input)}
          aria-label="Enviar consulta"
          className="p-2.5 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black font-bold cursor-pointer"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
};
