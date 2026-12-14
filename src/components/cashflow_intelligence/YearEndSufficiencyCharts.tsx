/**
 * 12 VISUALIZACIONES FINANCIERAS OBLIGATORIAS (Sección 13 — Ene–Dic 2026)
 * Diferenciación visual y textual: [EJEC], [PROY], [REF], [RESTR].
 */
import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  ReferenceLine,
} from 'recharts';
import { YearEndSufficiencyResult } from '../../lib/yearEndSufficiencyEngine';

const TOOLTIP_STYLE = {
  backgroundColor: '#09090b',
  borderColor: 'rgba(255,204,41,0.35)',
  borderRadius: 10,
  fontSize: 11,
  color: '#fff',
};

function ChartCard({
  num,
  title,
  subtitle,
  badge,
  note,
  children,
}: {
  num: number;
  title: string;
  subtitle: string;
  badge: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-card p-4 space-y-2.5 border border-white/10">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-white">
            Gráfico {num}. {title}
          </h4>
          <p className="text-[11px] text-zinc-400">{subtitle}</p>
        </div>
        <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono text-zinc-300">
          {badge}
        </span>
      </div>
      <div className="h-60 w-full">{children}</div>
      <p className="text-[10px] text-zinc-500 font-mono border-t border-white/5 pt-1.5">{note}</p>
    </div>
  );
}

