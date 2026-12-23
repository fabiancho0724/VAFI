import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Database,
  Info,
  Laptop,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  CoverDataPayload,
  CoverProactiveInsight,
  InsightEpistemicKind,
  InsightSeverity,
} from '../../lib/coverDataService';
import {
  applyThemePreference,
  getStoredThemePreference,
  subscribeThemeChanges,
  ThemePreference,
} from '../../lib/theme';

/* ============================================================================
   1. FinancialStatusBadge — Estado semántico (nunca solo color: icono + texto)
   ============================================================================ */
export function FinancialStatusBadge({
  tone,
  label,
  size = 'sm',
}: {
  tone: 'positive' | 'warning' | 'critical' | 'info' | 'ai' | 'neutral';
  label: string;
  size?: 'xs' | 'sm';
}) {
  const styles: Record<typeof tone, string> = {
    positive: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/30',
    warning: 'bg-amber-500/12 text-amber-300 border-amber-500/30',
    critical: 'bg-rose-500/12 text-rose-400 border-rose-500/30',
    info: 'bg-sky-500/12 text-sky-300 border-sky-500/30',
    ai: 'bg-purple-500/12 text-purple-300 border-purple-500/30',
    neutral: 'bg-white/5 text-slate-300 border-white/15',
  };
  const Icon =
    tone === 'positive'
      ? CheckCircle2
      : tone === 'warning' || tone === 'critical'
        ? AlertTriangle
        : tone === 'ai'
          ? Sparkles
          : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-semibold uppercase tracking-wider ${
        size === 'xs' ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[10px]'
      } ${styles[tone]}`}
    >
      <Icon size={size === 'xs' ? 10 : 12} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

/* ============================================================================
   2. FinancialSparkline — Mini gráfico SVG accesible y liviano
   ============================================================================ */
export function FinancialSparkline({
  values,
  stroke = '#ffc400',
  label,
  height = 36,
}: {
  values: number[];
  stroke?: string;
  label: string;
  height?: number;
}) {
  if (!values.length) return null;
  const width = 120;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = values.length === 1 ? width / 2 : (i / (values.length - 1)) * (width - 8) + 4;
    const y = height - 4 - ((v - min) / span) * (height - 10);
    return { x, y };
  });
  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${height} L${pts[0].x.toFixed(1)},${height} Z`;
  const last = pts[pts.length - 1];
  const gradId = `spark-${label.replace(/[^a-z0-9]/gi, '').slice(0, 14)}-${values.length}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      style={{ height }}
      role="img"
      aria-label={`Tendencia de ${label}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradId})`} />
      <path d={lineD} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r="3" fill={stroke} />
    </svg>
  );
}

/* ============================================================================
   3. FinancialMetricCard — Tarjeta KPI interactiva con exploración
   ============================================================================ */
export interface FinancialMetricCardProps {
  title: string;
  value: string;
  unit?: string;
  subtitle: string;
  cutoffDate: string;
  source: string;
  definition: string;
  progressPct?: number;
  progressLabel?: string;
  sparkline?: number[];
  sparkColor?: string;
  statusTone: 'positive' | 'warning' | 'critical' | 'info' | 'neutral';
  statusLabel: string;
  selected?: boolean;
  onSelect: () => void;
}

export function FinancialMetricCard({
  title,
  value,
  unit = 'COP',
  subtitle,
  cutoffDate,
  source,
  progressPct,
  progressLabel,
  sparkline,
  sparkColor = '#ffc400',
  statusTone,
  statusLabel,
  selected = false,
  onSelect,
}: FinancialMetricCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group text-left w-full glass-card rounded-2xl p-5 border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 ${
        selected
          ? 'border-[#ffcc29]/60 ring-2 ring-[#ffcc29]/25 -translate-y-0.5'
          : 'border-white/10 hover:border-[#ffcc29]/40 hover:-translate-y-0.5'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[11px] font-mono uppercase tracking-wider text-on-surface-variant block">
            {title}
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-2xl font-display font-extrabold text-white num-tabular tracking-tight">
              {value}
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant">{unit}</span>
          </div>
        </div>
        <FinancialStatusBadge tone={statusTone} label={statusLabel} size="xs" />
      </div>

      <p className="text-xs text-on-surface-variant leading-relaxed">{subtitle}</p>

      {typeof progressPct === 'number' && (
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono text-on-surface-variant">
            <span>{progressLabel || 'Avance'}</span>
            <span className="num-tabular font-semibold text-white">
              {Math.min(Math.max(progressPct, 0), 150).toFixed(1)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(Math.max(progressPct, 0), 100)}%`,
                backgroundColor: sparkColor,
              }}
            />
          </div>
        </div>
      )}

      {sparkline && sparkline.length > 1 && (
        <div className="pt-1">
          <FinancialSparkline values={sparkline} stroke={sparkColor} label={title} height={32} />
        </div>
      )}

      <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-on-surface-variant">
        <span className="truncate">
          {cutoffDate} · {source}
        </span>
        <span className="inline-flex items-center gap-0.5 text-[#ffcc29] font-semibold shrink-0 group-hover:translate-x-0.5 transition-transform">
          Detalle <ArrowUpRight size={12} />
        </span>
      </div>
    </button>
  );
}

