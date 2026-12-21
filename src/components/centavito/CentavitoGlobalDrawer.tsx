import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  History,
  Mic,
  MicOff,
  Paperclip,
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
  CentavitoProtocol9Response,
  CentavitoRichWidget,
  clearCentavitoMemory,
  executeCentavitoNavAction,
  loadCentavitoConfig,
  loadCentavitoMemory,
  runCentavito2Query,
} from '../../lib/centavito2CognitiveEngine';
import {
  DEFAULT_VOICE_SETTINGS,
  detectVoiceCapabilities,
  listSpanishVoices,
  speakCentavitoText,
  startCentavitoListening,
  stopCentavitoSpeaking,
  SttController,
  VoiceSettings,
} from '../../lib/centavitoVoiceService';
import { getVafiFinancialTruth } from '../../lib/vafiFinancialTruthEngine';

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
  'presupuesto-comparativo': 'Comparación Presupuesto 2025–2027',
  posgrados: 'Posgrados (R31)',
  nomina: 'Nómina',
  catedra: 'Horas Cátedra',
  poa: 'POA Disponible',
  assistant: 'Centavito Fullscreen',
  settings: 'Configuración & IA Admin',
};

const QUICK_CONTEXT_PROMPTS = [
  '¿Cómo cerramos diciembre de 2026?',
  '¿Cuál es el resultado neto del Numeral 11 del Derecho de Petición?',
  '¿Cuál es el rezago presupuestal (CxP y Reservas)?',
  '¿Qué recursos requieren reaforo y qué dice la norma?',
  'Detecta los riesgos financieros y fuentes en déficit',
  'Simula una caída del 15% en el recaudo pendiente de diciembre',
];

const tagClass = (tag: string) => {
  if (tag === 'DATO_VERIFICADO') return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
  if (tag === 'CALCULO_DETERMINISTICO') return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
  if (tag === 'PROYECCION_ESTADISTICA') return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  if (tag === 'ESCENARIO_HIPOTETICO') return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
  return 'bg-white/10 text-slate-300 border-white/15';
};

