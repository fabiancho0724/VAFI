/**
 * 12 VISUALIZACIONES FINANCIERAS OBLIGATORIAS (Sección 24)
 * Diferenciación visual y textual: [EJEC], [PROY], [APROB], [PROP], [RESTR], [PEND].
 */
import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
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

export function Chart01AforoVsRecaudo({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={1}
      title="Comparación entre Aforo Reportado y Recaudo Observado por Recurso (Top 12)"
      subtitle="Millones de COP ($M) • Excluye UNISALUD"
      badge="[EJEC] vs [AFORO]"
      note="Fuente: Ingresos consolidados(1).csv. El recaudo refleja 4T (Oct–Dic) más acumulados Ene–Sep que el usuario cargue."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c1_aforoVsRecaudoRecurso} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="recurso" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="aforoM" name="Aforo Reportado ($M)" fill="#64748b" radius={[4, 4, 0, 0]} />
          <Bar dataKey="recaudoM" name="Recaudo Observado [EJEC] ($M)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart02ApropVsEjecClasificacion({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={2}
      title="Apropiación Reportada vs Ejecución 4M y Proyección Diciembre por Clasificación"
      subtitle="Millones de COP ($M) • 2.1.1 a 2.3"
      badge="[EJEC] • [PROY]"
      note="Fuente: Gastos Mensuales(1).csv + Parámetro VAFI 2.1.1 ($76.000 M)."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c2_apropVsEjecClasificacion} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="clasificacion" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="apropM" name="Apropiación Reportada ($M)" fill="#475569" radius={[4, 4, 0, 0]} />
          <Bar dataKey="ejec4mM" name="Ejecutado Sep–Dic [EJEC] ($M)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
          <Bar dataKey="dicProyM" name="Dic Total [PROY] ($M)" fill="#ffcc29" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart03RankingExceso({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={3}
      title="Ranking de Rubros con Exceso de Recaudo 4T sobre Aforo (excl. R33 consolidado)"
      subtitle="Millones de COP ($M) • Situación A candidatos a reaforo"
      badge="[PROP] REAFORO"
      note="Fuente: Ingresos consolidados(1).csv. Excluye convenios R33 cuyo aforo está agrupado por unidad."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c3_rankingExcesoRubros} layout="vertical" margin={{ top: 4, right: 18, left: 10, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis type="number" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis type="category" dataKey="label" width={145} tick={{ fill: '#e4e4e7', fontSize: 9 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Exceso 4T']} />
          <Bar dataKey="excesoM" name="Exceso Efectivo 4T ($M)" fill="#10b981" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart04CascadaReaforo({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={4}
      title="Cascada del Reaforo y Modificaciones Presupuestales (Vigente vs Ajustado)"
      subtitle="Millones de COP ($M) • Separación Aprobado vs Propuesto CSU"
      badge="[APROB] vs [PROP]"
      note="Fuente: Simulador de Modificaciones CSU. Los movimientos propuestos no alteran el presupuesto vigente oficial."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c4_cascadaReaforo} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="paso" tick={{ fill: '#a1a1aa', fontSize: 9 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Valor']} />
          <Bar dataKey="valorM" name="Valor ($M)" radius={[4, 4, 0, 0]}>
            {res.charts12.c4_cascadaReaforo.map((d, i) => (
              <Cell
                key={i}
                fill={
                  d.tipo === 'base'
                    ? '#38bdf8'
                    : d.tipo === 'aprob'
                      ? '#10b981'
                      : d.tipo === 'prop'
                        ? '#f59e0b'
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

export function Chart05EvolucionPersonal({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={5}
      title="Evolución Mensual de Gastos de Personal (2.1.1) — Sep a Dic ($76.000 M)"
      subtitle="Millones de COP ($M) • Efecto cierre de vigencia (primas, prestaciones, aportes)"
      badge="[EJEC] • [PROY VAFI]"
      note="Fuente: Gastos Mensuales(1).csv (Sep–Dic corte) y parámetro institucional VAFI ($76.000 M)."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c5_evolucionPersonal} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="mes" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Personal 2.1.1']} />
          <Bar dataKey="valorM" name="Gastos de Personal ($M)" radius={[6, 6, 0, 0]}>
            {res.charts12.c5_evolucionPersonal.map((d, i) => (
              <Cell key={i} fill={d.tipo === 'proy' ? '#ffcc29' : '#38bdf8'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart06DicVsMesesAnteriores({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={6}
      title="Comparación del Gasto de Diciembre frente a Sep, Oct y Nov (Personal vs Otros)"
      subtitle="Millones de COP ($M) • Barras apiladas por composición"
      badge="[EJEC] vs [PROY]"
      note="Fuente: Gastos Mensuales(1).csv + Proyección de cierre del escenario activo."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c6_dicVsMesesAnteriores} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="mes" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="personalM" stackId="a" name="2.1.1 Personal ($M)" fill="#ffcc29" />
          <Bar dataKey="otrosM" stackId="a" name="Otros Gastos 2.1.2–2.3 ($M)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart07FlujoMensual({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={7}
      title="Flujo de Caja Mensual Institucional (Sep–Dic 2026)"
      subtitle="Millones de COP ($M) • Ingresos, Gastos y Diferencial Neto"
      badge="[EJEC] • [PROY]"
      note="Nota: Septiembre solo dispone de columna de gastos en CSV; Diciembre refleja escenario activo."
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={res.charts12.c7_flujoCajaMensual} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="mes" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
          <Bar dataKey="ingresosM" name="Ingresos ($M)" fill="#10b981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="gastosM" name="Gastos ($M)" fill="#f43f5e" radius={[4, 4, 0, 0]} />
          <Line type="monotone" dataKey="netoM" name="Diferencial Neto ($M)" stroke="#ffcc29" strokeWidth={2.5} dot={{ r: 4 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart08CascadaSaldoDic({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={8}
      title="Cascada del Saldo Inicial (30-Nov) al Saldo Final Proyectado de Diciembre"
      subtitle={`Millones de COP ($M) • Escenario ${res.escActivo.nombre}`}
      badge="[REF] → [PROY]"
      note="Existencias bancarias globales de referencia (incluyen fuentes restringidas); evaluar cobertura nómina solo sobre saldo compatible."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c8_cascadaSaldoDic} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="paso" tick={{ fill: '#a1a1aa', fontSize: 9 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Monto']} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
          <Bar dataKey="valorM" name="Millones COP" radius={[4, 4, 0, 0]}>
            {res.charts12.c8_cascadaSaldoDic.map((d, i) => (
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

export function Chart09FuentesNomina({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={9}
      title="Distribución de las Fuentes de Financiación de Nómina (2.1.1 — Top 10)"
      subtitle="Apropiación anual 2.1.1 ($M) • 100% en fuentes compatibles ($0 en restringidos)"
      badge="[COMPATIBLE]"
      note="Fuente: Gastos Mensuales(1).csv. R12, R15, R16.*, R34 y R40 presentan $0,00 de apropiación en 2.1.1."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c9_fuentesFinanciacionNomina} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="recurso" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Apropiación 2.1.1']} />
          <Bar dataKey="aprop211M" name="Apropiación 2.1.1 ($M)" fill="#10b981" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart10CoberturaPorRecurso({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={10}
      title="Diferencial 4T por Recurso (Compatible vs Restringido — Sin Compensación Cruzada)"
      subtitle="Millones de COP ($M) • Ámbar = Restringido (excluido de nómina)"
      badge="[COMPAT] vs [RESTR]"
      note="Por principio de especialización presupuestal, los excedentes de una fuente no compensan automáticamente faltantes de otra."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={res.charts12.c10_coberturaPorRecurso} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="recurso" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [`$${Number(v).toLocaleString('es-CO')} M`, 'Diferencial 4T']} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" />
          <Bar dataKey="diferencial4TM" name="Diferencial 4T ($M)" radius={[4, 4, 0, 0]}>
            {res.charts12.c10_coberturaPorRecurso.map((d, i) => (
              <Cell key={i} fill={d.restringido ? '#f59e0b' : d.diferencial4TM >= 0 ? '#10b981' : '#f43f5e'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart11ComparacionEscenarios({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={11}
      title="Comparación de Escenarios de Cierre 2026 (Conservador, Base, Favorable)"
      subtitle="Millones de COP ($M) • Nómina $76.000 M constante en los 3 escenarios"
      badge="[PROY] 3 ESCENARIOS"
      note="Compara saldo final global proyectado, saldo compatible post-obligaciones y brecha potencial."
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
          <Bar dataKey="brechaM" name="Brecha Liquidez ($M)" fill="#f43f5e" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function Chart12EvolucionTesoreria({ res }: { res: YearEndSufficiencyResult }) {
  return (
    <ChartCard
      num={12}
      title="Evolución de la Disponibilidad de Tesorería (Global vs Propios y Funcionamiento)"
      subtitle="Millones de COP ($M) • Referencias 29-oct, 31-oct, 30-nov y Proyección 31-dic"
      badge="[REF] → [PROY]"
      note="Fuente: Referencias reportadas Sección 14 (sujetas a conciliación oficial con estados de bancos y exclusión UNISALUD)."
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={res.charts12.c12_evolucionTesoreria} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="fecha" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a1a1aa', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: any) => [v != null ? `$${Number(v).toLocaleString('es-CO')} M` : 'No reportado', '']} />
          <Legend wrapperStyle={{ fontSize: 10 }} />
          <Bar dataKey="globalM" name="Saldo Global Bancos ($M)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
          <Line type="monotone" dataKey="propiosFuncM" name="Propios y Funcionamiento ($M)" stroke="#ffcc29" strokeWidth={3} dot={{ r: 5 }} connectNulls />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