/* ============================================================================
   4. InteractiveModuleCard — Tarjeta de módulo Bento / Ecosistema
   ============================================================================ */
export interface InteractiveModuleCardProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
  category: string;
  highlightMetric?: string;
  highlightLabel?: string;
  availability?: 'Operativo' | 'Laboratorio';
  featured?: boolean;
  accent?: 'gold' | 'emerald' | 'sky' | 'violet';
  onOpen: () => void;
}

export function InteractiveModuleCard({
  icon: Icon,
  title,
  description,
  category,
  highlightMetric,
  highlightLabel,
  availability = 'Operativo',
  featured = false,
  accent = 'gold',
  onOpen,
}: InteractiveModuleCardProps) {
  const iconAccent: Record<typeof accent, string> = {
    gold: 'bg-amber-500/12 text-[#ffcc29] group-hover:bg-[#ffcc29] group-hover:text-black',
    emerald: 'bg-emerald-500/12 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white',
    sky: 'bg-sky-500/12 text-sky-300 group-hover:bg-sky-500 group-hover:text-white',
    violet: 'bg-purple-500/12 text-purple-300 group-hover:bg-purple-600 group-hover:text-white',
  };

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group relative glass-card text-left cursor-pointer overflow-hidden transition-all duration-200 border border-white/10 hover:border-[#ffcc29]/45 hover:-translate-y-0.5 flex flex-col justify-between ${
        featured ? 'p-6 rounded-2xl' : 'p-5 rounded-2xl'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className={`p-2.5 rounded-xl transition-colors ${iconAccent[accent]}`}>
            <Icon size={featured ? 22 : 19} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-on-surface-variant">
              {availability}
            </span>
            <ArrowUpRight
              size={16}
              className="text-on-surface-variant group-hover:text-[#ffcc29] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
            />
          </div>
        </div>

        <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block mb-1">
          {category}
        </span>
        <h3 className={`${featured ? 'text-lg' : 'text-base'} font-display font-bold text-white mb-1.5`}>
          {title}
        </h3>
        <p className="text-xs text-on-surface-variant leading-relaxed">{description}</p>
      </div>

      {highlightMetric && (
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono text-on-surface-variant uppercase tracking-wider">
            {highlightLabel || 'Indicador clave'}
          </span>
          <span className="text-xs font-mono font-bold text-[#ffcc29] num-tabular">{highlightMetric}</span>
        </div>
      )}
    </button>
  );
}

/* ============================================================================
   5. InsightCard — Hallazgo proactivo estructurado (6 campos obligatorios)
   ============================================================================ */
