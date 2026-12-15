import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Upload,
} from 'lucide-react';
import {
  CierreFiscal2026ResultTS,
  CierreFiscalParamsTS,
  DEFAULT_CIERRE_FISCAL_PARAMS,
  exportCierreFiscalExcelWithFormulas,
  exportCierreFiscalWord19Secciones,
  fmtUnit,
} from '../../lib/cierreFiscal2026Engine';
import {
  Chart01MonthlyCashFlow,
  Chart02DecemberWaterfall,
  Chart03ExecutionByResource,
  Chart04RezagoComposition,
  Chart05PayrollCoverage,
  Chart06RiskMatrixByResource,
  Chart07ScenarioComparison,
  Chart08ReaforosRequired,
  Chart09ExecutedVsProjected,
  Chart10Balance2027ByCategory,
} from './CierreFiscal2026Charts';

interface CommonProps {
  res: CierreFiscal2026ResultTS;
  params: CierreFiscalParamsTS;
  onChangeParams: (next: CierreFiscalParamsTS) => void;
}

const badgeEstado = (estado: string) => {
  if (estado === 'APROBADO' || estado === 'COMPLETADO') {
    return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  }
  if (estado === 'FALLO' || estado === 'BLOQUEADO' || estado === 'ALTO') {
    return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  }
  return 'bg-amber-500/20 text-amber-300 border-amber-500/35';
};

/* ============================================================================
 * SECCIÓN A — RESUMEN EJECUTIVO (12 KPIs CON EJECUTADO / PENDIENTE / CIERRE / Δ)
 * ============================================================================ */
