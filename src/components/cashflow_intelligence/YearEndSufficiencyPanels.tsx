/**
 * PANELES INTERACTIVOS DE CIERRE 2026 — REAFOROS, MODIFICACIONES CSU,
 * NÓMINA DICIEMBRE ($76.000 M), SUFICIENCIA FINANCIERA 3 NIVELES Y DERECHO DE PETICIÓN.
 */
import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { fmtCOP, fmtCOPM, fmtPct } from '../../lib/cashFlowIntelligenceEngine';
import {
  ESTADOS_MODIFICACION,
  EstadoModificacionPresupuestal,
  MODO_PERSONAL_LABELS,
  ModificacionPresupuestalRow,
  ModoPersonalDic,
  TipoMovimientoPresupuestal,
  YearEndClosureParams,
  YearEndSufficiencyResult,
  exportYearEndCSV,
  exportYearEndExcel,
  exportYearEndWord,
} from '../../lib/yearEndSufficiencyEngine';
import {
  Chart01AforoVsRecaudo,
  Chart01Mensual12M,
  Chart02Acumulado12M,
  Chart02ApropVsEjecClasificacion,
  Chart03EvolucionCaja,
  Chart03RankingExceso,
  Chart04CascadaReaforo,
  Chart04EjecucionVsProyeccion,
  Chart05EvolucionPersonal,
  Chart06DicVsMesesAnteriores,
  Chart07FlujoMensual,
  Chart08CascadaSaldoDic,
  Chart09FuentesNomina,
  Chart10CoberturaPorRecurso,
  Chart10FlujoCuartoTrimestre,
  Chart11ComparacionEscenarios,
  Chart12EvolucionTesoreria,
} from './YearEndSufficiencyCharts';