export function InsightCard({
  insight,
  onNavigate,
}: {
  insight: CoverProactiveInsight;
  onNavigate: (route: string) => void;
}) {
  const epistemicTone: Record<InsightEpistemicKind, 'positive' | 'warning' | 'ai'> = {
    HECHO: 'positive',
    INFERENCIA: 'warning',
    PROYECCION: 'ai',
  };
  const epistemicLabel: Record<InsightEpistemicKind, string> = {
    HECHO: 'Hecho observado',
    INFERENCIA: 'Inferencia analítica',
    PROYECCION: 'Escenario proyectado',
  };
  const borderBySeverity: Record<InsightSeverity, string> = {
    critical: 'border-rose-500/30',
    warning: 'border-amber-500/30',
    positive: 'border-emerald-500/25',
    info: 'border-sky-500/25',
  };

  return (
    <article
      className={`glass-card rounded-2xl p-5 border ${borderBySeverity[insight.severity]} flex flex-col justify-between gap-4`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FinancialStatusBadge
            tone={insight.severity}
            label={
              insight.severity === 'critical'
                ? 'Atención prioritaria'
                : insight.severity === 'warning'
                  ? 'Seguimiento CSU'
                  : insight.severity === 'positive'
                    ? 'Consistencia'
                    : 'Hallazgo estructural'
            }
            size="xs"
          />
          <FinancialStatusBadge
            tone={epistemicTone[insight.epistemic]}
            label={epistemicLabel[insight.epistemic]}
            size="xs"
          />
        </div>

        <h3 className="text-base font-display font-bold text-white leading-snug">{insight.title}</h3>
        <p className="text-xs text-on-surface-variant leading-relaxed">{insight.whatHappened}</p>

        <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
            {insight.indicatorName}
          </span>
          <span className="text-sm font-mono font-bold text-white num-tabular">{insight.indicatorValue}</span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">Relevancia: </strong>
          {insight.whyRelevant}
        </p>
      </div>

      <div className="pt-3 border-t border-white/10 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-on-surface-variant">
          <span>Corte: {insight.cutoffDate}</span>
          <span className="truncate max-w-[230px]" title={insight.source}>
            Fuente: {insight.source}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate(insight.targetRoute)}
          className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-[#ffcc29] hover:text-black border border-white/10 text-xs font-mono font-semibold text-white transition-colors flex items-center justify-between cursor-pointer"
        >
          <span>{insight.targetLabel}</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </article>
  );
}

/* ============================================================================
   6. DataSourceStatus — Sección de Transparencia y Confiabilidad Financiera
   ============================================================================ */
export function DataSourceStatus({
  payload,
  isRefreshing,
  errorMessage,
  onRetry,
  onNavigate,
}: {
  payload: CoverDataPayload;
  isRefreshing: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onNavigate: (route: string) => void;
}) {
  const [showMethod, setShowMethod] = useState(false);

  return (
    <section
      aria-labelledby="transparencia-heading"
      className="glass-card rounded-2xl p-6 md:p-7 border border-white/10 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <FinancialStatusBadge
              tone={errorMessage ? 'warning' : payload.status === 'live' ? 'positive' : 'info'}
              label={
                errorMessage
                  ? 'Respaldo verificado activo'
                  : payload.status === 'live'
                    ? 'Fuentes CSV cargadas'
                    : 'Base verificada precargada'
              }
              size="xs"
            />
            <span className="text-[11px] font-mono text-on-surface-variant inline-flex items-center gap-1">
              <Clock size={12} /> Última lectura: {payload.loadedAt}
            </span>
          </div>
          <h2 id="transparencia-heading" className="text-lg font-display font-bold text-white">
            Transparencia, Procedencia y Calidad de Datos
          </h2>
          <p className="text-xs text-on-surface-variant">
            {payload.updateFrequency} · {payload.exclusionNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMethod((v) => !v)}
            aria-expanded={showMethod}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white cursor-pointer inline-flex items-center gap-1.5"
          >
            <Database size={13} />
            {showMethod ? 'Ocultar metodología' : 'Ver metodología y controles'}
          </button>
          <button
            type="button"
            onClick={onRetry}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
            Actualizar lectura
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="px-3.5 py-2 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black font-bold text-xs font-mono cursor-pointer inline-flex items-center gap-1.5"
          >
            Gestionar fuentes
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/30 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            No se pudo refrescar el archivo CSV remoto ({errorMessage}). Se muestran cifras verificadas del corte {payload.cutoffLabel}.
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 font-mono text-[11px] font-bold cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
            Vigencia y corte
          </span>
          <span className="text-sm font-bold text-white mt-0.5 block">{payload.cutoffLabel}</span>
        </div>
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
            Recursos analizados
          </span>
          <span className="text-sm font-bold text-white num-tabular mt-0.5 block">
            {payload.totals.recursosCount} fuentes (sin UNISALUD)
          </span>
        </div>
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
            Fuentes integradas
          </span>
          <span className="text-sm font-bold text-white mt-0.5 block">
            {payload.sourcesList.length} archivos CSV institucionales
          </span>
        </div>
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
            Controles de calidad
          </span>
          <span className="text-sm font-bold text-emerald-400 mt-0.5 block">
            {payload.qualityChecks.filter((c) => c.passed).length}/{payload.qualityChecks.length} verificados
          </span>
        </div>
      </div>

      {showMethod && (
        <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-2">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#ffcc29]">
              Validaciones automáticas aplicadas
            </h3>
            {payload.qualityChecks.map((chk) => (
              <div
                key={chk.label}
                className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-start gap-2.5"
              >
                <ShieldCheck
                  size={15}
                  className={chk.passed ? 'text-emerald-400 shrink-0 mt-0.5' : 'text-amber-300 shrink-0 mt-0.5'}
                />
                <div>
                  <span className="font-semibold text-white block">{chk.label}</span>
                  <span className="text-on-surface-variant">{chk.detail}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Alcance y notas metodológicas
            </h3>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2 text-on-surface-variant leading-relaxed">
              <p>
                <strong className="text-white">Fuentes:</strong> {payload.sourcesList.join(' · ')}.
              </p>
              <p>
                <strong className="text-white">Diferenciación conceptual:</strong> Recaudo efectivo, compromisos, pagos,
                cuentas por pagar y Caja Teórica (Recaudo − Pagos) corresponden a la ejecución presupuestal reportada en
                Resumen Hoy. El saldo bancario efectivo (85 cuentas) se consulta exclusivamente en el módulo{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('caja-hoy')}
                  className="text-sky-300 underline cursor-pointer font-semibold"
                >
                  Caja HOY
                </button>
                .
              </p>
              <p>
                <strong className="text-white">Privacidad:</strong> La portada solo expone agregados institucionales
                autorizados; no contiene datos personales, extractos bancarios individuales ni credenciales.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
   7. ThemeSwitcher — Claro / Oscuro / Automático (SO) accesible
   ============================================================================ */
export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const [pref, setPref] = useState<ThemePreference>(() => getStoredThemePreference());

  useEffect(() => {
    return subscribeThemeChanges((nextPref) => setPref(nextPref));
  }, []);

  const choose = (next: ThemePreference) => {
    setPref(next);
    applyThemePreference(next);
  };

  const options: { key: ThemePreference; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { key: 'light', label: 'Claro', icon: Sun },
    { key: 'dark', label: 'Oscuro', icon: Moon },
    { key: 'system', label: 'Auto', icon: Laptop },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Selector de tema visual"
      className="inline-flex items-center p-1 rounded-xl bg-white/5 border border-white/10 gap-0.5"
    >
      {options.map((opt) => {
        const active = pref === opt.key;
        const Icon = opt.icon;
        return (
          <button
            key={opt.key}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Tema ${opt.label}`}
            title={`Tema ${opt.label}`}
            onClick={() => choose(opt.key)}
            className={`inline-flex items-center gap-1 rounded-lg font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
              compact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
            } ${
              active
                ? 'bg-[#ffcc29] text-black shadow-sm'
                : 'text-on-surface-variant hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon size={13} />
            {!compact && <span className="hidden xl:inline">{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================================
   8. CommandPalette — Buscador Global (Cmd/Ctrl + K) para módulos y recursos
   ============================================================================ */
export interface CommandItem {
  key: string;
  label: string;
  category: string;
  description: string;
  keywords: string;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query
      .trim()
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '');
    if (!q) return items.slice(0, 12);
    return items
      .filter((it) => {
        const hay = `${it.label} ${it.category} ${it.description} ${it.keywords}`
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '');
        return hay.includes(q);
      })
      .slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (filtered.length ? (idx + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => (filtered.length ? (idx - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].action();
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buscador global y comandos rápidos VAFI"
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl glass-panel rounded-2xl border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <Search size={17} className="text-[#ffcc29] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar módulos, recursos (R10.0, R31, R32...), indicadores o preguntas a Centavito..."
            aria-label="Buscar en VAFI"
            className="flex-1 bg-transparent border-none outline-none text-sm text-white placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-on-surface-variant cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-on-surface-variant">
              No se encontraron coincidencias para «{query}».
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  item.action();
                  onClose();
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  idx === activeIndex ? 'bg-white/10 border border-[#ffcc29]/35' : 'border border-transparent hover:bg-white/5'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-[#ffcc29]">
                      {item.category}
                    </span>
                    <span className="text-xs font-semibold text-white truncate">{item.label}</span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant truncate mt-0.5">{item.description}</p>
                </div>
                <ArrowRight size={14} className="text-on-surface-variant shrink-0" />
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-on-surface-variant">
          <span>↑↓ Navegar · Enter Abrir · Esc Cerrar</span>
          <span>{filtered.length} resultados</span>
        </div>
      </div>
    </div>
  );
}
