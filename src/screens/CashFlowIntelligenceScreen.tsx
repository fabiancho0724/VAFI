import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRightLeft,
  BookOpen,
  Bot,
  Coins,
  Database,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  Filter,
  Landmark,
  Layers,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sliders,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  CashFlowFilters,
  CompactBudgetLine,
  CompactCashFlowRecord,
  December2026SimParams,
  DEFAULT_DEC_PARAMS,
  DEFAULT_FILTERS,
  DEFAULT_TREASURY_INPUT,
  TreasuryInputParams,
  exportCleanedLongitudinalCSV,
  fmtCOP,
  fmtCOPM,
  getInitialDataset,
  MONTH_LABELS,
  parseUploadedCashFlowCSV,
  runCashFlowIntelligenceEngine,
} from '../lib/cashFlowIntelligenceEngine';
import {
  ALL_MONTHS_12,
  DEFAULT_MODIFICACIONES_CSU,
  DEFAULT_YEAR_END_FILTERS,
  DEFAULT_YEAR_END_PARAMS,
  MONTH_LABELS_12,
  ModificacionPresupuestalRow,
  MonthCode12,
  YearEndClosureParams,
  YearEndGlobalFilters,
  exportYearEndCSV,
  exportYearEndExcel,
  runYearEndSufficiencyEngine,
} from '../lib/yearEndSufficiencyEngine';
import { DrillDownModal } from '../components/cashflow_intelligence/DrillDownModal';
import { ProjectionAndStressPanel } from '../components/cashflow_intelligence/ProjectionAndStressPanel';
import {
  QualityPanel,
  RisksPanel,
  TreasuryPanel,
} from '../components/cashflow_intelligence/RisksTreasuryQualityPanels';
import { CentavitoCopilotAndReportsPanel } from '../components/cashflow_intelligence/CentavitoCopilotAndReportsPanel';
import { InstitutionalReportPanel } from '../components/cashflow_intelligence/InstitutionalReportPanel';
import { DerechoPeticionComplementoPanel } from '../components/cashflow_intelligence/DerechoPeticionComplementoPanel';
import {
  CierreFiscalParamsTS,
  DEFAULT_CIERRE_FISCAL_PARAMS,
  exportCierreFiscalExcelWithFormulas,
  exportCierreFiscalWord19Secciones,
  getInitialResumenHoy,
  parseUploadedResumenHoyCSV,
  ResumenHoyRowTS,
  runCierreFiscal2026Engine,
} from '../lib/cierreFiscal2026Engine';
import {
  SeccionAResumenEjecutivo,
  SeccionBFlujoMensual,
  SeccionCAnalisisDiciembre,
  SeccionDProyeccionRezago,
  SeccionEReaforosCSU,
  SeccionFLiquidezCobertura,
  SeccionGEscenariosSensibilidad,
  SeccionHAuditoriaInforme19,
} from '../components/cashflow_intelligence/CierreFiscal2026Panels';
import {
  ActualizacionCsvPanel,
  AforosRecaudosPanel,
  ApropiacionesGastosPanel,
  DerechoPeticionActualizadoPanel,
  EscenariosCierrePanel,
  MovimientosCsuPanel,
  NominaDiciembrePanel,
  ProyeccionCierrePanel,
  ReaforosPanel,
  ResumenFinancieroPanel,
  SuficienciaFinancieraPanel,
  TesoreriaReferenciaPanel,
} from '../components/cashflow_intelligence/YearEndSufficiencyPanels';

export type ModuleTab =
  | 'sec_a'
  | 'sec_b'
  | 'sec_c'
  | 'sec_d'
  | 'sec_e'
  | 'sec_f'
  | 'sec_g'
  | 'sec_h'
  | 't1_resumen'
  | 't2_csv'
  | 't3_aforos'
  | 't4_apropiaciones'
  | 't5_reaforos'
  | 't6_modificaciones'
  | 't7_nomina'
  | 't8_proyeccion'
  | 't9_suficiencia'
  | 't10_recursos'
  | 't11_escenarios'
  | 't12_tesoreria'
  | 't13_informe'
  | 't14_derecho_peticion'
  | 't15_centavito'
  // Legacy aliases for backward compatibility with App.tsx routes
  | 'm1_resumen'
  | 'm11_informe_institucional';

