import React, { useRef } from 'react';
import {
  ShieldAlert,
  Landmark,
  CheckCircle2,
  AlertTriangle,
  Upload,
  FileCheck2,
  Scale,
  Layers,
} from 'lucide-react';
import {
  CashFlowIntelligenceResult,
  TreasuryInputParams,
  fmtCOP,
  fmtCOPM,
} from '../../lib/cashFlowIntelligenceEngine';

export function RisksPanel({ result }: { result: CashFlowIntelligenceResult }) {
  return (
    <div className="space-y-6">
      {/* Heatmap + Concentration + Optimization summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-card p-5 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
            <ShieldAlert size={16} className="text-rose-400" />
            Mapa de Calor de Riesgos (Prob. Cualitativa × Impacto)
          </h3>
          <div className="grid grid-cols-6 gap-1 text-[10px] font-mono">
            <div />
            {[1, 2, 3, 4, 5].map((imp) => (
              <div key={imp} className="text-center text-zinc-400 py-1">Imp {imp}</div>
            ))}
            {[5, 4, 3, 2, 1].map((prob) => (
              <React.Fragment key={prob}>
                <div className="flex items-center justify-end pr-2 text-zinc-400">Prob {prob}</div>
                {[1, 2, 3, 4, 5].map((imp) => {
                  const items = result.riesgos.filter((r) => r.prob === prob && r.imp === imp);
                  const score = prob * imp;
                  const bg =
                    score >= 16 ? 'bg-rose-500/30 border-rose-500/40 text-rose-200' :
                    score >= 10 ? 'bg-amber-500/25 border-amber-500/35 text-amber-200' :
                    'bg-emerald-500/15 border-emerald-500/25 text-emerald-200';
                  return (
                    <div key={`${prob}-${imp}`} className={`min-h-[44px] rounded-lg border p-1 flex flex-wrap gap-1 items-center justify-center ${bg}`}>
                      {items.map((it) => (
                        <span key={it.id} title={it.riesgo} className="px-1 py-0.5 rounded bg-black/50 text-[9px] font-bold">
                          {it.id}
                        </span>
                      ))}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
          <p className="text-[11px] text-zinc-400">
            Nota metodológica (Agente 9): Con n=2 meses observados no se estiman probabilidades estadísticas inferenciales; la clasificación es cualitativa con supuestos explícitos.
          </p>
        </div>

        <div className="lg:col-span-7 glass-card p-5 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase font-mono flex items-center gap-2">
            <Scale size={16} className="text-[#ffcc29]" />
            Indicadores de Concentración, Compatibilidad Normativa y Priorización (Agentes 3 y 11)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-[10px] font-mono text-zinc-400">HHI Ingresos</p>
              <p className="text-lg font-bold font-mono text-rose-300">{result.totales.hhiIngresos.toLocaleString('es-CO')}</p>
              <p className="text-[10px] text-zinc-500">&gt;2.500 Alta conc.</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-[10px] font-mono text-zinc-400">HHI Gastos</p>
              <p className="text-lg font-bold font-mono text-amber-300">{result.totales.hhiGastos.toLocaleString('es-CO')}</p>
              <p className="text-[10px] text-zinc-500">Concentrado en 10.0</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-[10px] font-mono text-zinc-400">Alertas Normativas</p>
              <p className="text-lg font-bold font-mono text-amber-400">{result.compatAlerts.length}</p>
              <p className="text-[10px] text-zinc-500">Inversión en 2.1.x</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-[10px] font-mono text-zinc-400">Reserva Sugerida</p>
              <p className="text-lg font-bold font-mono text-[#38bdf8]">{fmtCOPM(result.totales.reservaMinimaSugerida)}</p>
              <p className="text-[10px] text-zinc-500">15 días gasto rígido</p>
            </div>
          </div>

          {result.compatAlerts.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-1.5">
              <p className="text-xs font-bold text-rose-300 font-mono">Alertas de Compatibilidad Fuente ↔ Gasto (Agente 3)</p>
              {result.compatAlerts.map((a) => (
                <p key={a.id} className="text-xs text-rose-100/90">
                  • Rec <strong>{a.recurso}</strong> ({a.denominacion}) | {a.codigo} | {a.unidad}: <strong>{fmtCOP(a.valor, 2)}</strong> — {a.motivo}
                </p>
              ))}
            </div>
          )}

          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/10 text-xs text-zinc-300 space-y-1">
            <p className="font-bold text-[#ffcc29] font-mono uppercase text-[10px]">Jerarquía de Optimización de Caja (Agente 11 — Solo Asesoría)</p>
            <p>1. Nómina, primas legales y seguridad social (2.1.1) — Inaplazable | 2. Tributos, GMF y cuota de fiscalización (2.1.8) | 3. Servicios públicos y contratos esenciales (2.1.2) | 4. Transferencias y bienestar (2.1.3) | 5. Inversión (2.3) sujeta exclusivamente al saldo bancario de su propia fuente.</p>
          </div>
        </div>
      </div>

      {/* 12-Risk Institutional Matrix Table */}
      <div className="glass-card p-6 space-y-4">
        <h3 className="text-lg font-bold text-white">Matriz Institucional de Riesgos Financieros (12 Riesgos)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
              <tr>
                <th className="p-2.5">ID</th>
                <th className="p-2.5">Riesgo</th>
                <th className="p-2.5">Criticidad</th>
                <th className="p-2.5">Probabilidad</th>
                <th className="p-2.5 text-right">Impacto Est.</th>
                <th className="p-2.5">Fuentes / Unidad</th>
                <th className="p-2.5">Indicador Alerta</th>
                <th className="p-2.5">Acción de Mitigación</th>
                <th className="p-2.5">Responsable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {result.riesgos.map((rk) => (
                <tr key={rk.id} className="hover:bg-white/[0.02]">
                  <td className="p-2.5 font-mono text-[#ffcc29] font-bold">{rk.id}</td>
                  <td className="p-2.5 text-white font-semibold max-w-[220px]">{rk.riesgo}</td>
                  <td className="p-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      rk.criticidad === 'CRITICO' ? 'bg-rose-500/20 text-rose-300' :
                      rk.criticidad === 'ALTO' ? 'bg-amber-500/20 text-amber-300' :
                      'bg-sky-500/20 text-sky-300'
                    }`}>{rk.criticidad}</span>
                  </td>
                  <td className="p-2.5 text-zinc-300">{rk.probTxt}</td>
                  <td className="p-2.5 text-right font-mono tabular-nums text-white">{fmtCOPM(rk.impacto)}</td>
                  <td className="p-2.5 text-zinc-400 max-w-[160px]">{rk.fuente}</td>
                  <td className="p-2.5 text-amber-200/90 max-w-[160px]">{rk.indicador}</td>
                  <td className="p-2.5 text-zinc-300 max-w-[220px]">{rk.mitigacion}</td>
                  <td className="p-2.5 text-zinc-400">{rk.responsable}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TreasuryPanel({
  result,
  treasuryInput,
  onChangeTreasury,
}: {
  result: CashFlowIntelligenceResult;
  treasuryInput: TreasuryInputParams;
  onChangeTreasury: (next: TreasuryInputParams) => void;
}) {
  const t = result.tesoreria;

  return (
    <div className="space-y-6">
      <div className={`p-4 rounded-2xl border flex items-start gap-3 ${t.tieneEstadoBancos ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30'}`}>
        <Landmark className={t.tieneEstadoBancos ? 'text-emerald-400 shrink-0' : 'text-rose-400 shrink-0'} size={20} />
        <div className="text-xs space-y-1">
          <p className="font-bold text-white uppercase font-mono">
            Estado de Conciliación de Tesorería (Agente 7): {t.estadoConciliacion}
          </p>
          <p className="text-zinc-200">
            {t.tieneEstadoBancos
              ? 'Cálculo actualizado en vivo con los saldos bancarios ingresados. Los traslados internos se neutralizan en la consolidación institucional conservando trazabilidad.'
              : 'Los archivos CSV cargados no incluyen extractos bancarios ni saldos iniciales. Por política de integridad financiera NO se asume saldo inicial = $0 y la disponibilidad efectiva se declara explícitamente como «No determinada». Ingrese sus saldos bancarios abajo para conciliar al instante.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Bank Reconciliation Form */}
        <div className="lg:col-span-5 glass-card p-6 space-y-4">
          <h3 className="text-sm font-bold text-[#ffcc29] font-mono uppercase">Parámetros de Conciliación Bancaria</h3>
          <div className="space-y-3 text-xs">
            <div>
              <label className="text-zinc-300 block mb-1">Saldo Inicial Bancario (vacío = No determinado)</label>
              <input
                type="number"
                placeholder="Ingrese saldo inicial bancario real..."
                value={treasuryInput.saldoInicialBancario === null ? '' : treasuryInput.saldoInicialBancario}
                onChange={(e) => onChangeTreasury({ ...treasuryInput, saldoInicialBancario: e.target.value.trim() === '' ? null : Number(e.target.value) })}
                className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-2 font-mono text-white tabular-nums"
              />
            </div>
            <div>
              <label className="text-zinc-300 block mb-1">Saldo Final según Extracto Bancario</label>
              <input
                type="number"
                placeholder="Saldo extracto bancario al corte..."
                value={treasuryInput.saldoFinalBancarioExtracto === null ? '' : treasuryInput.saldoFinalBancarioExtracto}
                onChange={(e) => onChangeTreasury({ ...treasuryInput, saldoFinalBancarioExtracto: e.target.value.trim() === '' ? null : Number(e.target.value) })}
                className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-2 font-mono text-white tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-zinc-400 block mb-1">Mov. No Presupuestales (±)</label>
                <input
                  type="number"
                  value={treasuryInput.movimientosNoPresupuestales}
                  onChange={(e) => onChangeTreasury({ ...treasuryInput, movimientosNoPresupuestales: Number(e.target.value) || 0 })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Ajustes de Tesorería (±)</label>
                <input
                  type="number"
                  value={treasuryInput.ajustesTesoreria}
                  onChange={(e) => onChangeTreasury({ ...treasuryInput, ajustesTesoreria: Number(e.target.value) || 0 })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Traslados Internos (neutralizados)</label>
                <input
                  type="number"
                  value={treasuryInput.trasladosInternos}
                  onChange={(e) => onChangeTreasury({ ...treasuryInput, trasladosInternos: Number(e.target.value) || 0 })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Recursos Destinación Específica</label>
                <input
                  type="number"
                  value={treasuryInput.recursosDestinacionEspecificaBancos}
                  onChange={(e) => onChangeTreasury({ ...treasuryInput, recursosDestinacionEspecificaBancos: Number(e.target.value) || 0 })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">Comprometidos Oblig. Próximas</label>
                <input
                  type="number"
                  value={treasuryInput.recursosComprometidosProximos}
                  onChange={(e) => onChangeTreasury({ ...treasuryInput, recursosComprometidosProximos: Number(e.target.value) || 0 })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                />
              </div>
              <div>
                <label className="text-zinc-400 block mb-1">No Disponibles / Embargos</label>
                <input
                  type="number"
                  value={treasuryInput.recursosNoDisponibles}
                  onChange={(e) => onChangeTreasury({ ...treasuryInput, recursosNoDisponibles: Number(e.target.value) || 0 })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
                />
              </div>
            </div>
            <div>
              <label className="text-zinc-400 block mb-1">Reserva Mínima de Liquidez</label>
              <input
                type="number"
                value={treasuryInput.reservaMinimaLiquidez}
                onChange={(e) => onChangeTreasury({ ...treasuryInput, reservaMinimaLiquidez: Number(e.target.value) || 0 })}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 font-mono text-white"
              />
            </div>
          </div>
        </div>

        {/* Reconciliation & 6-Tier Availability Cascade */}
        <div className="lg:col-span-7 glass-card p-6 space-y-5">
          <h3 className="text-sm font-bold text-white font-mono uppercase flex items-center gap-2">
            <Layers size={16} className="text-[#38bdf8]" />
            Conciliación Bancaria y Clasificación de Disponibilidad (6 Niveles)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-[10px] font-mono text-zinc-400">Saldo Esperado Libros</p>
              <p className="text-base font-bold font-mono text-white mt-1">{fmtCOPM(t.saldoEsperado)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-[10px] font-mono text-zinc-400">Saldo Extracto Bancario</p>
              <p className="text-base font-bold font-mono text-[#38bdf8] mt-1">{fmtCOPM(t.saldoBancarioExtracto)}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <p className="text-[10px] font-mono text-zinc-400">Diferencia Conciliación</p>
              <p className={`text-base font-bold font-mono mt-1 ${t.diferenciaConciliacion && Math.abs(t.diferenciaConciliacion) > 1 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {t.diferenciaConciliacion !== null ? fmtCOP(t.diferenciaConciliacion, 2) : 'No determinada'}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {[
              { n: 'Nivel 1', label: 'Disponibilidad Bruta en Bancos', val: t.disponibilidadBruta, cls: 'text-white' },
              { n: 'Nivel 2', label: '(−) Recursos con Destinación Específica', val: t.destinacionEspecifica, cls: 'text-amber-300' },
              { n: 'Nivel 3', label: '(−) Recursos Comprometidos para Obligaciones Próximas', val: t.comprometidosProximos, cls: 'text-amber-300' },
              { n: 'Nivel 4', label: '(−) Recursos No Disponibles (embargos/restricciones)', val: t.noDisponibles, cls: 'text-rose-300' },
              { n: 'Nivel 5', label: '(=) Disponibilidad Jurídicamente Compatible', val: t.disponibilidadCompatible, cls: 'text-[#38bdf8] font-bold' },
              { n: 'Nivel 6', label: '(=) Disponibilidad Operativa Neta (post-reserva mínima)', val: t.disponibilidadOperativaNeta, cls: 'text-emerald-400 font-bold' },
            ].map((row) => (
              <div key={row.n} className="flex items-center justify-between p-3 rounded-lg bg-black/30 border border-white/5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-[10px] text-[#ffcc29]">{row.n}</span>
                  <span className="text-zinc-200">{row.label}</span>
                </div>
                <span className={`font-mono tabular-nums ${row.cls}`}>{fmtCOP(row.val, 2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function QualityPanel({
  result,
  onUploadCSV,
  uploadStatus,
}: {
  result: CashFlowIntelligenceResult;
  onUploadCSV: (file: File, tipo: 'I' | 'G') => void;
  uploadStatus: string | null;
}) {
  const ingRef = useRef<HTMLInputElement>(null);
  const gasRef = useRef<HTMLInputElement>(null);
  const dIng = result.diagnostics?.ingresos;
  const dGas = result.diagnostics?.gastos;

  return (
    <div className="space-y-6">
      {/* Dynamic Future Month Upload Card */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Upload size={18} className="text-[#38bdf8]" />
              Ingesta Dinámica ETL (Agente 1 — Detección Automática de Codificación y Meses Futuros)
            </h3>
            <p className="text-xs text-zinc-400">
              Soporta MacRoman, UTF-8 y Windows-1252, separador «;» o «,», exclusión automática de filas totalizadoras y lectura automática de columnas nuevas (Valor dic, Valor ene...).
            </p>
          </div>
          <div className="flex gap-2">
            <input ref={ingRef} type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && onUploadCSV(e.target.files[0], 'I')} />
            <input ref={gasRef} type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && onUploadCSV(e.target.files[0], 'G')} />
            <button onClick={() => ingRef.current?.click()} className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold cursor-pointer">
              + Cargar Ingresos CSV
            </button>
            <button onClick={() => gasRef.current?.click()} className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-mono font-bold cursor-pointer">
              + Cargar Gastos CSV
            </button>
          </div>
        </div>
        {uploadStatus && (
          <div className="p-3 rounded-lg bg-sky-500/15 border border-sky-500/30 text-xs font-mono text-sky-200">{uploadStatus}</div>
        )}
      </div>

      {/* File Diagnostics & Reconciliation Bridge */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[
          { title: 'Archivo 1: Ingresos consolidados.csv', d: dIng, color: 'text-emerald-400' },
          { title: 'Archivo 2: Gastos Mensuales.csv', d: dGas, color: 'text-rose-400' },
        ].map(({ title, d, color }) => d && (
          <div key={title} className="glass-card p-5 space-y-3">
            <h4 className={`text-sm font-bold font-mono ${color}`}>{title}</h4>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-black/30"><span className="text-zinc-500 block text-[10px]">Codificación</span><span className="font-mono text-white font-bold">{d.encoding_detected}</span></div>
              <div className="p-2.5 rounded-lg bg-black/30"><span className="text-zinc-500 block text-[10px]">Registros Válidos</span><span className="font-mono text-white font-bold">{d.valid_rows} / {d.total_raw_rows}</span></div>
              <div className="p-2.5 rounded-lg bg-black/30"><span className="text-zinc-500 block text-[10px]">Totales Excluidos</span><span className="font-mono text-amber-300 font-bold">{d.subtotal_total_rows_excluded}</span></div>
              <div className="p-2.5 rounded-lg bg-black/30"><span className="text-zinc-500 block text-[10px]">Valores Negativos</span><span className="font-mono text-amber-300 font-bold">{d.negative_value_rows}</span></div>
              <div className="p-2.5 rounded-lg bg-black/30"><span className="text-zinc-500 block text-[10px]">Dup. Exactos ≠ 0</span><span className="font-mono text-sky-300 font-bold">{d.exact_nonzero_duplicate_groups}</span></div>
              <div className="p-2.5 rounded-lg bg-black/30"><span className="text-zinc-500 block text-[10px]">Filas Vacías</span><span className="font-mono text-zinc-300 font-bold">{d.empty_rows}</span></div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono">
                <thead className="text-zinc-400 border-b border-white/10">
                  <tr>
                    <th className="py-1.5">Mes</th>
                    <th className="py-1.5 text-right">Suma Bruta</th>
                    <th className="py-1.5 text-right">Exclusión Total</th>
                    <th className="py-1.5 text-right">Depurado Exacto</th>
                    <th className="py-1.5 text-right">Diff Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 tabular-nums">
                  {d.reconciliation_bridge?.map((b: any) => (
                    <tr key={b.mes}>
                      <td className="py-1.5 text-white">{b.mes_label}</td>
                      <td className="py-1.5 text-right text-zinc-400">{fmtCOPM(Number(b.suma_bruta_todas_las_filas))}</td>
                      <td className="py-1.5 text-right text-amber-300">{fmtCOPM(Number(b.ajuste_exclusion_filas_totalizadoras))}</td>
                      <td className="py-1.5 text-right text-emerald-300 font-bold">{fmtCOP(Number(b.suma_depurada_registros_validos), 2)}</td>
                      <td className="py-1.5 text-right text-emerald-400">{b.diferencia_contra_control}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Agent 10 Independent Audit Control Table */}
      <div className="glass-card p-6 space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <FileCheck2 size={18} className="text-emerald-400" />
          Auditoría y Control Financiero Independiente (Agente 10)
        </h3>
        <div className="space-y-2">
          {result.auditChecks.map((ck) => (
            <div key={ck.cod} className="p-3 rounded-xl bg-white/[0.02] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                {ck.ok ? <CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> : <AlertTriangle size={16} className="text-amber-400 shrink-0" />}
                <div>
                  <span className="font-mono text-[#ffcc29] font-bold mr-2">{ck.cod}</span>
                  <span className="text-white font-semibold">{ck.name}</span>
                  <p className="text-zinc-400 text-[11px]">{ck.det}</p>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold ${
                ck.estado === 'Validado' ? 'bg-emerald-500/20 text-emerald-300' :
                ck.estado.includes('Pendiente') ? 'bg-rose-500/20 text-rose-300' :
                'bg-amber-500/20 text-amber-300'
              }`}>
                {ck.estado}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Limitations Registry */}
      <div className="glass-card p-5 space-y-2 text-xs text-zinc-300">
        <h4 className="font-bold text-amber-300 font-mono uppercase">Registro Oficial de Limitaciones del Análisis</h4>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Cobertura temporal limitada (n=2):</strong> Solo octubre y noviembre 2026; insuficientes para estacionalidad empírica o modelos ARIMA/SARIMA/Prophet.</li>
          <li><strong>Naturaleza presupuestal vs caja efectiva:</strong> Los CSV no confirman si ingresos son recaudos en banco ni si gastos son compromisos, obligaciones o pagos girados.</li>
          <li><strong>Sin estado de bancos ni cuentas por pagar:</strong> Impide certificar disponibilidad operativa neta, reservas presupuestales y rezagos de vigencia.</li>
          <li><strong>Asimetría de unidades entre archivos:</strong> <code>03 - UNISALUD</code> aparece solo en Ingresos ($0) y <code>PRESUPUESTO - SGR</code> solo en Gastos ($60 M).</li>
          <li><strong>Validación normativa pendiente:</strong> Recursos <code>10.3</code>, <code>14</code>, <code>16.1</code> y <code>16.2</code> pendientes de cargar acto administrativo institucional.</li>
        </ul>
      </div>
    </div>
  );
}
