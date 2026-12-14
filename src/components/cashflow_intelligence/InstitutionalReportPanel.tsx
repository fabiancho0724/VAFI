import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  Calendar,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  GitCompare,
  Landmark,
  Printer,
  Save,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  CashFlowIntelligenceResult,
  CompactCashFlowRecord,
  December2026SimParams,
  TreasuryInputParams,
  fmtCOP,
  fmtCOPM,
  fmtPct,
} from '../../lib/cashFlowIntelligenceEngine';
import {
  BankCutoffsState,
  DEFAULT_BANK_CUTOFFS,
  DEFAULT_OCT29_DATA,
  MANDATORY_OCT29_DISCLAIMER,
  Oct29OriginalData,
  ReportVersionSnapshot,
  buildInstitutionalCashFlowReport,
  exportInstitutionalReportExcel,
  exportInstitutionalReportWordHTML,
} from '../../lib/institutionalCashFlowReportEngine';
import { InstitutionalReportCharts } from './InstitutionalReportCharts';

type ReportSubTab =
  | 'resumen'
  | 'flujo_29oct'
  | 'flujo_actualizado'
  | 'comparativo'
  | 'recursos'
  | 'tesoreria'
  | 'cierre'
  | 'informe'
  | 'anexos';

const SUBTABS: { id: ReportSubTab; label: string; icon: any }[] = [
  { id: 'resumen', label: 'Resumen ejecutivo', icon: FileCheck2 },
  { id: 'flujo_29oct', label: 'Flujo al 29 de octubre', icon: Calendar },
  { id: 'flujo_actualizado', label: 'Flujo actualizado', icon: FileSpreadsheet },
  { id: 'comparativo', label: 'Comparativo de versiones', icon: GitCompare },
  { id: 'recursos', label: 'Análisis por recursos', icon: Coins },
  { id: 'tesoreria', label: 'Conciliación de tesorería', icon: Landmark },
  { id: 'cierre', label: 'Obligaciones de cierre', icon: ShieldAlert },
  { id: 'informe', label: 'Informe institucional', icon: BookOpen },
  { id: 'anexos', label: 'Anexos y soportes', icon: Archive },
];

interface Props {
  allRecords: CompactCashFlowRecord[];
  baseEngineResult: CashFlowIntelligenceResult;
  decParams: December2026SimParams;
  treasuryInput: TreasuryInputParams;
  onOpenDrillDown: (title: string, subtitle: string, predicate: (r: CompactCashFlowRecord) => boolean) => void;
}