const CIERRE_TABS: { id: ModuleTab; label: string; short: string; icon: any }[] = [
  { id: 'sec_a', label: 'A. Resumen Ejecutivo (12 KPIs)', short: 'A. Resumen 12 KPIs', icon: Activity },
  { id: 'sec_b', label: 'B. Flujo Mensual Ene–Dic y Backtest', short: 'B. Flujo Ene–Dic', icon: TrendingUp },
  { id: 'sec_c', label: 'C. Diciembre y Nómina ($76.000 M)', short: 'C. Dic & Nómina', icon: Users },
  { id: 'sec_d', label: 'D. Rezago (CxP/Reservas) y 22 Recursos', short: 'D. Rezago & 22 Rec.', icon: Layers },
  { id: 'sec_e', label: 'E. Reaforos (9 Rec.) y Acuerdo CSU', short: 'E. Reaforos CSU', icon: Scale },
  { id: 'sec_f', label: 'F. Liquidez, Alertas y Balance 2027', short: 'F. Liquidez & 2027', icon: ShieldCheck },
  { id: 'sec_g', label: 'G. Escenarios, Simulador y Estrés', short: 'G. Escenarios & Estrés', icon: Sliders },
  { id: 'sec_h', label: 'H. Auditoría (9 Agentes, 15 Valid.) e Informe 19', short: 'H. Auditoría & Inf. 19', icon: Database },
];

const TABS: { id: ModuleTab; label: string; short: string; icon: any }[] = [
  ...CIERRE_TABS,
  { id: 't13_informe', label: 'Informe Técnico Institucional', short: 'Informe Q4', icon: BookOpen },
  { id: 't14_derecho_peticion', label: 'Respuesta Derecho de Petición', short: 'Der. Petición', icon: FileCheck2 },
  { id: 't2_csv', label: 'Carga y Calidad CSV', short: 'Carga CSV', icon: ArrowRightLeft },
  { id: 't12_tesoreria', label: 'Conciliación Tesorería', short: 'Tesorería', icon: Landmark },
  { id: 't15_centavito', label: 'CENTAVITO Copiloto', short: 'CENTAVITO', icon: Bot },
];

function normalizeInitialTab(tab?: ModuleTab): ModuleTab {
  if (!tab || tab === 'm1_resumen' || tab === 't1_resumen') return 'sec_a';
  if (tab === 'm11_informe_institucional') return 't13_informe';
  return tab;
}

