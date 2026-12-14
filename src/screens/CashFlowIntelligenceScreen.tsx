import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  Cell,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Bot,
  Building2,
  Coins,
  Database,
  Download,
  Eye,
  Filter,
  Landmark,
  Layers,
  RotateCcw,
  ShieldAlert,
  Sliders,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  CashFlowFilters,
  CompactCashFlowRecord,
  December2026SimParams,
  DEFAULT_DEC_PARAMS,
  DEFAULT_FILTERS,
  DEFAULT_TREASURY_INPUT,
  TreasuryInputParams,
  exportCashFlowToExcel,
  exportCleanedLongitudinalCSV,
  fmtCOP,
  fmtCOPM,
  fmtPct,
  getInitialDataset,
  MONTH_LABELS,
  parseUploadedCashFlowCSV,
  runCashFlowIntelligenceEngine,
} from '../lib/cashFlowIntelligenceEngine';
import { DrillDownModal } from '../components/cashflow_intelligence/DrillDownModal';
import { ProjectionAndStressPanel } from '../components/cashflow_intelligence/ProjectionAndStressPanel';
import {
  QualityPanel,
  RisksPanel,
  TreasuryPanel,
} from '../components/cashflow_intelligence/RisksTreasuryQualityPanels';
import { CentavitoCopilotAndReportsPanel } from '../components/cashflow_intelligence/CentavitoCopilotAndReportsPanel';
import { InstitutionalReportPanel } from '../components/cashflow_intelligence/InstitutionalReportPanel';

type ModuleTab =
  | 'm1_resumen'
  | 'm2_flujo'
  | 'm3_recursos'
  | 'm4_unidades'
  | 'm5_nomina'
  | 'm6_proyeccion'
  | 'm7_riesgos'
  | 'm8_tesoreria'
  | 'm9_calidad'
  | 'm10_centavito'
  | 'm11_informe_institucional';

const TABS: { id: ModuleTab; label: string; short: string; icon: any }[] = [
  { id: 'm1_resumen', label: '1. Resumen Ejecutivo', short: '1. Resumen', icon: Activity },
  { id: 'm2_flujo', label: '2. Flujo Mensual', short: '2. Flujo', icon: TrendingUp },
  { id: 'm3_recursos', label: '3. Por Recurso', short: '3. Recursos', icon: Coins },
  { id: 'm4_unidades', label: '4. Por Unidad', short: '4. Unidades', icon: Building2 },
  { id: 'm5_nomina', label: '5. Nómina y Laboral', short: '5. Nómina', icon: Users },
  { id: 'm6_proyeccion', label: '6. Proyección y Estrés', short: '6. Simulador', icon: Sliders },
  { id: 'm7_riesgos', label: '7. Riesgos Financieros', short: '7. Riesgos', icon: ShieldAlert },
  { id: 'm8_tesoreria', label: '8. Conciliación Tesorería', short: '8. Tesorería', icon: Landmark },
  { id: 'm9_calidad', label: '9. Calidad y Auditoría', short: '9. Calidad', icon: Database },
  { id: 'm10_centavito', label: 'CENTAVITO e Informes', short: 'CENTAVITO', icon: Bot },
  { id: 'm11_informe_institucional', label: 'Informe Flujo de Caja Institucional (4T)', short: 'Informe 4T', icon: BookOpen },
];

