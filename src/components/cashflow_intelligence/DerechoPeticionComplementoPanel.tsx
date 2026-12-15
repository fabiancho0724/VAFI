import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Info,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { CompactBudgetLine } from '../../lib/cashFlowIntelligenceEngine';
import { CierreFiscal2026ResultTS, fmtUnit } from '../../lib/cierreFiscal2026Engine';
import {
  buildDerechoPeticionComplement,
  DEFAULT_DP_COMPLEMENT_PARAMS,
  DerechoPeticionComplementParams,
  exportAnexoDerechoPeticionExcel,
  exportOficioComplementoWord,
  OFICIO_2DIC_BASE,
} from '../../lib/derechoPeticionComplementEngine';

interface Props {
  cierre: CierreFiscal2026ResultTS;
  budgetLines: CompactBudgetLine[];
  unit: 'MILLONES' | 'COP';
}

type SubView = 'num11' | 'num5' | 'num10' | 'matriz16' | 'incidencia2027';

const statusBadge = (st: string) => {
  if (st === 'INCOMPLETO') return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  if (st === 'PARCIAL') return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  if (st === 'SATISFECHO') return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
  return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
};

export const DerechoPeticionComplementoPanel: React.FC<Props> = ({ cierre, budgetLines, unit }) => {
  const [dpParams, setDpParams] = useState<DerechoPeticionComplementParams>(DEFAULT_DP_COMPLEMENT_PARAMS);
  const [subView, setSubView] = useState<SubView>('num11');
  const [filterEstado, setFilterEstado] = useState<'TODOS' | 'INCOMPLETO' | 'PARCIAL' | 'EXISTENCIA_Y_FORMATOS'>('TODOS');
  const [filterFuentes, setFilterFuentes] = useState<'TODAS' | 'HABILITADAS' | 'RESTRINGIDAS'>('TODAS');

  const dp = useMemo(
    () => buildDerechoPeticionComplement(cierre, budgetLines, dpParams),
    [cierre, budgetLines, dpParams]
  );

  const c11 = dp.conciliacionNum11;
  const f = (v: number) => fmtUnit(v, unit);

  const filteredNumerales = dp.numerales16.filter(
    (n) => filterEstado === 'TODOS' || n.estadoOficio2Dic === filterEstado
  );

  const filteredFlujo5 = dp.flujoQ4PorFuenteNum5.filter(
    (r) =>
      filterFuentes === 'TODAS' ||
      (filterFuentes === 'HABILITADAS' ? r.habilitadaFuncionamiento : !r.habilitadaFuncionamiento)
  );

  return (
    <div className="space-y-5">
      {/* Encabezado Institucional del Oficio 2 de diciembre de 2026 */}
      <div className="glass-card p-5 border border-amber-500/40 bg-amber-950/15 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                COMPLEMENTO DERECHO DE PETICIÓN · OFICIO 2 DE DICIEMBRE DE 2026
              </span>
              <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/35">
                3 Incompletos prioritarios (Num. 5, 10 y 11)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-200 border border-amber-500/30">
                11 Parciales · 1 Satisfecho · 1 Existencia (Num. 16)
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-white">
              Respuesta Complementaria al Consejero Superior {OFICIO_2DIC_BASE.peticionario}
            </h2>
            <p className="text-xs text-slate-300">
              Complementa exclusivamente los puntos pendientes de la respuesta del 1 de diciembre a la petición del 11 de noviembre de 2026, con soporte para la sesión extraordinaria del 4 de diciembre, el cierre fiscal 2026 y el Proyecto de Presupuesto 2027 ({f(OFICIO_2DIC_BASE.presupuesto2027SinUnisalud)} sin UNISALUD).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => exportOficioComplementoWord(dp, dpParams)}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" /> Oficio Word (.doc)
            </button>
            <button
              onClick={() => exportAnexoDerechoPeticionExcel(dp)}
              className="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Anexo Excel Fórmulas
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 border border-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> PDF / Imprimir
            </button>
          </div>
        </div>

        {/* Navegación interna de sub-apartados del complemento */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
          {[
            { id: 'num11', label: '1. Conciliación Neta (Num. 11 — Crítico)' },
            { id: 'num5', label: '2. Flujo Oct–Nov–Dic por Fuente (Num. 5 — Crítico)' },
            { id: 'num10', label: '3. Obligaciones No Laborales (Num. 10 — Crítico)' },
            { id: 'matriz16', label: '4. Respuesta Individual 16 Numerales' },
            { id: 'incidencia2027', label: '5. Presupuesto 2027 (Art. 9) & Declaración Num. 15/16' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubView(t.id as SubView)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-all ${
                subView === t.id
                  ? 'bg-[#ffcc29] text-black border-[#ffcc29] font-bold'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* =====================================================================
       * SUBVISTA 1 — CONCILIACIÓN FINANCIERA NETA DE 4 COMPONENTES (NUMERAL 11)
       * ===================================================================== */}
      {subView === 'num11' && (
        <div className="space-y-4">
          {/* Parámetros editables de la conciliación Numeral 11 */}
          <div className="glass-card p-4 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#ffcc29]" />
                Parámetros Auditables de la Conciliación Numeral 11 (Sin Doble Conteo)
              </h3>
              <button
                onClick={() => setDpParams(DEFAULT_DP_COMPLEMENT_PARAMS)}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-xs text-slate-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Valores oficio 1-dic
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="p-2.5 rounded bg-white/5 block">
                <span className="text-slate-400">Base Líquida Habilitada</span>
                <select
                  value={dpParams.usarBaseTesoreria}
                  onChange={(e) => setDpParams({ ...dpParams, usarBaseTesoreria: e.target.value as any })}
                  className="mt-1 w-full bg-slate-900 border border-white/15 rounded px-2 py-1 text-white"
                >
                  <option value="TABLA2">Tabla 2 ($88.865,8 M)</option>
                  <option value="TABLA3">Tabla 3 ($88.864,8 M)</option>
                </select>
              </label>
              <label className="p-2.5 rounded bg-white/5 block">
                <span className="text-slate-400">Base Costo Laboral Diciembre</span>
                <select
                  value={dpParams.usarBaseCostoLaboral}
                  onChange={(e) => setDpParams({ ...dpParams, usarBaseCostoLaboral: e.target.value as any })}
                  className="mt-1 w-full bg-slate-900 border border-white/15 rounded px-2 py-1 text-white"
                >
                  <option value="TABLA1_74870M">Tabla 1 Respuesta ($74.870,7 M)</option>
                  <option value="PRUDENCIAL_76000M">Parámetro VAFI ($76.000,0 M)</option>
                </select>
              </label>
              <label className="p-2.5 rounded bg-white/5 block">
                <span className="text-slate-400">% Laboral venc. enero 2027 ({Math.round(dpParams.pctAportesVencimientoEnero2027 * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={0.15}
                  step={0.01}
                  value={dpParams.pctAportesVencimientoEnero2027}
                  onChange={(e) => setDpParams({ ...dpParams, pctAportesVencimientoEnero2027: Number(e.target.value) })}
                  className="w-full mt-2 accent-amber-400"
                />
              </label>
              <label className="p-2.5 rounded bg-white/5 block">
                <span className="text-slate-400">Oblig. No Laborales Dic ($M, vacío = CSV)</span>
                <input
                  type="number"
                  placeholder={String(Math.round(dp.totalesNoLaboralesNum10.pagoExigibleDicHabilitadas / 1_000_000))}
                  value={dpParams.obligacionesNoLaboralesDicManual !== null ? Math.round(dpParams.obligacionesNoLaboralesDicManual / 1_000_000) : ''}
                  onChange={(e) =>
                    setDpParams({
                      ...dpParams,
                      obligacionesNoLaboralesDicManual: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) * 1_000_000,
                    })
                  }
                  className="mt-1 w-full bg-slate-900 border border-white/15 rounded px-2 py-1 text-white"
                />
              </label>
            </div>
          </div>

          {/* Tabla formal de Conciliación de 4 Componentes */}
          <div className="glass-card p-4 border border-sky-500/30 overflow-x-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                Tabla Numeral 11. Conciliación Financiera Neta de 4 Componentes (Fuentes Habilitadas de Funcionamiento)
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Comprobante 3550 ($15.701,0 M) excluido de ingresos futuros (cero doble conteo)
              </span>
            </div>

            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/15 text-slate-400">
                  <th className="text-left py-2 px-2">Componente de Conciliación</th>
                  <th className="text-right py-2 px-2">Monto</th>
                  <th className="text-left py-2 px-2">Soporte / Regla Anti-Duplicidad</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-white/5 text-slate-300">
                  <td className="py-2 px-2">Caja total reportada (Tabla 2, respuesta 1-dic)</td>
                  <td className="py-2 px-2 text-right font-mono">{f(c11.cajaTotalTabla2)}</td>
                  <td className="py-2 px-2 text-slate-400">Base bancaria consolidada reportada por Tesorería</td>
                </tr>
                <tr className="border-b border-white/5 text-slate-400">
                  <td className="py-1.5 px-2 pl-6">(−) Convenios ({f(c11.menosConvenios)}), Inversión ({f(c11.menosInversion)}) y DECEVAL ({f(c11.menosDeceval)})</td>
                  <td className="py-1.5 px-2 text-right font-mono text-rose-300">−{f(c11.menosConvenios + c11.menosInversion + c11.menosDeceval)}</td>
                  <td className="py-1.5 px-2">Recursos restringidos ya excluidos (NO se vuelven a descontar abajo)</td>
                </tr>
                <tr className="border-b border-white/15 bg-sky-500/10 font-bold text-white">
                  <td className="py-2 px-2">[1] (+) Saldo líquido habilitado de funcionamiento ({dpParams.usarBaseTesoreria})</td>
                  <td className="py-2 px-2 text-right font-mono text-sky-300">+{f(c11.comp1SaldoLiquidoHabilitado)}</td>
                  <td className="py-2 px-2 text-sky-200">Margen bruto 1-dic frente a Tabla 1 era {f(c11.margenBrutoRespuesta1Dic)}</td>
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-2 px-2 font-semibold text-white">[2] (+) Recaudos pendientes previstos dic (solo fuentes habilitadas)</td>
                  <td className="py-2 px-2 text-right font-mono text-sky-300 font-bold">+{f(c11.comp2RecaudosPrevistosDicHabilitados)}</td>
                  <td className="py-2 px-2 text-slate-300">Excluye adelanto doceava Comprobante 3550 ({f(c11.notaComprobante3550NoDuplicado)}) ya en caja</td>
                </tr>
                <tr className="border-b border-white/5">
                  <td className="py-2 px-2 font-semibold text-white">[3A] (−) Obligaciones laborales exigibles en diciembre</td>
                  <td className="py-2 px-2 text-right font-mono text-rose-300 font-bold">−{f(c11.comp3LaboralExigibleEnDic)}</td>
                  <td className="py-2 px-2 text-slate-300">Nómina, prima de Navidad y prestaciones pagaderas en diciembre</td>
                </tr>
                <tr className="border-b border-white/5 text-amber-200">
                  <td className="py-1.5 px-2 pl-6">[3B] (−) Obligaciones laborales causadas con vencimiento en enero 2027</td>
                  <td className="py-1.5 px-2 text-right font-mono">−{f(c11.comp3LaboralCausadoVencEne2027)}</td>
                  <td className="py-1.5 px-2">Aportes patronales seguridad social / PILA con vencimiento legal en enero</td>
                </tr>
                <tr className="border-b border-white/15">
                  <td className="py-2 px-2 font-semibold text-white">[4] (−) Demás obligaciones exigibles no laborales dic (fuentes habilitadas)</td>
                  <td className="py-2 px-2 text-right font-mono text-rose-300 font-bold">−{f(c11.comp4ObligacionesNoLaboralesDicHabilitadas)}</td>
                  <td className="py-2 px-2 text-slate-300">Calculado desde C−P de fuentes habilitadas ({c11.comp4Origen}) — editable con GOOBI</td>
                </tr>
                <tr className="border-b border-white/10 bg-white/5 font-extrabold text-sm">
                  <td className="py-2.5 px-2 text-white">= RESULTADO NETO CONCILIADO (CAJA EXIGIBLE DICIEMBRE)</td>
                  <td className={`py-2.5 px-2 text-right font-mono ${c11.resultadoNetoConciliadoExigibleDic >= 0 ? 'text-sky-300' : 'text-rose-400'}`}>
                    {f(c11.resultadoNetoConciliadoExigibleDic)}
                  </td>
                  <td className="py-2.5 px-2 text-xs font-normal text-slate-300">[1] + [2] − [3A] − [4]</td>
                </tr>
                <tr className="bg-amber-500/15 font-extrabold text-sm">
                  <td className="py-2.5 px-2 text-yellow-200">= RESULTADO NETO CONCILIADO INTEGRAL (INCL. VENC. ENERO 2027)</td>
                  <td className={`py-2.5 px-2 text-right font-mono ${c11.resultadoNetoConciliadoIntegral >= 0 ? 'text-yellow-300' : 'text-rose-400'}`}>
                    {f(c11.resultadoNetoConciliadoIntegral)}
                  </td>
                  <td className="py-2.5 px-2 text-xs font-normal text-amber-100">[1] + [2] − [3A+3B] − [4]</td>
                </tr>
              </tbody>
            </table>

            <div className="p-3 rounded-lg bg-slate-900/70 border border-white/10 text-xs text-slate-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{c11.dictamenConciliacion}</span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
       * SUBVISTA 2 — FLUJO DE CAJA OCT–NOV–DIC POR FUENTE (NUMERAL 5)
       * ===================================================================== */}
      {subView === 'num5' && (
        <div className="space-y-4">
          <div className="glass-card p-3.5 border border-amber-500/35 bg-amber-950/15 text-xs text-amber-100 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <b>Integridad Temporal (Numeral 5 y Numeral 16):</b> Esta tabla subsana el faltante del Anexo 5 incorporando <b>octubre, noviembre y diciembre</b> con <b>saldo inicial, entradas, salidas (laborales y no laborales) y saldo final por fuente</b>. Se declara expresamente que {dpParams.existiaFlujoFormalOct29 ? 'la versión al 29-oct consta en el soporte del Numeral 15.' : 'NO existía un documento formal de flujo proyectado oct–dic al 29 de octubre; los datos aquí presentados corresponden a la versión actualizada y reconstrucción retrospectiva diferenciada por corte.'}
            </div>
          </div>

          <div className="glass-card p-4 border border-white/10 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-white">Tabla Numeral 5. Flujo de Caja Mensual Q4 (Octubre – Diciembre 2026) por Fuente</h3>
              <div className="flex gap-1.5 text-xs">
                {(['TODAS', 'HABILITADAS', 'RESTRINGIDAS'] as const).map((fl) => (
                  <button
                    key={fl}
                    onClick={() => setFilterFuentes(fl)}
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      filterFuentes === fl ? 'bg-[#ffcc29] text-black font-bold border-[#ffcc29]' : 'bg-white/5 text-slate-300 border-white/10'
                    }`}
                  >
                    {fl}
                  </button>
                ))}
              </div>
            </div>
            <table className="w-full text-[11px] text-right">
              <thead>
                <tr className="border-b border-white/15 text-slate-400">
                  <th className="text-left py-2 px-1.5">Fuente</th>
                  <th className="py-2 px-1.5">Oct Ent.</th>
                  <th className="py-2 px-1.5">Oct Sal.</th>
                  <th className="py-2 px-1.5">Nov Ent.</th>
                  <th className="py-2 px-1.5">Nov Sal.</th>
                  <th className="py-2 px-1.5">Dic S. Ini.</th>
                  <th className="py-2 px-1.5">Dic Ent. Proy.</th>
                  <th className="py-2 px-1.5">Dic Sal. Lab.</th>
                  <th className="py-2 px-1.5">Dic Sal. No Lab.</th>
                  <th className="py-2 px-1.5">Dic S. Final</th>
                </tr>
              </thead>
              <tbody>
                {filteredFlujo5.map((r) => (
                  <tr key={r.recurso} className={`border-b border-white/5 ${r.dicSaldoFinalProy < 0 ? 'bg-rose-500/10' : 'hover:bg-white/5'}`}>
                    <td className="text-left py-1.5 px-1.5">
                      <span className="font-bold text-white">R{r.recurso}</span>{' '}
                      <span className="text-slate-300">{r.nombre}</span>
                      <span className={`ml-1.5 text-[9px] px-1 py-0.5 rounded ${r.habilitadaFuncionamiento ? 'bg-sky-500/20 text-sky-300' : 'bg-amber-500/20 text-amber-300'}`}>
                        {r.habilitadaFuncionamiento ? 'HAB.' : 'RESTR.'}
                      </span>
                    </td>
                    <td className="py-1.5 px-1.5 text-sky-300">{f(r.octEntradas)}</td>
                    <td className="py-1.5 px-1.5 text-slate-300">{f(r.octSalidasPagoEst)}</td>
                    <td className="py-1.5 px-1.5 text-sky-300">{f(r.novEntradas)}</td>
                    <td className="py-1.5 px-1.5 text-slate-300">{f(r.novSalidasPagoEst)}</td>
                    <td className="py-1.5 px-1.5 text-yellow-200">{f(r.dicSaldoInicial)}</td>
                    <td className="py-1.5 px-1.5 text-sky-200">{f(r.dicEntradasProy)}</td>
                    <td className="py-1.5 px-1.5 text-rose-300">{f(r.dicSalidasLaboralProy)}</td>
                    <td className="py-1.5 px-1.5 text-amber-300">{f(r.dicSalidasNoLaboralProy)}</td>
                    <td className={`py-1.5 px-1.5 font-bold ${r.dicSaldoFinalProy < 0 ? 'text-rose-400' : 'text-yellow-300'}`}>{f(r.dicSaldoFinalProy)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
       * SUBVISTA 3 — OBLIGACIONES NO LABORALES E INCIDENCIA EN CAJA (NUMERAL 10)
       * ===================================================================== */}
      {subView === 'num10' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="glass-card p-3.5 border border-white/10">
              <div className="text-slate-400">Total Compromisos Pend. Hoy (C−P)</div>
              <div className="text-lg font-extrabold text-white mt-1">{f(dp.totalesNoLaboralesNum10.totalPendienteInstitucional)}</div>
            </div>
            <div className="glass-card p-3.5 border border-amber-500/30">
              <div className="text-slate-400">Parte No Laboral (Fuentes Habilitadas)</div>
              <div className="text-lg font-extrabold text-amber-300 mt-1">{f(dp.totalesNoLaboralesNum10.totalNoLaboralFuentesHabilitadas)}</div>
            </div>
            <div className="glass-card p-3.5 border border-rose-500/35">
              <div className="text-slate-400">Pago Exigible Dic No Lab. (Habilitadas)</div>
              <div className="text-lg font-extrabold text-rose-300 mt-1">{f(dp.totalesNoLaboralesNum10.pagoExigibleDicHabilitadas)}</div>
            </div>
            <div className="glass-card p-3.5 border border-purple-500/30">
              <div className="text-slate-400">Rezago No Laboral Cierre (CxP/Res.)</div>
              <div className="text-lg font-extrabold text-purple-300 mt-1">{f(dp.totalesNoLaboralesNum10.rezagoNoLaboralCierre)}</div>
            </div>
          </div>

          <div className="glass-card p-4 border border-white/10 overflow-x-auto">
            <h3 className="text-sm font-bold text-white mb-2">
              Tabla Numeral 10. Cuantificación de Obligaciones Pendientes No Laborales e Incidencia en Caja de Diciembre
            </h3>
            <p className="text-[11px] text-slate-400 mb-3">
              Desagregación a partir de <code>Resumen Hoy.csv</code> (<code>C − P = $55.241,0 M</code>) y estructura de rubros no laborales (2.1.2, 2.1.3, 2.1.8, 2.2, 2.3) de <code>Gastos Flujo(1).csv</code>. Sujeta a validación de fechas exactas de vencimiento en el auxiliar de obligaciones causadas de GOOBI.
            </p>
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b border-white/15 text-slate-400">
                  <th className="text-left py-2 px-2">Fuente</th>
                  <th className="text-center py-2 px-2">Tipo</th>
                  <th className="py-2 px-2">Pend. Hoy (C−P)</th>
                  <th className="py-2 px-2">Est. Laboral</th>
                  <th className="py-2 px-2">Est. No Laboral</th>
                  <th className="py-2 px-2">Incidencia Caja Dic</th>
                  <th className="py-2 px-2">Pasa a Rezago</th>
                </tr>
              </thead>
              <tbody>
                {dp.obligacionesNoLaboralesNum10.map((o) => (
                  <tr key={o.recurso} className="border-b border-white/5 hover:bg-white/5">
                    <td className="text-left py-1.5 px-2 font-bold text-white">R{o.recurso} — {o.nombre}</td>
                    <td className="text-center py-1.5 px-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${o.habilitadaFuncionamiento ? 'bg-sky-500/20 text-sky-300' : 'bg-amber-500/20 text-amber-300'}`}>
                        {o.habilitadaFuncionamiento ? 'Habilitada' : 'Restringida'}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-slate-200">{f(o.compromisosPendPagoHoy)}</td>
                    <td className="py-1.5 px-2 text-slate-400">{f(o.partePersonal211Est)}</td>
                    <td className="py-1.5 px-2 text-amber-300 font-semibold">{f(o.parteNoLaboralPendiente)}</td>
                    <td className="py-1.5 px-2 text-rose-300 font-bold">{f(o.pagoExigibleDicNoLaboralEst)}</td>
                    <td className="py-1.5 px-2 text-purple-300">{f(o.rezagoCierreNoLaboralEst)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
       * SUBVISTA 4 — MATRIZ INDIVIDUAL DE LOS 16 NUMERALES
       * ===================================================================== */}
      {subView === 'matriz16' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">Revisión Individual de los 16 Requerimientos (Sección 5 del Oficio 2 dic)</h3>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { id: 'TODOS', label: 'Todos (16)' },
                { id: 'INCOMPLETO', label: 'Incompletos (5, 10, 11)' },
                { id: 'PARCIAL', label: 'Parciales (11)' },
                { id: 'EXISTENCIA_Y_FORMATOS', label: 'Existencia (16)' },
              ].map((b) => (
                <button
                  key={b.id}
                  onClick={() => setFilterEstado(b.id as any)}
                  className={`px-2.5 py-1 rounded border cursor-pointer ${
                    filterEstado === b.id ? 'bg-[#ffcc29] text-black font-bold border-[#ffcc29]' : 'bg-white/5 text-slate-300 border-white/10'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredNumerales.map((n) => (
              <div
                key={n.numero}
                className={`glass-card p-4 border space-y-2.5 ${
                  n.estadoOficio2Dic === 'INCOMPLETO' ? 'border-rose-500/45 bg-rose-950/10' : 'border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-white/10 text-yellow-300 font-mono text-xs font-bold">
                      NUMERAL {n.numero}
                    </span>
                    <h4 className="text-sm font-bold text-white">{n.titulo}</h4>
                  </div>
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-bold inline-flex items-center gap-1 ${statusBadge(n.estadoOficio2Dic)}`}>
                    {n.estadoOficio2Dic === 'SATISFECHO' ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    {n.estadoOficio2Dic}
                  </span>
                </div>
                <div className="text-[11px] text-amber-200/90 bg-white/5 px-3 py-1.5 rounded border border-white/10">
                  <b>Observación del peticionario (2-dic):</b> {n.observacionPeticionario}
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{n.respuestaComplementaria}</p>
                <div className="flex flex-wrap gap-2">
                  {n.cifrasClave.map((c, i) => (
                    <div key={i} className="px-2.5 py-1 rounded bg-slate-900/80 border border-white/10 text-[11px]">
                      <span className="text-slate-400">{c.label}: </span>
                      <span className="text-sky-300 font-bold">{c.valor}</span>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-slate-400 pt-1 border-t border-white/10 flex flex-wrap justify-between gap-2">
                  <span><b>Soporte:</b> {n.soporteDocumental}</span>
                  <span><b>Limitación:</b> {n.declaracionLimitaciones}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
       * SUBVISTA 5 — INCIDENCIA PRESUPUESTO 2027 (ART. 9) Y DECLARACIÓN NUM. 15/16
       * ===================================================================== */}
      {subView === 'incidencia2027' && (
        <div className="space-y-4">
          <div className="glass-card p-4 border border-sky-500/30 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-sky-400" />
              Sección 6 del Oficio — Incidencia en Presupuesto 2027 ({f(dp.incidencia2027.presupuesto2027SinUnisalud)}) y Delegación Cierre 2026
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded bg-white/5 border border-white/10">
                <div className="text-slate-400">Proyecto Presupuesto 2027 (sin UNISALUD)</div>
                <div className="text-base font-extrabold text-white mt-1">{f(dp.incidencia2027.presupuesto2027SinUnisalud)}</div>
              </div>
              <div className="p-3 rounded bg-white/5 border border-white/10">
                <div className="text-slate-400">Caja Proyectada 31-Dic 2026</div>
                <div className="text-base font-extrabold text-yellow-300 mt-1">{f(dp.incidencia2027.cajaTeoricaCierre2026)}</div>
              </div>
              <div className="p-3 rounded bg-white/5 border border-white/10">
                <div className="text-slate-400">(−) Rezago Total 2026 (CxP + Reservas)</div>
                <div className="text-base font-extrabold text-purple-300 mt-1">−{f(dp.incidencia2027.rezagoTotal2026)}</div>
              </div>
              <div className="p-3 rounded bg-white/5 border border-sky-500/30">
                <div className="text-slate-400">Potencial Excedentes Art. 9 (Fuentes +)</div>
                <div className="text-base font-extrabold text-sky-300 mt-1">{f(dp.incidencia2027.potencialExcedentesArt9FuentesPositivas)}</div>
              </div>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              <b>Distinción obligatoria bajo Artículo 9 (Incorporación ene–feb 2027):</b> {dp.incidencia2027.explicacionArt9}
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              <b>Alcance del Proyecto de Delegación Cierre 2026:</b> {dp.incidencia2027.explicacionDelegacionCierre}
            </p>
          </div>

          {/* Formulario editable de Declaración Expresa Numerales 14, 15 y 16 */}
          <div className="glass-card p-4 border border-amber-500/30 space-y-3">
            <h3 className="text-sm font-bold text-white">
              Editor de Declaraciones Institucionales (Numerales 14, 15 y 16 — Se incrustan al exportar el Oficio Word)
            </h3>
            <label className="flex items-center gap-2 text-xs text-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={dpParams.existiaFlujoFormalOct29}
                onChange={(e) => setDpParams({ ...dpParams, existiaFlujoFormalOct29: e.target.checked })}
                className="accent-amber-400"
              />
              Marcar únicamente si existe un documento formal de flujo mensual oct–dic suscrito el 29 de octubre de 2026 o antes
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <label className="block">
                <span className="text-slate-400">Soporte real disponible al 29 de octubre (Num. 2, 12, 15 y 16)</span>
                <textarea
                  rows={3}
                  value={dpParams.soporteRealOct29}
                  onChange={(e) => setDpParams({ ...dpParams, soporteRealOct29: e.target.value })}
                  className="mt-1 w-full bg-slate-900 border border-white/15 rounded p-2 text-slate-200 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-slate-400">Declaración sobre medidas 2027 y órgano competente (Num. 14)</span>
                <textarea
                  rows={3}
                  value={dpParams.medidasExcepcionales2027}
                  onChange={(e) => setDpParams({ ...dpParams, medidasExcepcionales2027: e.target.value })}
                  className="mt-1 w-full bg-slate-900 border border-white/15 rounded p-2 text-slate-200 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-slate-400">Responsable de elaboración (Num. 15)</span>
                <input
                  type="text"
                  value={dpParams.responsableElaboracion}
                  onChange={(e) => setDpParams({ ...dpParams, responsableElaboracion: e.target.value })}
                  className="mt-1 w-full bg-slate-900 border border-white/15 rounded px-2 py-1.5 text-slate-200"
                />
              </label>
              <label className="block">
                <span className="text-slate-400">Responsable de validación (Num. 15)</span>
                <input
                  type="text"
                  value={dpParams.responsableValidacion}
                  onChange={(e) => setDpParams({ ...dpParams, responsableValidacion: e.target.value })}
                  className="mt-1 w-full bg-slate-900 border border-white/15 rounded px-2 py-1.5 text-slate-200"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