export function CashFlowIntelligenceScreen({ initialTab = 'sec_a' }: { initialTab?: ModuleTab } = {}) {
  const initialData = useMemo(() => getInitialDataset(), []);
  const [records, setRecords] = useState<CompactCashFlowRecord[]>(initialData.records);
  const [budgetLines, setBudgetLines] = useState<CompactBudgetLine[]>(initialData.budgetLines || []);
  const [resumenHoyRows, setResumenHoyRows] = useState<ResumenHoyRowTS[]>(() => getInitialResumenHoy());
  const [resumenFileName, setResumenFileName] = useState<string>('Resumen Hoy.csv');
  const [resumenUploadError, setResumenUploadError] = useState<string | null>(null);
  const [cierreParams, setCierreParams] = useState<CierreFiscalParamsTS>(DEFAULT_CIERRE_FISCAL_PARAMS);
  const [diagnostics] = useState<any>(initialData.diagnostics);
  const [filters, setFilters] = useState<CashFlowFilters>({
    ...DEFAULT_FILTERS,
    excludeUnisaludAndIndependent: false,
  });
  const [decParams, setDecParams] = useState<December2026SimParams>(DEFAULT_DEC_PARAMS);
  const [treasuryInput, setTreasuryInput] = useState<TreasuryInputParams>(DEFAULT_TREASURY_INPUT);
  const [yearEndParams, setYearEndParams] = useState<YearEndClosureParams>(DEFAULT_YEAR_END_PARAMS);
  const [yearEndFilters, setYearEndFilters] = useState<YearEndGlobalFilters>(DEFAULT_YEAR_END_FILTERS);
  const [modificaciones, setModificaciones] = useState<ModificacionPresupuestalRow[]>(DEFAULT_MODIFICACIONES_CSU);
  const [activeTab, setActiveTab] = useState<ModuleTab>(normalizeInitialTab(initialTab));
  const [informeSubMode, setInformeSubMode] = useState<'complemento_dp' | 'informe_completo'>('complemento_dp');
  const [showFilters, setShowFilters] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [drillDown, setDrillDown] = useState<{ title: string; subtitle?: string; rows: CompactCashFlowRecord[] } | null>(null);

  const result = useMemo(
    () => runCashFlowIntelligenceEngine(records, diagnostics, filters, decParams, treasuryInput),
    [records, diagnostics, filters, decParams, treasuryInput]
  );

  const yearEndResult = useMemo(
    () => runYearEndSufficiencyEngine(budgetLines, diagnostics, yearEndParams, modificaciones, yearEndFilters),
    [budgetLines, diagnostics, yearEndParams, modificaciones, yearEndFilters]
  );

  const cierreFiscalResult = useMemo(
    () => runCierreFiscal2026Engine(resumenHoyRows, budgetLines, cierreParams),
    [resumenHoyRows, budgetLines, cierreParams]
  );

  const handleUploadResumenHoy = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseUploadedResumenHoyCSV(text);
      if (parsed.error) {
        setResumenUploadError(parsed.error);
        return;
      }
      setResumenHoyRows(parsed.rows);
      setResumenFileName(file.name);
      setResumenUploadError(null);
      setUploadStatus(`Resumen Hoy actualizado desde ${file.name}: ${parsed.rows.length} recursos conciliados.`);
    } catch (e: any) {
      setResumenUploadError(`Error leyendo ${file.name}: ${e?.message || 'Archivo ilegible'}`);
    }
  };

  const handleUploadCSV = async (file: File, tipo: 'I' | 'G') => {
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseUploadedCashFlowCSV(buf, file.name, tipo, true);
      setRecords((prev) => [...prev.filter((r) => r.t !== tipo), ...parsed.records]);
      setBudgetLines((prev) => [...prev.filter((b) => b.t !== tipo), ...parsed.budgetLines]);
      setUploadStatus(
        `Archivo ${file.name} (${tipo === 'I' ? 'Ingresos' : 'Gastos'}) procesado: codificación ${parsed.summary.encoding}, delimitador '${parsed.summary.delimiter}', meses [${parsed.summary.months.join(', ')}], ${parsed.summary.validRows} filas válidas, ${parsed.summary.excludedUnisalud} UNISALUD excluida(s), ${parsed.summary.excludedTotals} fila(s) totalizadora(s) excluida(s), suma presupuestal ${fmtCOPM(parsed.summary.budgetSumCents / 100)}.`
      );
    } catch (e: any) {
      setUploadStatus(`Error procesando ${file.name}: ${e?.message || 'Formato no reconocido'}`);
    }
  };

  const openDrillDown = (title: string, subtitle: string, predicate: (r: CompactCashFlowRecord) => boolean) => {
    const rows = result.filteredRecords.filter(predicate);
    setDrillDown({ title, subtitle, rows });
  };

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
              VAFI Cash Flow Intelligence System • Cierre 2026
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
              Resumen Hoy + Ingresos Flujo(1) + Gastos Flujo(1) • Excl. UNISALUD
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {cierreFiscalResult.bloqueoPublicacion
                ? 'BLOQUEADO POR AUDITORÍA'
                : '9 Agentes · 15 Validaciones · Provisional GOOBI'}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Sistema Multiagente de Flujo de Caja, Rezago y Cierre Fiscal 2026 — UPTC
          </h1>
          <p className="text-xs text-zinc-400 max-w-4xl">
            Recaudo Hoy: <strong className="text-sky-300">{fmtCOPM(cierreFiscalResult.escenarios.base.kpis.recaudoAcumulado)}</strong> → Cierre:{' '}
            <strong className="text-sky-200">{fmtCOPM(cierreFiscalResult.escenarios.base.kpis.recaudoCierre)}</strong> | Caja Teórica:{' '}
            <strong className="text-[#ffcc29]">{fmtCOPM(cierreFiscalResult.escenarios.base.kpis.cajaHoyTeorica)}</strong> → 31-Dic:{' '}
            <strong className="text-amber-300">{fmtCOPM(cierreFiscalResult.escenarios.base.kpis.cajaProyectadaCierre)}</strong> | Rezago:{' '}
            <strong className="text-purple-300">{fmtCOPM(cierreFiscalResult.escenarios.base.kpis.rezagoTotalCierre)}</strong> | Post-Rezago:{' '}
            <strong className="text-white">{fmtCOPM(cierreFiscalResult.escenarios.base.kpis.dispNetaPostRezago)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              setCierreParams((prev) => ({
                ...prev,
                unidadMonetaria: prev.unidadMonetaria === 'MILLONES' ? 'COP' : 'MILLONES',
              }))
            }
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-yellow-300 text-xs font-mono font-bold cursor-pointer"
          >
            Unidad: {cierreParams.unidadMonetaria === 'MILLONES' ? '$ Millones' : 'Pesos COP'}
          </button>
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={`px-3 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border cursor-pointer transition-all ${
              showFilters || activeFilterCount > 0
                ? 'bg-[#ffcc29] text-black border-[#ffcc29]'
                : 'bg-white/5 text-white border-white/10 hover:bg-white/10'
            }`}
          >
            <Filter size={13} /> Filtros {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>
          <button
            onClick={() => exportCierreFiscalExcelWithFormulas(cierreFiscalResult)}
            className="px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet size={13} /> Excel Fórmulas
          </button>
          <button
            onClick={() => exportCierreFiscalWord19Secciones(cierreFiscalResult)}
            className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={13} /> Word 19 Sec.
          </button>
        </div>
      </div>

      {/* Synchronized Global Filters Bar (Section 13 — 9 filters reacting across ALL tables, KPIs & 12 charts) */}
      {showFilters && (
        <div className="glass-card p-5 space-y-4 border border-[#ffcc29]/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase font-bold text-[#ffcc29]">
              Filtros Globales Sincronizados (Sección 13 — actualizan todos los indicadores, tablas, 12 gráficos y CENTAVITO)
            </h3>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filters.excludeUnisaludAndIndependent}
                  onChange={(e) => setFilters({ ...filters, excludeUnisaludAndIndependent: e.target.checked })}
                  className="accent-[#ffcc29]"
                />
                Excluir PRESUPUESTO - SGR (R15)
              </label>
              <button
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setYearEndFilters(DEFAULT_YEAR_END_FILTERS);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono text-zinc-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} /> Limpiar Todo
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            <select
              value={yearEndFilters.periodo}
              onChange={(e) => setYearEndFilters({ ...yearEndFilters, periodo: e.target.value as any, mes: 'TODOS' })}
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white"
            >
              <option value="ANUAL">Periodo: Anual (Ene–Dic)</option>
              <option value="Q1">Trimestre 1 (Ene–Mar)</option>
              <option value="Q2">Trimestre 2 (Abr–Jun)</option>
              <option value="Q3">Trimestre 3 (Jul–Sep)</option>
              <option value="Q4">Trimestre 4 (Oct–Dic)</option>
              <option value="S1">Semestre 1 (Ene–Jun)</option>
              <option value="S2">Semestre 2 (Jul–Dic)</option>
            </select>
            <select
              value={yearEndFilters.mes}
              onChange={(e) => {
                const v = e.target.value as 'TODOS' | MonthCode12;
                setYearEndFilters({ ...yearEndFilters, mes: v });
                setFilters({ ...filters, mes: v });
              }}
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white"
            >
              <option value="TODOS">Mes: Todos (12)</option>
              {ALL_MONTHS_12.map((m) => (
                <option key={m} value={m}>
                  {MONTH_LABELS_12[m]} 2026
                </option>
              ))}
            </select>
            <select
              value={yearEndFilters.unidad}
              onChange={(e) => {
                setYearEndFilters({ ...yearEndFilters, unidad: e.target.value });
                setFilters({ ...filters, unidad: e.target.value });
              }}
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white"
            >
              <option value="TODAS">Unidad: Todas</option>
              {yearEndResult.filterOptions.unidades.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
            <select
              value={yearEndFilters.seccion}
              onChange={(e) => {
                setYearEndFilters({ ...yearEndFilters, seccion: e.target.value });
                setFilters({ ...filters, seccion: e.target.value });
              }}
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white"
            >
              <option value="TODAS">Sección: Todas</option>
              {yearEndResult.filterOptions.secciones.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={yearEndFilters.recurso}
              onChange={(e) => {
                setYearEndFilters({ ...yearEndFilters, recurso: e.target.value });
                setFilters({ ...filters, recurso: e.target.value });
              }}
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white"
            >
              <option value="TODOS">Recurso: Todos (22)</option>
              {yearEndResult.filterOptions.recursos.map((r) => (
                <option key={r} value={r}>Recurso {r}</option>
              ))}
            </select>
            <select
              value={yearEndFilters.clasificacionGasto}
              onChange={(e) => setYearEndFilters({ ...yearEndFilters, clasificacionGasto: e.target.value as any })}
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white"
            >
              <option value="TODAS">Clasif. Gasto: Todas</option>
              <option value="2.1.1">2.1.1 — Personal</option>
              <option value="2.1.2">2.1.2 — Funcionamiento</option>
              <option value="2.1.3">2.1.3 — Transferencias</option>
              <option value="2.1.8">2.1.8 — Tasas y multas</option>
              <option value="2.2.2">2.2.2 — Servicio deuda</option>
              <option value="2.3">2.3 — Inversión</option>
            </select>
            <select
              value={yearEndFilters.destinacion}
              onChange={(e) => setYearEndFilters({ ...yearEndFilters, destinacion: e.target.value as any })}
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white"
            >
              <option value="TODAS">Destinación: Todas</option>
              <option value="COMPATIBLE_NOMINA">Compatible Nómina / Func.</option>
              <option value="RESTRINGIDO">Restringida (R12, R15, R16, R34, R40)</option>
            </select>
            <select
              value={yearEndParams.escenarioActivo}
              onChange={(e) => {
                const sc = e.target.value as 'conservador' | 'base' | 'favorable';
                setYearEndParams({ ...yearEndParams, escenarioActivo: sc });
                setFilters({ ...filters, escenario: sc });
              }}
              className="bg-black/50 border border-[#ffcc29]/40 rounded-lg px-2.5 py-2 text-[#ffcc29] font-bold"
            >
              <option value="conservador">Escenario: Conservador</option>
              <option value="base">Escenario: Base Institucional</option>
              <option value="favorable">Escenario: Favorable</option>
            </select>
            <input
              type="text"
              value={yearEndFilters.conceptoSearch}
              onChange={(e) => {
                setYearEndFilters({ ...yearEndFilters, conceptoSearch: e.target.value });
                setFilters({ ...filters, conceptoSearch: e.target.value });
              }}
              placeholder="Buscar concepto o código..."
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white lg:col-span-2"
            />
          </div>
        </div>
      )}

      {/* 14 Required Tabs (Section 23) + CENTAVITO */}
      <div className="horizontal-scrollbar pb-2">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                title={tab.label}
                className={`px-3 py-2 rounded-xl text-[11px] font-mono font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#ffcc29] text-black border-[#ffcc29] shadow-[0_0_15px_rgba(255,204,41,0.22)]'
                    : 'bg-surface-container-low/70 text-zinc-300 border-white/10 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={13} />
                <span>{tab.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECCIONES A–H DEL CIERRE FISCAL 2026 (3 FUENTES) */}
      {activeTab === 'sec_a' && (
        <SeccionAResumenEjecutivo res={cierreFiscalResult} params={cierreParams} onChangeParams={setCierreParams} />
      )}
      {activeTab === 'sec_b' && (
        <SeccionBFlujoMensual res={cierreFiscalResult} params={cierreParams} onChangeParams={setCierreParams} />
      )}
      {activeTab === 'sec_c' && (
        <SeccionCAnalisisDiciembre res={cierreFiscalResult} params={cierreParams} onChangeParams={setCierreParams} />
      )}
      {activeTab === 'sec_d' && (
        <SeccionDProyeccionRezago res={cierreFiscalResult} params={cierreParams} onChangeParams={setCierreParams} />
      )}
      {activeTab === 'sec_e' && (
        <SeccionEReaforosCSU res={cierreFiscalResult} params={cierreParams} onChangeParams={setCierreParams} />
      )}
      {activeTab === 'sec_f' && (
        <SeccionFLiquidezCobertura res={cierreFiscalResult} params={cierreParams} onChangeParams={setCierreParams} />
      )}
      {activeTab === 'sec_g' && (
        <SeccionGEscenariosSensibilidad res={cierreFiscalResult} params={cierreParams} onChangeParams={setCierreParams} />
      )}
      {activeTab === 'sec_h' && (
        <SeccionHAuditoriaInforme19
          res={cierreFiscalResult}
          params={cierreParams}
          onChangeParams={setCierreParams}
          onUploadResumenHoy={handleUploadResumenHoy}
          resumenUploadError={resumenUploadError}
          resumenFileName={resumenFileName}
        />
      )}

      {/* TAB 1: RESUMEN FINANCIERO */}
      {activeTab === 't1_resumen' && (
        <ResumenFinancieroPanel res={yearEndResult} params={yearEndParams} mods={modificaciones} />
      )}

      {/* TAB 2: ACTUALIZACIÓN DE CSV */}
      {activeTab === 't2_csv' && (
        <div className="space-y-6">
          <ActualizacionCsvPanel
            res={yearEndResult}
            params={yearEndParams}
            onChangeParams={setYearEndParams}
            onUploadCSV={handleUploadCSV}
            uploadStatus={uploadStatus}
          />
          <QualityPanel result={result} onUploadCSV={handleUploadCSV} uploadStatus={uploadStatus} />
        </div>
      )}

      {/* TAB 3: AFOROS Y RECAUDOS */}
      {activeTab === 't3_aforos' && (
        <AforosRecaudosPanel res={yearEndResult} params={yearEndParams} onChangeParams={setYearEndParams} />
      )}

      {/* TAB 4: APROPIACIONES Y GASTOS */}
      {activeTab === 't4_apropiaciones' && (
        <ApropiacionesGastosPanel res={yearEndResult} params={yearEndParams} onChangeParams={setYearEndParams} />
      )}

      {/* TAB 5: REAFOROS */}
      {activeTab === 't5_reaforos' && <ReaforosPanel res={yearEndResult} />}

      {/* TAB 6: MOVIMIENTOS PRESUPUESTALES (CSU) */}
      {activeTab === 't6_modificaciones' && (
        <MovimientosCsuPanel
          res={yearEndResult}
          params={yearEndParams}
          onChangeParams={setYearEndParams}
          mods={modificaciones}
          onChangeMods={setModificaciones}
        />
      )}

      {/* TAB 7: NÓMINA DICIEMBRE ($76.000 M) */}
      {activeTab === 't7_nomina' && (
        <NominaDiciembrePanel res={yearEndResult} params={yearEndParams} onChangeParams={setYearEndParams} />
      )}

      {/* TAB 8: PROYECCIÓN DE CIERRE */}
      {activeTab === 't8_proyeccion' && (
        <ProyeccionCierrePanel res={yearEndResult} params={yearEndParams} onChangeParams={setYearEndParams} />
      )}

      {/* TAB 9: SUFICIENCIA FINANCIERA */}
      {activeTab === 't9_suficiencia' && <SuficienciaFinancieraPanel res={yearEndResult} />}

      {/* TAB 10: FLUJO DE CAJA POR RECURSO (Tabla 7 + Drill-Down + Riesgos) */}
      {activeTab === 't10_recursos' && (
        <div className="space-y-6">
          <div className="glass-card p-5 space-y-3 border border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Tabla 7. Flujo de Caja y Suficiencia Discriminada por Fuente de Financiación (22 Recursos — Sin Compensación Cruzada)
                </h3>
                <p className="text-xs text-zinc-400">
                  Haga clic en la lupa de cualquier recurso para inspeccionar los registros exactos línea por línea del CSV origen.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
                  <tr>
                    <th className="py-2 px-2">Recurso</th>
                    <th className="py-2 px-2 text-right">Aforo Rep.</th>
                    <th className="py-2 px-2 text-right">Aprop. Rep.</th>
                    <th className="py-2 px-2 text-right">Ing 4T</th>
                    <th className="py-2 px-2 text-right">Gas 4T</th>
                    <th className="py-2 px-2 text-right">Dif. 4T</th>
                    <th className="py-2 px-2">Compatibilidad Nómina</th>
                    <th className="py-2 px-2 text-center">CSV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                  {yearEndResult.porRecurso.map((r) => (
                    <tr key={r.recurso} className="hover:bg-white/[0.03]">
                      <td className="py-2 px-2 font-sans">
                        <span className="font-mono font-bold text-[#ffcc29]">R{r.recurso}</span>{' '}
                        <span className="text-white">{r.denominacion}</span>
                        <div className="text-[10px] text-zinc-500">{r.agrupacionMacro}</div>
                      </td>
                      <td className="py-2 px-2 text-right">{fmtCOPM(r.aforoReportado)}</td>
                      <td className="py-2 px-2 text-right">{fmtCOPM(r.apropiacionReportada)}</td>
                      <td className="py-2 px-2 text-right text-emerald-300">{fmtCOPM(r.ing4T)}</td>
                      <td className="py-2 px-2 text-right text-rose-300">{fmtCOPM(r.gas4T)}</td>
                      <td className={`py-2 px-2 text-right font-bold ${r.diferencial4T >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {fmtCOPM(r.diferencial4T)}
                      </td>
                      <td className="py-2 px-2 font-sans">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                            r.esRestringidoNomina
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {r.esRestringidoNomina ? '[RESTR] Excluido nómina' : '[COMPAT] Pend. extracto'}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center">
                        <button
                          onClick={() =>
                            openDrillDown(
                              `Registros CSV — Recurso ${r.recurso} (${r.denominacion})`,
                              `Aforo: ${fmtCOP(r.aforoReportado, 0)} | Apropiación: ${fmtCOP(r.apropiacionReportada, 0)}`,
                              (row) => row.r === r.recurso
                            )
                          }
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-[#ffcc29]/20 text-zinc-300 hover:text-[#ffcc29] cursor-pointer"
                          title="Ver registros originales CSV"
                        >
                          <Eye size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <RisksPanel result={result} />
        </div>
      )}

      {/* TAB 11: ESCENARIOS */}
      {activeTab === 't11_escenarios' && (
        <div className="space-y-6">
          <EscenariosCierrePanel res={yearEndResult} params={yearEndParams} onChangeParams={setYearEndParams} />
          <ProjectionAndStressPanel
            result={result}
            decParams={decParams}
            onChangeDecParams={setDecParams}
            escenario={filters.escenario}
            onChangeEscenario={(escenario) => setFilters({ ...filters, escenario })}
          />
        </div>
      )}

      {/* TAB 12: CONCILIACIÓN DE TESORERÍA */}
      {activeTab === 't12_tesoreria' && (
        <div className="space-y-6">
          <TesoreriaReferenciaPanel res={yearEndResult} params={yearEndParams} onChangeParams={setYearEndParams} />
          <TreasuryPanel result={result} treasuryInput={treasuryInput} onChangeTreasury={setTreasuryInput} />
        </div>
      )}

      {/* TAB 13: INFORME INSTITUCIONAL (CON RESPUESTA A PUNTOS PENDIENTES DEL DERECHO DE PETICIÓN) */}
      {activeTab === 't13_informe' && (
        <div className="space-y-4">
          <div className="glass-card p-3 border border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setInformeSubMode('complemento_dp')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                  informeSubMode === 'complemento_dp'
                    ? 'bg-[#ffcc29] text-black border-[#ffcc29]'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                1. Respuesta Puntos Pendientes — Derecho de Petición (Oficio 2 dic · 16 Numerales)
              </button>
              <button
                onClick={() => setInformeSubMode('informe_completo')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                  informeSubMode === 'informe_completo'
                    ? 'bg-[#ffcc29] text-black border-[#ffcc29]'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                2. Informe Técnico de Flujo de Caja Q4 (15 Secciones)
              </button>
            </div>
            <span className="text-[11px] text-amber-300 font-mono">
              Vinculado en vivo a Resumen Hoy + Ingresos/Gastos Flujo(1)
            </span>
          </div>

          {informeSubMode === 'complemento_dp' ? (
            <DerechoPeticionComplementoPanel
              cierre={cierreFiscalResult}
              budgetLines={budgetLines}
              unit={cierreParams.unidadMonetaria}
            />
          ) : (
            <InstitutionalReportPanel
              allRecords={records}
              baseEngineResult={result}
              decParams={decParams}
              treasuryInput={treasuryInput}
              onOpenDrillDown={openDrillDown}
            />
          )}
        </div>
      )}

      {/* TAB 14: RESPUESTA AL DERECHO DE PETICIÓN */}
      {activeTab === 't14_derecho_peticion' && (
        <div className="space-y-6">
          <DerechoPeticionComplementoPanel
            cierre={cierreFiscalResult}
            budgetLines={budgetLines}
            unit={cierreParams.unidadMonetaria}
          />
          <DerechoPeticionActualizadoPanel res={yearEndResult} params={yearEndParams} />
        </div>
      )}

      {/* TAB 15: CENTAVITO COPILOTO */}
      {activeTab === 't15_centavito' && (
        <CentavitoCopilotAndReportsPanel result={result} filters={filters} cierreFiscal={cierreFiscalResult} />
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