/* 1. Ingresos y gastos mensuales de enero a diciembre */
export function Chart01Mensual12M({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={1}
      title="Ingresos y Gastos Mensuales de Enero a Diciembre 2026"
      subtitle="Millones de COP ($M) • Ejecución registrada Ene–Dic + Diciembre Proyectado"
      badge="[EJEC] vs [PROY]"
      note="Fuente: Ingresos Flujo.csv y Gastos Flujo.csv (ex-UNISALUD). Pico de enero en gastos ($88.736 M) refleja compromisos anuales."
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={res.charts12.c1_mensual12m} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="mes" tick={{ fill: '#a1a1aa', fontSize: 9 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
          <Bar dataKey="ingresosM" name="Ingresos ($M)" fill="#10b981" radius={[3, 3, 0, 0]} />
          <Bar dataKey="gastosM" name="Gastos ($M)" fill="#f43f5e" radius={[3, 3, 0, 0]} />
          <Line type="monotone" dataKey="netoM" name="Diferencial Neto ($M)" stroke="#ffcc29" strokeWidth={2} dot={{ r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 2. Ejecución acumulada de ingresos y gastos */
export function Chart02Acumulado12M({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={2}
      title="Ejecución Acumulada de Ingresos y Gastos (Ene–Dic 2026)"
      subtitle="Millones de COP ($M) acumulados • Brecha presupuestal acumulada positiva"
      badge="[EJEC ACUM]"
      note="Recaudo acumulado Ene–Dic: 91,92% del aforo (96,54% ex-recursos del balance). Gastos acumulados: 82,76%."
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={res.charts12.c2_acumulado12m} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="mes" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Area type="monotone" dataKey="ingAcumM" name="Ingresos Acumulados ($M)" stroke="#10b981" fill="rgba(16,185,129,0.22)" strokeWidth={2.2} />
          <Area type="monotone" dataKey="gasAcumM" name="Gastos Acumulados ($M)" stroke="#38bdf8" fill="rgba(56,189,248,0.18)" strokeWidth={2.2} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 3. Evolución del saldo de caja institucional */
export function Chart03EvolucionCaja({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={3}
      title="Evolución del Saldo de Caja Institucional (29-Oct a 31-Dic Proy.)"
      subtitle="Millones de COP ($M) • Bancos Globales vs Propios y Funcionamiento"
      badge="[REF] → [PROY]"
      note="Referencias Tesorería: 29-oct ($112.487 M), 31-oct ($129.880 M), 30-nov ($139.485 M; Propios/Func $88.865 M)."
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={res.charts12.c3_evolucionCaja} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="fecha" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => (v === null ? ['N/D', ''] : [`$${Number(v).toLocaleString('es-CO')} M`, ''])} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="globalM" name="Saldo Global Bancos ($M)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
          <Line type="monotone" dataKey="propiosFuncM" name="Propios y Funcionamiento ($M)" stroke="#ffcc29" strokeWidth={2.5} strokeDasharray="5 3" connectNulls dot={{ r: 5 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 4. Comparación entre ejecución y proyección */
export function Chart04EjecucionVsProyeccion({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={4}
      title="Comparación entre Ejecución Registrada y Proyección Pendiente de Cierre"
      subtitle="Millones de COP ($M) • Barras apiladas [EJEC] + [PROY PEND]"
      badge="[EJEC] + [PROY]"
      note="Evita doble contabilización: Proyección total = Ejecución registrada Ene–Dic + Saldo pendiente proyectado diciembre."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c4_ejecucionVsProyeccion} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="categoria" tick={{ fill: '#a1a1aa', fontSize: 9 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="ejecutadoM" stackId="a" name="Ejecutado Registrado [EJEC] ($M)" fill="#38bdf8" />
          <Bar dataKey="proyeccionPendM" stackId="a" name="Pendiente Diciembre [PROY] ($M)" fill="#ffcc29" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 5. Composición de ingresos por fuente de financiación */
export function Chart05ComposicionIngresos({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={5}
      title="Composición de los Ingresos Anuales por Fuente de Financiación (Top 10)"
      subtitle="Millones de COP ($M) • Azul/Verde: Compatible | Ámbar: Restringido"
      badge="[COMPAT] vs [RESTR]"
      note="Fuente: Ingresos Flujo.csv (Ene–Dic 2026). R10.0 Aportes Nación concentra el mayor volumen institucional."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c5_composicionIngresosFuente} layout="vertical" margin={{ top: 4, right: 18, left: 10, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis type="number" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis type="category" dataKey="recurso" width={54} tick={{ fill: '#e4e4e7', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Recaudo Ene–Dic']} />
          <Bar dataKey="recaudoM" name="Recaudo Ene–Dic ($M)" radius={[0, 4, 4, 0]}>
            {res.charts12.c5_composicionIngresosFuente.map((d, i) => (
              <Cell key={i} fill={d.restringido ? '#f59e0b' : '#10b981'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 6. Composición de gastos por clasificación presupuestal */
export function Chart06ComposicionGastos({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={6}
      title="Composición de Gastos por Clasificación Presupuestal (2.1.1 a 2.3)"
      subtitle="Millones de COP ($M) • Ejecutado Ene–Dic + Pendiente Diciembre"
      badge="[2.1.1–2.3]"
      note="Fuente: Gastos Flujo.csv + Parámetro VAFI 2.1.1 ($75.930 M pendientes dic)."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c6_composicionGastosClasif} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="codigo" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="ejecutadoM" stackId="g" name="Ejecutado Ene–Dic [EJEC] ($M)" fill="#38bdf8" />
          <Bar dataKey="dicPendM" stackId="g" name="Pendiente Dic [PROY] ($M)" fill="#ffcc29" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 7. Comparación entre aforo, recaudo y reaforo potencial */
export function Chart07AforoRecaudoReaforo({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={7}
      title="Comparación entre Aforo Vigente, Recaudo Acumulado y Reaforo Potencial"
      subtitle="Millones de COP ($M) • Recursos con reaforo materializado y principales fuentes"
      badge="[REAFORO ANUAL]"
      note="7 recursos superan el aforo vigente en Ene–Dic por $17.655,28 M ($17.429,67 M compatibles: R32, R14, R10.0, R18)."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c7_aforoRecaudoReaforo} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="recurso" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="aforoM" name="Aforo Vigente ($M)" fill="#64748b" radius={[3, 3, 0, 0]} />
          <Bar dataKey="recaudoM" name="Recaudo Ene–Dic ($M)" fill="#38bdf8" radius={[3, 3, 0, 0]} />
          <Bar dataKey="reaforoM" name="Reaforo Materializado ($M)" fill="#10b981" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 8. Comparación entre apropiación, ejecución y saldo disponible */
export function Chart08ApropEjecSaldo({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={8}
      title="Comparación entre Apropiación, Ejecución Acumulada y Saldo Disponible"
      subtitle="Millones de COP ($M) • Clasificaciones presupuestales 2.1.1 a 2.3"
      badge="[APROP vs SALDO]"
      note="Saldo apropiación 2.1.1 ($73.852,76 M) frente a $75.930,03 M pendientes evidencia brecha presupuestal de $2.077,27 M."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c8_apropEjecSaldo} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="clasificacion" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="apropM" name="Apropiación Vigente ($M)" fill="#475569" radius={[3, 3, 0, 0]} />
          <Bar dataKey="ejecM" name="Ejecutado Ene–Dic ($M)" fill="#38bdf8" radius={[3, 3, 0, 0]} />
          <Bar dataKey="saldoM" name="Saldo Disponible ($M)" fill="#a855f7" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 9. Cobertura financiera de la nómina de diciembre */
export function Chart09CoberturaNomina({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={9}
      title="Cobertura Financiera y Presupuestal de la Nómina de Diciembre ($76.000 M)"
      subtitle="Millones de COP ($M) • Requerimiento vs Saldo 2.1.1 vs Liquidez Compatible"
      badge={`COB: ${(res.resumen.coberturaInmediataNominaPct || 0).toFixed(1)}%`}
      note="Excluye R12, R15, R16.*, R34 y R40. Separa liquidez inmediata ($88.865 M) de ingresos futuros confirmados."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c9_coberturaNomina} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="indicador" tick={{ fill: '#a1a1aa', fontSize: 9 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Valor']} />
          <Bar dataKey="valorM" name="Millones COP ($M)" radius={[5, 5, 0, 0]}>
            {res.charts12.c9_coberturaNomina.map((d, i) => (
              <Cell
                key={i}
                fill={
                  d.tipo === 'req'
                    ? '#f43f5e'
                    : d.tipo === 'aprop'
                      ? '#f59e0b'
                      : d.tipo === 'liq'
                        ? '#10b981'
                        : '#38bdf8'
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 10. Flujo de caja del cuarto trimestre */
export function Chart10FlujoCuartoTrimestre({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={10}
      title="Flujo de Caja del Cuarto Trimestre de 2026 (Oct, Nov, Dic Reg y Dic Proy)"
      subtitle="Millones de COP ($M) • Entradas, Salidas y Flujo Neto Q4"
      badge="[Q4 2026]"
      note="Diferencia explícitamente octubre/noviembre ejecutados, diciembre registrado y diciembre proyectado total."
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={res.charts12.c10_flujoCuartoTrimestre} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="periodo" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
          <Bar dataKey="ingresosM" name="Ingresos ($M)" fill="#10b981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="egresosM" name="Egresos ($M)" fill="#f43f5e" radius={[4, 4, 0, 0]} />
          <Line type="monotone" dataKey="netoM" name="Flujo Neto ($M)" stroke="#ffcc29" strokeWidth={2.5} dot={{ r: 4 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 11. Comparación de escenarios financieros */
export function Chart11ComparacionEscenarios({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={11}
      title="Comparación de Escenarios Financieros (Conservador, Base, Favorable)"
      subtitle="Millones de COP ($M) • Todos mantienen nómina en $76.000 M"
      badge="[SIMULADO]"
      note="Escenario Base constituye el escenario principal para la presentación del informe institucional al CSU."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c11_comparacionEscenarios} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="escenario" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
          <Bar dataKey="saldoGlobalM" name="Saldo Global Proy. ($M)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
          <Bar dataKey="saldoCompatM" name="Saldo Compatible Proy. ($M)" fill="#10b981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="brechaM" name="Brecha Compatible ($M)" fill="#f43f5e" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* 12. Gráfico de cascada del cierre financiero de diciembre */
export function Chart12CascadaCierreDic({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={12}
      title="Gráfico de Cascada del Cierre Financiero de Diciembre 2026"
      subtitle={`Millones de COP ($M) • Escenario ${res.escActivo.nombre}`}
      badge="[CASCADA DIC]"
      note="Identidad contable: Saldo Final 31-Dic = Saldo Inicial 30-Nov + Entradas Dic − Nómina ($76k M) − Otros Gastos Dic."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c12_cascadaCierreDic} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="paso" tick={{ fill: '#a1a1aa', fontSize: 9 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Monto']} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" />
          <Bar dataKey="valorM" name="Flujo / Saldo ($M)" radius={[4, 4, 0, 0]}>
            {res.charts12.c12_cascadaCierreDic.map((d, i) => (
              <Cell
                key={i}
                fill={
                  d.tipo === 'base'
                    ? '#38bdf8'
                    : d.tipo === 'pos'
                      ? '#10b981'
                      : d.tipo === 'neg'
                        ? '#f43f5e'
                        : '#ffcc29'
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

// Backward-compatible aliases so existing panel imports stay seamlessly aligned
export const Chart01AforoVsRecaudo = Chart07AforoRecaudoReaforo;
export const Chart02ApropVsEjecClasificacion = Chart08ApropEjecSaldo;
export const Chart03RankingExceso = Chart05ComposicionIngresos;
export const Chart04CascadaReaforo = Chart04EjecucionVsProyeccion;
export const Chart05EvolucionPersonal = Chart06ComposicionGastos;
export const Chart06DicVsMesesAnteriores = Chart02Acumulado12M;
export const Chart07FlujoMensual = Chart01Mensual12M;
export const Chart08CascadaSaldoDic = Chart12CascadaCierreDic;
export const Chart09FuentesNomina = Chart09CoberturaNomina;
export const Chart10CoberturaPorRecurso = Chart10FlujoCuartoTrimestre;
export const Chart12EvolucionTesoreria = Chart03EvolucionCaja;
