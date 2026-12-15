import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CierreFiscal2026ResultTS, fmtUnit } from '../../lib/cierreFiscal2026Engine';

const M = (v: number) => Math.round((v / 1_000_000) * 10) / 10;

const tooltipStyle = {
  backgroundColor: '#0f172a',
  border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#f8fafc',
};

interface ChartProps {
  res: CierreFiscal2026ResultTS;
  unit: 'MILLONES' | 'COP';
}

/** Gráfico 1: Combinado de ingresos, pagos y caja acumulada (Ene–Dic + Dic Proyectado) */
export const Chart01MonthlyCashFlow: React.FC<ChartProps> = ({ res, unit }) => {
  const data = res.serieMensual.map((s) => ({
    mes: s.mes.toUpperCase(),
    Ingresos: M(s.ingresosTotal),
    PagosEst: M(s.pagosTotal),
    CajaAcum: M(s.saldoFinal),
  }));
  return (
    <div className="glass-card p-4 border border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-bold text-white">1. Ingresos, Pagos Estimados y Caja Acumulada (Ene–Dic 2026)</h4>
        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
          Dic incluye proyección pendiente · Cifras en $M
        </span>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="mes" stroke="#94a3b8" fontSize={11} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="Ingresos" name="Ingresos ($M)" fill="#38bdf8" radius={[3, 3, 0, 0]} />
            <Bar dataKey="PagosEst" name="Pagos estimados ($M)" fill="#f59e0b" radius={[3, 3, 0, 0]} />
            <Line type="monotone" dataKey="CajaAcum" name="Caja acumulada aprox. ($M)" stroke="#ffcc29" strokeWidth={2.5} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 2: Cascada del cierre financiero de diciembre */
export const Chart02DecemberWaterfall: React.FC<ChartProps> = ({ res, unit }) => {
  const b = res.escenarios.base;
  const k = b.kpis;
  const nomPag = Math.round(b.nominaDiciembre.pendienteDicNeto * 0.96);
  const otrPag = Math.max(0, k.pagosPendientesDic - nomPag);
  const data = [
    { paso: 'Caja Hoy (Teór.)', valor: M(k.cajaHoyTeorica), fill: '#38bdf8' },
    { paso: '+ Recaudo Dic', valor: M(k.recaudoPendienteDic), fill: '#0ea5e9' },
    { paso: '− Nómina Dic', valor: -M(nomPag), fill: '#f43f5e' },
    { paso: '− Otros Pagos', valor: -M(otrPag), fill: '#fb7185' },
    { paso: 'Caja 31-Dic', valor: M(k.cajaProyectadaCierre), fill: '#ffcc29' },
    { paso: '− CxP (O−P)', valor: -M(k.cxpEstimadasCierre), fill: '#f59e0b' },
    { paso: '− Reservas (C−O)', valor: -M(k.reservasPotencialesCierre), fill: '#a855f7' },
    { paso: 'Disp. Post-Rez.', valor: M(k.dispNetaPostRezago), fill: k.dispNetaPostRezago >= 0 ? '#94a3b8' : '#ef4444' },
  ];
  return (
    <div className="glass-card p-4 border border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-bold text-white">2. Cascada del Cierre Financiero de Diciembre 2026 (Escenario Base)</h4>
        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-500/20 text-slate-300 border border-white/10">
          Provisional GOOBI / Tesorería
        </span>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="paso" stroke="#94a3b8" fontSize={10} interval={0} angle={-12} textAnchor="end" height={45} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <ReferenceLine y={0} stroke="rgba(255,255,255,0.3)" />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Bar dataKey="valor" name="Monto ($M)" radius={[4, 4, 0, 0]}>
              {data.map((entry, idx) => <Cell key={idx} fill={entry.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 3: Ejecución presupuestal por recurso (Top 12 por Aforo) */
export const Chart03ExecutionByResource: React.FC<ChartProps> = ({ res, unit }) => {
  const data = [...res.escenarios.base.fichas22]
    .sort((a, b) => b.aforoVigente - a.aforoVigente)
    .slice(0, 12)
    .map((f) => ({
      recurso: `R${f.recurso}`,
      Aforo: M(f.aforoVigente),
      Recaudo: M(f.recaudoCierre),
      Compromisos: M(f.compromisosCierre),
      Pagos: M(f.pagosCierre),
    }));
  return (
    <div className="glass-card p-4 border border-white/10">
      <h4 className="text-sm font-bold text-white mb-2">3. Ejecución Presupuestal Proyectada por Recurso (Top 12)</h4>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="recurso" stroke="#94a3b8" fontSize={11} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="Aforo" fill="#64748b" />
            <Bar dataKey="Recaudo" fill="#38bdf8" />
            <Bar dataKey="Compromisos" fill="#ffcc29" />
            <Bar dataKey="Pagos" fill="#f59e0b" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 4: Composición de Cuentas por Pagar (O-P) y Reservas (C-O) por recurso */
export const Chart04RezagoComposition: React.FC<ChartProps> = ({ res, unit }) => {
  const data = [...res.escenarios.base.fichas22]
    .filter((f) => f.rezagoTotalCierre > 0)
    .sort((a, b) => b.rezagoTotalCierre - a.rezagoTotalCierre)
    .slice(0, 12)
    .map((f) => ({
      recurso: `R${f.recurso}`,
      CxP: M(f.cxpEstimadasCierre),
      Reservas: M(f.reservasPotencialesCierre),
    }));
  return (
    <div className="glass-card p-4 border border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-bold text-white">4. Composición del Rezago: CxP (O−P) vs Reservas (C−O) por Recurso</h4>
        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
          Estimación provisional GOOBI
        </span>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="recurso" stroke="#94a3b8" fontSize={11} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="CxP" name="CxP estimadas (O−P)" stackId="rez" fill="#f59e0b" />
            <Bar dataKey="Reservas" name="Reservas potenciales (C−O)" stackId="rez" fill="#a855f7" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 5: Cobertura de nómina ($76.000 M) */
export const Chart05PayrollCoverage: React.FC<ChartProps> = ({ res, unit }) => {
  const n = res.escenarios.base.nominaDiciembre;
  const data = [
    { concepto: 'Nómina Dic Total', valor: M(n.parametroNominaDicTotal), fill: '#f43f5e' },
    { concepto: 'Nómina Pend. Neta', valor: M(n.pendienteDicNeto), fill: '#fb7185' },
    { concepto: 'Aprop. 2.1.1 Disp.', valor: M(n.apropiacion211Disponible), fill: '#ffcc29' },
    { concepto: 'Caja Compat. Hoy', valor: M(n.cajaCompatibleNominaHoy), fill: '#38bdf8' },
    { concepto: 'Caja Compat. Cierre', valor: M(n.cajaCompatibleNominaCierre), fill: '#94a3b8' },
  ];
  return (
    <div className="glass-card p-4 border border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-bold text-white">5. Cobertura Presupuestal y de Caja de Nómina Diciembre</h4>
        <span className="text-[11px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
          Inversión excluida ($0) · Cob. {n.coberturaNominaPct}%
        </span>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="concepto" stroke="#94a3b8" fontSize={10} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Bar dataKey="valor" name="Monto ($M)" radius={[4, 4, 0, 0]}>
              {data.map((d, i) => <Cell key={i} fill={d.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 6: Matriz de riesgos por recurso (Disponibilidad post-rezago) */
export const Chart06RiskMatrixByResource: React.FC<ChartProps> = ({ res, unit }) => {
  const data = [...res.escenarios.base.fichas22]
    .sort((a, b) => a.dispNetaPostRezago - b.dispNetaPostRezago)
    .map((f) => ({
      recurso: `R${f.recurso}`,
      disp: M(f.dispNetaPostRezago),
      riesgo: f.nivelRiesgo,
    }));
  return (
    <div className="glass-card p-4 border border-white/10">
      <h4 className="text-sm font-bold text-white mb-2">6. Mapa de Riesgo y Disponibilidad Post-Rezago por Recurso (22 Fuentes)</h4>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="recurso" stroke="#94a3b8" fontSize={10} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <ReferenceLine y={0} stroke="#ffffff" strokeWidth={1} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Bar dataKey="disp" name="Disp. Post-Rezago ($M)">
              {data.map((d, i) => (
                <Cell key={i} fill={d.riesgo === 'ALTO' ? '#f43f5e' : d.riesgo === 'MEDIO' ? '#f59e0b' : '#38bdf8'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 7: Comparación de escenarios (Conservador, Base, Favorable) */
export const Chart07ScenarioComparison: React.FC<ChartProps> = ({ res, unit }) => {
  const data = [res.escenarios.conservador, res.escenarios.base, res.escenarios.favorable].map((sc) => ({
    escenario: sc.nombre,
    Recaudo: M(sc.kpis.recaudoCierre),
    Pagos: M(sc.kpis.pagosCierre),
    CajaCierre: M(sc.kpis.cajaProyectadaCierre),
    Rezago: M(sc.kpis.rezagoTotalCierre),
    DispPostRez: M(sc.kpis.dispNetaPostRezago),
  }));
  return (
    <div className="glass-card p-4 border border-white/10">
      <h4 className="text-sm font-bold text-white mb-2">7. Comparación de Escenarios de Cierre (Conservador · Base · Favorable)</h4>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="escenario" stroke="#94a3b8" fontSize={11} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="CajaCierre" name="Caja 31-Dic ($M)" fill="#ffcc29" />
            <Bar dataKey="Rezago" name="Rezago Total ($M)" fill="#a855f7" />
            <Bar dataKey="DispPostRez" name="Disp. Post-Rezago ($M)" fill="#38bdf8" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 8: Reaforos requeridos (9 recursos de Resumen Hoy) */
export const Chart08ReaforosRequired: React.FC<ChartProps> = ({ res, unit }) => {
  const data = [...res.escenarios.base.reaforos]
    .sort((a, b) => b.reaforoPotencialCierre - a.reaforoPotencialCierre)
    .map((r) => ({
      recurso: `R${r.recurso}`,
      Materializado: M(r.excesoMaterializado),
      AdicionalProy: M(Math.max(0, r.reaforoPotencialCierre - r.excesoMaterializado)),
    }));
  return (
    <div className="glass-card p-4 border border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-bold text-white">8. Reaforos Identificados por Recurso (Materializado vs Adicional Dic)</h4>
        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
          {data.length} recursos · CSU pendiente
        </span>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="recurso" stroke="#94a3b8" fontSize={11} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="Materializado" name="Exceso materializado hoy ($M)" stackId="rf" fill="#ffcc29" />
            <Bar dataKey="AdicionalProy" name="Reaforo adicional proyectado dic ($M)" stackId="rf" fill="#38bdf8" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 9: Comparación entre valores ejecutados y proyectados */
export const Chart09ExecutedVsProjected: React.FC<ChartProps> = ({ res, unit }) => {
  const k = res.escenarios.base.kpis;
  const data = [
    { variable: 'Recaudo', Ejecutado: M(k.recaudoAcumulado), PendienteDic: M(k.recaudoPendienteDic) },
    { variable: 'Compromisos', Ejecutado: M(k.compromisosAcumulados), PendienteDic: M(k.compromisosAdicionalesDic) },
    { variable: 'Pagos', Ejecutado: M(k.pagosAcumulados), PendienteDic: M(k.pagosPendientesDic) },
  ];
  return (
    <div className="glass-card p-4 border border-white/10">
      <h4 className="text-sm font-bold text-white mb-2">9. Separación Estricta: Ejecutado al Corte vs Proyectado Diciembre</h4>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis type="number" stroke="#94a3b8" fontSize={11} />
            <YAxis dataKey="variable" type="category" stroke="#94a3b8" fontSize={11} width={95} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Bar dataKey="Ejecutado" name="Ejecutado al corte ($M)" stackId="ep" fill="#38bdf8" />
            <Bar dataKey="PendienteDic" name="Proyectado pendiente dic ($M)" stackId="ep" fill="#f59e0b" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Gráfico 10: Disponibilidad neta post-rezago y potencial Recursos del Balance 2027 */
export const Chart10Balance2027ByCategory: React.FC<ChartProps> = ({ res, unit }) => {
  const b27 = res.escenarios.base.recursosBalance2027;
  const data = Object.entries(b27.porCategoria).map(([cat, val]) => ({
    categoria: cat,
    valor: M(val),
  }));
  return (
    <div className="glass-card p-4 border border-white/10">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-bold text-white">10. Potencial Recursos del Balance 2027 por Destinación (Fuentes +)</h4>
        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
          Provisional · Sin compensación cruzada
        </span>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
            <XAxis dataKey="categoria" stroke="#94a3b8" fontSize={10} />
            <YAxis stroke="#94a3b8" fontSize={11} />
            <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => fmtUnit(Number(val) * 1_000_000, unit)} />
            <Bar dataKey="valor" name="Potencial Balance 2027 ($M)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
