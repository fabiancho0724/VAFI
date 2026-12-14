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
  DEFAULT_MODIFICACIONES_CSU,
  DEFAULT_YEAR_END_PARAMS,
  ModificacionPresupuestalRow,
  YearEndClosureParams,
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

const TABS: { id: ModuleTab; label: string; short: string; icon: any }[] = [
  { id: 't1_resumen', label: '1. Resumen financiero', short: '1. Resumen', icon: Activity },
  { id: 't2_csv', label: '2. Actualización de CSV', short: '2. CSV', icon: Database },
  { id: 't3_aforos', label: '3. Aforos y recaudos', short: '3. Aforos', icon: TrendingUp },
  { id: 't4_apropiaciones', label: '4. Apropiaciones y gastos', short: '4. Apropiaciones', icon: Layers },
  { id: 't5_reaforos', label: '5. Reaforos', short: '5. Reaforos', icon: Scale },
  { id: 't6_modificaciones', label: '6. Movimientos presupuestales', short: '6. Mov. CSU', icon: ArrowRightLeft },
  { id: 't7_nomina', label: '7. Nómina diciembre ($76.000 M)', short: '7. Nómina Dic', icon: Users },
  { id: 't8_proyeccion', label: '8. Proyección de cierre', short: '8. Proyección', icon: Sliders },
  { id: 't9_suficiencia', label: '9. Suficiencia financiera', short: '9. Suficiencia', icon: ShieldCheck },
  { id: 't10_recursos', label: '10. Flujo de caja por recurso', short: '10. Por Recurso', icon: Coins },
  { id: 't11_escenarios', label: '11. Escenarios', short: '11. Escenarios', icon: Wallet },
  { id: 't12_tesoreria', label: '12. Conciliación de tesorería', short: '12. Tesorería', icon: Landmark },
  { id: 't13_informe', label: '13. Informe institucional', short: '13. Informe', icon: BookOpen },
  { id: 't14_derecho_peticion', label: '14. Respuesta al derecho de petición', short: '14. Der. Petición', icon: FileCheck2 },
  { id: 't15_centavito', label: 'CENTAVITO Copiloto', short: 'CENTAVITO', icon: Bot },
];

function normalizeInitialTab(tab?: ModuleTab): ModuleTab {
  if (!tab || tab === 'm1_resumen') return 't1_resumen';
  if (tab === 'm11_informe_institucional') return 't13_informe';
  return tab;
}

