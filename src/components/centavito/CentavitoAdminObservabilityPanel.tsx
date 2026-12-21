import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Database,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Square,
  Trash2,
  Volume2,
  Wrench,
} from 'lucide-react';
import {
  CENTAVITO_TOOL_CATALOG,
  CentavitoAdminConfig,
  clearCentavitoMemory,
  DEFAULT_CENTAVITO_CONFIG,
  loadCentavitoConfig,
  loadCentavitoTelemetry,
  RAG_KB_VERSION,
  resetCentavitoTelemetry,
  saveCentavitoConfig,
  UPTC_NORMATIVE_RAG_DOCS,
} from '../../lib/centavito2CognitiveEngine';
import {
  DEFAULT_VOICE_SETTINGS,
  listSpanishVoices,
  loadVoiceSettings,
  saveVoiceSettings,
  stopCentavitoSpeaking,
  testCentavitoFinancialVoice,
  VoiceSettings,
} from '../../lib/centavitoVoiceService';
import { getVafiFinancialTruth } from '../../lib/vafiFinancialTruthEngine';
import { CentavitoAvatar, CentavitoAvatarState } from './CentavitoAvatar';

/**
 * PANEL DE OBSERVABILIDAD, GOBERNANZA Y ADMINISTRACIÓN DE CENTAVITO AI 4.0
 * Permite configurar proveedor de voz, velocidad, volumen, personalidad, nivel de detalle,
 * nivel de animación del avatar 3D, probar la voz financiera con Lip Sync en vivo,
 * inspeccionar el estado de proveedores del servidor (/api/ai/status sin exponer secretos)
 * y auditar las 38 herramientas determinísticas + validaciones transversales.
 */
