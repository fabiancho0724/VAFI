import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts';
import { Sliders, AlertTriangle, RotateCcw, ShieldAlert, TrendingUp } from 'lucide-react';
import {
  CashFlowFilters,
  CashFlowIntelligenceResult,
  December2026SimParams,
  DEFAULT_DEC_PARAMS,
  fmtCOP,
  fmtCOPM,
} from '../../lib/cashFlowIntelligenceEngine';

interface Props {
  result: CashFlowIntelligenceResult;
  decParams: December2026SimParams;
  onChangeDecParams: (next: December2026SimParams) => void;
  escenario: CashFlowFilters['escenario'];
  onChangeEscenario: (sc: CashFlowFilters['escenario']) => void;
}

const DEC_FIELDS: { key: keyof December2026SimParams; label: string; group: 'ing' | 'gas' | 'tes'; badge: string }[] = [
  { key: 'recaudosConfirmados', label: 'Recaudos confirmados documentalmente', group: 'ing', badge: 'Confirmado' },
  { key: 'girosNacionPendientes', label: 'Giros Nación pendientes (PAC)', group: 'ing', badge: 'Programado' },
  { key: 'recaudosProyectados', label: 'Recaudos proyectados (Propios/Otros)', group: 'ing', badge: 'Estimado' },
  { key: 'matriculasPendientes', label: 'Matrículas pendientes (Pre/Posgrado)', group: 'ing', badge: 'Condicionado' },
  { key: 'otrosIngresos', label: 'Otros ingresos eventuales', group: 'ing', badge: 'No confirmado' },
  { key: 'nominaDiciembre', label: 'Nómina ordinaria diciembre', group: 'gas', badge: 'Inaplazable' },
  { key: 'primasDiciembre', label: 'Prima de navidad y primas cierre', group: 'gas', badge: 'Inaplazable' },
  { key: 'prestacionesSociales', label: 'Prestaciones sociales y liquidaciones', group: 'gas', badge: 'Inaplazable' },
  { key: 'aportesPatronales', label: 'Aportes patronales y seg. social', group: 'gas', badge: 'Inaplazable' },
  { key: 'cuentasPorPagar', label: 'Cuentas por pagar exigibles', group: 'gas', badge: 'Contractual' },
  { key: 'pagosContractuales', label: 'Pagos contractuales y operación', group: 'gas', badge: 'Contractual' },
  { key: 'gastosInversion', label: 'Gastos de inversión (2.3)', group: 'gas', badge: 'Dest. Específica' },
  { key: 'egresosExtraordinarios', label: 'Egresos extraordinarios / sentencias', group: 'gas', badge: 'Contingente' },
  { key: 'ajustesTesoreria', label: 'Ajustes netos de tesorería (±)', group: 'tes', badge: 'Tesorería' },
  { key: 'reservaMinimaLiquidez', label: 'Reserva mínima de liquidez objetivo', group: 'tes', badge: 'Política' },
];