function MoneyInput({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[11px] font-mono text-zinc-300 block">{label}</label>
      <input
        type="number"
        step={1000000}
        value={Math.round(value)}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:border-[#ffcc29] outline-none"
      />
      <div className="flex justify-between text-[10px] font-mono text-zinc-500">
        <span>{fmtCOPM(value)}</span>
        {hint && <span>{hint}</span>}
      </div>
    </div>
  );
}

/* ===========================
 * TAB 1: RESUMEN FINANCIERO (25 INDICADORES + ARGUMENTO CENTRAL)
 * =========================== */
export function ResumenFinancieroPanel({
  res,
  params,
  mods,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  mods: ModificacionPresupuestalRow[];
}) {
  const [searchInd, setSearchInd] = useState('');
  const filteredInd = res.indicadores25.filter(
    (i) =>
      !searchInd.trim() ||
      i.nombre.toLowerCase().includes(searchInd.toLowerCase()) ||
      i.estado.toLowerCase().includes(searchInd.toLowerCase())
  );

  return (
    <div className="space-y-5">
      {/* Banner Central de Suficiencia */}
      <div
        className={`glass-card p-5 border ${
          res.resumen.certificacionBloqueada
            ? 'border-amber-500/40 bg-amber-950/15'
            : 'border-emerald-500/40 bg-emerald-950/15'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-[#ffcc29]/20 text-[#ffcc29] font-bold">
                CIERRE VIGENCIA 2026 • EX-UNISALUD
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold flex items-center gap-1 ${
                  res.resumen.certificacionBloqueada
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {res.resumen.certificacionBloqueada ? <Lock size={11} /> : <ShieldCheck size={11} />}
                {res.resumen.certificacionBloqueada
                  ? 'SUFICIENCIA CONDICIONADA (BLOQUEO PREVENTIVO DE CERTIFICACIÓN AUTOMÁTICA)'
                  : 'SUFICIENCIA TÉCNICA VERIFICADA'}
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">
                ESCENARIO ACTIVO: {res.escActivo.nombre.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed">{res.argumentoCentral}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportYearEndExcel(res, params, mods)}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet size={13} /> Anexo Excel (10 Hojas)
            </button>
            <button
              onClick={() => exportYearEndCSV(res, params)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} /> Exportar CSV
            </button>
            <button
              onClick={() => exportYearEndWord(res, params)}
              className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileText size={13} /> Informe 15 Sec. (.doc)
            </button>
          </div>
        </div>
      </div>

      {/* KPI Strip — Full 12M Ene–Dic 2026 + Dual Payroll Coverage */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="glass-card p-4 border border-white/10">
          <div className="text-[10px] font-mono uppercase text-zinc-400">Recaudo Acum. Ene–Dic</div>
          <div className="text-lg font-extrabold text-emerald-300 mt-1">{fmtCOPM(res.resumen.ingAcumAnual)}</div>
          <div className="text-[10px] font-mono text-zinc-300 mt-1">
            {(res.resumen.ejecIngAnualPct || 0).toFixed(2)}% aforo ({(res.resumen.ejecIngSinBalancePct || 0).toFixed(2)}% ex-balance)
          </div>
        </div>
        <div className="glass-card p-4 border border-white/10">
          <div className="text-[10px] font-mono uppercase text-zinc-400">Gastos Acum. Ene–Dic</div>
          <div className="text-lg font-extrabold text-sky-300 mt-1">{fmtCOPM(res.resumen.gasAcumAnual)}</div>
          <div className="text-[10px] font-mono text-amber-300 mt-1">
            {(res.resumen.ejecGasAnualPct || 0).toFixed(2)}% aprop. • Saldo {fmtCOPM(res.resumen.saldoApropTotal)}
          </div>
        </div>
        <div className="glass-card p-4 border border-[#ffcc29]/30 bg-[#ffcc29]/5">
          <div className="text-[10px] font-mono uppercase text-[#ffcc29]">Personal Diciembre (VAFI)</div>
          <div className="text-lg font-extrabold text-white mt-1">{fmtCOPM(res.resumen.persDicTotalProy)}</div>
          <div className="text-[10px] font-mono text-rose-300 mt-1">
            Pend: {fmtCOPM(res.resumen.persDicPend)} • Brecha 2.1.1: {fmtCOPM(res.resumen.persBrechaAprop)}
          </div>
        </div>
        <div className="glass-card p-4 border border-white/10">
          <div className="text-[10px] font-mono uppercase text-zinc-400">Cobertura Nómina (Sec. 12)</div>
          <div className="text-lg font-extrabold text-emerald-300 mt-1">
            {(res.resumen.coberturaInmediataNominaPct || 0).toFixed(2)}% <span className="text-[10px] text-zinc-400">inmed.</span>
          </div>
          <div className="text-[10px] font-mono text-sky-300 mt-1">
            Con confirmados: {(res.resumen.coberturaNominaConConfirmadosPct || 0).toFixed(2)}% • {fmtCOPM(res.resumen.dispCompatBase)}
          </div>
        </div>
        <div className="glass-card p-4 border border-white/10">
          <div className="text-[10px] font-mono uppercase text-zinc-400">Reaforos Materializados (Ene–Dic)</div>
          <div className="text-lg font-extrabold text-emerald-300 mt-1">
            {fmtCOPM(res.resumen.totalExcesoEfectivoRecurso)}
          </div>
          <div className="text-[10px] font-mono text-zinc-400 mt-1">
            {fmtCOPM(res.resumen.totalExcesoCompatibleRecurso)} compat. • {res.resumen.aforoCeroCount} rubros aforo $0
          </div>
        </div>
      </div>

      {/* Gráficos 1 y 2 — Serie Anual 12M */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart01Mensual12M res={res} />
        <Chart02Acumulado12M res={res} />
      </div>

      {/* Apartado Independiente Sección 10: Análisis del Flujo de Caja del Cuarto Trimestre 2026 */}
      <div className="glass-card p-5 space-y-3 border border-[#ffcc29]/30">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#ffcc29]">
              {res.analisisCuartoTrimestre2026.titulo} (Sección 10 — Requerimiento CSU)
            </h3>
            <p className="text-[11px] text-amber-200/90 leading-relaxed mt-1">
              {res.analisisCuartoTrimestre2026.advertenciaCorte29Oct}
            </p>
          </div>
          <span className="px-2 py-0.5 rounded bg-[#ffcc29]/15 text-[#ffcc29] text-[10px] font-mono font-bold">
            ESCENARIO: {res.escActivo.nombre.toUpperCase()}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-zinc-950 text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Concepto</th>
                <th className="py-2 px-2 text-right">Octubre ejecutado</th>
                <th className="py-2 px-2 text-right">Noviembre ejecutado</th>
                <th className="py-2 px-2 text-right">Diciembre registrado</th>
                <th className="py-2 px-2 text-right">Diciembre pendiente proy.</th>
                <th className="py-2 px-2 text-right">Diciembre total proy.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {res.analisisCuartoTrimestre2026.filas.map((row, idx) => (
                <tr
                  key={idx}
                  className={
                    row.esExistencia
                      ? 'bg-sky-500/10 font-bold'
                      : row.esSubtotal
                        ? 'bg-white/[0.04] font-bold'
                        : 'hover:bg-white/[0.02]'
                  }
                >
                  <td className="py-2 px-2 font-sans text-white">
                    <div>{row.concepto}</div>
                    <div className="text-[10px] text-zinc-500 font-normal">{row.nota}</div>
                  </td>
                  <td className="py-2 px-2 text-right text-sky-300">
                    {row.octEjec === null ? 'Pendiente 30-sep' : fmtCOPM(row.octEjec)}
                  </td>
                  <td className="py-2 px-2 text-right text-sky-200">
                    {row.novEjec === null ? '—' : fmtCOPM(row.novEjec)}
                  </td>
                  <td className="py-2 px-2 text-right text-zinc-200">
                    {row.dicReg === null ? '—' : fmtCOPM(row.dicReg)}
                  </td>
                  <td className="py-2 px-2 text-right text-amber-300">
                    {row.dicPendProy === null ? '—' : fmtCOPM(row.dicPendProy)}
                  </td>
                  <td className="py-2 px-2 text-right text-[#ffcc29] font-bold">
                    {row.dicTotProy === null ? '—' : fmtCOPM(row.dicTotProy)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          <Chart10FlujoCuartoTrimestre res={res} />
          <Chart03EvolucionCaja res={res} />
        </div>
      </div>

      {/* Serie Mensual Completa Ene–Dic 2026 */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h3 className="text-sm font-bold text-white">
          Serie Mensual Reconstruida Enero–Diciembre 2026 (Ingresos Flujo.csv y Gastos Flujo.csv)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Mes</th>
                <th className="py-2 px-2 text-right">Ingresos</th>
                <th className="py-2 px-2 text-right">Gastos Totales</th>
                <th className="py-2 px-2 text-right">Personal 2.1.1</th>
                <th className="py-2 px-2 text-right">Diferencial Mes</th>
                <th className="py-2 px-2 text-right">Ingresos Acum.</th>
                <th className="py-2 px-2 text-right">% Ejec. Ing</th>
                <th className="py-2 px-2 text-right">% Ejec. Gas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {res.serieMensual12m.map((m) => (
                <tr key={m.mes} className={m.esParcial ? 'bg-amber-500/10' : 'hover:bg-white/[0.03]'}>
                  <td className="py-1.5 px-2 font-sans font-bold text-white">
                    {m.mesLabel} {m.esParcial ? <span className="text-[9px] text-amber-300 font-mono">[PARCIAL]</span> : ''}
                  </td>
                  <td className="py-1.5 px-2 text-right text-emerald-300">{fmtCOPM(m.ingresos)}</td>
                  <td className="py-1.5 px-2 text-right text-rose-300">{fmtCOPM(m.gastos)}</td>
                  <td className="py-1.5 px-2 text-right text-[#ffcc29]">{fmtCOPM(m.personal211)}</td>
                  <td className={`py-1.5 px-2 text-right font-bold ${m.diferencialMensual >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {fmtCOPM(m.diferencialMensual)}
                  </td>
                  <td className="py-1.5 px-2 text-right text-sky-300">{fmtCOPM(m.ingresosAcum)}</td>
                  <td className="py-1.5 px-2 text-right text-zinc-200">{m.ejecIngAcumPct.toFixed(1)}%</td>
                  <td className="py-1.5 px-2 text-right text-zinc-400">{m.ejecGasAcumPct.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 25 Indicadores Financieros (Sección 17) */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">
              Tablero de 25 Indicadores Financieros Institucionales (Sección 17)
            </h3>
            <p className="text-xs text-zinc-400">
              Cada indicador incluye fórmula, fecha de corte, fuente, estado de validación, explicación y limitaciones.
            </p>
          </div>
          <input
            type="text"
            value={searchInd}
            onChange={(e) => setSearchInd(e.target.value)}
            placeholder="Filtrar indicador o estado..."
            className="bg-black/50 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white w-60"
          />
        </div>
        <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-zinc-950 text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">#</th>
                <th className="py-2 px-2">Indicador</th>
                <th className="py-2 px-2 text-right">Valor</th>
                <th className="py-2 px-2">Estado</th>
                <th className="py-2 px-2">Fórmula y Fuente</th>
                <th className="py-2 px-2">Limitación / Nota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredInd.map((ind) => (
                <tr key={ind.id} className="hover:bg-white/[0.03]">
                  <td className="py-2 px-2 font-mono text-zinc-500">{ind.id}</td>
                  <td className="py-2 px-2 font-semibold text-white">{ind.nombre}</td>
                  <td className="py-2 px-2 text-right font-mono font-bold text-[#ffcc29]">
                    {ind.valor === null
                      ? 'Pendiente / No det.'
                      : typeof ind.valor === 'string'
                        ? ind.valor
                        : ind.unidad === '%'
                          ? `${ind.valor.toFixed(2)}%`
                          : fmtCOP(ind.valor, 0)}
                  </td>
                  <td className="py-2 px-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        ind.estado.includes('Validado') && !ind.estado.includes('observ')
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : ind.estado.includes('Pendiente') || ind.estado.includes('No det') || ind.estado.includes('Bloqueo')
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {ind.estado}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-[11px] text-zinc-300">
                    <div className="font-mono text-[10px] text-zinc-400">{ind.formula}</div>
                    <div className="text-[10px] text-zinc-500">{ind.fuente}</div>
                  </td>
                  <td className="py-2 px-2 text-[11px] text-zinc-400 max-w-xs">{ind.limitacion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart07FlujoMensual res={res} />
        <Chart12EvolucionTesoreria res={res} />
      </div>
    </div>
  );
}

/* ===========================
 * TAB 2: ACTUALIZACIÓN DE CSV Y BRECHA $480 M
 * =========================== */
export function ActualizacionCsvPanel({
  res,
  params,
  onChangeParams,
  onUploadCSV,
  uploadStatus,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  onChangeParams: (p: YearEndClosureParams) => void;
  onUploadCSV: (file: File, tipo: 'I' | 'G') => void;
  uploadStatus: string | null;
}) {
  const compI = res.diagnostics?.comparativoFuentes?.ingresos;
  const compG = res.diagnostics?.comparativoFuentes?.gastos;
  const diagI = res.diagnostics?.ingresos;
  const diagG = res.diagnostics?.gastos;

  return (
    <div className="space-y-5">
      {/* Cutoff metadata + Upload */}
      <div className="glass-card p-5 space-y-4 border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">
              Actualización de Fuentes CSV y Trazabilidad de Cortes (Secciones 3 y 4)
            </h3>
            <p className="text-xs text-zinc-400">
              Fuentes activas: <code className="text-[#ffcc29]">Ingresos consolidados(1).csv</code> y{' '}
              <code className="text-[#ffcc29]">Gastos Mensuales(1).csv</code> (UTF-8 BOM, separador ';', vigencia 2026 como metadato, UNISALUD excluido y documentado). Versiones anteriores archivadas en <code>historico/</code>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer">
              <Upload size={13} /> Cargar Ingresos CSV
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadCSV(e.target.files[0], 'I')}
              />
            </label>
            <label className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer">
              <Upload size={13} /> Cargar Gastos CSV
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onUploadCSV(e.target.files[0], 'G')}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <div>
            <label className="text-[11px] font-mono text-zinc-400 block mb-1">
              Fecha efectiva de corte documental (obligatoria — nunca inferida de la fecha de carga)
            </label>
            <input
              type="text"
              value={params.fechaCorteEfectiva}
              onChange={(e) => onChangeParams({ ...params, fechaCorteEfectiva: e.target.value })}
              className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
            />
          </div>
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-zinc-300">
            <div className="font-mono text-[10px] text-[#ffcc29] uppercase font-bold">Exclusión Documentada de UNISALUD</div>
            <p className="mt-1 text-[11px]">
              Ingresos: <strong>{diagI?.unisalud_rows_excluded ?? 1} fila excluida</strong> (Línea 117, <code>03 - UNISALUD</code>, R31 Posgrado-Matrículas, valores $0,00). Gastos:{' '}
              <strong>{diagG?.unisalud_rows_excluded ?? 0} filas UNISALUD</strong>.
            </p>
          </div>
        </div>
        {uploadStatus && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 font-mono">
            {uploadStatus}
          </div>
        )}
      </div>

      {/* Explicación Forense Brecha $480 Millones */}
      <div className="glass-card p-5 border border-[#ffcc29]/30 bg-[#ffcc29]/5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#ffcc29]">
          <Info size={16} /> Diagnóstico Forense de la Diferencia Exacta de $480.000.000,00 (Aforo vs Apropiación)
        </div>
        <p className="text-xs text-zinc-200 leading-relaxed">
          {res.diagnostics?.explicacionBrecha480M?.conclusion_tecnica ||
            `La diferencia exacta de ${fmtCOP(res.resumen.brechaApropAforo)} entre apropiación de gastos (${fmtCOP(res.resumen.apropTotal)}) y aforo de ingresos (${fmtCOP(res.resumen.aforoTotal)}) NO es un déficit presupuestal: ${res.resumen.recursosEquilibrados}/${res.resumen.totalRecursos} recursos están equilibrados al centavo y el 100% corresponde a PRESUPUESTO - SGR (Recurso 15, línea 262, código 2.3.3.04.05.002).`}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-1.5 px-2">Línea CSV</th>
                <th className="py-1.5 px-2">Unidad</th>
                <th className="py-1.5 px-2">Código</th>
                <th className="py-1.5 px-2">Recurso</th>
                <th className="py-1.5 px-2">Concepto</th>
                <th className="py-1.5 px-2 text-right">Apropiación</th>
                <th className="py-1.5 px-2 text-right">Oct</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {res.sgrRows.map((r, i) => (
                <tr key={i}>
                  <td className="py-1.5 px-2 font-mono text-zinc-400">{r.linea}</td>
                  <td className="py-1.5 px-2 font-semibold text-[#ffcc29]">{r.unidad}</td>
                  <td className="py-1.5 px-2 font-mono">{r.codigo}</td>
                  <td className="py-1.5 px-2 font-mono">{r.recurso}</td>
                  <td className="py-1.5 px-2">{r.concepto}</td>
                  <td className="py-1.5 px-2 text-right font-mono font-bold text-white">{fmtCOP(r.aprop, 2)}</td>
                  <td className="py-1.5 px-2 text-right font-mono">{fmtCOP(r.oct, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Controles Sección 4 + Comparativo vs Versión Anterior */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-4 border border-white/10 space-y-2">
          <h4 className="text-xs font-bold text-white">Controles de Importación Exactos (Sección 4)</h4>
          <table className="w-full text-xs border-collapse">
            <thead className="text-[10px] font-mono text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-1.5 text-left">Control</th>
                <th className="py-1.5 text-right">Recalculado Exacto (CSV)</th>
                <th className="py-1.5 text-right">Millones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {[
                ['Aforo total ingresos (ex-UNISALUD)', res.resumen.aforoTotal],
                ['Apropiación total gastos', res.resumen.apropTotal],
                ['Ingresos octubre', res.resumen.ingOct],
                ['Ingresos noviembre', res.resumen.ingNov],
                ['Ingresos diciembre reportados', res.resumen.ingDic],
                ['Gastos septiembre', res.resumen.gasSep],
                ['Gastos octubre', res.resumen.gasOct],
                ['Gastos noviembre', res.resumen.gasNov],
                ['Gastos diciembre reportados', res.resumen.gasDic],
                ['Apropiación gastos personal (2.1.1)', res.resumen.persAprop],
                ['Personal septiembre / octubre / noviembre', res.resumen.persNov],
                ['Personal diciembre reportados', res.resumen.persDicEjec],
                ['Personal diciembre proyectado (VAFI)', res.resumen.persDicTotalProy],
              ].map(([lbl, val], idx) => (
                <tr key={idx}>
                  <td className="py-1.5 text-zinc-300 font-sans">{lbl as string}</td>
                  <td className="py-1.5 text-right text-white">{fmtCOP(val as number, 2)}</td>
                  <td className="py-1.5 text-right text-[#ffcc29]">{fmtCOPM(val as number)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="glass-card p-4 border border-white/10 space-y-3">
          <h4 className="text-xs font-bold text-white">Diagnóstico Comparativo: CSV Histórico vs CSV Actualizado (1)</h4>
          {[compI, compG].filter(Boolean).map((c: any, idx: number) => (
            <div key={idx} className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-white">{c.tipo_movimiento}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-mono">
                  {c.integridad_historica_preservada ? 'Continuidad Exacta ($0,00 diff Oct/Nov)' : 'Con variaciones'}
                </span>
              </div>
              <div className="text-[11px] text-zinc-400 font-mono">
                Anterior: {c.archivo_anterior} ({c.encoding_anterior}, {c.filas_validas_anterior} filas) → Actual:{' '}
                {c.archivo_actualizado} ({c.encoding_actualizado}, {c.filas_validas_actualizado} filas)
              </div>
              <div className="text-[11px] text-zinc-300">
                Columna agregada: <strong className="text-[#ffcc29]">{c.columna_presupuestal_agregada}</strong> (
                {fmtCOPM(c.suma_presupuestal_actualizada)}) • Meses nuevos:{' '}
                <strong>{(c.meses_nuevos_incorporados || []).join(', ')}</strong>
              </div>
            </div>
          ))}
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200">
            <strong>Observación de calidad:</strong> Se conservan {res.resumen.negApropCount} filas con apropiación negativa (en R32 y R35) y los registros mensuales negativos como ajustes/reversiones sin eliminación automática.
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===========================
 * TAB 3: AFOROS Y RECAUDOS (TABLA 1 + CHART 1)
 * =========================== */
export function AforosRecaudosPanel({
  res,
  params,
  onChangeParams,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  onChangeParams: (p: YearEndClosureParams) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="glass-card p-4 border border-sky-500/30 bg-sky-950/15 text-xs text-sky-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <strong>Regla de Recursos del Balance (1.2.10.*):</strong> El aforo reportado incluye{' '}
          <strong className="text-[#ffcc29]">{fmtCOP(res.resumen.balanceAforoTotal, 2)}</strong> de recursos del balance ($0 en Oct–Dic), que NO se contabilizan nuevamente como caja nueva cuando ya integran el saldo inicial de bancos.
        </div>
        <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-[10px]">
          Aforo = referencia presupuestal (no garantía de 100%)
        </span>
      </div>

      <Chart01AforoVsRecaudo res={res} />

      <div className="glass-card p-5 space-y-3 border border-white/10">
        <div>
          <h3 className="text-sm font-bold text-white">
            Tabla 1. Proyección Consolidada de Ingresos y Ejecución por Recurso (con entrada opcional Ene–Sep)
          </h3>
          <p className="text-xs text-zinc-400">
            El CSV reporta únicamente 4T (Oct–Dic). Si dispone del reporte acumulado Ene–Sep por recurso, ingréselo en la columna editable para calcular el % de ejecución anual real y actualizar automáticamente los reaforos.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Recurso</th>
                <th className="py-2 px-2 text-right">Aforo Reportado</th>
                <th className="py-2 px-2 text-right">Rec. Balance</th>
                <th className="py-2 px-2 text-right">Oct + Nov</th>
                <th className="py-2 px-2 text-right">Dic Ejec.</th>
                <th className="py-2 px-2 text-right">Ene–Sep (Editable)</th>
                <th className="py-2 px-2 text-right">Total Eval.</th>
                <th className="py-2 px-2 text-right">% vs Aforo</th>
                <th className="py-2 px-2 text-right">Exceso Ef.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {res.porRecurso.map((r) => (
                <tr key={r.recurso} className="hover:bg-white/[0.03]">
                  <td className="py-2 px-2 font-sans">
                    <span className="font-mono font-bold text-[#ffcc29]">R{r.recurso}</span>{' '}
                    <span className="text-zinc-300">{r.denominacion}</span>
                  </td>
                  <td className="py-2 px-2 text-right text-white">{fmtCOPM(r.aforoReportado)}</td>
                  <td className="py-2 px-2 text-right text-zinc-400">{r.recursosBalanceAforo > 0 ? fmtCOPM(r.recursosBalanceAforo) : '—'}</td>
                  <td className="py-2 px-2 text-right text-sky-300">{fmtCOPM(r.ingOct + r.ingNov)}</td>
                  <td className="py-2 px-2 text-right text-sky-200">{fmtCOPM(r.ingDic)}</td>
                  <td className="py-2 px-2 text-right">
                    <input
                      type="number"
                      step={10000000}
                      value={params.recaudoEneSepPorRecurso[r.recurso] || ''}
                      placeholder="Pendiente"
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        onChangeParams({
                          ...params,
                          recaudoEneSepPorRecurso: {
                            ...params.recaudoEneSepPorRecurso,
                            [r.recurso]: val,
                          },
                        });
                      }}
                      className="w-28 bg-black/50 border border-white/15 rounded px-1.5 py-0.5 text-right text-[11px] text-white"
                    />
                  </td>
                  <td className="py-2 px-2 text-right font-bold text-white">{fmtCOPM(r.recaudoAcumuladoEval)}</td>
                  <td className={`py-2 px-2 text-right font-bold ${(r.ejecucionPct || 0) > 100 ? 'text-emerald-400' : 'text-zinc-300'}`}>
                    {fmtPct(r.ejecucionPct)}
                  </td>
                  <td className="py-2 px-2 text-right font-bold text-emerald-400">
                    {r.excesoEfectivo > 0 ? fmtCOPM(r.excesoEfectivo) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ===========================
 * TAB 4: APROPIACIONES Y GASTOS (TABLA 3 + CHARTS 2 & 6)
 * =========================== */
export function ApropiacionesGastosPanel({
  res,
  params,
  onChangeParams,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  onChangeParams: (p: YearEndClosureParams) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h3 className="text-sm font-bold text-white">
          Proyección de Demás Gastos de Diciembre por Jerarquía de 5 Niveles (Sección 11)
        </h3>
        <p className="text-xs text-zinc-400">
          No se proyecta ejecución automática del 100% de apropiaciones ni promedios históricos. Ingrese obligaciones exigibles / cuentas por pagar confirmadas (Nivel 1–3) para cada clasificación no laboral:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <MoneyInput
            label="2.1.2 Funcionamiento pendiente dic"
            value={params.gastosFunc212PendientesDic}
            onChange={(v) => onChangeParams({ ...params, gastosFunc212PendientesDic: v })}
            hint="Contratos/servicios"
          />
          <MoneyInput
            label="2.1.3 Transferencias pendientes dic"
            value={params.transferencias213PendientesDic}
            onChange={(v) => onChangeParams({ ...params, transferencias213PendientesDic: v })}
          />
          <MoneyInput
            label="2.1.8 Tasas/impuestos pendientes dic"
            value={params.tasas218PendientesDic}
            onChange={(v) => onChangeParams({ ...params, tasas218PendientesDic: v })}
          />
          <MoneyInput
            label="2.3 Inversión pendiente dic (pago efectivo)"
            value={params.inversion23PendientesDic}
            onChange={(v) => onChangeParams({ ...params, inversion23PendientesDic: v })}
            hint="Excl. rezago"
          />
        </div>
      </div>

      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h3 className="text-sm font-bold text-white">
          Tabla 3. Proyección de Gastos de Diciembre por Clasificación Presupuestal
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Clasificación</th>
                <th className="py-2 px-2 text-right">Apropiación</th>
                <th className="py-2 px-2 text-right">Ene–Dic [EJEC]</th>
                <th className="py-2 px-2 text-right">Saldo Aprop.</th>
                <th className="py-2 px-2 text-right">Dic [EJEC]</th>
                <th className="py-2 px-2 text-right">Dic [PEND]</th>
                <th className="py-2 px-2 text-right">Dic Total [PROY]</th>
                <th className="py-2 px-2">Diagnóstico Presupuestal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {res.tabla3GastosDic.map((r) => (
                <tr key={r.codigo} className={r.codigo === '2.1.1' ? 'bg-[#ffcc29]/10' : 'hover:bg-white/[0.03]'}>
                  <td className="py-2 px-2 font-sans font-semibold text-white">{r.clasificacion}</td>
                  <td className="py-2 px-2 text-right">{fmtCOPM(r.apropiacionVigente)}</td>
                  <td className="py-2 px-2 text-right text-sky-300">
                    {fmtCOPM(r.ejecucionAcumAnual)} ({(r.ejecucionAnualPct || 0).toFixed(1)}%)
                  </td>
                  <td className="py-2 px-2 text-right text-purple-300">{fmtCOPM(r.saldoApropDisponible)}</td>
                  <td className="py-2 px-2 text-right text-sky-200">{fmtCOPM(r.dicEjecutado)}</td>
                  <td className="py-2 px-2 text-right text-amber-300">{fmtCOPM(r.dicPendiente)}</td>
                  <td className="py-2 px-2 text-right font-bold text-[#ffcc29]">{fmtCOPM(r.dicTotalProyectado)}</td>
                  <td className={`py-2 px-2 font-sans text-[11px] ${r.brechaAprop > 0 ? 'text-rose-300 font-bold' : 'text-zinc-400'}`}>
                    {r.ajusteRequerido}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart02ApropVsEjecClasificacion res={res} />
        <Chart06DicVsMesesAnteriores res={res} />
      </div>
    </div>
  );
}

/* ===========================
 * TAB 5: REAFOROS (TABLA 2 + CHARTS 3 & 4)
 * =========================== */
export function ReaforosPanel({ res }: { res: YearEndSufficiencyResult }) {
  const [hideR33, setHideR33] = useState(true);
  const [onlyZeroAforo, setOnlyZeroAforo] = useState(false);
  const rubrosShown = res.rubrosReaforo.filter(
    (r) => (!hideR33 || !r.esR33Consolidado) && (!onlyZeroAforo || r.esAforoCero)
  );
  const recsConExceso = res.porRecurso.filter((r) => r.excesoEfectivo > 0);

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 border border-emerald-500/30 bg-emerald-950/15 space-y-2">
        <h3 className="text-sm font-bold text-emerald-300">
          Identificación y Simulación de Reaforos Presupuestales — Serie Anual Ene–Dic 2026 (Sección 6)
        </h3>
        <p className="text-xs text-zinc-200 leading-relaxed">
          Con la serie completa Ene–Dic se verifican <strong>{recsConExceso.length} recursos</strong> cuyo recaudo acumulado supera el aforo vigente por <strong>{fmtCOPM(res.resumen.totalExcesoEfectivoRecurso)}</strong> ({fmtCOPM(res.resumen.totalExcesoCompatibleRecurso)} en fuentes compatibles: R32, R14, R10.0 y R18), además de <strong>{res.resumen.aforoCeroCount} rubros con aforo $0</strong> que recaudaron <strong>{fmtCOPM(res.resumen.totalAforoCeroRecaudo)}</strong>. Un reaforo armoniza el presupuesto con la ejecución real pero <strong>no genera efectivo nuevo en bancos</strong>; requiere aprobación formal del Proyecto de Acuerdo ante el H. CSU.
        </p>
      </div>

      {/* Tabla 2: 10 Columnas Obligatorias Sección 6 */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h4 className="text-sm font-bold text-white">
          Tabla de Reaforos por Fuente de Financiación ({recsConExceso.length} recursos con exceso materializado Ene–Dic)
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Código / Concepto de Recurso</th>
                <th className="py-2 px-2 text-right">Aforo Vigente</th>
                <th className="py-2 px-2 text-right">Recaudo Acum.</th>
                <th className="py-2 px-2 text-right">% Ejec.</th>
                <th className="py-2 px-2 text-right">Exceso Materializ.</th>
                <th className="py-2 px-2 text-right">Rec. Adic. Proy.</th>
                <th className="py-2 px-2 text-right">Reaforo Potencial</th>
                <th className="py-2 px-2 text-right">Aforo Ajust. Sim.</th>
                <th className="py-2 px-2">Estado Trámite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {recsConExceso.map((r) => (
                <tr key={r.recurso}>
                  <td className="py-2 px-2 font-sans font-semibold text-white">
                    <span className="font-mono text-[#ffcc29]">R{r.recurso}</span> — {r.denominacion}
                  </td>
                  <td className="py-2 px-2 text-right">{fmtCOPM(r.aforoReportado)}</td>
                  <td className="py-2 px-2 text-right text-sky-300">{fmtCOPM(r.recaudoAcumAnual)}</td>
                  <td className="py-2 px-2 text-right text-emerald-300">{r.ejecucionPct ? `${r.ejecucionPct.toFixed(1)}%` : 'Aforo $0'}</td>
                  <td className="py-2 px-2 text-right font-bold text-emerald-400">{fmtCOPM(r.excesoEfectivo)}</td>
                  <td className="py-2 px-2 text-right text-zinc-400">{fmtCOPM(r.recaudoAdicProy)}</td>
                  <td className="py-2 px-2 text-right font-bold text-[#ffcc29]">{fmtCOPM(r.reaforoPotencial)}</td>
                  <td className="py-2 px-2 text-right text-white">{fmtCOPM(r.aforoAjustadoSimulado)}</td>
                  <td className="py-2 px-2 font-sans text-[10px] text-amber-300">{r.estadoTramite}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tabla 2B: Detalle por Rubro y Unidad (incluyendo filtro Aforo $0) */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-white">
              Detalle Granular por Rubro y Unidad con Exceso Acumulado Ene–Dic ({rubrosShown.length} rubros)
            </h4>
            <p className="text-xs text-zinc-400">
              Identifica rubros con aforo igual a $0 que presentan recaudos positivos ({res.resumen.aforoCeroCount} rubros · {fmtCOPM(res.resumen.totalAforoCeroRecaudo)}) y separa convenios R33 cuyo aforo está consolidado por unidad.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyZeroAforo}
                onChange={(e) => setOnlyZeroAforo(e.target.checked)}
                className="accent-[#ffcc29]"
              />
              Solo rubros con aforo $0 y recaudo positivo
            </label>
            <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={hideR33}
                onChange={(e) => setHideR33(e.target.checked)}
                className="accent-[#ffcc29]"
              />
              Ocultar R33 consolidado por unidad
            </label>
          </div>
        </div>
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-zinc-950 text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Línea</th>
                <th className="py-2 px-2">Rec.</th>
                <th className="py-2 px-2">Unidad / Rubro</th>
                <th className="py-2 px-2 text-right">Aforo</th>
                <th className="py-2 px-2 text-right">Recaudo Ene–Dic</th>
                <th className="py-2 px-2 text-right">Exceso Materializ.</th>
                <th className="py-2 px-2">Observación Auditoría</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-[11px]">
              {rubrosShown.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.03]">
                  <td className="py-1.5 px-2 font-mono text-zinc-500">L{r.linea}</td>
                  <td className="py-1.5 px-2 font-mono font-bold text-[#ffcc29]">R{r.recurso}</td>
                  <td className="py-1.5 px-2">
                    <div className="text-white font-semibold">{r.concepto}</div>
                    <div className="text-[10px] text-zinc-500 font-mono">
                      {r.unidad} • {r.codigo} {r.esAforoCero ? '• [AFORO $0]' : ''}
                    </div>
                  </td>
                  <td className="py-1.5 px-2 text-right font-mono">{fmtCOPM(r.aforo)}</td>
                  <td className="py-1.5 px-2 text-right font-mono text-sky-300">{fmtCOPM(r.recaudoAcum)}</td>
                  <td className="py-1.5 px-2 text-right font-mono font-bold text-emerald-400">{fmtCOPM(r.excesoMaterializado)}</td>
                  <td className="py-1.5 px-2 text-[10px] text-zinc-400">{r.nota}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart01AforoVsRecaudo res={res} />
        <Chart04EjecucionVsProyeccion res={res} />
      </div>
    </div>
  );
}

/* ===========================
 * TAB 6: MOVIMIENTOS PRESUPUESTALES Y SIMULADOR CSU (TABLA 5)
 * =========================== */
export function MovimientosCsuPanel({
  res,
  params,
  onChangeParams,
  mods,
  onChangeMods,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  onChangeParams: (p: YearEndClosureParams) => void;
  mods: ModificacionPresupuestalRow[];
  onChangeMods: (m: ModificacionPresupuestalRow[]) => void;
}) {
  const [newMod, setNewMod] = useState<Omit<ModificacionPresupuestalRow, 'id'>>({
    unidad: '01 - ADMINISTRATIVA Y FINANCIERA',
    recurso: '10.0',
    rubroOrigen: '',
    rubroDestino: '',
    tipo: 'TRASLADO',
    valor: 0,
    contrapartidaCredito: 0,
    justificacion: '',
    fuenteRespaldo: 'Soporte técnico VAFI / Presupuesto',
    estado: '3. Propuesto',
  });

  const addMod = () => {
    if (!newMod.valor || !newMod.rubroOrigen.trim()) return;
    const item: ModificacionPresupuestalRow = {
      ...newMod,
      id: `MOD-${String(mods.length + 1).padStart(2, '0')}`,
      contrapartidaCredito: newMod.tipo === 'TRASLADO' ? (newMod.contrapartidaCredito || newMod.valor) : undefined,
    };
    onChangeMods([...mods, item]);
    setNewMod({ ...newMod, rubroOrigen: '', rubroDestino: '', valor: 0, contrapartidaCredito: 0, justificacion: '' });
  };

  return (
    <div className="space-y-5">
      {/* Proyecto de Acuerdo CSU */}
      <div className="glass-card p-5 border border-[#ffcc29]/30 bg-[#ffcc29]/5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-3xl">
            <h3 className="text-sm font-bold text-[#ffcc29]">
              Contexto Institucional: Proyecto de Acuerdo ante el Honorable Consejo Superior Universitario (Sección 8)
            </h3>
            <p className="text-xs text-zinc-200 leading-relaxed">
              Facultades extraordinarias al Rector durante diciembre de 2026 para efectuar traslados, adiciones y reducciones presupuestales requeridos para el cierre de la vigencia. <strong>Principio financiero obligatorio:</strong> un traslado armoniza apropiaciones pero NO genera efectivo nuevo en bancos; toda adición exige fuente real verificada.
            </p>
          </div>
          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={params.acuerdoCsuAprobado}
              onChange={(e) => onChangeParams({ ...params, acuerdoCsuAprobado: e.target.checked })}
              className="accent-[#ffcc29]"
            />
            Acto administrativo CSU verificado y aprobado
          </label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="text-[10px] font-mono text-zinc-400 block mb-1">Identificación del Acto Administrativo CSU</label>
            <input
              type="text"
              value={params.actoAdministrativoCsu}
              onChange={(e) => onChangeParams({ ...params, actoAdministrativoCsu: e.target.value })}
              className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/10">
            <div className="text-[10px] font-mono text-zinc-400">Presupuesto Vigente Oficial (solo aprobados)</div>
            <div className="text-sm font-mono font-bold text-white mt-0.5">
              Aforo: {fmtCOPM(res.resumen.aforoVigenteOficial)} | Aprop: {fmtCOPM(res.resumen.apropVigenteOficial)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-[#ffcc29]/30">
            <div className="text-[10px] font-mono text-[#ffcc29]">Presupuesto Ajustado Proyectado (simulador)</div>
            <div className="text-sm font-mono font-bold text-[#ffcc29] mt-0.5">
              Aforo: {fmtCOPM(res.resumen.aforoAjustadoProy)} | Aprop: {fmtCOPM(res.resumen.apropAjustadaProy)}
            </div>
          </div>
        </div>
      </div>

      {/* Formulario Nuevo Movimiento */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h4 className="text-xs font-bold text-white uppercase font-mono">
          Agregar Movimiento al Simulador (Sin alterar el presupuesto oficial vigente)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <select
            value={newMod.tipo}
            onChange={(e) => setNewMod({ ...newMod, tipo: e.target.value as TipoMovimientoPresupuestal })}
            className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
          >
            <option value="REAFORO">Reaforo de ingresos</option>
            <option value="ADICION_INGRESO">Adición de ingresos</option>
            <option value="ADICION_GASTO">Adición de gastos</option>
            <option value="REDUCCION">Reducción presupuestal</option>
            <option value="TRASLADO">Traslado (Crédito = Contracrédito)</option>
          </select>
          <input
            type="text"
            placeholder="Recurso (ej. 10.0, 18, 20, 31)"
            value={newMod.recurso}
            onChange={(e) => setNewMod({ ...newMod, recurso: e.target.value })}
            className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-white font-mono"
          />
          <input
            type="text"
            placeholder="Rubro de origen / contracrédito"
            value={newMod.rubroOrigen}
            onChange={(e) => setNewMod({ ...newMod, rubroOrigen: e.target.value })}
            className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
          />
          <input
            type="text"
            placeholder="Rubro de destino / crédito"
            value={newMod.rubroDestino}
            onChange={(e) => setNewMod({ ...newMod, rubroDestino: e.target.value })}
            className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
          />
          <input
            type="number"
            placeholder="Valor COP"
            value={newMod.valor || ''}
            onChange={(e) => {
              const v = Number(e.target.value) || 0;
              setNewMod({ ...newMod, valor: v, contrapartidaCredito: newMod.tipo === 'TRASLADO' ? v : 0 });
            }}
            className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-white font-mono"
          />
          <select
            value={newMod.estado}
            onChange={(e) => setNewMod({ ...newMod, estado: e.target.value as EstadoModificacionPresupuestal })}
            className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
          >
            {ESTADOS_MODIFICACION.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Justificación financiera y respaldo"
            value={newMod.justificacion}
            onChange={(e) => setNewMod({ ...newMod, justificacion: e.target.value })}
            className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
          />
          <button
            onClick={addMod}
            className="px-3 py-1.5 rounded-lg bg-[#ffcc29] hover:bg-amber-400 text-black font-bold font-mono flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} /> Agregar Movimiento
          </button>
        </div>
      </div>

      {/* Tabla 5: Modificaciones presupuestales de cierre */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <div className="flex justify-between items-center">
          <h4 className="text-sm font-bold text-white">
            Tabla 5. Registro de Modificaciones Presupuestales de Cierre ({mods.length})
          </h4>
          <span className="text-[11px] font-mono text-emerald-400">
            {res.resumen.trasladosDesequilibrados === 0
              ? 'Equilibrio Créditos = Contracréditos: VALIDADO'
              : `ALERTA: ${res.resumen.trasladosDesequilibrados} traslado(s) desequilibrado(s)`}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">ID</th>
                <th className="py-2 px-2">Rec.</th>
                <th className="py-2 px-2">Tipo</th>
                <th className="py-2 px-2">Origen → Destino</th>
                <th className="py-2 px-2 text-right">Valor</th>
                <th className="py-2 px-2">Estado de Autorización</th>
                <th className="py-2 px-2">Justificación</th>
                <th className="py-2 px-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-[11px]">
              {mods.map((m, idx) => (
                <tr key={m.id}>
                  <td className="py-2 px-2 font-mono text-zinc-400">{m.id}</td>
                  <td className="py-2 px-2 font-mono font-bold text-[#ffcc29]">R{m.recurso}</td>
                  <td className="py-2 px-2 font-mono">{m.tipo}</td>
                  <td className="py-2 px-2">
                    <div className="text-white">{m.rubroOrigen}</div>
                    <div className="text-[10px] text-zinc-500">→ {m.rubroDestino}</div>
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-bold text-emerald-300">{fmtCOP(m.valor, 2)}</td>
                  <td className="py-2 px-2">
                    <select
                      value={m.estado}
                      onChange={(e) => {
                        const copy = [...mods];
                        copy[idx] = { ...m, estado: e.target.value as EstadoModificacionPresupuestal };
                        onChangeMods(copy);
                      }}
                      className="bg-black/60 border border-white/15 rounded px-1.5 py-1 text-[10px] text-white"
                    >
                      {ESTADOS_MODIFICACION.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-2 text-zinc-400 max-w-xs">{m.justificacion}</td>
                  <td className="py-2 px-2">
                    <button
                      onClick={() => onChangeMods(mods.filter((x) => x.id !== m.id))}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ===========================
 * TAB 7: NÓMINA DICIEMBRE ($76.000 M — TABLA 4 + CHARTS 5 & 9)
 * =========================== */
export function NominaDiciembrePanel({
  res,
  params,
  onChangeParams,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  onChangeParams: (p: YearEndClosureParams) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="glass-card p-5 border border-[#ffcc29]/35 bg-[#ffcc29]/5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <h3 className="text-sm font-bold text-[#ffcc29]">
              Variable Crítica de Cierre: Gastos de Personal de Diciembre 2026 ($76.000.000.000 COP)
            </h3>
            <p className="text-xs text-zinc-200 leading-relaxed">
              Parámetro institucional prioritario suministrado por la VAFI. Se mantiene constante en los tres escenarios (Conservador, Base y Favorable) y NO se sustituye por promedios históricos ni extrapolaciones estadísticas. Al restar los <strong>{fmtCOP(res.resumen.persDicEjec, 2)}</strong> ya registrados en diciembre (salud $11,60 M y ARL $58,37 M en R10.0), el saldo pendiente proyectado asciende a <strong>{fmtCOP(res.resumen.persDicPend, 2)}</strong>, evitando doble contabilización.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
            0% en Restringidos (R12, R15, R16.*, R34, R40)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-white/10">
          <MoneyInput
            label="Parámetro total gastos de personal diciembre (COP)"
            value={params.gastosPersonalDicTotal}
            onChange={(v) => onChangeParams({ ...params, gastosPersonalDicTotal: v })}
            hint="Default VAFI: $76.000 M"
          />
          <div className="space-y-1 md:col-span-2">
            <label className="text-[11px] font-mono text-zinc-300 block">
              Modo de interpretación del parámetro de nómina (control anti-doble conteo)
            </label>
            <select
              value={params.modoGastosPersonal}
              onChange={(e) => onChangeParams({ ...params, modoGastosPersonal: e.target.value as ModoPersonalDic })}
              className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
            >
              {(Object.keys(MODO_PERSONAL_LABELS) as ModoPersonalDic[]).map((k) => (
                <option key={k} value={k}>
                  {MODO_PERSONAL_LABELS[k]}
                </option>
              ))}
            </select>
            <p className="text-[10px] font-mono text-zinc-400">
              Partida agregada mientras no exista liquidación oficial desagregada: &laquo;Gastos de personal proyectados de diciembre pendientes de distribución&raquo; = {fmtCOP(res.resumen.persDicPend, 2)}.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards — Con Ejecución Anual 2.1.1, Brecha Presupuestal $2.077 M y Doble Cobertura (Sec. 12) */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          ['Apropiación Anual 2.1.1', fmtCOPM(res.resumen.persAprop), `Ejec: ${(res.resumen.persEjecAnualPct || 0).toFixed(1)}% (${fmtCOPM(res.resumen.persAcumAnual)})`],
          ['Saldo Aprop. 2.1.1', fmtCOPM(res.resumen.persSaldoAprop), 'Antes de nómina dic'],
          ['Pendiente Proy. Dic', fmtCOPM(res.resumen.persDicPend), `Desc. ${fmtCOPM(res.resumen.persDicEjec)} dic`],
          ['Brecha Aprop. 2.1.1', fmtCOPM(res.resumen.persBrechaAprop), 'Requiere adición/traslado CSU'],
          ['Cobertura Inmediata', `${(res.resumen.coberturaInmediataNominaPct || 0).toFixed(2)}%`, `Neto: ${fmtCOPM(res.resumen.dispCompatBase)}`],
          ['Cob. + Confirmados', `${(res.resumen.coberturaNominaConConfirmadosPct || 0).toFixed(2)}%`, res.resumen.alertaNominaCodigo],
        ].map(([t, v, s], idx) => (
          <div key={idx} className={`glass-card p-3.5 border ${idx === 3 && res.resumen.persBrechaAprop > 0 ? 'border-rose-500/40 bg-rose-950/15' : 'border-white/10'}`}>
            <div className="text-[10px] font-mono text-zinc-400 uppercase">{t}</div>
            <div className="text-base font-extrabold text-white mt-1">{v}</div>
            <div className="text-[10px] font-mono text-[#ffcc29] mt-0.5">{s}</div>
          </div>
        ))}
      </div>

      {/* Control de Otras Obligaciones Prioritarias (Sección 12) */}
      <div className="glass-card p-4 border border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <MoneyInput
          label="Otras obligaciones prioritarias a descontar de liquidez compatible (Sección 12)"
          value={params.otrasObligacionesPrioritariasDic}
          onChange={(v) => onChangeParams({ ...params, otrasObligacionesPrioritariasDic: v })}
          hint="Descuenta antes de calcular cobertura inmediata"
        />
        <div className="text-xs text-zinc-300 space-y-1">
          <div className="font-mono text-[11px] font-bold text-amber-300">{res.resumen.alertaNominaLabel}</div>
          <p className="text-[11px] text-zinc-400">
            Fórmula Sección 12: Cobertura inmediata = (Disp. compatible − Otras obligaciones prioritarias − Reserva) / Gastos personal pendientes dic × 100. Presentada separadamente de ingresos futuros confirmados.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart05EvolucionPersonal res={res} />
        <Chart09FuentesNomina res={res} />
      </div>

      {/* Tabla 4: Financiación de los gastos de personal */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h4 className="text-sm font-bold text-white">
          Tabla 4. Financiación de los Gastos de Personal (15 Fuentes con Apropiación 2.1.1 — Excl. R12, R15, R16.*, R34 y R40)
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Fuente de Financiación</th>
                <th className="py-2 px-2 text-right">Apropiación 2.1.1</th>
                <th className="py-2 px-2 text-right">% Part.</th>
                <th className="py-2 px-2 text-right">Sep</th>
                <th className="py-2 px-2 text-right">Oct</th>
                <th className="py-2 px-2 text-right">Nov</th>
                <th className="py-2 px-2 text-right">Dic Ejec.</th>
                <th className="py-2 px-2">Disponibilidad Compatible</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {res.tabla4FinanciacionPersonal.map((f) => (
                <tr key={f.recurso} className="hover:bg-white/[0.03]">
                  <td className="py-1.5 px-2 font-sans font-semibold text-white">{f.fuente}</td>
                  <td className="py-1.5 px-2 text-right text-white">{fmtCOPM(f.apropiacion211)}</td>
                  <td className="py-1.5 px-2 text-right text-[#ffcc29]">{f.participacionApropPct.toFixed(2)}%</td>
                  <td className="py-1.5 px-2 text-right text-zinc-400">{f.sep > 0 ? fmtCOPM(f.sep) : '—'}</td>
                  <td className="py-1.5 px-2 text-right text-zinc-400">{f.oct > 0 ? fmtCOPM(f.oct) : '—'}</td>
                  <td className="py-1.5 px-2 text-right text-sky-300">{f.nov > 0 ? fmtCOPM(f.nov) : '—'}</td>
                  <td className="py-1.5 px-2 text-right text-emerald-300">{f.dicEjec > 0 ? fmtCOPM(f.dicEjec) : '—'}</td>
                  <td className="py-1.5 px-2 font-sans text-[10px] text-amber-300">{f.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ===========================
 * TAB 8: PROYECCIÓN DE CIERRE (TABLA 6 + CHARTS 7 & 8)
 * =========================== */
export function ProyeccionCierrePanel({
  res,
  params,
  onChangeParams,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  onChangeParams: (p: YearEndClosureParams) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="glass-card p-5 space-y-4 border border-white/10">
        <h3 className="text-sm font-bold text-white">
          Controles Interactivos de Proyección de Cierre Diciembre 2026 (Sección 23)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <MoneyInput
            label="Nivel 1 · Giros Nación confirmados dic"
            value={params.girosNacionPendientesDic}
            onChange={(v) => onChangeParams({ ...params, girosNacionPendientesDic: v })}
            hint="Confirmados (MEN)"
          />
          <MoneyInput
            label="Nivel 1 · Otros recaudos confirmados dic"
            value={params.recaudosConfirmadosPendientesDic}
            onChange={(v) => onChangeParams({ ...params, recaudosConfirmadosPendientesDic: v })}
            hint="Suma a cob. confirmada"
          />
          <MoneyInput
            label="Nivel 2 · Ingresos altamente probables dic"
            value={params.recaudosAltamenteProbablesDic}
            onChange={(v) => onChangeParams({ ...params, recaudosAltamenteProbablesDic: v })}
            hint="Base + Favorable"
          />
          <MoneyInput
            label="Nivel 3 · Estimados comportamiento histórico"
            value={params.recaudosEstimadosPendientesDic}
            onChange={(v) => onChangeParams({ ...params, recaudosEstimadosPendientesDic: v })}
            hint="Solo Favorable"
          />
          <MoneyInput
            label="Nivel 4 · Ingresos condicionados dic"
            value={params.recaudosCondicionadosDic}
            onChange={(v) => onChangeParams({ ...params, recaudosCondicionadosDic: v })}
            hint="Sujetos a hitos"
          />
          <MoneyInput
            label="Nivel 5 · Sin expectativa verificable"
            value={params.recaudosSinExpectativaDic}
            onChange={(v) => onChangeParams({ ...params, recaudosSinExpectativaDic: v })}
            hint="Excluido de caja"
          />
          <MoneyInput
            label="Ajustes netos de tesorería dic"
            value={params.ajustesTesoreriaDic}
            onChange={(v) => onChangeParams({ ...params, ajustesTesoreriaDic: v })}
          />
          <MoneyInput
            label="Reserva mínima de liquidez"
            value={params.reservaMinimaLiquidez}
            onChange={(v) => onChangeParams({ ...params, reservaMinimaLiquidez: v })}
          />
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-zinc-300 block">Estrés Conservador 2.1.2 (% Nov)</label>
            <input
              type="number"
              min={0}
              max={150}
              value={params.estresConservadorFuncPct}
              onChange={(e) => onChangeParams({ ...params, estresConservadorFuncPct: Number(e.target.value) || 0 })}
              className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-zinc-300 block">Factor Escenario Favorable (x)</label>
            <input
              type="number"
              step={0.05}
              min={1}
              max={2}
              value={params.factorFavorableIngresos}
              onChange={(e) => onChangeParams({ ...params, factorFavorableIngresos: Number(e.target.value) || 1.15 })}
              className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-zinc-300 block">Fecha recaudo principal dic</label>
            <input
              type="date"
              value={params.fechaRecaudoPrincipalDic}
              onChange={(e) => onChangeParams({ ...params, fechaRecaudoPrincipalDic: e.target.value })}
              className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-zinc-300 block">Fecha pago nómina dic</label>
            <input
              type="date"
              value={params.fechaPagoNominaDic}
              onChange={(e) => onChangeParams({ ...params, fechaPagoNominaDic: e.target.value })}
              className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
            />
          </div>
        </div>
      </div>

      {/* Tabla 6: Flujo de caja proyectado diciembre */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h4 className="text-sm font-bold text-white">
          Tabla 6. Flujo de Caja Proyectado para Diciembre 2026 — Escenario {res.escActivo.nombre}
        </h4>
        <p className="text-xs text-zinc-400">
          Los saldos iniciales y finales se presentan explícitamente como EXISTENCIAS en fechas específicas y nunca como movimientos sumables.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Concepto</th>
                <th className="py-2 px-2 text-right">Ejecutado al Corte [EJEC]</th>
                <th className="py-2 px-2 text-right">Pendiente Proyectado [PROY]</th>
                <th className="py-2 px-2 text-right">Total Mensual / Existencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {res.tabla6FlujoDic.map((row, i) => (
                <tr key={i} className={row.esExistencia ? 'bg-sky-500/10 font-bold' : 'hover:bg-white/[0.03]'}>
                  <td className="py-2 px-2 font-sans text-white">{row.concepto}</td>
                  <td className="py-2 px-2 text-right text-sky-300">
                    {row.ejecutado === null ? '—' : fmtCOP(row.ejecutado, 2)}
                  </td>
                  <td className="py-2 px-2 text-right text-amber-300">
                    {row.pendiente === null ? '—' : fmtCOP(row.pendiente, 2)}
                  </td>
                  <td className="py-2 px-2 text-right text-[#ffcc29]">{fmtCOP(row.total, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart07FlujoMensual res={res} />
        <Chart08CascadaSaldoDic res={res} />
      </div>
    </div>
  );
}

/* ===========================
 * TAB 9: SUFICIENCIA FINANCIERA 3 NIVELES + AUDITORÍA 9 AGENTES (TABLAS 7 & 9 + CHART 10)
 * =========================== */
export function SuficienciaFinancieraPanel({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <div className="space-y-5">
      {/* 3 Niveles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4 border border-sky-500/30 space-y-1.5">
          <div className="text-[10px] font-mono uppercase text-sky-400 font-bold">Nivel 1 — Suficiencia Presupuestal</div>
          <div className="text-sm font-bold text-white">
            Ejec. Ing: {(res.resumen.ejecIngAnualPct || 0).toFixed(1)}% • Brecha 2.1.1: {fmtCOPM(res.resumen.persBrechaAprop)}
          </div>
          <p className="text-[11px] text-zinc-300">
            Reaforos materializados Ene–Dic: {fmtCOPM(res.resumen.totalExcesoEfectivoRecurso)} ({fmtCOPM(res.resumen.totalExcesoCompatibleRecurso)} compatibles). Brecha de apropiación 2.1.1 ({fmtCOPM(res.resumen.persBrechaAprop)}) respaldable vía Acuerdo CSU.
          </p>
        </div>
        <div className="glass-card p-4 border border-emerald-500/30 space-y-1.5">
          <div className="text-[10px] font-mono uppercase text-emerald-400 font-bold">Nivel 2 — Suficiencia Financiera Proyectada</div>
          <div className="text-sm font-bold text-white">
            Cobertura Nómina: {(res.resumen.coberturaInmediataNominaPct || 0).toFixed(2)}%
          </div>
          <p className="text-[11px] text-zinc-300">
            Ref. Propios y Func. ({fmtCOPM(res.resumen.dispCompatBase)}) cubre nómina pendiente ({fmtCOPM(res.resumen.persDicPend)}) con margen preliminar de {fmtCOPM(res.resumen.margenTrasNominaCompat)}, sujeto a cuentas por pagar 2.1.2.
          </p>
        </div>
        <div className="glass-card p-4 border border-amber-500/30 space-y-1.5">
          <div className="text-[10px] font-mono uppercase text-amber-400 font-bold">Nivel 3 — Suficiencia Efectiva de Tesorería</div>
          <div className="text-sm font-bold text-white">
            {res.resumen.certificacionBloqueada ? 'Pendiente Conciliación Bancaria' : 'Conciliada Oficialmente'}
          </div>
          <p className="text-[11px] text-zinc-300">
            No se afirma suficiencia solo por el saldo global de bancos ({fmtCOPM(res.escActivo.saldoInicialGlobalRef)}). Exige extractos conciliados por fuente y fechas de pago.
          </p>
        </div>
      </div>

      {/* Tabla 9: Evaluación de obligaciones de cierre */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h4 className="text-sm font-bold text-white">Tabla 9. Evaluación de Obligaciones de Cierre de Vigencia 2026</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Obligación</th>
                <th className="py-2 px-2 text-right">Valor Pendiente</th>
                <th className="py-2 px-2">Fuente Compatible</th>
                <th className="py-2 px-2 text-right">Disp. Ref.</th>
                <th className="py-2 px-2 text-right">Cobertura</th>
                <th className="py-2 px-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-[11px]">
              <tr>
                <td className="py-2 px-2 font-semibold text-white">Gastos de personal dic (2.1.1 — nómina, primas, aportes)</td>
                <td className="py-2 px-2 text-right font-mono font-bold text-[#ffcc29]">{fmtCOPM(res.resumen.persDicPend)}</td>
                <td className="py-2 px-2 text-zinc-300">15 fuentes compatibles (excl. R12, R15, R16.*, R34, R40)</td>
                <td className="py-2 px-2 text-right font-mono text-sky-300">{fmtCOPM(res.resumen.dispCompatBase)}</td>
                <td className="py-2 px-2 text-right font-mono font-bold text-emerald-400">
                  {(res.resumen.coberturaInmediataNominaPct || 0).toFixed(2)}%
                </td>
                <td className="py-2 px-2 text-amber-300">Cobertura preliminar (validar extracto)</td>
              </tr>
              <tr>
                <td className="py-2 px-2 font-semibold text-white">Funcionamiento no laboral (2.1.2, 2.1.3, 2.1.8)</td>
                <td className="py-2 px-2 text-right font-mono">{fmtCOPM(res.escActivo.demasGastosPendientes)}</td>
                <td className="py-2 px-2 text-zinc-300">R10.0, R20, R31, R32, R33, R35</td>
                <td className="py-2 px-2 text-right font-mono text-zinc-400">Remanente compat.</td>
                <td className="py-2 px-2 text-right font-mono text-zinc-400">Pendiente CxP</td>
                <td className="py-2 px-2 text-amber-300">Pendiente inventario cuentas por pagar</td>
              </tr>
              <tr>
                <td className="py-2 px-2 font-semibold text-white">Inversión (2.3 — obras, dotación, proyectos)</td>
                <td className="py-2 px-2 text-right font-mono">Según cronograma</td>
                <td className="py-2 px-2 text-zinc-300">R12, R15, R16.0, R16.1, R16.2, R40</td>
                <td className="py-2 px-2 text-right font-mono text-zinc-400">Restringido</td>
                <td className="py-2 px-2 text-right font-mono text-zinc-400">Por fuente</td>
                <td className="py-2 px-2 text-sky-300">Sujeto a destinación específica / rezago</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <Chart10CoberturaPorRecurso res={res} />

      {/* Auditoría Multiagente Obligatoria (Sección 25) */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-white">
            Auditoría Multiagente Obligatoria — 9 Agentes Especializados (Sección 25)
          </h4>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              res.resumen.certificacionBloqueada
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-emerald-500/20 text-emerald-300'
            }`}
          >
            {res.resumen.certificacionBloqueada ? 'CERTIFICACIÓN AUTOMÁTICA BLOQUEADA' : 'APROBADO PARA CERTIFICACIÓN'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {res.auditoria9Agentes.map((a, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{a.agente}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${
                    a.estado === 'Validado'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : a.estado.includes('Bloqueo') || a.estado.includes('Inconsistencia')
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {a.estado}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">{a.hallazgo}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ===========================
 * TAB 11: ESCENARIOS DE CIERRE (TABLA 8 + CHART 11)
 * =========================== */
export function EscenariosCierrePanel({
  res,
  params,
  onChangeParams,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  onChangeParams: (p: YearEndClosureParams) => void;
}) {
  const list = [res.escenarios.conservador, res.escenarios.base, res.escenarios.favorable];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {list.map((e) => {
          const active = params.escenarioActivo === e.key;
          return (
            <button
              key={e.key}
              onClick={() => onChangeParams({ ...params, escenarioActivo: e.key })}
              className={`text-left glass-card p-4 border transition-all cursor-pointer ${
                active ? 'border-[#ffcc29] bg-[#ffcc29]/10' : 'border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-white">{e.nombre}</span>
                {active && <span className="px-2 py-0.5 rounded bg-[#ffcc29] text-black text-[10px] font-mono font-bold">ACTIVO</span>}
              </div>
              <p className="text-[11px] text-zinc-400 mt-1.5">{e.descripcion}</p>
              <div className="mt-3 pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div>
                  <div className="text-zinc-500 text-[10px]">Nómina Dic</div>
                  <div className="text-[#ffcc29] font-bold">{fmtCOPM(e.gastosPersonalDicTotal)}</div>
                </div>
                <div>
                  <div className="text-zinc-500 text-[10px]">Saldo Global 31-Dic</div>
                  <div className="text-sky-300 font-bold">{fmtCOPM(e.saldoFinalGlobalProyectado)}</div>
                </div>
                <div>
                  <div className="text-zinc-500 text-[10px]">Saldo Compat. 31-Dic</div>
                  <div className={e.saldoFinalCompatProyectado >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {fmtCOPM(e.saldoFinalCompatProyectado)}
                  </div>
                </div>
                <div>
                  <div className="text-zinc-500 text-[10px]">Cobertura Compat.</div>
                  <div className="text-white font-bold">{(e.coberturaObligacionesCompatPct || 0).toFixed(1)}%</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tabla 8 */}
      <div className="glass-card p-5 space-y-3 border border-white/10">
        <h4 className="text-sm font-bold text-white">
          Tabla 8. Comparación de Escenarios de Cierre 2026 (Parámetro $76.000 M Constante)
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="text-[10px] font-mono uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-2">Indicador</th>
                <th className="py-2 px-2 text-right">Conservador</th>
                <th className="py-2 px-2 text-right">Base Institucional</th>
                <th className="py-2 px-2 text-right">Favorable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {[
                ['Saldo inicial global (Ref. 30-nov)', ...list.map((e) => fmtCOPM(e.saldoInicialGlobalRef))],
                ['Saldo inicial compatible Propios/Func.', ...list.map((e) => fmtCOPM(e.saldoInicialCompatRef))],
                ['Entradas dic ejecutadas + pendientes', ...list.map((e) => fmtCOPM(e.entradasDicTotal))],
                ['Gastos de personal dic (CONSTANTE VAFI)', ...list.map((e) => fmtCOPM(e.gastosPersonalDicTotal))],
                ['Gastos de personal pendientes dic', ...list.map((e) => fmtCOPM(e.gastosPersonalPendientes))],
                ['Demás gastos pendientes dic', ...list.map((e) => fmtCOPM(e.demasGastosPendientes))],
                ['Saldo final global proyectado (31-dic)', ...list.map((e) => fmtCOPM(e.saldoFinalGlobalProyectado))],
                ['Saldo final compatible proyectado (31-dic)', ...list.map((e) => fmtCOPM(e.saldoFinalCompatProyectado))],
                ['Cobertura obligaciones compatibles (%)', ...list.map((e) => `${(e.coberturaObligacionesCompatPct || 0).toFixed(2)}%`)],
                ['Brecha de liquidez compatible', ...list.map((e) => fmtCOPM(e.brechaLiquidezCompat))],
              ].map((row, idx) => (
                <tr key={idx} className={idx === 3 ? 'bg-[#ffcc29]/10 font-bold' : ''}>
                  <td className="py-2 px-2 font-sans text-zinc-200">{row[0]}</td>
                  <td className="py-2 px-2 text-right text-amber-300">{row[1]}</td>
                  <td className="py-2 px-2 text-right text-white font-bold">{row[2]}</td>
                  <td className="py-2 px-2 text-right text-emerald-300">{row[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Chart11ComparacionEscenarios res={res} />
    </div>
  );
}

/* ===========================
 * TAB 12: SALDOS DE TESORERÍA REFERENCIA (SECCIÓN 14 + CHART 12)
 * =========================== */
export function TesoreriaReferenciaPanel({
  res,
  params,
  onChangeParams,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
  onChangeParams: (p: YearEndClosureParams) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="glass-card p-5 border border-amber-500/30 bg-amber-950/15 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-amber-300">
              Integración de Saldos de Tesorería — Referencias Históricas Reportadas (Sección 14)
            </h3>
            <p className="text-xs text-zinc-300">
              No utilizar automáticamente el saldo global de bancos como disponibilidad para nómina. Contrastar siempre con extractos oficiales por recurso y verificar exclusión de UNISALUD.
            </p>
          </div>
          <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={params.bancosConciliadosOficialmente}
              onChange={(e) => onChangeParams({ ...params, bancosConciliadosOficialmente: e.target.checked })}
              className="accent-emerald-400"
            />
            Extractos bancarios conciliados oficialmente por Tesorería
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <MoneyInput
            label="Bancos Global 29-Oct"
            value={params.saldoBancosGlobalOct29}
            onChange={(v) => onChangeParams({ ...params, saldoBancosGlobalOct29: v })}
          />
          <MoneyInput
            label="Bancos Global 31-Oct"
            value={params.saldoBancosGlobalOct31}
            onChange={(v) => onChangeParams({ ...params, saldoBancosGlobalOct31: v })}
          />
          <MoneyInput
            label="Bancos Global 30-Nov"
            value={params.saldoBancosGlobalNov30}
            onChange={(v) => onChangeParams({ ...params, saldoBancosGlobalNov30: v })}
          />
          <MoneyInput
            label="Propios y Func. 29-Oct"
            value={params.saldoPropiosFuncOct29}
            onChange={(v) => onChangeParams({ ...params, saldoPropiosFuncOct29: v })}
          />
          <MoneyInput
            label="Propios y Func. 30-Nov"
            value={params.saldoPropiosFuncNov30}
            onChange={(v) => onChangeParams({ ...params, saldoPropiosFuncNov30: v })}
          />
        </div>
      </div>

      <Chart12EvolucionTesoreria res={res} />
    </div>
  );
}

/* ===========================
 * TAB 14: RESPUESTA ACTUALIZADA AL DERECHO DE PETICIÓN (SECCIÓN 22)
 * =========================== */
export function DerechoPeticionActualizadoPanel({
  res,
  params,
}: {
  res: YearEndSufficiencyResult;
  params: YearEndClosureParams;
}) {
  const [copied, setCopied] = useState(false);
  const fullText = res.respuestaDerechoPeticionActualizada.map((p) => `${p.titulo}\n${p.texto}`).join('\n\n');

  const handleCopy = () => {
    navigator.clipboard?.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 border border-[#ffcc29]/30 bg-[#ffcc29]/5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 max-w-3xl">
          <h3 className="text-sm font-bold text-[#ffcc29]">
            Respuesta Técnica Actualizada al Derecho de Petición (Sección 22)
          </h3>
          <p className="text-xs text-zinc-200">
            Mantiene la <strong>Versión histórica al 29 de octubre</strong> estrictamente aislada de los parámetros posteriores e incorpora automáticamente los nuevos CSV, aforos, apropiaciones, nómina de $76.000 M, reaforos y evaluación de suficiencia.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-[#ffcc29] hover:bg-amber-400 text-black text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
            {copied ? 'Copiado al portapapeles' : 'Copiar Oficio Completo'}
          </button>
          <button
            onClick={() => exportYearEndWord(res, params)}
            className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={13} /> Exportar Word (.doc)
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {res.respuestaDerechoPeticionActualizada.map((p, idx) => (
          <div key={idx} className="glass-card p-4 border border-white/10 space-y-1.5">
            <div className="text-xs font-mono font-bold text-[#ffcc29]">{p.titulo}</div>
            <p className="text-xs text-zinc-200 leading-relaxed">{p.texto}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
