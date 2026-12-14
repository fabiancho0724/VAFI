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
  Tooltip as RechartsTooltip,
  Legend,
  Cell,
} from 'recharts';
import { InstitutionalCashFlowReport } from '../../lib/institutionalCashFlowReportEngine';

/**
 * Paleta institucional obligatoria (Sección 13):
 * - Ejecutado: azul institucional (#1d4ed8 / #2563eb)
 * - Proyectado: azul claro / gris diferenciado (#93c5fd / #94a3b8)
 * - Favorable: verde (#16a34a)
 * - Brecha / riesgo: rojo moderado (#dc2626)
 * - Pendiente validación: ámbar (#d97706)
 * Además de color, cada etiqueta incluye indicador textual [EJEC] / [PROY] / [PEND].
 */
function ChartFrame({
  num,
  title,
  period,
  source,
  note,
  children,
}: {
  num: number;
  title: string;
  period: string;
  source: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-card p-5 space-y-2.5 border border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-mono uppercase text-[#ffcc29] font-bold">Gráfico {num} • Cifras en $ Millones COP</span>
          <h4 className="text-sm font-bold text-white">{title}</h4>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-zinc-300">{period}</span>
      </div>
      <div className="h-60 w-full">{children}</div>
      <div className="text-[10px] text-zinc-400 border-t border-white/5 pt-2 flex flex-wrap justify-between gap-2">
        <span><strong>Fuente:</strong> {source}</span>
        <span><strong>Nota:</strong> {note}</span>
      </div>
    </div>
  );
}

export function InstitutionalReportCharts({ report, subset }: { report: InstitutionalCashFlowReport; subset?: number[] }) {
  const g = report.graficos9;
  const show = (n: number) => !subset || subset.includes(n);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {show(1) && (
        <ChartFrame
          num={1}
          title="Evolución Mensual de Ingresos y Gastos [EJEC vs PROY]"
          period="Oct–Dic 2026 (sin UNISALUD)"
          source="Ingresos consolidados.csv + Gastos Mensuales.csv + Simulador Dic"
          note="Azul = Ejecutado/Reportado; Gris/Celeste = Proyectado restante."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={g.g1EvolucionIngGas}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="mes" stroke="#a1a1aa" fontSize={10} />
              <YAxis stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, '']} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="ingresosEjec" name="Ingresos [EJEC]" stackId="ing" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="ingresosProy" name="Ingresos [PROY]" stackId="ing" fill="#93c5fd" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gastosEjec" name="Gastos [EJEC]" stackId="gas" fill="#dc2626" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gastosProy" name="Gastos [PROY]" stackId="gas" fill="#94a3b8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}

      {show(2) && (
        <ChartFrame
          num={2}
          title="Evolución de Saldos Iniciales y Finales de Tesorería"
          period="4T 2026"
          source="Estados de bancos / Módulo Conciliación Tesorería"
          note={g.g2EvolucionSaldos.every((x) => x.pendiente) ? '[PENDIENTE] Sin extractos bancarios cargados ($0 visual indica pendiente, no saldo $0).' : 'Saldos bancarios conciliados en $M.'}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={g.g2EvolucionSaldos}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="periodo" stroke="#a1a1aa" fontSize={11} />
              <YAxis stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="saldoInicial" name="Saldo Inicial [BANCOS]" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="saldoFinal" name="Saldo Final [BANCOS/PROY]" stroke="#d97706" strokeWidth={2.5} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}

      {show(3) && (
        <ChartFrame
          num={3}
          title="Comparación Proyecciones 29 Oct (Versión A) vs Actualizado (Versión B)"
          period="Oct–Dic 2026"
          source="Versión A (29 oct) vs Versión B (último corte)"
          note={!report.tabla1VersionA.disponible ? '[PENDIENTE] Versión A original no incorporada aún; barras grises en $0 indican ausencia documental.' : 'Contraste directo Versión A vs B.'}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={g.g3ComparativoVersiones}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="concepto" stroke="#a1a1aa" fontSize={10} />
              <YAxis stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, '']} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="proy29Oct" name="Versión A [29 OCT]" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actualizado" name="Versión B [ACTUALIZADO]" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}

      {show(4) && (
        <ChartFrame
          num={4}
          title="Cascada de Movimientos de Caja (Compresión Diferencial Oct → Nov)"
          period="Oct–Nov 2026"
          source="Descomposición exacta Agente 4 (centavos enteros)"
          note="Verde = efecto favorable; Rojo moderado = mayor salida; Azul = saldos diferenciales."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={g.g4Cascada}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" stroke="#a1a1aa" fontSize={9} interval={0} angle={-12} textAnchor="end" height={42} />
              <YAxis stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, 'Impacto']} />
              <Bar dataKey="valM" name="Impacto ($M)" radius={[4, 4, 0, 0]}>
                {g.g4Cascada.map((e, i) => (
                  <Cell key={i} fill={e.tipo === 'base' || e.tipo === 'total' ? '#2563eb' : e.value >= 0 ? '#16a34a' : '#dc2626'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}

      {show(5) && (
        <ChartFrame
          num={5}
          title="Composición de Fuentes de Financiación por Macrogrupo"
          period="4T 2026 (Ejecutado + Proyectado)"
          source="Catálogo Maestro Agente 3 (22 fuentes sin UNISALUD)"
          note="Diferencia Transferencias Nacionales, Fondos Especiales, Convenios, Propios e Inversión."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={g.g5ComposicionFuentes} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <YAxis type="category" dataKey="grupo" stroke="#a1a1aa" fontSize={10} width={135} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, '']} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="ingresosM" name="Entradas ($M)" fill="#2563eb" radius={[0, 4, 4, 0]} />
              <Bar dataKey="gastosM" name="Salidas ($M)" fill="#dc2626" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}

      {show(6) && (
        <ChartFrame
          num={6}
          title="Evolución de Diferenciales Netos por Recurso (Sin Compensación Cruzada)"
          period="4T 2026"
          source="Tabla 3 — Flujo discriminado por recurso"
          note="Verde = diferencial positivo del período; Rojo = brecha negativa que exige respaldo propio."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={g.g6DiferencialPorRecurso}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="recurso" stroke="#a1a1aa" fontSize={10} />
              <YAxis stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, 'Flujo Neto']} />
              <Bar dataKey="flujoM" name="Flujo Neto ($M)" radius={[4, 4, 0, 0]}>
                {g.g6DiferencialPorRecurso.map((e, i) => (
                  <Cell key={i} fill={e.flujoM >= 0 ? '#16a34a' : '#dc2626'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}

      {show(7) && (
        <ChartFrame
          num={7}
          title="Participación: Recursos de Funcionamiento vs Destinación Específica"
          period="Oct–Nov 2026 [EJEC]"
          source="Matriz Normativa Agente 3"
          note="Los recursos restringidos no se excluyen del flujo pero no cubren obligaciones incompatibles."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={g.g7FuncionamientoVsDestinacion}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="tipo" stroke="#a1a1aa" fontSize={10} />
              <YAxis stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, '']} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="ingresosM" name="Ingresos [EJEC]" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gastosM" name="Gastos [EJEC]" fill="#d97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}

      {show(8) && (
        <ChartFrame
          num={8}
          title="Cobertura de Obligaciones de Cierre de Vigencia [PROY]"
          period="Diciembre 2026"
          source="Tabla 7 — Evaluación de cierre 2026"
          note="Compara valor pendiente estimado vs ingresos futuros previstos (sin contar saldo inicial bancario)."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={g.g8CoberturaCierre} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <YAxis type="category" dataKey="obligacion" stroke="#a1a1aa" fontSize={9.5} width={145} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO')} M`, '']} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="valorPendienteM" name="Obligación Pendiente [PROY]" fill="#dc2626" radius={[0, 4, 4, 0]} />
              <Bar dataKey="ingresosPrevistosM" name="Ingresos Previstos [PROY]" fill="#93c5fd" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}

      {show(9) && (
        <ChartFrame
          num={9}
          title="Principales Factores Explicativos de Variaciones de Gasto (Oct → Nov)"
          period="Variación Mensual 2026"
          source="Descomposición Agente 4 (Top 8 incrementos)"
          note="Muestra los conceptos que concentran el salto de +$18.062,2 M en noviembre."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={g.g9FactoresVariacion} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" stroke="#a1a1aa" fontSize={10} tickFormatter={(v) => `$${v}M`} />
              <YAxis type="category" dataKey="concepto" stroke="#a1a1aa" fontSize={9.5} width={150} />
              <RechartsTooltip contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', fontSize: 11 }} formatter={(v: any) => [`+$ ${Number(v).toLocaleString('es-CO')} M`, 'Incremento']} />
              <Bar dataKey="varM" name="Incremento Nov vs Oct ($M)" fill="#d97706" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}
    </div>
  );
}
