import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  CentavitoAdminConfig,
  clearCentavitoMemory,
  DEFAULT_CENTAVITO_CONFIG,
  loadCentavitoConfig,
  loadCentavitoTelemetry,
  resetCentavitoTelemetry,
  saveCentavitoConfig,
} from '../../lib/centavito2CognitiveEngine';
import { getVafiFinancialTruth } from '../../lib/vafiFinancialTruthEngine';

/**
 * PANEL DE OBSERVABILIDAD, GOBERNANZA Y ADMINISTRACIÓN DE CENTAVITO 2.0 (SECCIÓN 16)
 * Supervisa consultas, latencia, tokens ahorrados, costo estimado, modelos, herramientas,
 * validaciones transversales y configuración segura (sin exponer credenciales).
 */
export const CentavitoAdminObservabilityPanel: React.FC = () => {
  const [cfg, setCfg] = useState<CentavitoAdminConfig>(() => loadCentavitoConfig());
  const [tel, setTel] = useState(() => loadCentavitoTelemetry());
  const [serverHealth, setServerHealth] = useState<{ status: string; geminiConfigured?: boolean; dataSourceBytes?: number } | null>(null);
  const truth = getVafiFinancialTruth();

  const refreshStats = () => {
    setTel(loadCentavitoTelemetry());
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setServerHealth(data);
      })
      .catch(() => setServerHealth({ status: 'STATIC_CLIENT_ONLY' }));
  };

  useEffect(() => {
    refreshStats();
  }, []);

  const updateCfg = (patch: Partial<CentavitoAdminConfig>) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    saveCentavitoConfig(next);
  };

  const topTools = Object.entries(tel.toolsUsage).sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="glass-card p-5 border border-[#ffcc29]/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#ffcc29]/20 border border-[#ffcc29]/40 flex items-center justify-center text-[#ffcc29]">
            <Cpu size={20} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-white">Observabilidad y Gobernanza IA — Centavito 2.0</h2>
            <p className="text-xs text-slate-400">
              Supervisión en tiempo real de consultas, latencia, costos, herramientas determinísticas, seguridad y fuentes de verdad (cero credenciales expuestas).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={refreshStats}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} /> Actualizar métricas
          </button>
          <button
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
        <div className="glass-card p-3.5 border border-white/10">
          <div className="text-slate-400">Consultas Procesadas</div>
          <div className="text-xl font-extrabold text-white mt-1">{tel.totalQueries}</div>
          <div className="text-[11px] text-sky-300 mt-0.5">Caché hits: {tel.cacheHits} · Voz: {tel.voiceQueries}</div>
        </div>
        <div className="glass-card p-3.5 border border-white/10">
          <div className="text-slate-400">Latencia Promedio</div>
          <div className="text-xl font-extrabold text-[#ffcc29] mt-1">{tel.avgLatencyMs} ms</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Motor verdad: {truth.calculadoEnMs} ms</div>
        </div>
        <div className="glass-card p-3.5 border border-white/10">
          <div className="text-slate-400">Tokens Ahorrados / Costo</div>
          <div className="text-xl font-extrabold text-sky-300 mt-1">{tel.estimatedTokensSaved.toLocaleString('es-CO')}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Costo USD estimado: ${tel.estimatedCostUsd.toFixed(4)}</div>
        </div>
        <div className="glass-card p-3.5 border border-white/10">
          <div className="text-slate-400">Seguridad & Disponibilidad</div>
          <div className="text-xl font-extrabold text-white mt-1">
            {tel.blockedInjections} <span className="text-xs font-normal text-amber-300">bloqueos</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            API: {serverHealth?.status || 'Verificando'} · Errores: {tel.errors}
          </div>
        </div>
      </div>

      {/* Controles de Configuración Segura (sin secretos) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-4 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Sliders size={15} className="text-[#ffcc29]" /> Configuración Funcional de Centavito
            </h3>
            <button
              onClick={() => updateCfg(DEFAULT_CENTAVITO_CONFIG)}
              className="text-[11px] text-sky-300 hover:underline cursor-pointer"
            >
              Restaurar defaults
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              ['enableVoice', 'Centavito Voice (STT/TTS)'],
              ['enableMemory', 'Memoria conversacional controlada'],
              ['enableRag', 'Base normativa RAG verificada'],
              ['enableNavigator', 'Navegador de acciones seguras'],
              ['strictProtocol9', 'Protocolo estricto de 9 partes'],
              ['enableLlmHybrid', 'Modo híbrido LLM (si hay API servidor)'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 border border-white/10 cursor-pointer">
                <span className="text-slate-200">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((cfg as any)[key])}
                  onChange={(e) => updateCfg({ [key]: e.target.checked } as any)}
                  className="accent-[#ffcc29]"
                />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs pt-2">
            <label className="block">
              <span className="text-slate-400">Estrategia de Enrutamiento</span>
              <select
                value={cfg.preferredModel}
                onChange={(e) => updateCfg({ preferredModel: e.target.value as any })}
                className="mt-1 w-full bg-slate-900 border border-white/15 rounded px-2 py-1.5 text-white"
              >
                <option value="auto_router">Auto-Router (Ligero / Razonamiento)</option>
                <option value="gemini-2.5-flash-lite">Gemini 2.5 Flash Lite (Bajo costo)</option>
                <option value="gemini-2.5-flash">Gemini 2.5 Flash (Análisis complejo)</option>
              </select>
            </label>
            <label className="block">
              <span className="text-slate-400">Límite consultas / sesión</span>
              <input
                type="number"
                min={10}
                max={1000}
                value={cfg.maxQueriesPerSession}
                onChange={(e) => updateCfg({ maxQueriesPerSession: Math.max(10, Number(e.target.value) || 200) })}
                className="mt-1 w-full bg-slate-900 border border-white/15 rounded px-2 py-1.5 text-white"
              />
            </label>
          </div>
        </div>

        {/* Estado de Fuentes de Verdad y Herramientas */}
        <div className="glass-card p-4 border border-white/10 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Database size={15} className="text-sky-400" /> Fuentes Activas y Uso de 18 Herramientas
          </h3>
          <div className="text-xs text-slate-300 space-y-1">
            <div><b>Motor:</b> <code>{truth.version}</code></div>
            <div><b>Fecha de corte:</b> {truth.fechaCorte}</div>
            <div><b>Fuentes:</b> {truth.fuentesActivas.join(' · ')}</div>
          </div>
          <div className="pt-2 border-t border-white/10">
            <div className="text-[11px] font-bold text-slate-400 mb-2">Herramientas ejecutadas en sesión</div>
            {topTools.length === 0 ? (
              <p className="text-xs text-slate-400">Aún no se registran ejecuciones de herramientas en esta sesión.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {topTools.map(([tool, count]) => (
                  <span key={tool} className="px-2 py-1 rounded bg-sky-500/15 border border-sky-500/30 text-sky-200 font-mono text-[11px]">
                    {tool}(): <b>{count}</b>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Validación Transversal entre Módulos (Sección 4) */}
      <div className="glass-card p-4 border border-white/10 space-y-2.5">
        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
          <Activity size={15} className="text-amber-400" /> Validación Transversal entre Módulos VAFI (Fuente Única de Verdad)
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
                <div className="font-bold text-white">{ck.id}: {ck.regla}</div>
                <div className="text-[11px] text-slate-300">{ck.detalle}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