export const SeccionAResumenEjecutivo: React.FC<CommonProps> = ({ res, params }) => {
  const b = res.escenarios.base;
  const k = b.kpis;
  const u = params.unidadMonetaria;

  const kpiCards = [
    {
      title: '1. Aforo Vigente vs Definitivo',
      ej: fmtUnit(k.aforoVigente, u),
      pend: fmtUnit(k.aforoDefinitivo - k.aforoVigente, u),
      cierre: fmtUnit(k.aforoDefinitivo, u),
      varTxt: `Reaforo pot. ${fmtUnit(k.reaforoPotencialCierre, u)}`,
      tone: 'border-white/15',
    },
    {
      title: '2. Recaudo Institucional',
      ej: fmtUnit(k.recaudoAcumulado, u),
      pend: fmtUnit(k.recaudoPendienteDic, u),
      cierre: fmtUnit(k.recaudoCierre, u),
      varTxt: `Ejec. cierre ${k.ejecucionIngresosPct}%`,
      tone: 'border-sky-500/30',
    },
    {
      title: '3. Compromisos Presupuestales',
      ej: fmtUnit(k.compromisosAcumulados, u),
      pend: fmtUnit(k.compromisosAdicionalesDic, u),
      cierre: fmtUnit(k.compromisosCierre, u),
      varTxt: `Ejec. cierre ${k.ejecucionCompromisosPct}%`,
      tone: 'border-amber-500/30',
    },
    {
      title: '4. Obligaciones Estimadas (Provisional)',
      ej: fmtUnit(k.pagosAcumulados, u) + ' (pag.)',
      pend: fmtUnit(k.obligacionesCierreEst - k.pagosAcumulados, u),
      cierre: fmtUnit(k.obligacionesCierreEst, u),
      varTxt: 'Requiere reporte GOOBI',
      tone: 'border-amber-500/30',
    },
    {
      title: '5. Pagos Acumulados y Cierre',
      ej: fmtUnit(k.pagosAcumulados, u),
      pend: fmtUnit(k.pagosPendientesDic, u),
      cierre: fmtUnit(k.pagosCierre, u),
      varTxt: `Ejec. pagos ${k.ejecucionPagosPct}%`,
      tone: 'border-sky-500/30',
    },
    {
      title: '6. Nómina Diciembre (2.1.1)',
      ej: fmtUnit(b.nominaDiciembre.yaRegistradoDicCsv, u),
      pend: fmtUnit(b.nominaDiciembre.pendienteDicNeto, u),
      cierre: fmtUnit(b.nominaDiciembre.parametroNominaDicTotal, u),
      varTxt: `Cob. caja compat. ${b.nominaDiciembre.coberturaNominaPct}%`,
      tone: b.nominaDiciembre.necesidadModificacion211 > 0 ? 'border-amber-500/40' : 'border-sky-500/30',
    },
    {
      title: '7. Caja Presupuestal Teórica (Rec−Pag)',
      ej: fmtUnit(k.cajaHoyTeorica, u),
      pend: fmtUnit(k.cajaProyectadaCierre - k.cajaHoyTeorica, u),
      cierre: fmtUnit(k.cajaProyectadaCierre, u),
      varTxt: `Restringida: ${fmtUnit(k.cajaRestringidaCierre, u)}`,
      tone: 'border-yellow-500/30',
    },
    {
      title: '8. Rezago Total Proyectado (C−P)',
      ej: fmtUnit(k.compromisosPendPagoHoy, u),
      pend: fmtUnit(k.rezagoTotalCierre - k.compromisosPendPagoHoy, u),
      cierre: fmtUnit(k.rezagoTotalCierre, u),
      varTxt: `Cob. rezago ${k.coberturaRezagoPct}%`,
      tone: 'border-purple-500/30',
    },
    {
      title: '9. Cuentas por Pagar Est. (O−P)',
      ej: 'Sin reporte GOOBI',
      pend: 'Provisional cierre',
      cierre: fmtUnit(k.cxpEstimadasCierre, u),
      varTxt: `${((k.cxpEstimadasCierre / Math.max(1, k.rezagoTotalCierre)) * 100).toFixed(1)}% del rezago`,
      tone: 'border-amber-500/35',
    },
    {
      title: '10. Reservas Potenciales (C−O)',
      ej: 'Sin reporte GOOBI',
      pend: 'Provisional cierre',
      cierre: fmtUnit(k.reservasPotencialesCierre, u),
      varTxt: `${((k.reservasPotencialesCierre / Math.max(1, k.rezagoTotalCierre)) * 100).toFixed(1)}% del rezago`,
      tone: 'border-purple-500/35',
    },
    {
      title: '11. Disponibilidad Neta Post-Rezago',
      ej: fmtUnit(k.dispHoyRecaudo, u),
      pend: fmtUnit(k.dispNetaPostRezago - k.dispHoyRecaudo, u),
      cierre: fmtUnit(k.dispNetaPostRezago, u),
      varTxt: `Brecha fuentes (-): ${fmtUnit(k.brechaFuentesDeficitarias, u)}`,
      tone: k.dispNetaPostRezago < 0 ? 'border-rose-500/50' : 'border-amber-500/35',
    },
    {
      title: '12. Reaforos / Balance 2027 (Prov.)',
      ej: fmtUnit(k.excesoRecaudoHoy, u) + ' (9 rec.)',
      pend: fmtUnit(k.reaforoPotencialCierre - k.excesoRecaudoHoy, u),
      cierre: fmtUnit(b.recursosBalance2027.totalPotencialPositivo, u),
      varTxt: 'Balance 2027 (fuentes +)',
      tone: 'border-sky-500/30',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Banner de dictamen objetivo de Agente 09 */}
      <div className={`glass-card p-4 border ${res.bloqueoPublicacion ? 'border-rose-500/50 bg-rose-950/20' : 'border-amber-500/40 bg-amber-950/15'}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-4xl">
            <div className="flex items-center gap-2">
              {res.bloqueoPublicacion ? <ShieldAlert className="w-5 h-5 text-rose-400" /> : <ShieldCheck className="w-5 h-5 text-amber-400" />}
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Dictamen Agente 09 (Auditor Financiero) · {res.dictamen}
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{res.sintesisEjecutiva}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportCierreFiscalExcelWithFormulas(res)}
              className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/30 text-xs font-semibold flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel (.xlsx Fórmulas)
            </button>
            <button
              onClick={() => exportCierreFiscalWord19Secciones(res)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" /> Word 19 Secciones
            </button>
          </div>
        </div>
      </div>

      {/* Grid de 12 KPIs obligatorios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {kpiCards.map((c, i) => (
          <div key={i} className={`glass-card p-3.5 border ${c.tone} flex flex-col justify-between`}>
            <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide mb-2">{c.title}</div>
            <div className="text-lg font-extrabold text-white mb-2">{c.cierre}</div>
            <div className="space-y-1 text-[11px] border-t border-white/10 pt-2">
              <div className="flex justify-between"><span className="text-slate-400">Ejecutado corte:</span><span className="text-slate-200 font-medium">{c.ej}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Pendiente / Δ Dic:</span><span className="text-amber-300 font-medium">{c.pend}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Indicador:</span><span className="text-sky-300 font-semibold">{c.varTxt}</span></div>
            </div>
          </div>
        ))}
      </div>

      {/* Gráficos 2 y 9 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart02DecemberWaterfall res={res} unit={u} />
        <Chart09ExecutedVsProjected res={res} unit={u} />
      </div>
    </div>
  );
};

/* ============================================================================
 * SECCIÓN B — FLUJO DE CAJA MENSUAL ENE–DIC + BACKTESTING ESTADÍSTICO
 * ============================================================================ */
export const SeccionBFlujoMensual: React.FC<CommonProps> = ({ res, params }) => {
  const u = params.unidadMonetaria;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart01MonthlyCashFlow res={res} unit={u} />
        <Chart03ExecutionByResource res={res} unit={u} />
      </div>

      <div className="glass-card p-4 border border-white/10 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Flujo de Caja Mensual Consolidado (Enero – Diciembre 2026)</h3>
            <p className="text-[11px] text-slate-400">
              Nota: Gastos mensuales del CSV representan compromisos (99,92% vs Resumen Hoy); pagos mensuales históricos aproximados con razón P/C (88,58%). Diciembre separa ejecutado parcial y proyectado.
            </p>
          </div>
          <span className="text-[11px] px-2 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
            Saldo inicial Ene = Recursos Balance 1.2.10.* ({fmtUnit(res.reconciliacion.recursosBalanceAforo, u)})
          </span>
        </div>
        <table className="w-full text-xs text-right">
          <thead>
            <tr className="border-b border-white/15 text-slate-400">
              <th className="text-left py-2 px-2">Mes</th>
              <th className="py-2 px-2">Saldo Inicial Aprox.</th>
              <th className="py-2 px-2">Ing. Ejecutados</th>
              <th className="py-2 px-2">Ing. Proyectados</th>
              <th className="py-2 px-2">Compromisos</th>
              <th className="py-2 px-2">Pagos Est./Proy.</th>
              <th className="py-2 px-2">Flujo Neto</th>
              <th className="py-2 px-2">Saldo Final Aprox.</th>
            </tr>
          </thead>
          <tbody>
            {res.serieMensual.map((s) => (
              <tr key={s.mes} className={`border-b border-white/5 ${s.estado === 'PARCIAL_PROYECTADO' ? 'bg-amber-500/10 font-semibold' : 'hover:bg-white/5'}`}>
                <td className="text-left py-2 px-2 text-white">{s.label}</td>
                <td className="py-2 px-2 text-slate-300">{fmtUnit(s.saldoInicial, u)}</td>
                <td className="py-2 px-2 text-sky-300">{fmtUnit(s.ingresosEjecutados, u)}</td>
                <td className="py-2 px-2 text-amber-300">{fmtUnit(s.ingresosProyectados, u)}</td>
                <td className="py-2 px-2 text-slate-200">{fmtUnit(s.compromisosTotal, u)}</td>
                <td className="py-2 px-2 text-rose-300">{fmtUnit(s.pagosTotal, u)}</td>
                <td className={`py-2 px-2 font-semibold ${s.flujoNeto >= 0 ? 'text-sky-300' : 'text-rose-400'}`}>{fmtUnit(s.flujoNeto, u)}</td>
                <td className="py-2 px-2 text-yellow-300 font-bold">{fmtUnit(s.saldoFinal, u)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tabla de backtesting estadístico Agente 08 */}
      <div className="glass-card p-4 border border-white/10 overflow-x-auto">
        <h3 className="text-sm font-bold text-white mb-1">Agente 08 — Validación Retrospectiva de Modelos de Ingresos (Ene–Nov → Holdout Sep–Nov)</h3>
        <p className="text-[11px] text-slate-400 mb-3">
          Con una sola vigencia mensual (11 meses cerrados), no se aplican modelos ARIMA/SARIMA complejos; se selecciona por menor MAE entre 5 modelos simples acotados, excluyendo Recursos del Balance.
        </p>
        <table className="w-full text-xs text-right">
          <thead>
            <tr className="border-b border-white/15 text-slate-400">
              <th className="text-left py-2 px-2">Recurso</th>
              <th className="text-left py-2 px-2">Modelo Seleccionado (Menor MAE)</th>
              <th className="py-2 px-2">Meses Activos</th>
              <th className="py-2 px-2">Pred. Estadística Dic</th>
              <th className="py-2 px-2">MAE Retrospectivo</th>
              <th className="py-2 px-2">MAPE (%)</th>
            </tr>
          </thead>
          <tbody>
            {res.escenarios.base.fichas22.map((f) => {
              const bt = res.backtestingPorRecurso[f.recurso];
              return (
                <tr key={f.recurso} className="border-b border-white/5 hover:bg-white/5">
                  <td className="text-left py-1.5 px-2 font-bold text-white">R{f.recurso} — {f.nombre}</td>
                  <td className="text-left py-1.5 px-2 text-sky-300">{bt?.modeloSeleccionado}</td>
                  <td className="py-1.5 px-2 text-slate-300">{bt?.mesesActivos}/11</td>
                  <td className="py-1.5 px-2 text-amber-300">{fmtUnit(bt?.prediccionDic || 0, u)}</td>
                  <td className="py-1.5 px-2 text-slate-400">{fmtUnit(bt?.mae || 0, u)}</td>
                  <td className="py-1.5 px-2 text-slate-400">{bt?.mapePct !== null && bt?.mapePct !== undefined ? `${bt.mapePct}%` : 'N/A'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
 * SECCIÓN C — ANÁLISIS DE DICIEMBRE, NÓMINA $76.000 M Y PROGRAMACIÓN SEMANAL
 * ============================================================================ */
export const SeccionCAnalisisDiciembre: React.FC<CommonProps> = ({ res, params, onChangeParams }) => {
  const b = res.escenarios.base;
  const n = b.nominaDiciembre;
  const u = params.unidadMonetaria;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-4 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Agente 04 — Variable Prioritaria: Nómina de Diciembre (2.1.1)</h3>
            <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">Sin doble conteo</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-slate-400">Parámetro Total Diciembre</div>
              <input
                type="number"
                step={1000000000}
                value={params.nominaDicTotal}
                onChange={(e) => onChangeParams({ ...params, nominaDicTotal: Math.max(0, Number(e.target.value) || 0) })}
                className="mt-1 w-full bg-slate-900/80 border border-white/15 rounded px-2 py-1 text-white font-bold text-sm"
              />
            </div>
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-slate-400">Modo de Aplicación</div>
              <select
                value={params.modoNominaDic}
                onChange={(e) => onChangeParams({ ...params, modoNominaDic: e.target.value as any })}
                className="mt-1 w-full bg-slate-900/80 border border-white/15 rounded px-2 py-1 text-white text-xs"
              >
                <option value="TOTAL_MENSUAL_PROYECTADO">Total mensual (descuenta CSV dic)</option>
                <option value="ADICIONAL_AL_CORTE">Adicional al corte registrado</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-2.5 rounded bg-slate-900/60 border border-white/10">
              <div className="text-slate-400">Ya registrado Dic (CSV)</div>
              <div className="text-sm font-bold text-sky-300">{fmtUnit(n.yaRegistradoDicCsv, u)}</div>
            </div>
            <div className="p-2.5 rounded bg-slate-900/60 border border-white/10">
              <div className="text-slate-400">Pendiente Neto Dic</div>
              <div className="text-sm font-bold text-rose-300">{fmtUnit(n.pendienteDicNeto, u)}</div>
            </div>
            <div className="p-2.5 rounded bg-slate-900/60 border border-white/10">
              <div className="text-slate-400">Aprop. 2.1.1 Disponible</div>
              <div className="text-sm font-bold text-yellow-300">{fmtUnit(n.apropiacion211Disponible, u)}</div>
            </div>
            <div className="p-2.5 rounded bg-slate-900/60 border border-amber-500/30">
              <div className="text-slate-400">Necesidad Modif. 2.1.1</div>
              <div className="text-sm font-bold text-amber-300">{fmtUnit(n.necesidadModificacion211, u)}</div>
            </div>
            <div className="p-2.5 rounded bg-slate-900/60 border border-white/10">
              <div className="text-slate-400">Caja Compatible Hoy</div>
              <div className="text-sm font-bold text-sky-300">{fmtUnit(n.cajaCompatibleNominaHoy, u)}</div>
            </div>
            <div className="p-2.5 rounded bg-slate-900/60 border border-white/10">
              <div className="text-slate-400">Cobertura Nómina</div>
              <div className="text-sm font-bold text-white">{n.coberturaNominaPct}%</div>
            </div>
          </div>
          <p className="text-[11px] text-slate-300 bg-white/5 p-2.5 rounded border border-white/10">
            La nómina pendiente se distribuye exclusivamente sobre fuentes con apropiación presupuestal autorizada en el grupo <b>2.1.1</b> (excluyendo al 100% los recursos de inversión R12, R15, R16.* y R40). El faltante presupuestal 2.1.1 ({fmtUnit(n.necesidadModificacion211, u)}) requiere modificación presupuestal vía Acuerdo CSU.
          </p>
        </div>
        <Chart05PayrollCoverage res={res} unit={u} />
      </div>

      {/* Programación semanal simulada */}
      <div className="glass-card p-4 border border-white/10 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-white">Programación Semanal Simulada de Caja — Diciembre 2026</h3>
          <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
            SIMULACIÓN TEMPORAL — Sujeta a fechas exactas de Tesorería
          </span>
        </div>
        <table className="w-full text-xs text-right">
          <thead>
            <tr className="border-b border-white/15 text-slate-400">
              <th className="text-left py-2 px-2">Semana</th>
              <th className="text-left py-2 px-2">Hito Operativo Simulado</th>
              <th className="py-2 px-2">Saldo Inicial</th>
              <th className="py-2 px-2">Entradas Sim.</th>
              <th className="py-2 px-2">Pagos Nómina Sim.</th>
              <th className="py-2 px-2">Otros Pagos Sim.</th>
              <th className="py-2 px-2">Flujo Neto</th>
              <th className="py-2 px-2">Saldo Final Sim.</th>
            </tr>
          </thead>
          <tbody>
            {res.programacionSemanalDic.map((w) => (
              <tr key={w.semana} className="border-b border-white/5 hover:bg-white/5">
                <td className="text-left py-2 px-2 font-bold text-white">{w.semana}</td>
                <td className="text-left py-2 px-2 text-slate-300">{w.descripcion}</td>
                <td className="py-2 px-2 text-slate-300">{fmtUnit(w.saldoInicial, u)}</td>
                <td className="py-2 px-2 text-sky-300">{fmtUnit(w.entradasSim, u)}</td>
                <td className="py-2 px-2 text-rose-300">{fmtUnit(w.salidasNominaSim, u)}</td>
                <td className="py-2 px-2 text-amber-300">{fmtUnit(w.salidasOtrasSim, u)}</td>
                <td className={`py-2 px-2 font-semibold ${w.flujoNetoSim >= 0 ? 'text-sky-300' : 'text-rose-400'}`}>{fmtUnit(w.flujoNetoSim, u)}</td>
                <td className="py-2 px-2 text-yellow-300 font-bold">{fmtUnit(w.saldoFinalSim, u)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
 * SECCIÓN D — PROYECCIÓN DEL REZAGO (CxP + RESERVAS) Y FICHAS DE 22 RECURSOS
 * ============================================================================ */
export const SeccionDProyeccionRezago: React.FC<CommonProps> = ({ res, params, onChangeParams }) => {
  const b = res.escenarios.base;
  const u = params.unidadMonetaria;
  const [filterRiesgo, setFilterRiesgo] = useState<'TODOS' | 'ALTO' | 'MEDIO' | 'BAJO'>('TODOS');
  const fichas = b.fichas22.filter((f) => filterRiesgo === 'TODOS' || f.nivelRiesgo === filterRiesgo);

  return (
    <div className="space-y-5">
      <div className="glass-card p-3.5 border border-amber-500/40 bg-amber-950/15 flex items-start gap-2.5 text-xs text-amber-100">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <b>Reclasificación contable obligatoria (Agente 06):</b> La columna denominada &quot;Cuentas por Pagar&quot; en <code>Resumen Hoy.csv</code> ({fmtUnit(b.kpis.compromisosPendPagoHoy, u)}) corresponde matemáticamente a <code>Compromisos − Pagos</code> y representa <b>Compromisos pendientes de pago y/o ejecución</b>. Su separación al cierre entre <b>Cuentas por Pagar (O − P = {fmtUnit(b.kpis.cxpEstimadasCierre, u)})</b> y <b>Reservas Presupuestales potenciales (C − O = {fmtUnit(b.kpis.reservasPotencialesCierre, u)})</b> es una estimación provisional con tasas diferenciadas por grupo de gasto, sujeta al reporte oficial de obligaciones causadas de GOOBI.
        </div>
      </div>

      {/* Controles de tasa de causación + Gráfico 4 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-4 border border-white/10 space-y-3">
          <h3 className="text-sm font-bold text-white">Tasas de Causación Diferenciadas por Grupo de Gasto (Editables)</h3>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <label className="block">
              <span className="text-slate-400">2.1.1 Personal ({Math.round(params.tasaCausacion211 * 100)}%)</span>
              <input type="range" min={0.5} max={0.99} step={0.01} value={params.tasaCausacion211}
                onChange={(e) => onChangeParams({ ...params, tasaCausacion211: Number(e.target.value) })} className="w-full accent-amber-400" />
            </label>
            <label className="block">
              <span className="text-slate-400">2.1.2 Bienes/Serv ({Math.round(params.tasaCausacion212 * 100)}%)</span>
              <input type="range" min={0.2} max={0.95} step={0.01} value={params.tasaCausacion212}
                onChange={(e) => onChangeParams({ ...params, tasaCausacion212: Number(e.target.value) })} className="w-full accent-amber-400" />
            </label>
            <label className="block">
              <span className="text-slate-400">2.3 Inversión ({Math.round(params.tasaCausacion23 * 100)}%)</span>
              <input type="range" min={0.1} max={0.85} step={0.01} value={params.tasaCausacion23}
                onChange={(e) => onChangeParams({ ...params, tasaCausacion23: Number(e.target.value) })} className="w-full accent-amber-400" />
            </label>
          </div>

          <table className="w-full text-xs text-right mt-2">
            <thead>
              <tr className="border-b border-white/15 text-slate-400">
                <th className="text-left py-1.5">Grupo Presupuestal</th>
                <th className="py-1.5">Part. (%)</th>
                <th className="py-1.5">Causación</th>
                <th className="py-1.5">CxP Est.</th>
                <th className="py-1.5">Reservas</th>
                <th className="py-1.5">Rezago</th>
              </tr>
            </thead>
            <tbody>
              {b.rezagoPorGrupo.map((g) => (
                <tr key={g.grupo} className="border-b border-white/5">
                  <td className="text-left py-1.5 text-white font-medium">{g.nombre}</td>
                  <td className="py-1.5 text-slate-300">{g.participacionPct}%</td>
                  <td className="py-1.5 text-amber-300">{g.tasaCausacionPct}%</td>
                  <td className="py-1.5 text-amber-200">{fmtUnit(g.cxpEstimadas, u)}</td>
                  <td className="py-1.5 text-purple-300">{fmtUnit(g.reservasPotenciales, u)}</td>
                  <td className="py-1.5 text-white font-bold">{fmtUnit(g.rezagoEstimado, u)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Chart04RezagoComposition res={res} unit={u} />
      </div>

      {/* Matriz integral de 22 recursos */}
      <div className="glass-card p-4 border border-white/10 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-white">Fichas Financieras de Cierre — 22 Fuentes de Financiación (Sin Subsidio Cruzado)</h3>
          <div className="flex gap-1.5 text-xs">
            {(['TODOS', 'ALTO', 'MEDIO', 'BAJO'] as const).map((r) => (
              <button key={r} onClick={() => setFilterRiesgo(r)}
                className={`px-2.5 py-1 rounded border ${filterRiesgo === r ? 'bg-yellow-400 text-slate-950 font-bold border-yellow-400' : 'bg-white/5 text-slate-300 border-white/10'}`}>
                {r}
              </button>
            ))}
          </div>
        </div>
        <table className="w-full text-[11px] text-right">
          <thead>
            <tr className="border-b border-white/15 text-slate-400">
              <th className="text-left py-2 px-1.5">Recurso</th>
              <th className="py-2 px-1.5">Aforo</th>
              <th className="py-2 px-1.5">Recaudo Cierre</th>
              <th className="py-2 px-1.5">Comp. Cierre</th>
              <th className="py-2 px-1.5">Pagos Cierre</th>
              <th className="py-2 px-1.5">CxP Est.</th>
              <th className="py-2 px-1.5">Reservas</th>
              <th className="py-2 px-1.5">Rezago</th>
              <th className="py-2 px-1.5">Caja Cierre</th>
              <th className="py-2 px-1.5">Disp. Post-Rez.</th>
              <th className="text-center py-2 px-1.5">Riesgo</th>
            </tr>
          </thead>
          <tbody>
            {fichas.map((f) => (
              <tr key={f.recurso} className={`border-b border-white/5 ${f.nivelRiesgo === 'ALTO' ? 'bg-rose-500/10' : 'hover:bg-white/5'}`}>
                <td className="text-left py-1.5 px-1.5">
                  <div className="font-bold text-white">R{f.recurso} — {f.nombre}</div>
                  <div className="text-[10px] text-slate-400">{f.tipoDestinacion} · Nómina: {f.compatibleNomina}</div>
                </td>
                <td className="py-1.5 px-1.5 text-slate-300">{fmtUnit(f.aforoVigente, u)}</td>
                <td className="py-1.5 px-1.5 text-sky-300">{fmtUnit(f.recaudoCierre, u)}</td>
                <td className="py-1.5 px-1.5 text-slate-200">{fmtUnit(f.compromisosCierre, u)}</td>
                <td className="py-1.5 px-1.5 text-amber-200">{fmtUnit(f.pagosCierre, u)}</td>
                <td className="py-1.5 px-1.5 text-amber-300">{fmtUnit(f.cxpEstimadasCierre, u)}</td>
                <td className="py-1.5 px-1.5 text-purple-300">{fmtUnit(f.reservasPotencialesCierre, u)}</td>
                <td className="py-1.5 px-1.5 font-semibold text-white">{fmtUnit(f.rezagoTotalCierre, u)}</td>
                <td className={`py-1.5 px-1.5 font-semibold ${f.cajaProyectadaCierre < 0 ? 'text-rose-400' : 'text-yellow-300'}`}>{fmtUnit(f.cajaProyectadaCierre, u)}</td>
                <td className={`py-1.5 px-1.5 font-bold ${f.dispNetaPostRezago < 0 ? 'text-rose-400' : 'text-sky-300'}`}>{fmtUnit(f.dispNetaPostRezago, u)}</td>
                <td className="text-center py-1.5 px-1.5">
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${badgeEstado(f.nivelRiesgo)}`}>{f.nivelRiesgo}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
 * SECCIÓN E — REAFOROS Y MODIFICACIONES PRESUPUESTALES (PROYECTO ACUERDO CSU)
 * ============================================================================ */
export const SeccionEReaforosCSU: React.FC<CommonProps> = ({ res, params, onChangeParams }) => {
  const b = res.escenarios.base;
  const u = params.unidadMonetaria;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart08ReaforosRequired res={res} unit={u} />
        <div className="glass-card p-4 border border-amber-500/35 space-y-3">
          <h3 className="text-sm font-bold text-white">Contexto Normativo — Proyecto de Acuerdo CSU (Diciembre 2026)</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            El Proyecto de Acuerdo ante el Honorable Consejo Superior Universitario facultaría al Rector durante diciembre de 2026 para efectuar adiciones, reducciones, traslados y reaforos requeridos para el cierre fiscal.
            <b> Aclaración financiera obligatoria:</b> un reaforo o traslado armoniza el presupuesto con el recaudo efectivo, pero <b>no crea por sí mismo nuevo efectivo bancario</b>. No se asume aprobado sin acto administrativo definitivo.
          </p>
          <div className="flex flex-wrap gap-4 text-xs pt-2 border-t border-white/10">
            <label className="flex items-center gap-2 cursor-pointer text-slate-200">
              <input type="checkbox" checked={params.aprobacionAcuerdoCsu}
                onChange={(e) => onChangeParams({ ...params, aprobacionAcuerdoCsu: e.target.checked })} className="accent-amber-400" />
              Simular Acuerdo CSU aprobado
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-slate-200">
              <input type="checkbox" checked={params.inclusionReaforosEnAforoDef}
                onChange={(e) => onChangeParams({ ...params, inclusionReaforosEnAforoDef: e.target.checked })} className="accent-amber-400" />
              Incorporar reaforos al Aforo Definitivo
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs pt-2">
            <div className="p-2.5 rounded bg-white/5">
              <div className="text-slate-400">Exceso Materializado Hoy (9 rec.)</div>
              <div className="text-base font-extrabold text-yellow-300">{fmtUnit(b.kpis.excesoRecaudoHoy, u)}</div>
            </div>
            <div className="p-2.5 rounded bg-white/5">
              <div className="text-slate-400">Reaforo Potencial al Cierre</div>
              <div className="text-base font-extrabold text-sky-300">{fmtUnit(b.kpis.reaforoPotencialCierre, u)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card p-4 border border-white/10 overflow-x-auto">
        <h3 className="text-sm font-bold text-white mb-3">Matriz de Reaforos Identificados (Resumen Hoy.csv — 9 Recursos con Sobreejecución)</h3>
        <table className="w-full text-xs text-right">
          <thead>
            <tr className="border-b border-white/15 text-slate-400">
              <th className="text-left py-2 px-2">Recurso</th>
              <th className="py-2 px-2">Aforo Vigente</th>
              <th className="py-2 px-2">Recaudo Acum.</th>
              <th className="py-2 px-2">Ejec. (%)</th>
              <th className="py-2 px-2">Exceso Materializado</th>
              <th className="py-2 px-2">Rec. Pend. Dic</th>
              <th className="py-2 px-2">Reaforo Pot. Cierre</th>
              <th className="py-2 px-2">Aforo Simulado</th>
              <th className="text-left py-2 px-2">Estado Trámite</th>
            </tr>
          </thead>
          <tbody>
            {b.reaforos.map((r) => (
              <tr key={r.recurso} className="border-b border-white/5 hover:bg-white/5">
                <td className="text-left py-2 px-2 font-bold text-white">
                  R{r.recurso} — {r.nombre}
                  {r.aforoCeroConRecaudo && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">AFORO $0</span>}
                </td>
                <td className="py-2 px-2 text-slate-300">{fmtUnit(r.aforoVigente, u)}</td>
                <td className="py-2 px-2 text-sky-300">{fmtUnit(r.recaudoAcumulado, u)}</td>
                <td className="py-2 px-2 text-amber-300">{r.ejecucionPct !== null ? `${r.ejecucionPct}%` : 'Sin aforo'}</td>
                <td className="py-2 px-2 font-bold text-yellow-300">{fmtUnit(r.excesoMaterializado, u)}</td>
                <td className="py-2 px-2 text-slate-300">{fmtUnit(r.recaudoPendienteDic, u)}</td>
                <td className="py-2 px-2 font-bold text-sky-300">{fmtUnit(r.reaforoPotencialCierre, u)}</td>
                <td className="py-2 px-2 text-slate-200">{fmtUnit(r.aforoAjustadoSimulado, u)}</td>
                <td className="text-left py-2 px-2 text-[11px] text-amber-200">{r.estadoTramite}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
 * SECCIÓN F — LIQUIDEZ, COBERTURA, ALERTAS DE DÉFICIT Y BALANCE 2027
 * ============================================================================ */
export const SeccionFLiquidezCobertura: React.FC<CommonProps> = ({ res, params }) => {
  const b = res.escenarios.base;
  const k = b.kpis;
  const u = params.unidadMonetaria;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-card p-4 border border-sky-500/30">
          <div className="text-xs text-slate-400">Índice Cobertura de Pagos (Rec / Pag)</div>
          <div className="text-2xl font-extrabold text-white mt-1">{k.coberturaPagosPct}%</div>
          <div className="text-[11px] text-slate-400 mt-1">Umbral óptimo: ≥ {params.umbralCoberturaOptima}%</div>
        </div>
        <div className="glass-card p-4 border border-amber-500/30">
          <div className="text-xs text-slate-400">Índice Cobertura Nómina Dic (Caja Compat. / Nómina)</div>
          <div className="text-2xl font-extrabold text-yellow-300 mt-1">{k.coberturaNominaPct}%</div>
          <div className="text-[11px] text-slate-400 mt-1">Inversión excluida (R12, R15, R16.*, R40 = $0)</div>
        </div>
        <div className="glass-card p-4 border border-purple-500/30">
          <div className="text-xs text-slate-400">Índice Cobertura del Rezago (Caja 31-Dic / Rezago)</div>
          <div className="text-2xl font-extrabold text-sky-300 mt-1">{k.coberturaRezagoPct}%</div>
          <div className="text-[11px] text-slate-400 mt-1">Disp. neta post-rezago: {fmtUnit(k.dispNetaPostRezago, u)}</div>
        </div>
      </div>

      {/* Alertas de fuentes en déficit */}
      <div className="glass-card p-4 border border-rose-500/40 bg-rose-950/15 overflow-x-auto">
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          <h3 className="text-sm font-bold text-rose-200">
            Fuentes con Déficit al Corte o al Cierre ({b.alertasDeficit.length} fuentes · Brecha Aislada: {fmtUnit(k.brechaFuentesDeficitarias, u)})
          </h3>
        </div>
        <p className="text-[11px] text-rose-100/80 mb-3">
          Principio de especialización presupuestal: los excedentes de otras fuentes NO compensan automáticamente los faltantes aquí reportados. Convenios (R33/R34) sujetos a recaudo efectivo (Acuerdo 060 de 2017).
        </p>
        <table className="w-full text-xs text-right">
          <thead>
            <tr className="border-b border-rose-500/25 text-rose-200/80">
              <th className="text-left py-2 px-2">Fuente</th>
              <th className="py-2 px-2">Disponible Hoy</th>
              <th className="py-2 px-2">Caja Hoy (Teór.)</th>
              <th className="py-2 px-2">Caja Proy. 31-Dic</th>
              <th className="py-2 px-2">Disp. Post-Rezago</th>
            </tr>
          </thead>
          <tbody>
            {b.alertasDeficit.map((a) => (
              <tr key={a.recurso} className="border-b border-rose-500/15">
                <td className="text-left py-2 px-2 font-bold text-white">R{a.recurso} — {a.nombre}</td>
                <td className={`py-2 px-2 ${a.dispHoy < 0 ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>{fmtUnit(a.dispHoy, u)}</td>
                <td className={`py-2 px-2 ${a.cajaHoy < 0 ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>{fmtUnit(a.cajaHoy, u)}</td>
                <td className={`py-2 px-2 ${a.cajaProyCierre < 0 ? 'text-rose-400 font-bold' : 'text-amber-300'}`}>{fmtUnit(a.cajaProyCierre, u)}</td>
                <td className="py-2 px-2 text-rose-400 font-extrabold">{fmtUnit(a.dispPostRezago, u)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart06RiskMatrixByResource res={res} unit={u} />
        <Chart10Balance2027ByCategory res={res} unit={u} />
      </div>
    </div>
  );
};

/* ============================================================================
 * SECCIÓN G — ESCENARIOS, SIMULADOR (14 PALANCAS), ESTRÉS Y PUNTO DE QUIEBRE
 * ============================================================================ */
export const SeccionGEscenariosSensibilidad: React.FC<CommonProps> = ({ res, params, onChangeParams }) => {
  const u = params.unidadMonetaria;
  return (
    <div className="space-y-5">
      {/* Simulador interactivo de parámetros */}
      <div className="glass-card p-4 border border-yellow-500/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-yellow-400" />
            <h3 className="text-sm font-bold text-white">Simulador Interactivo de Sensibilidad — Cierre Fiscal 2026 (Recálculo Instantáneo)</h3>
          </div>
          <button
            onClick={() => onChangeParams({ ...DEFAULT_CIERRE_FISCAL_PARAMS, unidadMonetaria: params.unidadMonetaria })}
            className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-xs text-slate-200 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restablecer valores base
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="p-2.5 rounded bg-white/5 block">
            <span className="text-slate-300 font-semibold">Factor Recaudo Pend. Dic ({Math.round(params.factorRecaudoPendienteDic * 100)}%)</span>
            <input type="range" min={0.4} max={1.5} step={0.05} value={params.factorRecaudoPendienteDic}
              onChange={(e) => onChangeParams({ ...params, factorRecaudoPendienteDic: Number(e.target.value) })} className="w-full mt-1 accent-yellow-400" />
          </label>
          <label className="p-2.5 rounded bg-white/5 block">
            <span className="text-slate-300 font-semibold">Recaudo Gratuidad R10.5 ({Math.round(params.tasaRecaudoGratuidadDic * 100)}%)</span>
            <input type="range" min={0} max={1} step={0.05} value={params.tasaRecaudoGratuidadDic}
              onChange={(e) => onChangeParams({ ...params, tasaRecaudoGratuidadDic: Number(e.target.value) })} className="w-full mt-1 accent-yellow-400" />
          </label>
          <label className="p-2.5 rounded bg-white/5 block">
            <span className="text-slate-300 font-semibold">Recaudo Convenios R33/34 ({Math.round(params.tasaRecaudoConveniosDic * 100)}%)</span>
            <input type="range" min={0} max={0.8} step={0.05} value={params.tasaRecaudoConveniosDic}
              onChange={(e) => onChangeParams({ ...params, tasaRecaudoConveniosDic: Number(e.target.value) })} className="w-full mt-1 accent-yellow-400" />
          </label>
          <label className="p-2.5 rounded bg-white/5 block">
            <span className="text-slate-300 font-semibold">Tasa Pago Compromisos ({Math.round(params.tasaPagoCompromisosPendientes * 100)}%)</span>
            <input type="range" min={0.25} max={0.85} step={0.05} value={params.tasaPagoCompromisosPendientes}
              onChange={(e) => onChangeParams({ ...params, tasaPagoCompromisosPendientes: Number(e.target.value) })} className="w-full mt-1 accent-yellow-400" />
          </label>
          <label className="p-2.5 rounded bg-white/5 block">
            <span className="text-slate-300 font-semibold">Compromisos Pend. No-Nóm ({Math.round(params.tasaCompromisoPendienteDic * 100)}%)</span>
            <input type="range" min={0.05} max={0.6} step={0.05} value={params.tasaCompromisoPendienteDic}
              onChange={(e) => onChangeParams({ ...params, tasaCompromisoPendienteDic: Number(e.target.value) })} className="w-full mt-1 accent-sky-400" />
          </label>
          <label className="p-2.5 rounded bg-white/5 block">
            <span className="text-slate-300 font-semibold">Realización Inversión Dic ({Math.round(params.tasaRealizacionInversionDic * 100)}%)</span>
            <input type="range" min={0.05} max={0.6} step={0.05} value={params.tasaRealizacionInversionDic}
              onChange={(e) => onChangeParams({ ...params, tasaRealizacionInversionDic: Number(e.target.value) })} className="w-full mt-1 accent-sky-400" />
          </label>
          <label className="p-2.5 rounded bg-white/5 block">
            <span className="text-slate-300 font-semibold">Desplazamiento Causación ({params.ajusteTasaCausacionPp >= 0 ? '+' : ''}{Math.round(params.ajusteTasaCausacionPp * 100)} pp)</span>
            <input type="range" min={-0.25} max={0.25} step={0.05} value={params.ajusteTasaCausacionPp}
              onChange={(e) => onChangeParams({ ...params, ajusteTasaCausacionPp: Number(e.target.value) })} className="w-full mt-1 accent-amber-400" />
          </label>
          <label className="p-2.5 rounded bg-white/5 block">
            <span className="text-slate-300 font-semibold">Nómina Diciembre ($M)</span>
            <input type="number" step={1000} value={Math.round(params.nominaDicTotal / 1_000_000)}
              onChange={(e) => onChangeParams({ ...params, nominaDicTotal: Math.max(0, Number(e.target.value) || 0) * 1_000_000 })}
              className="mt-1 w-full bg-slate-900 border border-white/15 rounded px-2 py-1 text-white font-bold" />
          </label>
        </div>
      </div>

      {/* Comparación de 3 Escenarios + Gráfico 7 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Chart07ScenarioComparison res={res} unit={u} />
        <div className="glass-card p-4 border border-white/10 overflow-x-auto">
          <h3 className="text-sm font-bold text-white mb-3">Comparativo de Escenarios (Conservador · Base · Favorable)</h3>
          <table className="w-full text-xs text-right">
            <thead>
              <tr className="border-b border-white/15 text-slate-400">
                <th className="text-left py-2">Variable de Cierre</th>
                <th className="py-2 text-rose-300">Conservador</th>
                <th className="py-2 text-yellow-300">Base</th>
                <th className="py-2 text-sky-300">Favorable</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Recaudo Cierre', 'recaudoCierre'],
                ['Compromisos Cierre', 'compromisosCierre'],
                ['Pagos Cierre', 'pagosCierre'],
                ['Caja Proyectada 31-Dic', 'cajaProyectadaCierre'],
                ['Rezago Total (C−P)', 'rezagoTotalCierre'],
                ['CxP Estimadas (O−P)', 'cxpEstimadasCierre'],
                ['Reservas Potenciales (C−O)', 'reservasPotencialesCierre'],
                ['Disp. Neta Post-Rezago', 'dispNetaPostRezago'],
                ['Brecha Fuentes Déficit', 'brechaFuentesDeficitarias'],
              ].map(([lbl, key]) => (
                <tr key={key} className="border-b border-white/5">
                  <td className="text-left py-1.5 text-slate-200">{lbl}</td>
                  <td className="py-1.5 text-rose-200">{fmtUnit((res.escenarios.conservador.kpis as any)[key], u)}</td>
                  <td className="py-1.5 font-bold text-white">{fmtUnit((res.escenarios.base.kpis as any)[key], u)}</td>
                  <td className="py-1.5 text-sky-200">{fmtUnit((res.escenarios.favorable.kpis as any)[key], u)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pruebas de Estrés (8) */}
      <div className="glass-card p-4 border border-white/10 overflow-x-auto">
        <h3 className="text-sm font-bold text-white mb-2">Matriz de Pruebas de Estrés (Sensibilidad de Liquidez y Rezago)</h3>
        <table className="w-full text-xs text-right">
          <thead>
            <tr className="border-b border-white/15 text-slate-400">
              <th className="text-left py-2 px-2">Choque Simulado</th>
              <th className="py-2 px-2">Recaudo Cierre</th>
              <th className="py-2 px-2">Caja 31-Dic</th>
              <th className="py-2 px-2">Rezago Total</th>
              <th className="py-2 px-2">CxP Est.</th>
              <th className="py-2 px-2">Disp. Post-Rezago</th>
              <th className="py-2 px-2">Cob. Nómina</th>
              <th className="py-2 px-2">Fuentes (-)</th>
            </tr>
          </thead>
          <tbody>
            {res.pruebasEstres.map((st) => (
              <tr key={st.escenario} className="border-b border-white/5 hover:bg-white/5">
                <td className="text-left py-1.5 px-2 text-white font-medium">{st.escenario}</td>
                <td className="py-1.5 px-2 text-slate-300">{fmtUnit(st.recaudoCierre, u)}</td>
                <td className="py-1.5 px-2 text-yellow-300">{fmtUnit(st.cajaCierre, u)}</td>
                <td className="py-1.5 px-2 text-purple-300">{fmtUnit(st.rezagoTotal, u)}</td>
                <td className="py-1.5 px-2 text-amber-300">{fmtUnit(st.cxpEstimadas, u)}</td>
                <td className={`py-1.5 px-2 font-bold ${st.dispPostRezago < 0 ? 'text-rose-400' : 'text-sky-300'}`}>{fmtUnit(st.dispPostRezago, u)}</td>
                <td className="py-1.5 px-2 text-slate-200">{st.coberturaNominaPct}%</td>
                <td className="py-1.5 px-2 text-rose-300 font-bold">{st.fuentesEnDeficit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
 * SECCIÓN H — AUDITORÍA (9 AGENTES, 15 VALIDACIONES, CONCILIACIÓN 3 CSV, INFORME 19 SECCIONES)
 * ============================================================================ */
export const SeccionHAuditoriaInforme19: React.FC<
  CommonProps & { onUploadResumenHoy: (file: File) => void; resumenUploadError?: string | null; resumenFileName: string }
> = ({ res, params, onUploadResumenHoy, resumenUploadError, resumenFileName }) => {
  const u = params.unidadMonetaria;
  const rec = res.reconciliacion;

  return (
    <div className="space-y-5">
      {/* Carga viva de Resumen Hoy.csv y exportación 19 secciones */}
      <div className="glass-card p-4 border border-sky-500/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">Fuente Consolidada Activa: <code>{resumenFileName}</code></h3>
          <p className="text-[11px] text-slate-400">
            Al cargar una nueva versión de <code>Resumen Hoy.csv</code>, todo el tablero, rezago, escenarios y 15 validaciones se recalculan dinámicamente.
          </p>
          {resumenUploadError && (
            <div className="mt-2 text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 px-2.5 py-1.5 rounded">
              {resumenUploadError}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white font-semibold cursor-pointer flex items-center gap-1.5 border border-white/15">
            <Upload className="w-3.5 h-3.5" /> Cargar Resumen Hoy.csv
            <input type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && onUploadResumenHoy(e.target.files[0])} />
          </label>
          <button onClick={() => exportCierreFiscalExcelWithFormulas(res)}
            className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/30 text-xs font-semibold flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Excel (.xlsx)
          </button>
          <button onClick={() => exportCierreFiscalWord19Secciones(res)}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Word 19 Secciones
          </button>
          <button onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 border border-white/15 text-xs font-semibold flex items-center gap-1.5">
            <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Puentes forenses de conciliación 3 CSV */}
      <div className="glass-card p-4 border border-white/10 space-y-3">
        <h3 className="text-sm font-bold text-white">Agente 01 — Conciliación Forense de los 3 Archivos CSV (Sin Equilibrio Artificial)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded bg-white/5 border border-white/10">
            <div className="text-slate-400">Aprop. Gastos − Aforo Det.</div>
            <div className="text-base font-extrabold text-amber-300">{fmtUnit(rec.diffApropVsAforoDet, u)}</div>
            <div className="text-[11px] text-slate-300 mt-1">100% PRESUPUESTO - SGR (R15). No es déficit.</div>
          </div>
          <div className="p-3 rounded bg-white/5 border border-white/10">
            <div className="text-slate-400">Aforo Det. − Aforo Resumen Hoy</div>
            <div className="text-base font-extrabold text-amber-300">{fmtUnit(rec.diffAforoDetVsRh, u)}</div>
            <div className="text-[11px] text-slate-300 mt-1">Exactamente R31 (+$25,73 M) + R33 (+$350,52 M).</div>
          </div>
          <div className="p-3 rounded bg-white/5 border border-white/10">
            <div className="text-slate-400">Recaudo RH − Ing. Mensuales</div>
            <div className="text-base font-extrabold text-sky-300">{fmtUnit(rec.diffRecaudoRhVsMensual, u)}</div>
            <div className="text-[11px] text-slate-300 mt-1">Rec. Balance 1.2.10.* ({fmtUnit(rec.recursosBalanceAforo, u)}) + cruce R32↔R33 (~$8.760 M).</div>
          </div>
          <div className="p-3 rounded bg-white/5 border border-white/10">
            <div className="text-slate-400">Gastos Mens. − Compromisos RH</div>
            <div className="text-base font-extrabold text-sky-300">{fmtUnit(rec.diffGastosVsCompromiso, u)}</div>
            <div className="text-[11px] text-slate-300 mt-1">Desvío 0,08% (SGR $120 M): prueba que CSV Gastos = Compromisos.</div>
          </div>
        </div>
      </div>

      {/* 9 Agentes Especializados */}
      <div className="glass-card p-4 border border-white/10">
        <h3 className="text-sm font-bold text-white mb-3">Arquitectura Multiagente Activa (9 Agentes Especializados)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {res.agentes9.map((ag) => (
            <div key={ag.id} className="p-3 rounded-lg bg-white/5 border border-white/10 text-xs">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-bold text-yellow-300">{ag.id}</span>
                <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${badgeEstado(ag.estado)}`}>{ag.estado}</span>
              </div>
              <div className="font-semibold text-white mb-1">{ag.nombre}</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">{ag.resumen}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 15 Validaciones Automáticas (Agente 09) */}
      <div className="glass-card p-4 border border-white/10 overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white">Agente 09 — 15 Validaciones Automáticas Obligatorias (Control Bloqueante)</h3>
          <span className={`text-xs px-2.5 py-1 rounded border font-bold ${res.bloqueoPublicacion ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-sky-500/15 text-sky-300 border-sky-500/30'}`}>
            {res.bloqueoPublicacion ? 'PUBLICACIÓN BLOQUEADA' : '0 FALLOS BLOQUEANTES'}
          </span>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-white/15 text-slate-400 text-left">
              <th className="py-2 px-2">ID</th>
              <th className="py-2 px-2">Regla de Validación</th>
              <th className="py-2 px-2">Estado</th>
              <th className="py-2 px-2">Evidencia Cuantitativa</th>
            </tr>
          </thead>
          <tbody>
            {res.validaciones15.map((v) => (
              <tr key={v.id} className="border-b border-white/5">
                <td className="py-1.5 px-2 font-mono text-yellow-300">{v.id}</td>
                <td className="py-1.5 px-2 font-semibold text-white">{v.regla}</td>
                <td className="py-1.5 px-2">
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-bold inline-flex items-center gap-1 ${badgeEstado(v.estado)}`}>
                    {v.estado === 'APROBADO' && <CheckCircle2 className="w-3 h-3" />}
                    {v.estado}
                  </span>
                </td>
                <td className="py-1.5 px-2 text-slate-300">{v.detalle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