export function ProjectionAndStressPanel({
  result,
  decParams,
  onChangeDecParams,
  escenario,
  onChangeEscenario,
}: Props) {
  const sim = result.simuladorDiciembre;

  const updateField = (key: keyof December2026SimParams, valStr: string) => {
    const num = Number(valStr);
    onChangeDecParams({
      ...decParams,
      [key]: Number.isNaN(num) ? 0 : num,
    });
  };

  return (
    <div className="space-y-6">
      {/* Statistical Honesty Guardrail (Agent 4 & Agent 8) */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
        <ShieldAlert className="text-amber-400 shrink-0 mt-0.5" size={20} />
        <div className="text-xs text-amber-100/90 space-y-1">
          <p className="font-bold text-amber-300 uppercase tracking-wider font-mono">
            Guardrail de Rigor Estadístico (Agentes 4 y 8) — Todas las cifras de este módulo son SIMULADAS
          </p>
          <p>
            La base histórica disponible contiene únicamente <strong>n = 2 observaciones mensuales</strong> (octubre y noviembre de 2026).
            Por rigor metodológico se bloquean modelos ARIMA, SARIMA, Prophet, Holt-Winters y redes neuronales, así como intervalos de confianza ficticios.
            Todas las proyecciones y pruebas de estrés aquí presentadas son <strong>simulaciones determinísticas parametrizables</strong> y no constituyen pronósticos estadísticos ni caja efectiva confirmada.
          </p>
        </div>
      </div>

      {/* December 2026 Simulator */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono text-[10px] uppercase font-bold">
              Cifras Simuladas • 16 Parámetros Editables
            </span>
            <h3 className="text-lg font-bold text-white mt-1 flex items-center gap-2">
              <Sliders size={18} className="text-[#ffcc29]" />
              Simulador de Cierre de Vigencia — Diciembre 2026
            </h3>
          </div>
          <button
            onClick={() => onChangeDecParams(DEFAULT_DEC_PARAMS)}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-zinc-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={13} /> Restablecer parámetros base
          </button>
        </div>

        {/* Opening Balance Explicit Control */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <label className="text-xs font-bold text-white flex items-center gap-2">
              Saldo Inicial de Diciembre 2026 (Estado de Bancos)
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono ${decParams.saldoInicialDic === null ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                {decParams.saldoInicialDic === null ? 'NO DETERMINADO (NO SE ASUME $0)' : 'PARAMETRIZADO POR USUARIO'}
              </span>
            </label>
            <p className="text-[11px] text-zinc-400">
              Por regla institucional (Agente 7), si deja este campo vacío el sistema NO supone saldo $0 y reporta el saldo final como «No determinado».
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              placeholder="Ej: 45000000000 (vacío = No det.)"
              value={decParams.saldoInicialDic === null ? '' : decParams.saldoInicialDic}
              onChange={(e) => {
                const v = e.target.value.trim();
                onChangeDecParams({ ...decParams, saldoInicialDic: v === '' ? null : Number(v) });
              }}
              className="w-60 bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-[#ffcc29]"
            />
            {decParams.saldoInicialDic !== null && (
              <button
                onClick={() => onChangeDecParams({ ...decParams, saldoInicialDic: null })}
                className="px-2.5 py-2 rounded-lg bg-rose-500/15 text-rose-300 text-xs font-mono hover:bg-rose-500/25 cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        {/* 15 Editable Numeric Parameters in 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {(['ing', 'gas', 'tes'] as const).map((grp) => (
            <div key={grp} className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
              <h4 className="text-xs font-mono uppercase tracking-wider font-bold text-[#ffcc29]">
                {grp === 'ing' ? '1. Ingresos Futuros por Nivel de Certeza' : grp === 'gas' ? '2. Obligaciones y Egresos de Diciembre' : '3. Tesorería y Reserva'}
              </h4>
              {DEC_FIELDS.filter((f) => f.group === grp).map((field) => (
                <div key={field.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] text-zinc-300">{field.label}</label>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">{field.badge}</span>
                  </div>
                  <input
                    type="number"
                    step={100000000}
                    value={(decParams[field.key] as number) ?? 0}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-[#ffcc29]"
                  />
                  <div className="text-[10px] font-mono text-zinc-500 text-right">
                    {fmtCOPM((decParams[field.key] as number) ?? 0)}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Live Simulation Output Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <p className="text-[10px] font-mono uppercase text-emerald-300">Ingresos Simulados Dic</p>
            <p className="text-lg font-bold font-mono text-white tabular-nums mt-1">{fmtCOPM(sim.ingresosTotales)}</p>
            <p className="text-[10px] text-zinc-400 mt-0.5">Alta certeza: {fmtCOPM(sim.ingresosAltaCerteza)}</p>
          </div>
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <p className="text-[10px] font-mono uppercase text-rose-300">Egresos Simulados Dic</p>
            <p className="text-lg font-bold font-mono text-white tabular-nums mt-1">{fmtCOPM(sim.egresosTotales)}</p>
            <p className="text-[10px] text-zinc-400 mt-0.5">Laboral: {fmtCOPM(sim.personalTotal)}</p>
          </div>
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <p className="text-[10px] font-mono uppercase text-amber-300">Flujo Neto Mensual Dic</p>
            <p className={`text-lg font-bold font-mono tabular-nums mt-1 ${sim.flujoNeto < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {fmtCOPM(sim.flujoNeto)}
            </p>
            <p className="text-[10px] text-zinc-400 mt-0.5">Cobertura: {sim.coberturaPct?.toFixed(1)}%</p>
          </div>
          <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/20">
            <p className="text-[10px] font-mono uppercase text-sky-300">Saldo Final Proyectado</p>
            <p className="text-lg font-bold font-mono text-white tabular-nums mt-1">
              {sim.saldoFinalProyectado !== null ? fmtCOPM(sim.saldoFinalProyectado) : 'No determinado'}
            </p>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              {sim.disponibilidadPostReserva !== null ? `Post-reserva: ${fmtCOPM(sim.disponibilidadPostReserva)}` : 'Ingrese saldo inicial'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
            <p className="text-[10px] font-mono uppercase text-purple-300">Brecha sin Estimados</p>
            <p className="text-lg font-bold font-mono text-rose-300 tabular-nums mt-1">{fmtCOPM(sim.brechaSoloAltaCerteza)}</p>
            <p className="text-[10px] text-zinc-400 mt-0.5">No trata estimados como caja</p>
          </div>
        </div>
      </div>

      {/* 3 Scenarios & 12-Month Rolling Horizon */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp size={18} className="text-[#38bdf8]" />
              Escenarios 2026–2027 y Horizonte Móvil de 12 Meses (Simulado)
            </h3>
            <p className="text-xs text-zinc-400">Diciembre 2026 (cierre), Enero 2027, Q1 2027 y proyección móvil 12 meses</p>
          </div>
          <div className="flex gap-2">
            {(['conservador', 'base', 'favorable'] as const).map((k) => (
              <button
                key={k}
                onClick={() => onChangeEscenario(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase font-bold cursor-pointer transition-all ${
                  escenario === k
                    ? 'bg-[#ffcc29] text-black'
                    : 'bg-white/5 text-zinc-300 hover:bg-white/10 border border-white/10'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {result.comparativoEscenarios.map((sc) => (
            <div
              key={sc.key}
              onClick={() => onChangeEscenario(sc.key)}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                escenario === sc.key ? 'bg-[#ffcc29]/10 border-[#ffcc29]/50' : 'bg-white/[0.02] border-white/10 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-sm">Escenario {sc.nombre}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">SIMULADO</span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1">{sc.desc}</p>
              <div className="grid grid-cols-2 gap-2 mt-3 text-xs font-mono tabular-nums">
                <div><span className="text-zinc-500 block text-[10px]">Dic 2026 Neto</span><span className={sc.dicNeto < 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{fmtCOPM(sc.dicNeto)}</span></div>
                <div><span className="text-zinc-500 block text-[10px]">Ene 2027 Neto</span><span className={sc.eneNeto < 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{fmtCOPM(sc.eneNeto)}</span></div>
                <div><span className="text-zinc-500 block text-[10px]">Q1 2027 Neto</span><span className={sc.q1Neto < 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{fmtCOPM(sc.q1Neto)}</span></div>
                <div><span className="text-zinc-500 block text-[10px]">12 Meses Neto</span><span className={sc.neto12m < 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{fmtCOPM(sc.neto12m)}</span></div>
              </div>
            </div>
          ))}
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={result.horizonteActivo12m.map((h) => ({
              ...h,
              ingM: Math.round(h.ingresos / 1e6),
              gasM: Math.round(h.egresos / 1e6),
              acumM: Math.round(h.acumulado / 1e6),
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="periodo" stroke="#a1a1aa" fontSize={11} />
              <YAxis stroke="#a1a1aa" fontSize={11} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}kM`} />
              <RechartsTooltip
                contentStyle={{ backgroundColor: '#18181b', borderColor: 'rgba(255,255,255,0.1)', borderRadius: 12, fontSize: 12 }}
                formatter={(val: any) => [`$ ${Number(val).toLocaleString('es-CO')} M`, '']}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="ingM" name="Ingresos Simulados ($M)" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gasM" name="Egresos Simulados ($M)" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="acumM" name="Flujo Acumulado ($M)" stroke="#ffcc29" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Section 10 — 14 Stress Tests */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertTriangle size={18} className="text-rose-400" />
              Motor de Pruebas de Estrés Determinísticas (14 Escenarios)
            </h3>
            <p className="text-xs text-zinc-400">
              Parámetros de sensibilidad sobre cierre diciembre 2026 (no pronósticos; Monte Carlo omitido por ausencia de distribuciones históricas validadas).
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-white/5 text-zinc-400 font-mono text-[10px] uppercase">
              <tr>
                <th className="p-2.5">Código</th>
                <th className="p-2.5">Escenario de Estrés</th>
                <th className="p-2.5 text-right">Ingresos Est.</th>
                <th className="p-2.5 text-right">Egresos Est.</th>
                <th className="p-2.5 text-right">Flujo Neto</th>
                <th className="p-2.5 text-right">Brecha Fin.</th>
                <th className="p-2.5 text-right">Cobertura</th>
                <th className="p-2.5">Alerta</th>
                <th className="p-2.5">Mitigación Sugerida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {result.pruebasEstres.map((st) => (
                <tr key={st.cod} className="hover:bg-white/[0.02]">
                  <td className="p-2.5 font-mono text-[#ffcc29] font-bold">{st.cod}</td>
                  <td className="p-2.5 text-white font-medium">{st.name}</td>
                  <td className="p-2.5 text-right font-mono tabular-nums text-emerald-300">{fmtCOPM(st.ing)}</td>
                  <td className="p-2.5 text-right font-mono tabular-nums text-rose-300">{fmtCOPM(st.gas)}</td>
                  <td className={`p-2.5 text-right font-mono tabular-nums font-bold ${st.flujoNeto < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>{fmtCOPM(st.flujoNeto)}</td>
                  <td className="p-2.5 text-right font-mono tabular-nums text-amber-300">{fmtCOPM(st.brecha)}</td>
                  <td className="p-2.5 text-right font-mono tabular-nums text-zinc-200">{st.coberturaPct !== null ? `${st.coberturaPct.toFixed(1)}%` : 'N/A'}</td>
                  <td className="p-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      st.alerta === 'CRITICO' ? 'bg-rose-500/20 text-rose-300' :
                      st.alerta === 'ALTO' ? 'bg-amber-500/20 text-amber-300' :
                      'bg-emerald-500/20 text-emerald-300'
                    }`}>{st.alerta}</span>
                  </td>
                  <td className="p-2.5 text-zinc-300">{st.mit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