export function InstitutionalReportPanel({
  allRecords,
  baseEngineResult,
  decParams,
  treasuryInput,
  onOpenDrillDown,
}: Props) {
  const [subTab, setSubTab] = useState<ReportSubTab>('resumen');
  const [oct29, setOct29] = useState<Oct29OriginalData>(DEFAULT_OCT29_DATA);
  const [cutoffs, setCutoffs] = useState<BankCutoffsState>(DEFAULT_BANK_CUTOFFS);
  const [resourceMonthView, setResourceMonthView] = useState<'oct' | 'nov' | 'dic' | 'trimestre'>('trimestre');
  const [pageSize, setPageSize] = useState<'letter' | 'a4'>('letter');
  const [copiedPetition, setCopiedPetition] = useState(false);

  const report = useMemo(
    () => buildInstitutionalCashFlowReport(allRecords, baseEngineResult, decParams, treasuryInput, oct29, cutoffs),
    [allRecords, baseEngineResult, decParams, treasuryInput, oct29, cutoffs]
  );

  const [versions, setVersions] = useState<ReportVersionSnapshot[]>(() => [
    {
      versionId: 'VAFI-INF-4T2026-V1-BASE',
      tipo: 'ACTUALIZADA_CORTE',
      etiqueta: 'Versión Base Inicial (CSV Oct–Nov 2026 sin UNISALUD)',
      fechaIncorporacion: '2026-12-14',
      fechaCorteEfectiva: DEFAULT_BANK_CUTOFFS.fechaUltimoCorteDic,
      responsable: 'Sistema VAFI (Agente 1 + Agente 10)',
      estadoValidacion: 'Borrador Técnico — Pendiente flujo original 29-oct y bancos',
      resumenCifras: {
        octIng: 57962976182.07,
        octGas: 39864134263.25,
        novIng: 58686016433.97,
        novGas: 57926381561.59,
        dicIngEst: null,
        dicGasEst: null,
      },
      soporteDocumental: 'Ingresos consolidados.csv (260 filas) + Gastos Mensuales.csv (1.965 filas válidas)',
    },
  ]);

  const handleSaveVersionSnapshot = () => {
    const t2 = report.tabla2VersionB.filas;
    const snap: ReportVersionSnapshot = {
      versionId: `VAFI-INF-4T2026-V${versions.length + 1}-${Date.now().toString().slice(-4)}`,
      tipo: oct29.documentoOriginalCargado
        ? 'ORIGINAL_29_OCT'
        : oct29.esReconstruccionRetrospectiva
        ? 'RECONSTRUCCION_RETROSPECTIVA'
        : 'ACTUALIZADA_CORTE',
      etiqueta: `Instantánea ${versions.length + 1} (${cutoffs.fechaUltimoCorteDic})`,
      fechaIncorporacion: new Date().toISOString().slice(0, 19).replace('T', ' '),
      fechaCorteEfectiva: cutoffs.fechaUltimoCorteDic,
      responsable: oct29.responsableCarga || 'Usuario VAFI',
      estadoValidacion: report.estadoDocumento,
      resumenCifras: {
        octIng: t2[1].octEjec,
        octGas: t2[2].octEjec,
        novIng: t2[1].novEjec,
        novGas: t2[2].novEjec,
        dicIngEst: t2[1].dicTotalEst,
        dicGasEst: t2[2].dicTotalEst,
      },
      soporteDocumental: oct29.documentoOriginalCargado ? oct29.identificadorDocumento : 'CSV presupuestales + parámetros simulador',
    };
    setVersions((prev) => [snap, ...prev]);
  };

  const handleCopyPetition = async () => {
    const fullText = report.respuestaDerechoPeticion7Parrafos.map((p) => p.texto).join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedPetition(true);
      setTimeout(() => setCopiedPetition(false), 2500);
    } catch {
      /* noop */
    }
  };

  const parseNullableNum = (v: string): number | null => (v.trim() === '' ? null : Number(v));

  return (
    <div className="space-y-6">
      {/* Header Banner of Institutional Report Module */}
      <div className="glass-card p-6 border border-[#38bdf8]/30 bg-gradient-to-r from-[#0f172a]/90 via-[#111827]/90 to-[#0f172a]/90 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                {report.estadoDocumento}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                Perímetro: UPTC sin UNISALUD ({report.perimetro.registrosExcluidos} reg. excluidos)
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-200">
                Corte: {cutoffs.fechaUltimoCorteDic}
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-extrabold text-white">
              Informes → Informe Técnico de Flujo de Caja Institucional (4T 2026)
            </h2>
            <p className="text-xs text-zinc-300 max-w-4xl">
              Respuesta técnica y verificable al requerimiento institucional: separación estricta entre{' '}
              <strong>Versión A (disponible al 29 de octubre)</strong>, <strong>Versión B (actualizado al último corte)</strong> y{' '}
              <strong>Versión C (análisis comparativo)</strong>, con 7 tablas obligatorias, 9 gráficos, 15 capítulos y oficio automático de 7 párrafos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <select
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as 'letter' | 'a4')}
              className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-2 text-xs font-mono text-white"
              aria-label="Tamaño de página para exportación"
            >
              <option value="letter">Tamaño: Carta</option>
              <option value="a4">Tamaño: A4</option>
            </select>
            <button
              onClick={handleSaveVersionSnapshot}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-mono text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={13} className="text-[#ffcc29]" /> Guardar Versión
            </button>
            <button
              onClick={() => exportInstitutionalReportExcel(report)}
              className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} /> Excel (7 Tablas)
            </button>
            <button
              onClick={() => exportInstitutionalReportWordHTML(report, pageSize)}
              className="px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileText size={13} /> Word (.doc)
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-[#ffcc29] hover:bg-[#ffcc29]/90 text-black text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer size={13} /> Imprimir / PDF
            </button>
          </div>
        </div>

        {/* 9 Sub-Tabs Navigation (Section 17 Exact Spec) */}
        <div className="horizontal-scrollbar pt-2 pb-1 print:hidden">
          <div className="flex gap-1.5 min-w-max">
            {SUBTABS.map((t) => {
              const Icon = t.icon;
              const isAct = subTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSubTab(t.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                    isAct
                      ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8]'
                      : 'bg-black/40 text-zinc-300 border-white/10 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={13} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= SUB-TAB 1: RESUMEN EJECUTIVO ================= */}
      {subTab === 'resumen' && (
        <div className="space-y-6">
          {report.tabla1VersionA.avisoObligatorio && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex items-start gap-3">
              <AlertTriangle size={20} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-100 space-y-1">
                <p className="font-bold font-mono uppercase text-amber-300">Aviso Obligatorio de Integridad Documental (Versión A — 29 de Octubre)</p>
                <p>«{report.tabla1VersionA.avisoObligatorio}»</p>
              </div>
            </div>
          )}

          {/* Perimeter & Executive Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Octubre 2026 [REPORTADO]</p>
              <p className="text-xl font-extrabold font-mono text-emerald-400 tabular-nums">{fmtCOPM(report.tabla2VersionB.filas[1].octEjec)}</p>
              <p className="text-[11px] font-mono text-rose-300">Salidas: {fmtCOPM(report.tabla2VersionB.filas[2].octEjec)} | Dif: {fmtCOPM(report.tabla2VersionB.filas[4].octEjec)}</p>
            </div>
            <div className="glass-card p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Noviembre 2026 [REPORTADO]</p>
              <p className="text-xl font-extrabold font-mono text-emerald-400 tabular-nums">{fmtCOPM(report.tabla2VersionB.filas[1].novEjec)}</p>
              <p className="text-[11px] font-mono text-rose-300">Salidas: {fmtCOPM(report.tabla2VersionB.filas[2].novEjec)} | Dif: {fmtCOPM(report.tabla2VersionB.filas[4].novEjec)}</p>
            </div>
            <div className="glass-card p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Diciembre 2026 [ABIERTO / PROY]</p>
              <p className="text-xl font-extrabold font-mono text-sky-300 tabular-nums">{fmtCOPM(report.tabla2VersionB.filas[1].dicTotalEst)}</p>
              <p className="text-[11px] font-mono text-amber-300">Salidas Est.: {fmtCOPM(report.tabla2VersionB.filas[2].dicTotalEst)} | Neto: {fmtCOPM(report.tabla2VersionB.filas[4].dicTotalEst)}</p>
            </div>
            <div className="glass-card p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400">Perímetro UNISALUD Excluido</p>
              <p className="text-xl font-extrabold font-mono text-[#ffcc29]">{report.perimetro.registrosExcluidos} reg. excluidos</p>
              <p className="text-[11px] text-zinc-400">Ingresos excl.: {fmtCOP(report.perimetro.ingresosExcluidos)} | Gastos: {fmtCOP(report.perimetro.gastosExcluidos)}</p>
            </div>
          </div>

          {/* 9 Specialized Validation Agents (Section 21) */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
              <FileCheck2 size={16} className="text-emerald-400" />
              Panel de Validación por 9 Agentes Especializados (Sección 21)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {report.agentesValidacion9.map((ag) => (
                <div key={ag.agente} className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">{ag.agente}</span>
                    {ag.ok ? <CheckCircle2 size={15} className="text-emerald-400 shrink-0" /> : <AlertTriangle size={15} className="text-amber-400 shrink-0" />}
                  </div>
                  <p className="text-[10px] font-mono text-[#ffcc29]">{ag.estado}</p>
                  <p className="text-[11px] text-zinc-400">{ag.nota}</p>
                </div>
              ))}
            </div>
          </div>

          <InstitutionalReportCharts report={report} subset={[1, 4]} />
        </div>
      )}

      {/* ================= SUB-TAB 2: VERSIÓN A — FLUJO AL 29 DE OCTUBRE ================= */}
      {subTab === 'flujo_29oct' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-100 space-y-1.5">
            <p className="font-bold font-mono uppercase text-amber-300">Principio de Integridad Documental — Versión A (29 de Octubre de 2026)</p>
            <p>«{MANDATORY_OCT29_DISCLAIMER}»</p>
            <p className="text-amber-200/80">
              El sistema impide mezclar datos conocidos con posterioridad al 29 de octubre dentro de esta tabla. Si posee el archivo original o desea registrar una reconstrucción retrospectiva expresamente etiquetada, ingrese los valores abajo.
            </p>
          </div>

          {/* Controlled Input Form for Original Oct 29 Document */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[#ffcc29] font-mono uppercase">Incorporación Controlada del Soporte del 29 de Octubre</h3>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-2 text-emerald-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={oct29.documentoOriginalCargado}
                    onChange={(e) => setOct29({ ...oct29, documentoOriginalCargado: e.target.checked, esReconstruccionRetrospectiva: e.target.checked ? false : oct29.esReconstruccionRetrospectiva })}
                    className="accent-emerald-400"
                  />
                  Certifico incorporación de documento ORIGINAL del 29-oct
                </label>
                <label className="flex items-center gap-2 text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={oct29.esReconstruccionRetrospectiva}
                    disabled={oct29.documentoOriginalCargado}
                    onChange={(e) => setOct29({ ...oct29, esReconstruccionRetrospectiva: e.target.checked })}
                    className="accent-amber-400"
                  />
                  Habilitar Reconstrucción Retrospectiva (etiquetada, no evidencia histórica)
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">ID Documento Soporte</label>
                <input type="text" value={oct29.identificadorDocumento} onChange={(e) => setOct29({ ...oct29, identificadorDocumento: e.target.value })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Saldo Inicial 1 Oct</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.octSaldoInicial ?? ''} onChange={(e) => setOct29({ ...oct29, octSaldoInicial: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Oct Entradas Ejec. al 29</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.octEntradasEjec29 ?? ''} onChange={(e) => setOct29({ ...oct29, octEntradasEjec29: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Oct Salidas Ejec. al 29</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.octSalidasEjec29 ?? ''} onChange={(e) => setOct29({ ...oct29, octSalidasEjec29: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Oct Entradas Proy. 30–31</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.octEntradasProy3031 ?? ''} onChange={(e) => setOct29({ ...oct29, octEntradasProy3031: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Oct Salidas Proy. 30–31</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.octSalidasProy3031 ?? ''} onChange={(e) => setOct29({ ...oct29, octSalidasProy3031: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Nov Entradas Proyectadas</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.novEntradasProy ?? ''} onChange={(e) => setOct29({ ...oct29, novEntradasProy: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Nov Salidas Proyectadas</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.novSalidasProy ?? ''} onChange={(e) => setOct29({ ...oct29, novSalidasProy: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Dic Entradas Proyectadas</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.dicEntradasProy ?? ''} onChange={(e) => setOct29({ ...oct29, dicEntradasProy: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Dic Salidas Proyectadas</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.dicSalidasProy ?? ''} onChange={(e) => setOct29({ ...oct29, dicSalidasProy: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Dic Oblig. Laborales Previstas</label>
                <input type="number" placeholder="Vacío = No det." value={oct29.dicObligacionesLaboralesPrevistas ?? ''} onChange={(e) => setOct29({ ...oct29, dicObligacionesLaboralesPrevistas: parseNullableNum(e.target.value) })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Responsable de Carga</label>
                <input type="text" value={oct29.responsableCarga} onChange={(e) => setOct29({ ...oct29, responsableCarga: e.target.value })} className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 text-white" />
              </div>
            </div>
          </div>

          {/* TABLA 1 OBLIGATORIA */}
          <div className="glass-card p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white">Tabla 1. Flujo de Caja Institucional Disponible al 29 de Octubre de 2026 (Versión A)</h3>
              <span className="px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono">
                {oct29.documentoOriginalCargado ? 'ORIGINAL 29-OCT' : oct29.esReconstruccionRetrospectiva ? 'RECONSTRUCCIÓN RETROSPECTIVA' : 'PENDIENTE DOCUMENTO ORIGINAL'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5">Concepto</th>
                    <th className="p-2.5 text-right">Oct Ejec. al 29</th>
                    <th className="p-2.5 text-right">Oct Proy. Rest.</th>
                    <th className="p-2.5 text-right">Oct Total Prev.</th>
                    <th className="p-2.5 text-right">Nov Proyectado</th>
                    <th className="p-2.5 text-right">Dic Proyectado</th>
                    <th className="p-2.5 text-right">Total Trimestre</th>
                    <th className="p-2.5">Regla de Agregación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {report.tabla1VersionA.filas.map((f) => (
                    <tr key={f.concepto} className="hover:bg-white/[0.02]">
                      <td className="p-2.5 font-sans font-semibold text-white">{f.concepto}</td>
                      <td className="p-2.5 text-right text-sky-300">{fmtCOPM(f.octEjec29)}</td>
                      <td className="p-2.5 text-right text-zinc-300">{fmtCOPM(f.octProyRest)}</td>
                      <td className="p-2.5 text-right text-white">{fmtCOPM(f.octTotalPrev)}</td>
                      <td className="p-2.5 text-right text-zinc-300">{fmtCOPM(f.novProy)}</td>
                      <td className="p-2.5 text-right text-zinc-300">{fmtCOPM(f.dicProy)}</td>
                      <td className="p-2.5 text-right font-bold text-[#ffcc29]">{fmtCOPM(f.trimestre)}</td>
                      <td className="p-2.5 font-sans text-[10px] text-zinc-400">{f.notaTrimestre}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 3: VERSIÓN B — FLUJO ACTUALIZADO ================= */}
      {subTab === 'flujo_actualizado' && (
        <div className="space-y-6">
          {/* Controls for December partial execution cutoff */}
          <div className="glass-card p-5 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="text-zinc-400 block mb-1 font-mono">Fecha Último Corte Diciembre</label>
              <input type="date" value={cutoffs.fechaUltimoCorteDic} onChange={(e) => setCutoffs({ ...cutoffs, fechaUltimoCorteDic: e.target.value })} className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 font-mono text-white" />
            </div>
            <div>
              <label className="text-zinc-400 block mb-1 font-mono">Dic Entradas Ejecutadas al Corte</label>
              <input type="number" value={cutoffs.dicEjecutadoEntradasAlCorte} onChange={(e) => setCutoffs({ ...cutoffs, dicEjecutadoEntradasAlCorte: Number(e.target.value) || 0 })} className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 font-mono text-white" />
            </div>
            <div>
              <label className="text-zinc-400 block mb-1 font-mono">Dic Salidas Ejecutadas al Corte</label>
              <input type="number" value={cutoffs.dicEjecutadoSalidasAlCorte} onChange={(e) => setCutoffs({ ...cutoffs, dicEjecutadoSalidasAlCorte: Number(e.target.value) || 0 })} className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 font-mono text-white" />
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                <input type="checkbox" checked={cutoffs.confirmadoPagoEfectivoOctNov} onChange={(e) => setCutoffs({ ...cutoffs, confirmadoPagoEfectivoOctNov: e.target.checked })} className="accent-emerald-400" />
                Confirmar Oct–Nov como pago/recaudo bancario efectivo
              </label>
            </div>
          </div>

          {/* TABLA 2 OBLIGATORIA */}
          <div className="glass-card p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">Tabla 2. Flujo de Caja Institucional Actualizado (Versión B — Sin UNISALUD)</h3>
                <p className="text-xs text-zinc-400">{report.tabla2VersionB.naturalezaOctNov} | {report.tabla2VersionB.estadoDiciembre}</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-3">Concepto</th>
                    <th className="p-3 text-right">Octubre [EJEC/REP]</th>
                    <th className="p-3 text-right">Noviembre [EJEC/REP]</th>
                    <th className="p-3 text-right">Dic Ejec. Corte ({cutoffs.fechaUltimoCorteDic})</th>
                    <th className="p-3 text-right">Dic Proy. Restante [PROY]</th>
                    <th className="p-3 text-right">Dic Total Estimado [EST]</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {report.tabla2VersionB.filas.map((f) => (
                    <tr key={f.concepto} className="hover:bg-white/[0.02]">
                      <td className="p-3 font-sans font-semibold text-white">{f.concepto}</td>
                      <td className="p-3 text-right text-sky-300">{fmtCOP(f.octEjec, 2)}</td>
                      <td className="p-3 text-right text-sky-300">{fmtCOP(f.novEjec, 2)}</td>
                      <td className="p-3 text-right text-emerald-300">{fmtCOP(f.dicEjecCorte, 0)}</td>
                      <td className="p-3 text-right text-zinc-300">{fmtCOP(f.dicProyRest, 0)}</td>
                      <td className="p-3 text-right font-bold text-[#ffcc29]">{fmtCOP(f.dicTotalEst, 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <InstitutionalReportCharts report={report} subset={[1, 2]} />
        </div>
      )}

      {/* ================= SUB-TAB 4: VERSIÓN C — COMPARATIVO DE VERSIONES ================= */}
      {subTab === 'comparativo' && (
        <div className="space-y-6">
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-base font-bold text-white">Tabla 4. Comparación entre Proyección al 29 de Octubre (Versión A) y Ejecución Actualizada (Versión B)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5">Mes</th>
                    <th className="p-2.5">Concepto</th>
                    <th className="p-2.5 text-right">Proy. 29 Oct</th>
                    <th className="p-2.5 text-right">Actualizado</th>
                    <th className="p-2.5 text-right">Variación Abs.</th>
                    <th className="p-2.5 text-right">Var. %</th>
                    <th className="p-2.5">Explicación Técnica</th>
                    <th className="p-2.5">Efecto Liquidez</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {report.tabla4Comparativo.map((c, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.02]">
                      <td className="p-2.5 font-mono text-[#ffcc29]">{c.mes}</td>
                      <td className="p-2.5 font-semibold text-white">{c.concepto}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-zinc-400">{fmtCOPM(c.valorProyectado29Oct)}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-sky-300 font-bold">{fmtCOPM(c.valorActualizado)}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-white">{fmtCOPM(c.varAbs)}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-amber-300">{fmtPct(c.varPct)}</td>
                      <td className="p-2.5 text-zinc-300 max-w-[240px]">{c.explicacion}</td>
                      <td className="p-2.5 text-zinc-300">{c.efectoLiquidez}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-card p-5 text-xs text-zinc-300 space-y-2">
            <h4 className="font-bold text-[#38bdf8] font-mono uppercase">Análisis de Diferencias Temporales (Sección 12)</h4>
            <p>
              Las diferencias observadas entre programación y ejecución obedecen a la dinámica ordinaria del ciclo presupuestal y de tesorería universitario: calendario de giros de la Nación (R10.0), reconocimiento estacional de matrículas FSE/Gratuidad (R14/R10.5), desembolsos por hitos de convenios (R33), liquidación de primas de servicio y aportes patronales en noviembre, y concentración contractual de cierre. <strong>Una diferencia temporal o un diferencial mensual negativo en una fuente no equivale automáticamente a déficit presupuestal ni a insolvencia institucional</strong>, así como un saldo global positivo no garantiza suficiencia para obligaciones con fuentes incompatibles.
            </p>
          </div>

          <InstitutionalReportCharts report={report} subset={[3, 9]} />
        </div>
      )}

      {/* ================= SUB-TAB 5: ANÁLISIS POR RECURSOS (TABLA 3) ================= */}
      {subTab === 'recursos' && (
        <div className="space-y-6">
          <div className="glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">Tabla 3. Flujo de Caja Discriminado por Fuente de Financiación (Sin UNISALUD)</h3>
                <p className="text-xs text-zinc-400">Recursos de destinación específica presentados de manera diferenciada; no se excluyen del flujo pero no cubren obligaciones incompatibles.</p>
              </div>
              <div className="flex gap-1.5">
                {([['oct', 'Octubre'], ['nov', 'Noviembre'], ['dic', 'Diciembre (Proy.)'], ['trimestre', 'Consolidado 4T']] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => setResourceMonthView(k)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                      resourceMonthView === k ? 'bg-[#ffcc29] text-black' : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2">Recurso</th>
                    <th className="p-2">Denominación / Grupo</th>
                    <th className="p-2 text-right">Saldo Ini.</th>
                    <th className="p-2 text-right">Entr. Ejec.</th>
                    <th className="p-2 text-right">Entr. Proy.</th>
                    <th className="p-2 text-right">Sal. Ejec.</th>
                    <th className="p-2 text-right">Sal. Proy.</th>
                    <th className="p-2 text-right">Flujo Neto</th>
                    <th className="p-2 text-right">Saldo Final</th>
                    <th className="p-2">Estado</th>
                    <th className="p-2 text-center">Origen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {report.tabla3PorFuente[resourceMonthView].rows.map((r) => (
                    <tr key={r.codigo} className="hover:bg-white/[0.02]">
                      <td className="p-2 font-mono font-bold text-[#ffcc29]">R{r.codigo}</td>
                      <td className="p-2">
                        <span className="text-white font-semibold block">{r.denominacion}</span>
                        <span className="text-[10px] text-zinc-400">{r.agrupacion}</span>
                      </td>
                      <td className="p-2 text-right font-mono text-zinc-500">No det.</td>
                      <td className="p-2 text-right font-mono tabular-nums text-sky-300">{fmtCOPM(r.entradasEjecutadas)}</td>
                      <td className="p-2 text-right font-mono tabular-nums text-zinc-300">{fmtCOPM(r.entradasProyectadas)}</td>
                      <td className="p-2 text-right font-mono tabular-nums text-rose-300">{fmtCOPM(r.salidasEjecutadas)}</td>
                      <td className="p-2 text-right font-mono tabular-nums text-zinc-400">{fmtCOPM(r.salidasProyectadas)}</td>
                      <td className={`p-2 text-right font-mono tabular-nums font-bold ${r.flujoNeto < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{fmtCOPM(r.flujoNeto)}</td>
                      <td className="p-2 text-right font-mono text-zinc-500">No det.</td>
                      <td className="p-2 text-[10px] font-mono text-amber-300">{r.estadoValidacion}</td>
                      <td className="p-2 text-center">
                        <button
                          onClick={() => onOpenDrillDown(`Tabla 3 — Recurso R${r.codigo} (${r.denominacion})`, `Perímetro informe sin UNISALUD`, (rec) => rec.r === r.codigo && !rec.u.toUpperCase().includes('UNISALUD'))}
                          className="px-2 py-0.5 rounded bg-white/10 hover:bg-[#ffcc29]/20 text-[#ffcc29] text-[10px] font-mono cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye size={10} /> CSV
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Subtotales por agrupación */}
            <div className="pt-3 border-t border-white/10">
              <h4 className="text-xs font-mono uppercase text-[#ffcc29] font-bold mb-2">Subtotales por Agrupación de Recursos ({resourceMonthView.toUpperCase()})</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {report.tabla3PorFuente[resourceMonthView].subtotales.map((s) => (
                  <div key={s.grupo} className="p-3 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-white">{s.grupo}</p>
                      <p className="text-[10px] font-mono text-zinc-400">
                        Ent: {fmtCOPM(s.entradasEjecutadas + s.entradasProyectadas)} | Sal: {fmtCOPM(s.salidasEjecutadas + s.salidasProyectadas)}
                      </p>
                    </div>
                    <span className={`font-mono font-bold tabular-nums ${s.flujoNeto < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{fmtCOPM(s.flujoNeto)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <InstitutionalReportCharts report={report} subset={[5, 6, 7]} />
        </div>
      )}

      {/* ================= SUB-TAB 6: CONCILIACIÓN DE TESORERÍA (TABLAS 5 Y 6) ================= */}
      {subTab === 'tesoreria' && (
        <div className="space-y-6">
          {/* Interactive inputs for the 5 bank dates */}
          <div className="glass-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#ffcc29] font-mono uppercase">Incorporación de Saldos Oficiales de Bancos (Sin UNISALUD — Vacío = Pendiente)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              {([
                ['saldo30Sep', 'Saldo 30 Sep 2026'],
                ['saldo29Oct', 'Saldo 29 Oct 2026'],
                ['saldo31Oct', 'Saldo 31 Oct 2026'],
                ['saldo30Nov', 'Saldo 30 Nov 2026'],
                ['saldoUltimoCorteDic', `Saldo Corte Dic (${cutoffs.fechaUltimoCorteDic})`],
              ] as const).map(([key, lbl]) => (
                <div key={key}>
                  <label className="text-zinc-400 block mb-1">{lbl}</label>
                  <input
                    type="number"
                    placeholder="Pendiente bancos"
                    value={cutoffs[key] ?? ''}
                    onChange={(e) => setCutoffs({ ...cutoffs, [key]: parseNullableNum(e.target.value) })}
                    className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 font-mono text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* TABLA 5 OBLIGATORIA */}
          <div className="glass-card p-6 space-y-3">
            <h3 className="text-base font-bold text-white">Tabla 5. Evolución de los Saldos de Bancos (4T 2026 — Perímetro sin UNISALUD)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5">Fecha de Corte Bancario</th>
                    <th className="p-2.5 text-right">Saldo Bancario</th>
                    <th className="p-2.5 text-right">Variación Abs.</th>
                    <th className="p-2.5 text-right">Variación %</th>
                    <th className="p-2.5">Clasificación de Disponibilidad</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {report.tabla5SaldosBancos.map((b) => (
                    <tr key={b.corte}>
                      <td className="p-2.5 font-sans font-semibold text-white">{b.corte}</td>
                      <td className="p-2.5 text-right text-sky-300 font-bold">{fmtCOP(b.saldo, 2)}</td>
                      <td className="p-2.5 text-right text-zinc-300">{fmtCOPM(b.varAbs)}</td>
                      <td className="p-2.5 text-right text-amber-300">{fmtPct(b.varPct)}</td>
                      <td className="p-2.5 font-sans text-zinc-300">{b.clasificacion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* TABLA 6 OBLIGATORIA */}
          <div className="glass-card p-6 space-y-3">
            <h3 className="text-base font-bold text-white">Tabla 6. Conciliación de los Saldos de Caja</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2">Mes</th>
                    <th className="p-2 text-right">Saldo Ini.</th>
                    <th className="p-2 text-right">Entradas</th>
                    <th className="p-2 text-right">Salidas</th>
                    <th className="p-2 text-right">Mov. No Presup.</th>
                    <th className="p-2 text-right">Ajustes</th>
                    <th className="p-2 text-right">Saldo Calculado</th>
                    <th className="p-2 text-right">Saldo Tesorería</th>
                    <th className="p-2 text-right">Diferencia</th>
                    <th className="p-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono tabular-nums">
                  {report.tabla6Conciliacion.map((c) => (
                    <tr key={c.mes}>
                      <td className="p-2 font-sans font-semibold text-white">{c.mes}</td>
                      <td className="p-2 text-right text-zinc-400">{fmtCOPM(c.saldoInicial)}</td>
                      <td className="p-2 text-right text-emerald-300">{fmtCOPM(c.entradasEfectivas)}</td>
                      <td className="p-2 text-right text-rose-300">{fmtCOPM(c.salidasEfectivas)}</td>
                      <td className="p-2 text-right text-zinc-300">{fmtCOPM(c.movNoPresupuestales)}</td>
                      <td className="p-2 text-right text-zinc-300">{fmtCOPM(c.ajustes)}</td>
                      <td className="p-2 text-right text-sky-300">{fmtCOPM(c.saldoCalculado)}</td>
                      <td className="p-2 text-right text-white">{fmtCOPM(c.saldoTesoreria)}</td>
                      <td className="p-2 text-right text-amber-300">{fmtCOPM(c.diferencia)}</td>
                      <td className="p-2 font-sans text-[11px] text-amber-300">{c.estado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 7: OBLIGACIONES DE CIERRE (TABLA 7) ================= */}
      {subTab === 'cierre' && (
        <div className="space-y-6">
          <div className="glass-card p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-white">Tabla 7. Cobertura de Obligaciones de Cierre de Vigencia Fiscal 2026</h3>
              <p className="text-xs text-zinc-400">
                Los ingresos proyectados NO se utilizan como sustituto del efectivo disponible. Las obligaciones marcadas con (*) involucran fuentes pendientes de validación normativa.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5">Tipo de Obligación</th>
                    <th className="p-2.5">Exigibilidad</th>
                    <th className="p-2.5 text-right">Valor Pendiente [PROY]</th>
                    <th className="p-2.5">Fuentes Compatibles</th>
                    <th className="p-2.5 text-right">Disp. Efectiva</th>
                    <th className="p-2.5 text-right">Ing. Futuros Prev.</th>
                    <th className="p-2.5 text-right">Cobertura</th>
                    <th className="p-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {report.tabla7ObligacionesCierre.map((o) => (
                    <tr key={o.tipo} className="hover:bg-white/[0.02]">
                      <td className="p-2.5 font-semibold text-white">{o.tipo}</td>
                      <td className="p-2.5 font-mono text-zinc-300">{o.fechaExigibilidad}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-rose-300 font-bold">{fmtCOPM(o.valorPendiente)}</td>
                      <td className="p-2.5 font-mono text-[11px] text-[#ffcc29]">{o.fuenteCompatible}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-sky-300">{fmtCOPM(o.disponibilidadEfectiva)}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-emerald-300">{fmtCOPM(o.ingresosFuturosPrevistos)}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums text-white">{o.coberturaPct !== null ? `${o.coberturaPct.toFixed(1)}%` : 'No det.'}</td>
                      <td className="p-2.5 text-amber-300 text-[11px]">{o.estado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="glass-card p-5 text-xs text-zinc-300 space-y-2 border border-amber-500/25">
            <h4 className="font-bold text-amber-300 font-mono uppercase">Verificación de Mecanismos Extraordinarios de Financiación (Sección 15)</h4>
            <p>
              En los archivos CSV presupuestales procesados (`Ingresos consolidados.csv` y `Gastos Mensuales.csv`) <strong>no aparecen identificados</strong> operaciones de crédito público, anticipos de tesorería, traslados desde vigencias posteriores ni mecanismos extraordinarios de financiación. Sin embargo, por rigor documental, <strong>no se afirma su inexistencia</strong>; la certificación definitiva requiere constancia expresa de la Dirección de Tesorería y del Departamento de Presupuesto.
            </p>
          </div>

          <InstitutionalReportCharts report={report} subset={[8]} />
        </div>
      )}

      {/* ================= SUB-TAB 8: INFORME INSTITUCIONAL COMPLETO + DERECHO DE PETICIÓN ================= */}
      {subTab === 'informe' && (
        <div className="space-y-6">
          {/* SECTION 20: DIRECT RESPONSE GENERATOR (7 PARAGRAPHS) */}
          <div className="glass-card p-6 space-y-4 border border-[#ffcc29]/35">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#ffcc29] font-bold">Sección 20 • Cifras Inyectadas Automáticamente (Sin Escritura Manual)</span>
                <h3 className="text-lg font-bold text-white">Generador de Respuesta Directa al Derecho de Petición (7 Párrafos Oficiales)</h3>
              </div>
              <button
                onClick={handleCopyPetition}
                className="px-4 py-2 rounded-xl bg-[#ffcc29] hover:bg-[#ffcc29]/90 text-black font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <Copy size={14} /> {copiedPetition ? '¡Oficio Copiado!' : 'Copiar Oficio Completo (7 Párrafos)'}
              </button>
            </div>

            <div className="space-y-3">
              {report.respuestaDerechoPeticion7Parrafos.map((p) => (
                <div key={p.numero} className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-1">
                  <p className="text-[10px] font-mono uppercase text-[#38bdf8] font-bold">{p.titulo}</p>
                  <p className="text-xs text-zinc-100 leading-relaxed text-justify">{p.texto}</p>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 7: 15-CHAPTER INSTITUTIONAL REPORT STRUCTURE */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <p className="text-[10px] font-mono uppercase text-zinc-400">Universidad Pedagógica y Tecnológica de Colombia — Vicerrectoría Administrativa y Financiera</p>
                <h3 className="text-lg font-bold text-white">Estructura Completa del Informe Técnico (15 Capítulos)</h3>
              </div>
              <span className="px-3 py-1 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold">BORRADOR TÉCNICO</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {report.informe15Secciones.map((s) => (
                <div key={s.n} className="p-3.5 rounded-xl bg-white/[0.02] border border-white/10 space-y-1">
                  <h4 className="text-xs font-bold text-[#ffcc29]">{s.titulo}</h4>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">{s.resumen}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ALL 9 INSTITUTIONAL CHARTS GALLERY */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-white font-mono uppercase">Galería Completa — 9 Gráficos Institucionales Numerados (Sección 13)</h3>
            <InstitutionalReportCharts report={report} />
          </div>

          {/* Signature & Approval Block (Section 19) */}
          <div className="glass-card p-6 space-y-4">
            <h4 className="text-xs font-mono uppercase text-zinc-400 font-bold">Espacio Formal para Revisión, Aprobación y Firma (Sección 19)</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 text-center text-xs">
              <div className="border-t border-white/25 pt-2">
                <p className="font-bold text-white">Elaboró / Validó Presupuesto</p>
                <p className="text-zinc-400">Departamento de Presupuesto — UPTC</p>
              </div>
              <div className="border-t border-white/25 pt-2">
                <p className="font-bold text-white">Concilió Saldos Bancarios</p>
                <p className="text-zinc-400">Departamento de Tesorería — UPTC</p>
              </div>
              <div className="border-t border-white/25 pt-2">
                <p className="font-bold text-white">Aprobó para Remisión Oficial</p>
                <p className="text-zinc-400">Vicerrectoría Administrativa y Financiera — VAFI</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 9: ANEXOS, VERSIONAMIENTO Y NORMATIVA ================= */}
      {subTab === 'anexos' && (
        <div className="space-y-6">
          {/* Immutable Versioning Registry (Section 18) */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">Sistema de Versionamiento Inmutable (Sección 18)</h3>
                <p className="text-xs text-zinc-400">Cada versión conserva un identificador único y nunca sobrescribe la versión original ni registros históricos.</p>
              </div>
              <button onClick={handleSaveVersionSnapshot} className="px-3 py-1.5 rounded-lg bg-[#ffcc29] text-black text-xs font-mono font-bold cursor-pointer">
                + Registrar Nueva Versión
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5">ID Único</th>
                    <th className="p-2.5">Tipo</th>
                    <th className="p-2.5">Fecha Carga / Corte</th>
                    <th className="p-2.5">Responsable</th>
                    <th className="p-2.5">Soporte Documental</th>
                    <th className="p-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {versions.map((v) => (
                    <tr key={v.versionId}>
                      <td className="p-2.5 font-mono text-[#ffcc29] font-bold">{v.versionId}</td>
                      <td className="p-2.5 font-mono text-[10px] text-sky-300">{v.tipo}</td>
                      <td className="p-2.5 font-mono text-zinc-300">{v.fechaIncorporacion}<br /><span className="text-zinc-500">Corte: {v.fechaCorteEfectiva}</span></td>
                      <td className="p-2.5 text-zinc-300">{v.responsable}</td>
                      <td className="p-2.5 text-zinc-300">{v.soporteDocumental}</td>
                      <td className="p-2.5 text-amber-300 text-[11px]">{v.estadoValidacion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Traceability Matrix (Section 18) */}
          <div className="glass-card p-6 space-y-3">
            <h3 className="text-base font-bold text-white">Matriz de Trazabilidad Documental (Soporte ↔ Tabla ↔ Gráfico ↔ Conclusión)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5">Elemento del Informe</th>
                    <th className="p-2.5">Fuente Documental</th>
                    <th className="p-2.5">Corte</th>
                    <th className="p-2.5">Metodología</th>
                    <th className="p-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {report.matrizTrazabilidad.map((m) => (
                    <tr key={m.elemento}>
                      <td className="p-2.5 font-semibold text-white">{m.elemento}</td>
                      <td className="p-2.5 text-zinc-300">{m.fuente}</td>
                      <td className="p-2.5 font-mono text-[#38bdf8]">{m.corte}</td>
                      <td className="p-2.5 text-zinc-400">{m.metodo}</td>
                      <td className="p-2.5 text-amber-300 font-mono text-[10px]">{m.estado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Verified Normative Component (Section 16) */}
          <div className="glass-card p-6 space-y-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Scale size={16} className="text-[#ffcc29]" />
              Marco Normativo Verificado (Sección 16 — Sin Citas Ficticias)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
                  <tr>
                    <th className="p-2.5">Norma</th>
                    <th className="p-2.5">Artículos</th>
                    <th className="p-2.5">Fuente Oficial</th>
                    <th className="p-2.5">Relación con el Análisis</th>
                    <th className="p-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {report.normativaVerificada.map((n) => (
                    <tr key={n.norma + n.articulo}>
                      <td className="p-2.5 font-semibold text-white">{n.norma}</td>
                      <td className="p-2.5 font-mono text-[#ffcc29]">{n.articulo}</td>
                      <td className="p-2.5 text-zinc-400">{n.fuenteOficial}</td>
                      <td className="p-2.5 text-zinc-300">{n.relacionAnalisis}</td>
                      <td className="p-2.5 font-mono text-[10px] text-emerald-300">{n.estadoVerificacion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