export const CentavitoAdminObservabilityPanel: React.FC = () => {
  const [cfg, setCfg] = useState<CentavitoAdminConfig>(() => loadCentavitoConfig());
  const [voice, setVoice] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [tel, setTel] = useState(() => loadCentavitoTelemetry());
  const [toolFilter, setToolFilter] = useState<string>('all');
  const [previewState, setPreviewState] = useState<CentavitoAvatarState>('idle');
  const [previewAmp, setPreviewAmp] = useState(0);
  const [voiceTestInfo, setVoiceTestInfo] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<{
    version?: string;
    activeTtsMode?: string;
    providers?: {
      llm?: Record<string, boolean>;
      tts?: Record<string, boolean>;
    };
  } | null>(null);

  const truth = getVafiFinancialTruth();

  const refreshStats = () => {
    setTel(loadCentavitoTelemetry());
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setAiStatus(data);
        else setAiStatus({ version: 'CLIENT_STATIC', activeTtsMode: 'WEB_SPEECH_FALLBACK' });
      })
      .catch(() => setAiStatus({ version: 'CLIENT_STATIC', activeTtsMode: 'WEB_SPEECH_FALLBACK' }));
  };

  useEffect(() => {
    refreshStats();
    const syncVoices = () => setVoices(listSpanishVoices());
    syncVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = syncVoices;
    }
    return () => stopCentavitoSpeaking();
  }, []);

  const updateCfg = (patch: Partial<CentavitoAdminConfig>) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    saveCentavitoConfig(next);
  };

  const updateVoice = (patch: Partial<VoiceSettings>) => {
    const next = { ...voice, ...patch };
    setVoice(next);
    saveVoiceSettings(next);
  };

  const handleTestVoice = () => {
    setVoiceTestInfo('Sintetizando frase financiera institucional...');
    testCentavitoFinancialVoice(voice, {
      onStart: (prov) => {
        setPreviewState('speaking');
        setVoiceTestInfo(
          prov === 'server_neural'
            ? 'Reproduciendo con motor neuronal del servidor (/api/tts).'
            : 'Reproduciendo con voz femenina Web Speech API (es-CO / LatAm).'
        );
      },
      onAmplitude: (amp) => setPreviewAmp(amp),
      onEnd: () => {
        setPreviewState('positive');
        setPreviewAmp(0);
        setTimeout(() => setPreviewState('idle'), 1500);
      },
      onError: (msg) => {
        setVoiceTestInfo(msg);
        setPreviewState('alert');
      },
    });
  };

  const filteredTools =
    toolFilter === 'all'
      ? CENTAVITO_TOOL_CATALOG
      : CENTAVITO_TOOL_CATALOG.filter((t) => t.category === toolFilter);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="glass-card p-5 border border-[#ffcc29]/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#ffcc29]/20 border border-[#ffcc29]/40 flex items-center justify-center text-[#ffcc29]">
            <Cpu size={20} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-on-surface">
              Observabilidad, Voz y Gobernanza IA — Centavito AI 4.0
            </h2>
            <p className="text-xs text-on-surface-variant">
              Control integral de modelo, voz femenina, personaje 3D, memoria aislada, 38 herramientas determinísticas y {UPTC_NORMATIVE_RAG_DOCS.length} documentos RAG ({RAG_KB_VERSION}). Cero credenciales expuestas.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refreshStats}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-on-surface font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} /> Actualizar estado
          </button>
          <button
            type="button"
            onClick={() => {
              resetCentavitoTelemetry();
              clearCentavitoMemory();
              setTel(loadCentavitoTelemetry());
            }}
            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 size={13} /> Limpiar métricas y memoria
          </button>
        </div>
      </div>

      {/* KPIs de Observabilidad */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="glass-card p-3.5 border border-outline-variant">
          <div className="text-on-surface-variant">Consultas Procesadas</div>
          <div className="text-xl font-extrabold text-on-surface mt-1">{tel.totalQueries}</div>
          <div className="text-[11px] text-sky-400 mt-0.5">Caché: {tel.cacheHits} · Voz: {tel.voiceQueries}</div>
        </div>
        <div className="glass-card p-3.5 border border-outline-variant">
          <div className="text-on-surface-variant">Latencia Promedio</div>
          <div className="text-xl font-extrabold text-[#ffcc29] mt-1">{tel.avgLatencyMs} ms</div>
          <div className="text-[11px] text-on-surface-variant mt-0.5">Motor verdad: {truth.calculadoEnMs} ms</div>
        </div>
        <div className="glass-card p-3.5 border border-outline-variant">
          <div className="text-on-surface-variant">Tokens Ahorrados / Costo</div>
          <div className="text-xl font-extrabold text-sky-400 mt-1">{tel.estimatedTokensSaved.toLocaleString('es-CO')}</div>
          <div className="text-[11px] text-on-surface-variant mt-0.5">Costo USD est.: ${tel.estimatedCostUsd.toFixed(4)}</div>
        </div>
        <div className="glass-card p-3.5 border border-outline-variant">
          <div className="text-on-surface-variant">Seguridad & TTS Servidor</div>
          <div className="text-xl font-extrabold text-on-surface mt-1">
            {tel.blockedInjections} <span className="text-xs font-normal text-amber-400">bloqueos</span>
          </div>
          <div className="text-[11px] text-on-surface-variant mt-0.5">
            TTS: {aiStatus?.activeTtsMode || 'Verificando'}
          </div>
        </div>
      </div>

      {/* Configuración de Voz Femenina + Avatar 3D en vivo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-4 border border-outline-variant space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface flex items-center gap-1.5">
              <Volume2 size={15} className="text-[#ffcc29]" /> Centavito Voice 4.0 & Avatar 3D
            </h3>
            <button
              type="button"
              onClick={() => updateVoice(DEFAULT_VOICE_SETTINGS)}
              className="text-[11px] text-sky-400 hover:underline cursor-pointer"
            >
              Restaurar voz
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 p-3 rounded-xl bg-white/5 border border-white/10">
            <CentavitoAvatar
              state={previewState}
              audioAmplitude={previewAmp}
              size="copilot"
              animationLevel={cfg.avatarAnimationLevel}
              showStateLabel
            />
            <div className="flex-1 space-y-2 text-xs">
              <div className="font-bold text-on-surface">Prueba de Pronunciación Financiera Colombiana</div>
              <p className="text-[11px] text-on-surface-variant">
                Valida en vivo cifras COP ($565.247,6 M), porcentajes (96,76 %), códigos (R10.5, rubro 2.1.1) y Lip Sync del personaje.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleTestVoice}
                  className="px-3 py-1.5 rounded-lg bg-[#ffcc29] hover:bg-amber-400 text-black font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play size={12} /> Probar Voz Financiera
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCentavitoSpeaking();
                    setPreviewState('idle');
                    setPreviewAmp(0);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-on-surface text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Square size={11} /> Detener
                </button>
              </div>
              {voiceTestInfo && <div className="text-[10px] text-amber-300 font-mono">{voiceTestInfo}</div>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="text-on-surface-variant">Proveedor TTS</span>
              <select
                value={voice.provider}
                onChange={(e) => updateVoice({ provider: e.target.value as VoiceSettings['provider'] })}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface"
              >
                <option value="auto">Automático (Neuronal → Web Speech)</option>
                <option value="server_neural">Forzar Neuronal Servidor (/api/tts)</option>
                <option value="web_speech">Solo Web Speech API ($0 local)</option>
              </select>
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Voz Neuronal Preferida (Servidor)</span>
              <select
                value={voice.neuralVoiceId}
                onChange={(e) => updateVoice({ neuralVoiceId: e.target.value })}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface"
              >
                <option value="auto">Auto (es-CO Salomé / OpenAI Nova)</option>
                <option value="es-CO-SalomeNeural">Azure es-CO-SalomeNeural (Colombia)</option>
                <option value="nova">OpenAI TTS — Nova (Femenina cálida)</option>
                <option value="coral">OpenAI TTS — Coral (Conversacional)</option>
                <option value="es-US-Studio-B">Google Cloud — es-US-Studio-B</option>
              </select>
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Velocidad ({voice.rate.toFixed(2)}x)</span>
              <input
                type="range"
                min={0.85}
                max={1.35}
                step={0.05}
                value={voice.rate}
                onChange={(e) => updateVoice({ rate: Number(e.target.value) })}
                className="mt-2 w-full accent-[#ffcc29]"
              />
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Volumen ({Math.round(voice.volume * 100)}%)</span>
              <input
                type="range"
                min={0.2}
                max={1.0}
                step={0.05}
                value={voice.volume}
                onChange={(e) => updateVoice({ volume: Number(e.target.value) })}
                className="mt-2 w-full accent-[#ffcc29]"
              />
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Animación Personaje Centavito</span>
              <select
                value={cfg.avatarAnimationLevel}
                onChange={(e) => updateCfg({ avatarAnimationLevel: e.target.value as CentavitoAdminConfig['avatarAnimationLevel'] })}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface"
              >
                <option value="full">Completa (3D Canvas2D + Lip Sync)</option>
                <option value="reduced">Movimiento Reducido</option>
                <option value="static_2d">2D Ligero (Accesible / Bajo consumo)</option>
              </select>
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Voz Dispositivo (Respaldo es-CO)</span>
              <select
                value={voice.voiceURI}
                onChange={(e) => updateVoice({ voiceURI: e.target.value })}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface"
              >
                <option value="">Automática Femenina LatAm</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Configuración Cognitiva y Personalidad */}
        <div className="glass-card p-4 border border-outline-variant space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface flex items-center gap-1.5">
              <Sliders size={15} className="text-[#ffcc29]" /> Configuración Cognitiva y Gobernanza
            </h3>
            <button
              type="button"
              onClick={() => updateCfg(DEFAULT_CENTAVITO_CONFIG)}
              className="text-[11px] text-sky-400 hover:underline cursor-pointer"
            >
              Restaurar defaults
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {[
              ['enableVoice', 'Centavito Voice (STT/TTS)'],
              ['enableMemory', 'Memoria multinivel aislada'],
              ['enableRag', 'Base normativa RAG v4.0'],
              ['enableNavigator', 'Navegador acciones seguras'],
              ['proactiveAlerts', 'Alertas proactivas financieras'],
              ['strictProtocol9', 'Protocolo estricto 9 partes'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 border border-white/10 cursor-pointer">
                <span className="text-on-surface">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((cfg as any)[key])}
                  onChange={(e) => updateCfg({ [key]: e.target.checked } as any)}
                  className="accent-[#ffcc29]"
                />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs pt-1">
            <label className="block">
              <span className="text-on-surface-variant">Modelo Enrutador</span>
              <select
                value={cfg.preferredModel}
                onChange={(e) => updateCfg({ preferredModel: e.target.value as any })}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface"
              >
                <option value="auto_router">Auto-Router Inteligente</option>
                <option value="gemini-2.5-flash-lite">Gemini 2.5 Flash Lite</option>
                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                <option value="openai-gpt-4o-mini">OpenAI GPT-4o Mini</option>
              </select>
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Tono Personalidad</span>
              <select
                value={cfg.personalityTone}
                onChange={(e) => updateCfg({ personalityTone: e.target.value as any })}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface"
              >
                <option value="cercano_institucional">Cercano Institucional CO</option>
                <option value="ejecutivo">Ejecutivo Directivo</option>
                <option value="tecnico">Técnico Presupuestal</option>
              </select>
            </label>
            <label className="block">
              <span className="text-on-surface-variant">Nivel de Detalle</span>
              <select
                value={cfg.detailLevel}
                onChange={(e) => updateCfg({ detailLevel: e.target.value as any })}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface"
              >
                <option value="ejecutivo">Ejecutivo</option>
                <option value="estandar">Estándar</option>
                <option value="exhaustivo">Exhaustivo</option>
              </select>
            </label>
          </div>
          <div className="pt-2 border-t border-outline-variant text-[11px] text-on-surface-variant space-y-1">
            <div className="font-bold text-on-surface">Estado de Proveedores en Servidor (Solo banderas, cero secretos):</div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
              {Object.entries(aiStatus?.providers?.tts || { webSpeechFallback: true }).map(([k, v]) => (
                <span
                  key={k}
                  className={`px-2 py-0.5 rounded border ${
                    v ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-white/5 text-slate-400 border-white/10'
                  }`}
                >
                  TTS:{k}={v ? 'ON' : 'OFF'}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Catálogo interactivo de 38 Herramientas Determinísticas */}
      <div className="glass-card p-4 border border-outline-variant space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-on-surface flex items-center gap-1.5">
            <Wrench size={15} className="text-sky-400" /> Catálogo Activo de {CENTAVITO_TOOL_CATALOG.length} Herramientas Financieras y Estadísticas
          </h3>
          <div className="flex flex-wrap gap-1">
            {['all', 'consulta', 'calculo', 'estadistica', 'simulacion', 'normativa', 'comunicacion'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setToolFilter(cat)}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono cursor-pointer border ${
                  toolFilter === cat
                    ? 'bg-[#ffcc29] text-black border-[#ffcc29] font-bold'
                    : 'bg-white/5 text-on-surface-variant border-outline-variant hover:bg-white/10'
                }`}
              >
                {cat === 'all' ? `Todas (${CENTAVITO_TOOL_CATALOG.length})` : cat}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
          {filteredTools.map((tool) => (
            <div key={tool.name} className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-xs space-y-0.5">
              <div className="flex items-center justify-between gap-1 font-mono text-[11px]">
                <span className="text-sky-300 font-bold">{tool.name}()</span>
                <span className="text-[10px] text-amber-300">
                  {tel.toolsUsage[tool.name] ? `${tel.toolsUsage[tool.name]}×` : tool.category}
                </span>
              </div>
              <div className="text-[10px] text-on-surface-variant">{tool.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Validación Transversal entre Módulos VAFI */}
      <div className="glass-card p-4 border border-outline-variant space-y-2.5">
        <h3 className="text-sm font-bold text-on-surface flex items-center gap-1.5">
          <Database size={15} className="text-amber-400" /> Validación Transversal entre Módulos VAFI ({truth.version})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {truth.validacionTransversal.map((ck) => (
            <div key={ck.id} className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-start gap-2">
              {ck.estado === 'CONSISTENTE' ? (
                <CheckCircle2 size={15} className="text-sky-400 shrink-0 mt-0.5" />
              ) : ck.estado === 'ADVERTENCIA' ? (
                <ShieldCheck size={15} className="text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert size={15} className="text-rose-400 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold text-on-surface">{ck.id}: {ck.regla}</div>
                <div className="text-[11px] text-on-surface-variant">{ck.detalle}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