export function CashFlowIntelligenceScreen({ initialTab = 'm1_resumen' }: { initialTab?: ModuleTab } = {}) {
  const initialData = useMemo(() => getInitialDataset(), []);
  const [records, setRecords] = useState<CompactCashFlowRecord[]>(initialData.records);
  const [diagnostics, setDiagnostics] = useState<any>(initialData.diagnostics);
  const [filters, setFilters] = useState<CashFlowFilters>(DEFAULT_FILTERS);
  const [decParams, setDecParams] = useState<December2026SimParams>(DEFAULT_DEC_PARAMS);
  const [treasuryInput, setTreasuryInput] = useState<TreasuryInputParams>(DEFAULT_TREASURY_INPUT);
  const [activeTab, setActiveTab] = useState<ModuleTab>(initialTab);
  const [showFilters, setShowFilters] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [drillDown, setDrillDown] = useState<{ title: string; subtitle?: string; rows: CompactCashFlowRecord[] } | null>(null);

  const result = useMemo(
    () => runCashFlowIntelligenceEngine(records, diagnostics, filters, decParams, treasuryInput),
    [records, diagnostics, filters, decParams, treasuryInput]
  );

  const handleUploadCSV = async (file: File, tipo: 'I' | 'G') => {
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseUploadedCashFlowCSV(buf, file.name, tipo);
      setRecords((prev) => [...prev.filter((r) => r.t !== tipo), ...parsed.records]);
      setUploadStatus(
        `Archivo ${file.name} (${tipo === 'I' ? 'Ingresos' : 'Gastos'}) procesado: codificación ${parsed.summary.encoding}, delimitador '${parsed.summary.delimiter}', meses [${parsed.summary.months.join(', ')}], ${parsed.summary.validRows} filas válidas, ${parsed.summary.excludedTotals} fila(s) totalizadora(s) excluida(s), ${parsed.summary.negatives} registro(s) negativo(s) conservado(s).`
      );
    } catch (e: any) {
      setUploadStatus(`Error procesando ${file.name}: ${e?.message || 'Formato no reconocido'}`);
    }
  };

  const openDrillDown = (title: string, subtitle: string, predicate: (r: CompactCashFlowRecord) => boolean) => {
    const rows = result.filteredRecords.filter(predicate);
    setDrillDown({ title, subtitle, rows });
  };

  const sOct = result.serieMensual.find((s) => s.mes === 'oct');
  const sNov = result.serieMensual.find((s) => s.mes === 'nov');
  const activeFilterCount = Object.entries(filters).filter(([k, v]) => {
    if (k === 'escenario') return false;
    if (typeof v === 'boolean') return v;
    return v !== '' && v !== 'TODOS' && v !== 'TODAS';
  }).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Institutional Header */}
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span className="px-2.5 py-0.5 rounded-full bg-[#ffcc29]/15 text-[#ffcc29] border border-[#ffcc29]/30 font-bold uppercase">
              VAFI Cash Flow Intelligence System
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              13 Módulos Determinísticos • Precisión Centavos
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
              Riesgo Global: ALTO
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Sistema Institucional de Inteligencia de Flujo de Caja — UPTC
          </h1>
          <p className="text-xs text-zinc-400 max-w-3xl">
            Corte presupuestal reportado: <strong className="text-zinc-200">Octubre–Noviembre 2026</strong> | Estado de validación:{' '}
            <strong className="text-amber-300">{result.tesoreria.tieneEstadoBancos ? 'Validado con conciliación bancaria' : 'Validado presupuestalmente • Pendiente conciliación bancaria'}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border cursor-pointer transition-all ${
              showFilters || activeFilterCount > 0
                ? 'bg-[#ffcc29] text-black border-[#ffcc29]'
                : 'bg-white/5 text-white border-white/10 hover:bg-white/10'
            }`}
          >
            <Filter size={14} /> Filtros Dinámicos {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>
          <button
            onClick={() => exportCashFlowToExcel(result)}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} /> Excel (.xlsx)
          </button>
          <button
            onClick={() => exportCleanedLongitudinalCSV(result.filteredRecords)}
            className="px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} /> CSV Depurado
          </button>
        </div>
      </div>

      {/* Synchronized Dynamic Filters Bar (Section 12) */}
      {showFilters && (
        <div className="glass-card p-5 space-y-4 border border-[#ffcc29]/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase font-bold text-[#ffcc29]">
              Filtros Sincronizados (actualizan todos los módulos, gráficos, tablas y CENTAVITO)
            </h3>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filters.excludeUnisaludAndIndependent}
                  onChange={(e) => setFilters({ ...filters, excludeUnisaludAndIndependent: e.target.checked })}
                  className="accent-[#ffcc29]"
                />
                Excluir UNISALUD y Fondos Independientes (SGR)
              </label>
              <button
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono text-zinc-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} /> Limpiar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <select value={filters.vigencia} onChange={(e) => setFilters({ ...filters, vigencia: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODAS">Vigencia: Todas</option>
              {result.filterOptions.vigencias.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
            <select value={filters.mes} onChange={(e) => setFilters({ ...filters, mes: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODOS">Mes: Todos</option>
              {result.filterOptions.meses.map((m) => <option key={m} value={m}>{MONTH_LABELS[m] || m}</option>)}
            </select>
            <select value={filters.recurso} onChange={(e) => setFilters({ ...filters, recurso: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODOS">Recurso: Todos (22)</option>
              {result.filterOptions.recursos.map((r) => <option key={r} value={r}>Recurso {r}</option>)}
            </select>
            <select value={filters.unidad} onChange={(e) => setFilters({ ...filters, unidad: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODAS">Unidad: Todas</option>
              {result.filterOptions.unidades.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <select value={filters.seccion} onChange={(e) => setFilters({ ...filters, seccion: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODAS">Sección: Todas</option>
              {result.filterOptions.secciones.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={filters.destinacion} onChange={(e) => setFilters({ ...filters, destinacion: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODAS">Destinación: Todas</option>
              <option value="LIBRE">Libre / Funcionamiento</option>
              <option value="RESTRINGIDO">Destinación Específica</option>
              <option value="PENDIENTE">Pendiente Validación</option>
            </select>
            <select value={filters.tipoGasto} onChange={(e) => setFilters({ ...filters, tipoGasto: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODOS">Tipo Gasto: Todos</option>
              {result.filterOptions.tiposGasto.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={filters.tipoIngreso} onChange={(e) => setFilters({ ...filters, tipoIngreso: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODOS">Tipo Ingreso: Todos</option>
              {result.filterOptions.tiposIngreso.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={filters.estadoValidacion} onChange={(e) => setFilters({ ...filters, estadoValidacion: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODOS">Validación: Todos</option>
              <option value="Validado">Validado</option>
              <option value="Validado con observaciones">Con observaciones</option>
            </select>
            <input
              type="text"
              value={filters.codigoSearch}
              onChange={(e) => setFilters({ ...filters, codigoSearch: e.target.value })}
              placeholder="Código presup. (ej. 2.1.1)"
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white font-mono"
            />
            <input
              type="text"
              value={filters.conceptoSearch}
              onChange={(e) => setFilters({ ...filters, conceptoSearch: e.target.value })}
              placeholder="Buscar concepto..."
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white col-span-2"
            />
          </div>
        </div>
      )}

      {/* 9-Module + CENTAVITO Navigation */}
      <div className="horizontal-scrollbar pb-2">
        <div className="flex gap-2 min-w-max">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-mono font-semibold flex items-center gap-2 transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#ffcc29] text-black border-[#ffcc29] shadow-[0_0_18px_rgba(255,204,41,0.25)]'
                    : 'bg-surface-container-low/70 text-zinc-300 border-white/10 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={14} />
                <span>{tab.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= MODULO 1: RESUMEN EJECUTIVO ================= */}
      {activeTab === 'm1_resumen' && (
        <div className="space-y-6">
          {/* Mandatory Perspective Distinction Banner */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
            <AlertTriangle className="text-amber-400 shrink-0 mt-0.5" size={20} />
            <div className="text-xs text-amber-100/90 space-y-1">
              <p className="font-bold text-amber-300 font-mono uppercase">
                Separación Obligatoria de Perspectivas: Presupuestal vs Flujo Neto de Efectivo vs Tesorería
              </p>
              <p>
                El diferencial financiero acumulado de <strong>{fmtCOP(result.totales.diferencial, 2)}</strong> corresponde a <strong>reportes presupuestales</strong> y{' '}
                <strong>NO demuestra suficiencia de caja ni superávit fiscal</strong>: en noviembre el diferencial mensual cayó -95,8% (a {fmtCOPM(sNov?.diferencial)}),
                existen <strong>{result.totales.recursosNegativosCount} fuentes con brecha negativa por {fmtCOPM(-result.totales.sumaBrechasNegativasRecursos)}</strong> no compensables automáticamente,
                y la disponibilidad bancaria efectiva permanece <strong>{result.tesoreria.tieneEstadoBancos ? fmtCOPM(result.tesoreria.disponibilidadOperativaNeta) : 'No determinada (sin estado de bancos)'}</strong>.
              </p>
            </div>
          </div>

          {/* Module 1 Executive Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Ingresos Reportados (Período)</p>
              <p className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums">{fmtCOPM(result.totales.ingresos)}</p>
              <p className="text-[11px] font-mono text-zinc-400">Oct: {fmtCOPM(sOct?.ingresos)} | Nov: {fmtCOPM(sNov?.ingresos)} ({fmtPct(sNov?.varIngPct)})</p>
            </div>
            <div className="glass-card p-5 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Gastos Reportados (Período)</p>
              <p className="text-2xl font-extrabold font-mono text-rose-400 tabular-nums">{fmtCOPM(result.totales.gastos)}</p>
              <p className="text-[11px] font-mono text-zinc-400">Oct: {fmtCOPM(sOct?.gastos)} | Nov: {fmtCOPM(sNov?.gastos)} ({fmtPct(sNov?.varGasPct)})</p>
            </div>
            <div className="glass-card p-5 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Diferencial Financiero (Ing − Gas)</p>
              <p className="text-2xl font-extrabold font-mono text-[#ffcc29] tabular-nums">{fmtCOPM(result.totales.diferencial)}</p>
              <p className="text-[11px] font-mono text-zinc-400">Cobertura: {result.totales.coberturaPct?.toFixed(2)}% | Margen Nov: {sNov?.margenPct?.toFixed(2)}%</p>
            </div>
            <div className="glass-card p-5 space-y-1 border-rose-500/30">
              <p className="text-[10px] font-mono uppercase text-rose-300">Brechas Negativas por Recurso</p>
              <p className="text-2xl font-extrabold font-mono text-rose-400 tabular-nums">{fmtCOPM(-result.totales.sumaBrechasNegativasRecursos)}</p>
              <p className="text-[11px] font-mono text-zinc-400">{result.totales.recursosNegativosCount} fuentes (sin compensación ilegal)</p>
            </div>
            <div className="glass-card p-5 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Saldo Inicial / Final Conciliado</p>
              <p className="text-lg font-bold font-mono text-sky-300 tabular-nums">{fmtCOPM(result.tesoreria.saldoInicial)} / {fmtCOPM(result.tesoreria.saldoBancarioExtracto)}</p>
              <p className="text-[11px] text-zinc-400">{result.tesoreria.estadoConciliacion}</p>
            </div>
            <div className="glass-card p-5 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Disponibilidad Operativa Neta</p>
              <p className="text-lg font-bold font-mono text-white tabular-nums">{fmtCOPM(result.tesoreria.disponibilidadOperativaNeta)}</p>
              <p className="text-[11px] text-zinc-400">Compatible: {fmtCOPM(result.tesoreria.disponibilidadCompatible)}</p>
            </div>
            <div className="glass-card p-5 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Dependencia Nación / Rigidez Gasto</p>
              <p className="text-lg font-bold font-mono text-amber-300 tabular-nums">
                {result.totales.depNacionPct?.toFixed(1)}% / {result.totales.rigidosPct?.toFixed(1)}%
              </p>
              <p className="text-[11px] text-zinc-400">Recursos Propios (20): {result.totales.depPropiosPct?.toFixed(2)}%</p>
            </div>
            <div className="glass-card p-5 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Auditoría Independiente (Agente 10)</p>
              <p className="text-lg font-bold font-mono text-emerald-400">
                {result.auditChecks.filter((c) => c.ok).length} / {result.auditChecks.length} Controles OK
              </p>
              <p className="text-[11px] text-zinc-400">Controles Sec. 18 conciliados al centavo</p>
            </div>
          </div>

          {/* Executive Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-white uppercase font-mono">Ingresos, Gastos y Diferencial Mensual ($ Millones)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={result.serieMensual.map((m) => ({
                    mes: m.mesLabel,
                    Ingresos: Math.round(m.ingresos / 1e6),
                    Gastos: Math.round(m.gastos / 1e6),
                    Diferencial: Math.round(m.diferencial / 1e6),
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="mes" stroke="#a1a1aa" fontSize={12} />
                    <YAxis stroke="#a1a1aa" fontSize={11} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
                    <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, '']} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Ingresos" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Gastos" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                    <Line type="monotone" dataKey="Diferencial" stroke="#ffcc29" strokeWidth={3} dot={{ r: 5 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-white uppercase font-mono">Cascada Explicativa: Compresión del Diferencial Oct → Nov ($M)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.waterfallData.map((w) => ({ ...w, valM: Math.round(w.value / 1e6) }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#a1a1aa" fontSize={10} interval={0} angle={-12} textAnchor="end" height={45} />
                    <YAxis stroke="#a1a1aa" fontSize={11} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
                    <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, 'Impacto']} />
                    <Bar dataKey="valM" radius={[5, 5, 0, 0]}>
                      {result.waterfallData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.tipo === 'base' || entry.tipo === 'total' ? '#38bdf8' : entry.value >= 0 ? '#10b981' : '#f43f5e'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODULO 2: FLUJO DE CAJA MENSUAL ================= */}
      {activeTab === 'm2_flujo' && (
        <div className="space-y-6">
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Flujo Mensual Comparativo y Acumulado (Cifras Reportadas)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-3">Mes</th>
                    <th className="p-3 text-right">Ingresos Reportados</th>
                    <th className="p-3 text-right">Gastos Reportados</th>
                    <th className="p-3 text-right">Diferencial Mensual</th>
                    <th className="p-3 text-right">Diferencial Acumulado</th>
                    <th className="p-3 text-right">Cobertura</th>
                    <th className="p-3 text-right">Margen</th>
                    <th className="p-3 text-center">Drill-Down</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {result.serieMensual.map((m) => (
                    <tr key={m.mes} className="hover:bg-white/[0.02]">
                      <td className="p-3 font-bold text-white">{m.mesLabel} 2026</td>
                      <td className="p-3 text-right text-emerald-400">{fmtCOP(m.ingresos, 2)}</td>
                      <td className="p-3 text-right text-rose-400">{fmtCOP(m.gastos, 2)}</td>
                      <td className="p-3 text-right font-bold text-[#ffcc29]">{fmtCOP(m.diferencial, 2)}</td>
                      <td className="p-3 text-right text-sky-300">{fmtCOP(m.diferencialAcumulado, 2)}</td>
                      <td className="p-3 text-right text-white">{m.coberturaPct !== null ? `${m.coberturaPct.toFixed(2)}%` : 'N/A'}</td>
                      <td className="p-3 text-right text-zinc-200">{m.margenPct !== null ? `${m.margenPct.toFixed(2)}%` : 'N/A'}</td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => openDrillDown(`Registros ${m.mesLabel} 2026`, 'Ingresos y gastos reportados en el mes', (r) => r.m === m.mes)}
                          className="px-2.5 py-1 rounded bg-white/10 hover:bg-[#ffcc29]/20 text-[#ffcc29] text-[10px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye size={12} /> Ver CSV
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Variation Contribution Decomposition (Section 8) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-5 space-y-3">
              <h4 className="text-sm font-bold text-rose-300 font-mono uppercase flex items-center gap-2">
                <TrendingUp size={15} /> Top Conceptos que Explican el Salto de Gastos Oct → Nov
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-zinc-400 font-mono text-[10px] border-b border-white/10">
                    <tr>
                      <th className="py-2">Código / Concepto</th>
                      <th className="py-2 text-right">Oct</th>
                      <th className="py-2 text-right">Nov</th>
                      <th className="py-2 text-right">Δ Abs</th>
                      <th className="py-2 text-right">Contrib.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 tabular-nums">
                    {result.variaciones.topGasIncrementos.map((d) => (
                      <tr key={d.codigo + d.concepto}>
                        <td className="py-2 pr-2"><span className="font-mono text-[10px] text-zinc-400 block">{d.codigo}</span><span className="text-zinc-200">{d.concepto.slice(0, 42)}</span></td>
                        <td className="py-2 text-right font-mono text-zinc-400">{fmtCOPM(d.oct)}</td>
                        <td className="py-2 text-right font-mono text-white">{fmtCOPM(d.nov)}</td>
                        <td className="py-2 text-right font-mono text-rose-400 font-bold">+{fmtCOPM(d.varAbs)}</td>
                        <td className="py-2 text-right font-mono text-[#ffcc29]">{d.contribPct !== null ? `${d.contribPct.toFixed(1)}%` : 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="glass-card p-5 space-y-3">
              <h4 className="text-sm font-bold text-emerald-300 font-mono uppercase flex items-center gap-2">
                <TrendingDown size={15} /> Principales Motores de Variación en Ingresos Oct → Nov
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-zinc-400 font-mono text-[10px] border-b border-white/10">
                    <tr>
                      <th className="py-2">Rec / Concepto</th>
                      <th className="py-2 text-right">Oct</th>
                      <th className="py-2 text-right">Nov</th>
                      <th className="py-2 text-right">Δ Abs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 tabular-nums">
                    {result.variaciones.topIngDrivers.map((d) => (
                      <tr key={d.recurso + d.codigo + d.concepto}>
                        <td className="py-2 pr-2"><span className="font-mono text-[10px] text-[#ffcc29] mr-1.5">[{d.recurso}]</span><span className="text-zinc-200">{d.concepto.slice(0, 42)}</span></td>
                        <td className="py-2 text-right font-mono text-zinc-400">{fmtCOPM(d.oct)}</td>
                        <td className="py-2 text-right font-mono text-white">{fmtCOPM(d.nov)}</td>
                        <td className={`py-2 text-right font-mono font-bold ${d.varAbs >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {d.varAbs >= 0 ? '+' : ''}{fmtCOPM(d.varAbs)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODULO 3: ANÁLISIS POR RECURSO ================= */}
      {activeTab === 'm3_recursos' && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white">Catálogo Maestro y Liquidez por Recurso (22 Fuentes — Sin Compensación Cruzada)</h3>
              <p className="text-xs text-zinc-400">
                Los excedentes de una fuente NO compensan déficits de otra. Haga clic en «Ver CSV» para drill-down al registro original.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-mono font-bold">
              Brechas Negativas: {fmtCOPM(-result.totales.sumaBrechasNegativasRecursos)} ({result.totales.recursosNegativosCount} fuentes)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                <tr>
                  <th className="p-2.5">Código</th>
                  <th className="p-2.5">Denominación / Destinación</th>
                  <th className="p-2.5">Restricción</th>
                  <th className="p-2.5 text-right">Ingresos Acum.</th>
                  <th className="p-2.5 text-right">Gastos Acum.</th>
                  <th className="p-2.5 text-right">Diferencial</th>
                  <th className="p-2.5 text-right">Cobertura</th>
                  <th className="p-2.5">Estado Normativo</th>
                  <th className="p-2.5 text-center">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {result.porRecurso.map((r) => (
                  <tr key={r.recurso} className="hover:bg-white/[0.03]">
                    <td className="p-2.5 font-mono text-[#ffcc29] font-bold">{r.recurso}</td>
                    <td className="p-2.5">
                      <span className="text-white font-semibold block">{r.denominacion}</span>
                      <span className="text-[10px] text-zinc-400">{r.tipoDestinacion} • {r.fundamentoNormativo.slice(0, 55)}</span>
                    </td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${r.esRestringido ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                        {r.esRestringido ? 'Restringido' : 'Funcionamiento'}
                      </span>
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-emerald-300">{fmtCOPM(r.ingTot)}</td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-rose-300">{fmtCOPM(r.gasTot)}</td>
                    <td className={`p-2.5 text-right font-mono tabular-nums font-bold ${r.difTot < 0 ? 'text-rose-400' : r.difTot > 0 ? 'text-emerald-400' : 'text-zinc-500'}`}>
                      {fmtCOPM(r.difTot)}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-zinc-200">{r.coberturaPct !== null ? `${r.coberturaPct.toFixed(1)}%` : 'N/A'}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                        r.estadoVerificacion === 'Validado' ? 'bg-emerald-500/15 text-emerald-300' :
                        r.estadoVerificacion === 'Validado con observaciones' ? 'bg-sky-500/15 text-sky-300' :
                        'bg-rose-500/15 text-rose-300'
                      }`}>{r.estadoVerificacion}</span>
                    </td>
                    <td className="p-2.5 text-center">
                      <button
                        onClick={() => openDrillDown(`Recurso ${r.recurso} — ${r.denominacion}`, r.fundamentoNormativo, (rec) => rec.r === r.recurso)}
                        className="px-2 py-1 rounded bg-white/10 hover:bg-[#ffcc29]/20 text-[#ffcc29] text-[10px] font-mono inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye size={11} /> CSV
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MODULO 4: ANÁLISIS POR UNIDAD ================= */}
      {activeTab === 'm4_unidades' && (
        <div className="glass-card p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-white">Análisis por Unidad Presupuestal y Control de Cobertura de Fuentes</h3>
            <p className="text-xs text-zinc-400">
              Identifica explícitamente asimetrías entre archivos (ej. UNISALUD solo figura en Ingresos y PRESUPUESTO - SGR solo en Gastos). La ausencia de registros NO equivale a $0 confirmado.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                <tr>
                  <th className="p-2.5">Unidad Presupuestal</th>
                  <th className="p-2.5">Cobertura entre CSVs</th>
                  <th className="p-2.5 text-right">Ingresos Oct</th>
                  <th className="p-2.5 text-right">Ingresos Nov</th>
                  <th className="p-2.5 text-right">Total Ingresos</th>
                  <th className="p-2.5 text-right">Total Gastos</th>
                  <th className="p-2.5 text-right">Diferencial</th>
                  <th className="p-2.5 text-center">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {result.porUnidad.map((u) => (
                  <tr key={u.unidad} className="hover:bg-white/[0.03]">
                    <td className="p-2.5 font-semibold text-white">{u.unidad}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${u.enIngresos && u.enGastos ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                        {u.coberturaFuentes}
                      </span>
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-zinc-300">{fmtCOPM(u.ingOct)}</td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-zinc-300">{fmtCOPM(u.ingNov)}</td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-emerald-300">{fmtCOPM(u.ingTot)}</td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-rose-300">{fmtCOPM(u.gasTot)}</td>
                    <td className={`p-2.5 text-right font-mono tabular-nums font-bold ${u.difTot < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{fmtCOPM(u.difTot)}</td>
                    <td className="p-2.5 text-center">
                      <button
                        onClick={() => openDrillDown(`Unidad: ${u.unidad}`, u.coberturaFuentes, (r) => r.u === u.unidad)}
                        className="px-2 py-1 rounded bg-white/10 hover:bg-[#ffcc29]/20 text-[#ffcc29] text-[10px] font-mono inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye size={11} /> CSV
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MODULO 5: NÓMINA Y OBLIGACIONES LABORALES ================= */}
      {activeTab === 'm5_nomina' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-100 space-y-1">
            <p className="font-bold text-rose-300 font-mono uppercase">Alerta de Exigibilidad Laboral (Agente 6 — Código 2.1.1)</p>
            <p>
              Los gastos de personal (2.1.1) suman <strong>{fmtCOP(result.nomina.tot, 2)}</strong> ({result.nomina.pesoPct?.toFixed(2)}% del gasto institucional) y saltaron{' '}
              <strong>+{fmtCOP(result.nomina.varAbs, 2)} ({fmtPct(result.nomina.varPct)})</strong> en noviembre. Son obligaciones legales inaplazables: el sistema prohíbe recomendar aplazamientos de nómina, primas o seguridad social.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 glass-card p-5 space-y-3">
              <h4 className="text-sm font-bold text-[#ffcc29] font-mono uppercase">Fuentes que Financian Nómina (2.1.1)</h4>
              <table className="w-full text-left text-xs">
                <thead className="text-zinc-400 font-mono text-[10px] border-b border-white/10">
                  <tr>
                    <th className="py-2">Recurso</th>
                    <th className="py-2 text-right">Oct</th>
                    <th className="py-2 text-right">Nov</th>
                    <th className="py-2 text-right">Peso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {result.nomina.fuentes.map((f) => (
                    <tr key={f.recurso}>
                      <td className="py-2"><span className="text-[#ffcc29] font-bold">{f.recurso}</span> <span className="text-zinc-400 font-sans text-[11px]">{f.denominacion.slice(0, 22)}</span></td>
                      <td className="py-2 text-right text-zinc-300">{fmtCOPM(f.oct)}</td>
                      <td className="py-2 text-right text-white font-bold">{fmtCOPM(f.nov)}</td>
                      <td className="py-2 text-right text-sky-300">{f.partPct?.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h4 className="text-sm font-bold text-white font-mono uppercase pt-3 border-t border-white/10 flex items-center gap-2">
                <Layers size={14} className="text-[#38bdf8]" /> Gastos por Código Presupuestal
              </h4>
              <div className="space-y-2 text-xs">
                {result.categoriasGasto.map((c) => (
                  <div key={c.categoria} className="flex items-center justify-between p-2 rounded-lg bg-black/30">
                    <span className="text-zinc-200">{c.categoria}</span>
                    <span className="font-mono text-white font-bold tabular-nums">{fmtCOPM(c.tot)} ({c.partPct?.toFixed(1)}%)</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 glass-card p-5 space-y-3">
              <h4 className="text-sm font-bold text-white font-mono uppercase">Top 15 Conceptos de Nómina y Seguridad Social (2.1.1)</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-zinc-400 font-mono text-[10px] border-b border-white/10">
                    <tr>
                      <th className="py-2">Concepto</th>
                      <th className="py-2 text-right">Octubre</th>
                      <th className="py-2 text-right">Noviembre</th>
                      <th className="py-2 text-right">Δ Abs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 tabular-nums">
                    {result.nomina.topConceptos.map((c) => (
                      <tr key={c.concepto}>
                        <td className="py-2 pr-2 text-zinc-200">{c.concepto}</td>
                        <td className="py-2 text-right font-mono text-zinc-400">{fmtCOPM(c.oct)}</td>
                        <td className="py-2 text-right font-mono text-white font-bold">{fmtCOPM(c.nov)}</td>
                        <td className={`py-2 text-right font-mono font-bold ${c.varAbs > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {c.varAbs > 0 ? '+' : ''}{fmtCOPM(c.varAbs)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODULO 6: PROYECCIÓN Y SIMULACIÓN ================= */}
      {activeTab === 'm6_proyeccion' && (
        <ProjectionAndStressPanel
          result={result}
          decParams={decParams}
          onChangeDecParams={setDecParams}
          escenario={filters.escenario}
          onChangeEscenario={(escenario) => setFilters({ ...filters, escenario })}
        />
      )}

      {/* ================= MODULO 7: RIESGOS FINANCIEROS ================= */}
      {activeTab === 'm7_riesgos' && <RisksPanel result={result} />}

      {/* ================= MODULO 8: CONCILIACIÓN DE TESORERÍA ================= */}
      {activeTab === 'm8_tesoreria' && (
        <TreasuryPanel
          result={result}
          treasuryInput={treasuryInput}
          onChangeTreasury={setTreasuryInput}
        />
      )}

      {/* ================= MODULO 9: CALIDAD DE LA INFORMACIÓN ================= */}
      {activeTab === 'm9_calidad' && (
        <QualityPanel
          result={result}
          onUploadCSV={handleUploadCSV}
          uploadStatus={uploadStatus}
        />
      )}

      {/* ================= COPILOTO CENTAVITO & INFORMES ================= */}
      {activeTab === 'm10_centavito' && (
        <CentavitoCopilotAndReportsPanel result={result} filters={filters} />
      )}

      {/* ================= INFORME DE FLUJO DE CAJA INSTITUCIONAL (4T 2026) ================= */}
      {activeTab === 'm11_informe_institucional' && (
        <InstitutionalReportPanel
          allRecords={records}
          baseEngineResult={result}
          decParams={decParams}
          treasuryInput={treasuryInput}
          onOpenDrillDown={openDrillDown}
        />
      )}

      {/* DRILL-DOWN MODAL */}
      {drillDown && (
        <DrillDownModal
          title={drillDown.title}
          subtitle={drillDown.subtitle}
          records={drillDown.rows}
          onClose={() => setDrillDown(null)}
        />
      )}
    </div>
  );
}