const WidgetRenderer: React.FC<{ widget: CentavitoRichWidget; onNavigate: (s: string) => void }> = ({ widget, onNavigate }) => {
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
                <Bar dataKey="value" name="Principal ($M)" fill="#ffcc29" radius={[3, 3, 0, 0]} />
                {widget.chartData.some((d) => d.secondary !== undefined) && (
                  <Bar dataKey="secondary" name="Secundario ($M)" fill="#a855f7" radius={[3, 3, 0, 0]} />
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
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(DEFAULT_VOICE_SETTINGS);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [navToast, setNavToast] = useState<string | null>(null);
  const sttRef = useRef<SttController | null>(null);

  const voiceCaps = detectVoiceCapabilities();
  const cfg = loadCentavitoConfig();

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

  const handleSubmit = (qText: string, fromVoice = false) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    const ans = runCentavito2Query(trimmed, ctx, { fromVoice });
    setResponses((prev) => [ans, ...prev]);
    setInput('');
    setInterimText('');
    if (cfg.enableVoice && voiceCaps.ttsSupported && !voiceSettings.muted && !voiceSettings.textOnlyMode) {
      speakCentavitoText(
        ans.speechSummary,
        voiceSettings,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      sttRef.current?.stop();
      setIsListening(false);
      return;
    }
    setVoiceError(null);
    setInterimText('');
    setIsListening(true);
    sttRef.current = startCentavitoListening(voiceSettings.lang, {
      onInterim: (t) => setInterimText(t),
      onFinal: (t) => {
        setIsListening(false);
        handleSubmit(t, true);
      },
      onError: (msg) => {
        setVoiceError(msg);
        setIsListening(false);
      },
      onEnd: () => setIsListening(false),
    });
  };

  const handleFileUpload = async (file: File) => {
    const ans = await analyzeUploadedFileSafely(file);
    setResponses((prev) => [ans, ...prev]);
  };

  const memoryItems = loadCentavitoMemory();

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-[#090d16]/95 backdrop-blur-2xl border-l border-white/15 shadow-2xl flex flex-col print:hidden">
      {/* Header contextual */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2 bg-slate-950/60">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#ffcc29]/20 border border-[#ffcc29]/40 flex items-center justify-center text-[#ffcc29]">
            <Bot size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-extrabold text-white">CENTAVITO 2.0 · Copiloto VAFI</h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-mono">
                18 Tools + RAG + Voz
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              Contexto activo: <span className="text-amber-300 font-semibold">{SCREEN_NAMES[currentScreen] || currentScreen}</span> · {truth.alertasProactivas.length} alertas
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowMemory((s) => !s)}
            title="Memoria conversacional controlada"
            className={`p-2 rounded-lg border text-xs cursor-pointer ${showMemory ? 'bg-[#ffcc29] text-black border-[#ffcc29]' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'}`}
          >
            <History size={15} />
          </button>
          <button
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

      {/* Barra de controles de Centavito Voice (Sección 7) */}
      <div className="px-4 py-2 border-b border-white/10 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVoiceSettings((v) => ({ ...v, textOnlyMode: !v.textOnlyMode }))}
            className={`px-2 py-1 rounded border cursor-pointer ${voiceSettings.textOnlyMode ? 'bg-slate-700 text-white border-white/20' : 'bg-amber-500/15 text-amber-300 border-amber-500/30'}`}
          >
            {voiceSettings.textOnlyMode ? 'Solo texto' : 'Voz activa'}
          </button>
          <button
            onClick={() => {
              stopCentavitoSpeaking();
              setVoiceSettings((v) => ({ ...v, muted: !v.muted }));
            }}
            title="Silenciar / activar lectura"
            className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 cursor-pointer"
          >
            {voiceSettings.muted ? <VolumeX size={13} className="text-rose-400" /> : <Volume2 size={13} className="text-sky-300" />}
          </button>
          {isSpeaking && (
            <button
              onClick={() => {
                stopCentavitoSpeaking();
                setIsSpeaking(false);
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
            onChange={(e) => setVoiceSettings((v) => ({ ...v, rate: Number(e.target.value) }))}
            className="bg-slate-950 border border-white/15 rounded px-1.5 py-0.5 text-[10px] text-slate-200"
          >
            <option value={0.85}>0.85x</option>
            <option value={1.0}>1.0x</option>
            <option value={1.05}>1.05x</option>
            <option value={1.2}>1.2x</option>
            <option value={1.35}>1.35x</option>
          </select>
          {voices.length > 0 && (
            <select
              aria-label="Voz en español"
              value={voiceSettings.voiceURI}
              onChange={(e) => setVoiceSettings((v) => ({ ...v, voiceURI: e.target.value }))}
              className="bg-slate-950 border border-white/15 rounded px-1.5 py-0.5 text-[10px] text-slate-200 max-w-[130px]"
            >
              <option value="">Auto (es-CO)</option>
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
          <button onClick={() => setNavToast(null)} className="text-sky-300 cursor-pointer">×</button>
        </div>
      )}

      {voiceError && (
        <div className="px-4 py-1.5 bg-amber-500/20 border-b border-amber-500/30 text-[11px] text-amber-200">
          {voiceError}
        </div>
      )}

      {/* Panel desplegable de Memoria Controlada (Sección 6.4) */}
      {showMemory && (
        <div className="p-3 border-b border-white/10 bg-slate-900/90 space-y-2 max-h-48 overflow-y-auto text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-300">Memoria Conversacional Controlada ({memoryItems.length})</span>
            <button
              onClick={() => {
                clearCentavitoMemory();
                setShowMemory(false);
              }}
              className="text-[11px] text-rose-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Trash2 size={11} /> Borrar memoria
            </button>
          </div>
          {memoryItems.length === 0 ? (
            <p className="text-[11px] text-slate-400">Sin historial almacenado. La memoria nunca guarda datos personales ni credenciales.</p>
          ) : (
            memoryItems.slice(0, 6).map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  handleSubmit(m.question);
                  setShowMemory(false);
                }}
                className="w-full text-left p-2 rounded bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
              >
                <div className="text-[11px] font-semibold text-white truncate">{m.question}</div>
                <div className="text-[10px] text-slate-400">{m.timestamp} · {m.screen}</div>
              </button>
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
                <Sparkles size={14} /> Copiloto Determinístico Contextual (0% cifras inventadas)
              </div>
              <p className="text-slate-300 leading-relaxed">
                Pregúntame por voz o texto sobre el cierre fiscal 2026, el Numeral 11 del Derecho de Petición, rezago (CxP/Reservas), reaforos, normas UPTC, simulaciones de estrés o cualquier recurso (p.ej. <code>R10.5</code>, <code>R31</code>, <code>R34</code>).
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Consultas rápidas sugeridas</div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CONTEXT_PROMPTS.map((qp, i) => (
                  <button
                    key={i}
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
                {/* Metadatos de trazabilidad */}
                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-slate-400">
                  <span className="flex items-center gap-1 text-sky-300">
                    <ShieldCheck size={11} /> {r.modelRoute} · {r.latencyMs}ms {r.cached ? '· CACHÉ' : ''}
                  </span>
                  <span>Tools: {r.toolsExecuted.join(', ') || 'Seguridad'}</span>
                </div>

                {/* 1. Respuesta Ejecutiva */}
                <p className="text-slate-100 leading-relaxed">
                  {r.respuestaEjecutiva.split(/(\*\*.*?\*\*)/g).map((p, idx) =>
                    p.startsWith('**') && p.endsWith('**') ? (
                      <strong key={idx} className="text-[#ffcc29]">{p.slice(2, -2)}</strong>
                    ) : (
                      <React.Fragment key={idx}>{p}</React.Fragment>
                    )
                  )}
                </p>

                {/* Widgets dinámicos (KPIs, Gráficos, Tablas, Alertas) */}
                {r.widgets.map((w, wi) => (
                  <WidgetRenderer key={wi} widget={w} onNavigate={onNavigate} />
                ))}

                {/* Acciones seguras del Navegador Inteligente (Sección 9) */}
                {r.navActions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.navActions.map((act) => (
                      <button
                        key={act.id}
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

                {/* Acordeón Protocolo Completo de 9 Partes (Sección 17) */}
                <button
                  onClick={() => setExpandedProtocol((prev) => ({ ...prev, [r.id]: !prev[r.id] }))}
                  className="text-[11px] text-amber-300 hover:underline flex items-center gap-1 cursor-pointer pt-1"
                >
                  {isExp ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  {isExp ? 'Ocultar protocolo técnico (9 partes)' : 'Ver protocolo técnico completo (datos, corte, riesgos, supuestos)'}
                </button>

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

                {/* Sugerencias de profundización */}
                {r.suggestedFollowUps.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-white/10">
                    {r.suggestedFollowUps.map((sf, si) => (
                      <button
                        key={si}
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
        <div className="px-4 py-2 bg-rose-500/15 border-t border-rose-500/30 text-xs text-rose-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
            Escuchando ({voiceSettings.lang})... {interimText || 'Hable ahora'}
          </span>
          <button onClick={handleToggleMic} className="text-[11px] font-bold underline cursor-pointer">Detener</button>
        </div>
      )}

      {/* Barra de entrada con Voz + Carga segura de archivos + Envío */}
      <div className="p-3 border-t border-white/10 bg-slate-950/80 flex items-center gap-2">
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
            onClick={handleToggleMic}
            disabled={!voiceCaps.sttSupported}
            title={voiceCaps.sttSupported ? 'Iniciar/detener consulta por voz (es-CO)' : 'STT no soportado en este navegador'}
            className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
              isListening
                ? 'bg-rose-500 text-white border-rose-400'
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
          placeholder="Pregunte sobre cierre 2026, Numeral 11, rezago, R10.5..."
          className="flex-1 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#ffcc29]"
        />

        <button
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