export function CashFlowIntelligenceScreen({ initialTab = 't1_resumen' }: { initialTab?: ModuleTab } = {}) {
  const initialData = useMemo(() => getInitialDataset(), []);
  const [records, setRecords] = useState<CompactCashFlowRecord[]>(initialData.records);
  const [budgetLines, setBudgetLines] = useState<CompactBudgetLine[]>(initialData.budgetLines || []);
  const [diagnostics] = useState<any>(initialData.diagnostics);
  const [filters, setFilters] = useState<CashFlowFilters>({
    ...DEFAULT_FILTERS,
    excludeUnisaludAndIndependent: false,
  });
  const [decParams, setDecParams] = useState<December2026SimParams>(DEFAULT_DEC_PARAMS);
  const [treasuryInput, setTreasuryInput] = useState<TreasuryInputParams>(DEFAULT_TREASURY_INPUT);
  const [yearEndParams, setYearEndParams] = useState<YearEndClosureParams>(DEFAULT_YEAR_END_PARAMS);
  const [modificaciones, setModificaciones] = useState<ModificacionPresupuestalRow[]>(DEFAULT_MODIFICACIONES_CSU);
  const [activeTab, setActiveTab] = useState<ModuleTab>(normalizeInitialTab(initialTab));
  const [showFilters, setShowFilters] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [drillDown, setDrillDown] = useState<{ title: string; subtitle?: string; rows: CompactCashFlowRecord[] } | null>(null);

  const result = useMemo(
    () => runCashFlowIntelligenceEngine(records, diagnostics, filters, decParams, treasuryInput),
    [records, diagnostics, filters, decParams, treasuryInput]
  );

  const yearEndResult = useMemo(
    () => runYearEndSufficiencyEngine(budgetLines, diagnostics, yearEndParams, modificaciones),
    [budgetLines, diagnostics, yearEndParams, modificaciones]
  );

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
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              CSV Actualizados (1) • Excl. UNISALUD • Centavos Exactos
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {yearEndResult.resumen.certificacionBloqueada
                ? 'Suficiencia Condicionada a Soportes'
                : 'Suficiencia Validada'}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Flujo de Caja, Reaforos y Suficiencia Financiera Cierre 2026 — UPTC
          </h1>
          <p className="text-xs text-zinc-400 max-w-4xl">
            Aforo reportado: <strong className="text-white">{fmtCOPM(yearEndResult.resumen.aforoTotal)}</strong> | Apropiación reportada:{' '}
            <strong className="text-white">{fmtCOPM(yearEndResult.resumen.apropTotal)}</strong> (+$480,0 M SGR) | Nómina Dic VAFI:{' '}
            <strong className="text-[#ffcc29]">{fmtCOPM(yearEndResult.resumen.persDicTotalProy)}</strong> (Pendiente:{' '}
            <strong className="text-[#ffcc29]">{fmtCOPM(yearEndResult.resumen.persDicPend)}</strong>) | Corte:{' '}
            <strong className="text-zinc-200">{yearEndParams.fechaCorteEfectiva}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
            onClick={() => exportYearEndExcel(yearEndResult, yearEndParams, modificaciones)}
            className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet size={13} /> Excel Cierre 2026
          </button>
          <button
            onClick={() => exportCleanedLongitudinalCSV(result.filteredRecords)}
            className="px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={13} /> CSV Depurado
          </button>
        </div>
      </div>

      {/* Synchronized Dynamic Filters Bar */}
      {showFilters && (
        <div className="glass-card p-5 space-y-4 border border-[#ffcc29]/25">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase font-bold text-[#ffcc29]">
              Filtros Sincronizados (actualizan vistas por recurso, drill-down y CENTAVITO)
            </h3>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filters.excludeUnisaludAndIndependent}
                  onChange={(e) => setFilters({ ...filters, excludeUnisaludAndIndependent: e.target.checked })}
                  className="accent-[#ffcc29]"
                />
                Excluir también PRESUPUESTO - SGR (R15)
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
            <select value={filters.destinacion} onChange={(e) => setFilters({ ...filters, destinacion: e.target.value })} className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white">
              <option value="TODAS">Destinación: Todas</option>
              <option value="LIBRE">Libre / Funcionamiento</option>
              <option value="RESTRINGIDO">Destinación Específica</option>
              <option value="PENDIENTE">Pendiente Validación</option>
            </select>
            <input
              type="text"
              value={filters.codigoSearch}
              onChange={(e) => setFilters({ ...filters, codigoSearch: e.target.value })}
              placeholder="Código (ej. 2.1.1)"
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white font-mono"
            />
            <input
              type="text"
              value={filters.conceptoSearch}
              onChange={(e) => setFilters({ ...filters, conceptoSearch: e.target.value })}
              placeholder="Buscar concepto..."
              className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-2 text-white"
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

      {/* TAB 13: INFORME INSTITUCIONAL */}
      {activeTab === 't13_informe' && (
        <InstitutionalReportPanel
          allRecords={records}
          baseEngineResult={result}
          decParams={decParams}
          treasuryInput={treasuryInput}
          onOpenDrillDown={openDrillDown}
        />
      )}

      {/* TAB 14: RESPUESTA AL DERECHO DE PETICIÓN */}
      {activeTab === 't14_derecho_peticion' && (
        <DerechoPeticionActualizadoPanel res={yearEndResult} params={yearEndParams} />
      )}

      {/* TAB 15: CENTAVITO COPILOTO */}
      {activeTab === 't15_centavito' && (
        <CentavitoCopilotAndReportsPanel result={result} filters={filters} />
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
