import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildNpvStressComparison,
  calculateCreditBreakEven,
  calculateFinancialNPV,
  DOCUMENTARY_VAN_BENCHMARKS,
  evaluateR31Sustainability,
} from '../../lib/posgrados360/financialEngine';
import {
  DOCUMENTARY_MONTE_CARLO_BENCHMARK_2027,
  MultiYearProjectionResult,
  OptimizationObjective,
  optimizeTuitionPolicy,
  PosgradosMonteCarloConfig,
  PosgradosMonteCarloResult,
  runPosgradosMonteCarloAsync,
} from '../../lib/posgrados360/analyticsEngine';
import { ChartContainer } from '../ui';

const fmtM = (v: number) => `$ ${(v / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;
const fmtCOP = (v: number) => `$ ${Math.round(v).toLocaleString('es-CO')}`;

interface Props {
  viewMode: 'montecarlo_opt' | 'r31_multi_van';
  mcConfig: PosgradosMonteCarloConfig;
  setMcConfig: React.Dispatch<React.SetStateAction<PosgradosMonteCarloConfig>>;
  mcResult: PosgradosMonteCarloResult;
  setMcResult: (r: PosgradosMonteCarloResult) => void;
  vcap: number;
  vbci: number;
  elasticidad: number;
  deduccionCentralPct: number;
  setDeduccionCentralPct: (v: number) => void;
  costosDirectosPct: number;
  setCostosDirectosPct: (v: number) => void;
  multiYearHorizon: number;
  setMultiYearHorizon: (v: number) => void;
  multiYearResult: MultiYearProjectionResult;
  discountRatePct: number;
  setDiscountRatePct: (v: number) => void;
  onLogRun: (action: string, params: string, result: string, seed?: number) => void;
}

export const RiskAndOptimizationTab: React.FC<Props> = ({
  viewMode,
  mcConfig,
  setMcConfig,
  mcResult,
  setMcResult,
  vcap,
  vbci,
  elasticidad,
  deduccionCentralPct,
  setDeduccionCentralPct,
  costosDirectosPct,
  setCostosDirectosPct,
  multiYearHorizon,
  setMultiYearHorizon,
  multiYearResult,
  discountRatePct,
  setDiscountRatePct,
  onLogRun,
}) => {
  // Monte Carlo async progress & cancel state
  const [mcRunning, setMcRunning] = useState(false);
  const [mcProgress, setMcProgress] = useState(100);
  const abortRef = useRef<AbortController | null>(null);

  // Optimización Pareto
  const [objective, setObjective] = useState<OptimizationObjective>('max_recaudo');

  // R31 & Break-even states
  const [r31BaseRevenueM, setR31BaseRevenueM] = useState(45_472);
  const [r31VolumeShockPct, setR31VolumeShockPct] = useState(0);
  const [r31CostInflPct, setR31CostInflPct] = useState(0);
  const [beFixedCostsM, setBeFixedCostsM] = useState(42);
  const [beVarCostCred, setBeVarCostCred] = useState(145_000);
  const [beProjectedCredits, setBeProjectedCredits] = useState(260);
  const [beAvgCreditsEst, setBeAvgCreditsEst] = useState(12);
  const [beFhp, setBeFhp] = useState(0.85);

  // Multivigencia display & VAN stress mode
  const [multiDisplayMode, setMultiDisplayMode] = useState<'nominal' | 'real'>('nominal');
  const [vanStressMode, setVanStressMode] = useState<'abc_dynamic' | 'static'>('abc_dynamic');

  const handleRunMonteCarlo = async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setMcRunning(true);
    setMcProgress(5);
    const out = await runPosgradosMonteCarloAsync(mcConfig, setMcProgress, ctrl.signal);
    setMcRunning(false);
    if (out) {
      setMcResult(out);
      onLogRun(
        'Simulación Monte Carlo',
        `N=${out.iterations} | Seed=${out.seed} | Meta=${fmtM(out.metaAnual)} | ε=${mcConfig.elasticidadMedia}`,
        `Mediana=${fmtM(out.medianaAnual)} | P5–P95=${fmtM(out.p5)}–${fmtM(out.p95)} | Riesgo=${out.probIncumplimientoAnualPct}%`,
        out.seed
      );
    }
  };

  const optResult = useMemo(
    () =>
      optimizeTuitionPolicy({
        vbci,
        precioReferenciaActual: 680_000,
        demandaBase: 7_143,
        creditosPromedio: 11.45,
        elasticidad,
        fhpBase: 0.85,
        deduccionCentralPct,
        costosDirectosBasePct: costosDirectosPct,
        metaRecaudo: mcConfig.metaS1 + mcConfig.metaS2,
        objective,
      }),
    [vbci, elasticidad, deduccionCentralPct, costosDirectosPct, mcConfig.metaS1, mcConfig.metaS2, objective]
  );

  const r31Result = useMemo(
    () =>
      evaluateR31Sustainability({
        ingresosMatriculas: r31BaseRevenueM * 1e6,
        derechosInscripcion: 713_440_000,
        deduccionCentralPct,
        costosDirectosBasePct: costosDirectosPct,
        variacionVolumenPct: r31VolumeShockPct,
        inflacionCostosPct: r31CostInflPct,
      }),
    [r31BaseRevenueM, deduccionCentralPct, costosDirectosPct, r31VolumeShockPct, r31CostInflPct]
  );

  const breakEvenResult = useMemo(
    () =>
      calculateCreditBreakEven({
        vcap,
        factorEfectivoPago: beFhp,
        deduccionCentralPct,
        costoVariableUnitarioPorCredito: beVarCostCred,
        costosFijosPeriodo: beFixedCostsM * 1e6,
        creditosProyectadosPeriodo: beProjectedCredits,
        creditosPromedioPorEstudiante: beAvgCreditsEst,
      }),
    [vcap, beFhp, deduccionCentralPct, beVarCostCred, beFixedCostsM, beProjectedCredits, beAvgCreditsEst]
  );

  const vanStress = useMemo(
    () =>
      buildNpvStressComparison({
        baseFlows: DOCUMENTARY_VAN_BENCHMARKS.baseAnnualFlowsExact,
        tasaDescuentoPct: discountRatePct,
        inversionInicial: 0,
        mode: vanStressMode,
        deduccionCentralPct,
        directCostsPct: costosDirectosPct,
      }),
    [discountRatePct, vanStressMode, deduccionCentralPct, costosDirectosPct]
  );

  const case5RoundedVan = useMemo(
    () =>
      calculateFinancialNPV({
        annualFlows: DOCUMENTARY_VAN_BENCHMARKS.roundedAnnualFneCase5.map((fne, i) => ({
          year: 2027 + i,
          ingresos: fne,
          egresos: 0,
        })),
        tasaDescuentoPct: 8,
        inversionInicial: 0,
      }),
    []
  );

  if (viewMode === 'montecarlo_opt') {
    const bench = DOCUMENTARY_MONTE_CARLO_BENCHMARK_2027;
    return (
      <div className="space-y-6">
        {/* Panel de control Monte Carlo 20.000 iteraciones */}
        <div className="glass-card p-5 border border-[#ffcc29]/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                <Activity size={18} className="text-[#ffcc29]" />
                13. Simulación Estocástica Monte Carlo ({mcConfig.iterations.toLocaleString('es-CO')} iteraciones)
              </h3>
              <p className="text-xs text-on-surface-variant">
                Consolida cada iteración anual (S1 + S2) antes de calcular percentiles. Semilla reproducible: <code>{mcConfig.seed}</code> · Tiempo última corrida: <b>{mcResult.durationMs} ms</b>.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {mcRunning ? (
                <button
                  type="button"
                  onClick={() => {
                    abortRef.current?.abort();
                    setMcRunning(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-200 border border-rose-500/40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square size={12} /> Cancelar ({mcProgress}%)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRunMonteCarlo}
                  className="px-4 py-2 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Play size={13} /> Ejecutar {mcConfig.iterations.toLocaleString('es-CO')} Iteraciones
                </button>
              )}
            </div>
          </div>

          {mcRunning && (
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-[#ffcc29] transition-all duration-150" style={{ width: `${mcProgress}%` }} />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
            <label className="block">
              <span className="text-on-surface-variant text-[10px]">Iteraciones</span>
              <select
                value={mcConfig.iterations}
                onChange={(e) => setMcConfig((c) => ({ ...c, iterations: Number(e.target.value) }))}
                className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface"
              >
                <option value={5000}>5.000</option>
                <option value={10000}>10.000</option>
                <option value={20000}>20.000 (Doc.)</option>
                <option value={30000}>30.000</option>
              </select>
            </label>
            <label className="block">
              <span className="text-on-surface-variant text-[10px]">Semilla Aleatoria</span>
              <input
                type="number"
                value={mcConfig.seed}
                onChange={(e) => setMcConfig((c) => ({ ...c, seed: Number(e.target.value) || 20270101 }))}
                className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface"
              />
            </label>
            <label className="block">
              <span className="text-on-surface-variant text-[10px]">Elasticidad Media</span>
              <input
                type="number"
                step={0.05}
                value={mcConfig.elasticidadMedia}
                onChange={(e) => setMcConfig((c) => ({ ...c, elasticidadMedia: Number(e.target.value) || -1.19 }))}
                className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface"
              />
            </label>
            <label className="block">
              <span className="text-on-surface-variant text-[10px]">σ Lognormal Demanda</span>
              <input
                type="number"
                step={0.01}
                min={0.01}
                max={0.3}
                value={mcConfig.choqueDemandaLognormalSigma}
                onChange={(e) => setMcConfig((c) => ({ ...c, choqueDemandaLognormalSigma: Number(e.target.value) || 0.085 }))}
                className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface"
              />
            </label>
            <label className="block">
              <span className="text-on-surface-variant text-[10px]">Correlación S1–S2 (ρ)</span>
              <input
                type="number"
                step={0.05}
                min={-0.3}
                max={0.9}
                value={mcConfig.correlacionIntersemestral}
                onChange={(e) => setMcConfig((c) => ({ ...c, correlacionIntersemestral: Number(e.target.value) || 0 }))}
                className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface"
              />
            </label>
            <label className="block">
              <span className="text-on-surface-variant text-[10px]">Aumento S2 (%)</span>
              <input
                type="number"
                step={0.1}
                value={mcConfig.aumentoCreditoS2Pct}
                onChange={(e) => setMcConfig((c) => ({ ...c, aumentoCreditoS2Pct: Number(e.target.value) || 0 }))}
                className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface"
              />
            </label>
          </div>

          {/* KPIs de salida Monte Carlo */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">Mediana Anual (P50)</div>
              <div className="text-sm font-extrabold text-[#ffcc29] mt-0.5">{fmtM(mcResult.medianaAnual)}</div>
              <div className="text-[10px] text-slate-400">Ref. Doc: {fmtM(bench.medianaAnual)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">Intervalo 90% (P5–P95)</div>
              <div className="text-xs font-bold text-white mt-0.5">
                {fmtM(mcResult.p5)} – {fmtM(mcResult.p95)}
              </div>
              <div className="text-[10px] text-slate-400">Desv. Est.: {fmtM(mcResult.desvStdAnual)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">Riesgo Incumpl. Anual</div>
              <div className={`text-sm font-extrabold mt-0.5 ${mcResult.probIncumplimientoAnualPct > 35 ? 'text-rose-400' : 'text-amber-300'}`}>
                {mcResult.probIncumplimientoAnualPct}%
              </div>
              <div className="text-[10px] text-slate-400">Meta: {fmtM(mcResult.metaAnual)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">Riesgo S1 / S2</div>
              <div className="text-sm font-bold text-sky-300 mt-0.5">
                {mcResult.probIncumplimientoS1Pct}% / {mcResult.probIncumplimientoS2Pct}%
              </div>
              <div className="text-[10px] text-slate-400">Doc: 46,4% / 19,0%</div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">Pérdida Esp. Adversa</div>
              <div className="text-sm font-bold text-rose-300 mt-0.5">{fmtM(mcResult.perdidaEsperadaAdversaCOP)}</div>
              <div className="text-[10px] text-slate-400">Prob. Déficit: {mcResult.probDeficitOperacionalPct}%</div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">Flujo Neto Mediano</div>
              <div className="text-sm font-extrabold text-emerald-300 mt-0.5">{fmtM(mcResult.flujoNetoMedianoAnual)}</div>
              <div className="text-[10px] text-slate-400">Est. acum: {mcResult.estudiantesMedianaAnual.toLocaleString('es-CO')}</div>
            </div>
          </div>
        </div>

        {/* Histograma + CDF Monte Carlo & Benchmark Documental */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8">
            <ChartContainer
              title="Distribución de Recaudo Anual Simulado (Histograma + Curva Acumulada CDF)"
              subtitle={`Línea de meta presupuestal ${fmtM(mcResult.metaAnual)}. Cálculos dinámicos sobre ${mcResult.iterations.toLocaleString('es-CO')} corridas.`}
              sourceLabel={`Monte Carlo Semilla ${mcResult.seed}`}
              exportFileName="vafi_posgrados_montecarlo_distribucion"
              data={mcResult.histograma}
              tableColumns={[
                { key: 'banda', label: 'Banda Recaudo ($M)' },
                { key: 'frecuencia', label: 'Iteraciones', align: 'right' },
                { key: 'acumuladaPct', label: 'Prob. Acumulada (%)', align: 'right', format: (v) => `${v}%` },
              ]}
              footerNote={mcResult.advertenciaSupuestos}
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={mcResult.histograma} margin={{ top: 10, right: 16, left: 6, bottom: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="banda" stroke="#94a3b8" fontSize={9} angle={-22} textAnchor="end" interval={0} />
                    <YAxis yAxisId="left" stroke="#94a3b8" fontSize={10} />
                    <YAxis yAxisId="right" orientation="right" stroke="#38bdf8" fontSize={10} unit="%" />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar yAxisId="left" dataKey="frecuencia" name="Frecuencia (iteraciones)" fill="#ffcc29" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="acumuladaPct" name="Distribución Acumulada (%)" stroke="#38bdf8" strokeWidth={2.2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </ChartContainer>
          </div>

          <div className="lg:col-span-4 glass-card p-5 border border-outline-variant space-y-3 text-xs">
            <h4 className="font-extrabold text-on-surface flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-sky-400" /> Benchmark Documental 2027 (Validación)
            </h4>
            <p className="text-[11px] text-on-surface-variant">
              Referencia del Documento Técnico (20.000 iter., población 7.143 matrículas acumuladas) para contraste externo — nunca inyectada como resultado estático:
            </p>
            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="flex justify-between p-1.5 rounded bg-white/5"><span>Meta 2027-I / 2027-II:</span><b>$21.000M / $20.000M</b></div>
              <div className="flex justify-between p-1.5 rounded bg-white/5"><span>Mediana S1 / S2:</span><b>$21.198M / $21.499M</b></div>
              <div className="flex justify-between p-1.5 rounded bg-white/5"><span>Mediana Anual Doc.:</span><b className="text-[#ffcc29]">$42.644 M</b></div>
              <div className="flex justify-between p-1.5 rounded bg-white/5"><span>P5 / P95 Anual Doc.:</span><b>$37.350M / $47.967M</b></div>
              <div className="flex justify-between p-1.5 rounded bg-white/5"><span>Desv. Estándar Doc.:</span><b>$3.223 M</b></div>
              <div className="flex justify-between p-1.5 rounded bg-white/5"><span>Riesgo Anual / S1 / S2:</span><b className="text-amber-300">30,8% / 46,4% / 19,0%</b></div>
            </div>
          </div>
        </div>

        {/* Bloque 18: Optimizador Inteligente y Frontera de Pareto */}
        <div className="glass-card p-5 border border-purple-500/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                <Sparkles size={18} className="text-purple-400" />
                18. Optimizador Multivariable de Políticas de Matrícula y Frontera de Pareto
              </h3>
              <p className="text-xs text-on-surface-variant">
                {optResult.methodDescription}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['max_recaudo', 'Max. Recaudo Neto'],
                  ['max_estudiantes', 'Max. Matrícula'],
                  ['max_excedente', 'Max. Excedente R31'],
                  ['min_riesgo', 'Min. Riesgo Meta'],
                ] as [OptimizationObjective, string][]
              ).map(([key, lbl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setObjective(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    objective === key
                      ? 'bg-purple-500 text-white border-purple-300'
                      : 'bg-white/5 text-on-surface-variant border-outline-variant hover:bg-white/10'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <ChartContainer
                title="Frontera de Eficiencia de Pareto (Matrícula Estudiantil vs. Recaudo Neto $M)"
                subtitle="Puntos dorados: frontera Pareto no dominada bajo RCCO ≥ 1,05x y límites VCAP [0,80 ; 2,50]."
                sourceLabel="Optimizador Restringido VAFI"
                exportFileName="vafi_posgrados_pareto"
                data={optResult.paretoFrontier.map((c) => ({
                  id: c.id,
                  factor: c.factorVCAP,
                  descuento: c.descuentoSimuladoPct,
                  estudiantes: c.estudiantes,
                  recaudoM: Number((c.recaudoNetoCOP / 1e6).toFixed(1)),
                  riesgoPct: c.riesgoIncumplimientoEstPct,
                }))}
                tableColumns={[
                  { key: 'id', label: 'Escenario' },
                  { key: 'factor', label: 'Factor VCAP', align: 'right' },
                  { key: 'descuento', label: 'Desc. %', align: 'right' },
                  { key: 'estudiantes', label: 'Estudiantes', align: 'right' },
                  { key: 'recaudoM', label: 'Recaudo ($M)', align: 'right' },
                ]}
              >
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 16, left: 6, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis type="number" dataKey="estudiantes" name="Estudiantes" stroke="#94a3b8" fontSize={10} />
                      <YAxis type="number" dataKey="recaudoM" name="Recaudo ($M)" stroke="#94a3b8" fontSize={10} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }}
                        formatter={(val: any, name: any) => [name === 'Recaudo ($M)' ? `$${val} M` : val, name]}
                      />
                      <Scatter
                        name="Evaluados Factibles"
                        data={optResult.allEvaluated
                          .filter((x) => !x.isParetoOptimal)
                          .map((x) => ({ estudiantes: x.estudiantes, recaudoM: Number((x.recaudoNetoCOP / 1e6).toFixed(1)) }))}
                        fill="#64748b"
                      />
                      <Scatter
                        name="Frontera de Pareto"
                        data={optResult.paretoFrontier.map((x) => ({
                          estudiantes: x.estudiantes,
                          recaudoM: Number((x.recaudoNetoCOP / 1e6).toFixed(1)),
                        }))}
                        fill="#ffcc29"
                      />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </ChartContainer>
            </div>

            <div className="lg:col-span-5 p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3 text-xs">
              <div className="font-extrabold text-[#ffcc29] flex items-center gap-1.5">
                <Target size={15} /> Combinación Recomendada (Apoyo a Decisión)
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div className="p-2 rounded bg-slate-950/60">
                  <div className="text-[10px] text-slate-400">Factor / VCAP</div>
                  <div className="font-bold text-white">{optResult.recommended.factorVCAP}x · {fmtCOP(optResult.recommended.vcapCOP)}</div>
                </div>
                <div className="p-2 rounded bg-slate-950/60">
                  <div className="text-[10px] text-slate-400">Descuento Simulado</div>
                  <div className="font-bold text-sky-300">{optResult.recommended.descuentoSimuladoPct}%</div>
                </div>
                <div className="p-2 rounded bg-slate-950/60">
                  <div className="text-[10px] text-slate-400">Recaudo Neto Est.</div>
                  <div className="font-bold text-[#ffcc29]">{fmtM(optResult.recommended.recaudoNetoCOP)}</div>
                </div>
                <div className="p-2 rounded bg-slate-950/60">
                  <div className="text-[10px] text-slate-400">Matrícula / Riesgo</div>
                  <div className="font-bold text-emerald-300">
                    {optResult.recommended.estudiantes.toLocaleString('es-CO')} · {optResult.recommended.riesgoIncumplimientoEstPct}%
                  </div>
                </div>
              </div>
              <div className="space-y-1 text-[11px] text-on-surface-variant">
                <div className="font-bold text-on-surface">Restricciones verificadas:</div>
                {optResult.constraints.map((cStr, i) => (
                  <div key={i}>• {cStr}</div>
                ))}
              </div>
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-200">
                {optResult.disclaimer}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VISTA TAB 6: SOSTENIBILIDAD R31 ABC + EQUILIBRIO POR CRÉDITOS + MULTIVIGENCIA + VAN
  // ============================================================================
  const semaforoColors = {
    verde: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    amarillo: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    rojo: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    gris: 'bg-slate-500/20 text-slate-300 border-slate-500/40',
  };

  return (
    <div className="space-y-6">
      {/* Bloque 14 y 15: Sostenibilidad R31 (ABC) + Punto de Equilibrio por Créditos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 glass-card p-5 border border-outline-variant space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
              <BarChart3 size={16} className="text-[#ffcc29]" />
              14. Sostenibilidad del Recurso R31 y Costeo ABC
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              RCCO: {r31Result.rcco}x · Margen: {r31Result.margenOperacionalPct}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Ingresos Matr. ($M)</span>
              <input type="number" value={r31BaseRevenueM} onChange={(e) => setR31BaseRevenueM(Math.max(100, Number(e.target.value) || 0))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono text-on-surface" />
            </label>
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Deducción Central (%)</span>
              <input type="number" step={0.5} value={deduccionCentralPct} onChange={(e) => setDeduccionCentralPct(Math.max(0, Math.min(70, Number(e.target.value) || 0)))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono text-on-surface" />
            </label>
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Costos Directos (%)</span>
              <input type="number" step={0.5} value={costosDirectosPct} onChange={(e) => setCostosDirectosPct(Math.max(5, Math.min(70, Number(e.target.value) || 0)))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono text-on-surface" />
            </label>
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Choque Vol. / Costo %</span>
              <div className="mt-0.5 grid grid-cols-2 gap-1">
                <input type="number" step={5} value={r31VolumeShockPct} onChange={(e) => setR31VolumeShockPct(Number(e.target.value) || 0)} className="bg-surface-container border border-outline-variant rounded px-1 py-1 font-mono text-on-surface" title="Volumen %" />
                <input type="number" step={5} value={r31CostInflPct} onChange={(e) => setR31CostInflPct(Number(e.target.value) || 0)} className="bg-surface-container border border-outline-variant rounded px-1 py-1 font-mono text-on-surface" title="Inflación costos %" />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant">Deducción 45,5%</div>
              <div className="font-bold text-amber-300">{fmtM(r31Result.deduccionCentralCOP)}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant">Fijos (60%) / Var (40%)</div>
              <div className="font-bold text-sky-300">{fmtM(r31Result.costosFijosDirectos)} / {fmtM(r31Result.costosVariablesDirectos)}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant">Egresos Totales</div>
              <div className="font-bold text-white">{fmtM(r31Result.egresosTotales)} ({r31Result.egresosSobreIngresosPct}%)</div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30">
              <div className="text-[10px] text-emerald-200">Excedente Neto</div>
              <div className="font-extrabold text-emerald-300">{fmtM(r31Result.excedenteNetoOperacional)}</div>
            </div>
          </div>

          {/* Desglose R31 sin doble conteo + Actividades ABC */}
          <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-[10px] text-sky-200">
            <b>Distribución de referencia R31 (sin doble conteo):</b> Programas/Inscripciones 54,5% ({fmtM(r31Result.desgloseReferenciaR31.programasEInscripciones545)}) · Administración 40% ({fmtM(r31Result.desgloseReferenciaR31.administracion40)}) · Investigación 5% ({fmtM(r31Result.desgloseReferenciaR31.investigacion5)}) · Institucional 0,5% ({fmtM(r31Result.desgloseReferenciaR31.componenteEspecifico05)}).
          </div>

          <div className="max-h-44 overflow-y-auto space-y-1 text-[11px]">
            {r31Result.actividadesABC.map((act) => (
              <div key={act.actividad} className="flex items-center justify-between px-2.5 py-1.5 rounded bg-white/5">
                <span className="truncate pr-2 text-on-surface">{act.actividad}</span>
                <div className="flex items-center gap-2 shrink-0 font-mono">
                  <span className={`text-[9px] px-1.5 py-0.5 rounded ${act.tipo === 'VARIABLE' ? 'bg-purple-500/20 text-purple-300' : 'bg-sky-500/20 text-sky-300'}`}>
                    {act.tipo}
                  </span>
                  <span className="font-bold text-white">{fmtM(act.valorCOP)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Punto de Equilibrio por Créditos Académicos */}
        <div className="lg:col-span-6 glass-card p-5 border border-outline-variant space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
              <Target size={16} className="text-[#ffcc29]" />
              15. Punto de Equilibrio por Créditos Académicos
            </h3>
            <span className={`text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full border ${semaforoColors[breakEvenResult.semaforo]}`}>
              Semáforo: {breakEvenResult.semaforo}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Costos Fijos Período ($M)</span>
              <input type="number" min={0} step={2} value={beFixedCostsM} onChange={(e) => setBeFixedCostsM(Math.max(0, Number(e.target.value) || 0))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono text-on-surface" />
            </label>
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Costo Variable / Crédito</span>
              <input type="number" min={0} step={10_000} value={beVarCostCred} onChange={(e) => setBeVarCostCred(Math.max(0, Number(e.target.value) || 0))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono text-on-surface" />
            </label>
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Créditos Proyectados</span>
              <input type="number" min={0} step={10} value={beProjectedCredits} onChange={(e) => setBeProjectedCredits(Math.max(0, Number(e.target.value) || 0))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono text-on-surface" />
            </label>
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Créditos Prom./Est.</span>
              <input type="number" min={1} max={24} value={beAvgCreditsEst} onChange={(e) => setBeAvgCreditsEst(Math.max(1, Number(e.target.value) || 12))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono text-on-surface" />
            </label>
            <label className="block">
              <span className="text-[10px] text-on-surface-variant">Factor Pago Efectivo (FHP)</span>
              <input type="number" min={0.1} max={1.0} step={0.05} value={beFhp} onChange={(e) => setBeFhp(Math.min(1, Math.max(0.1, Number(e.target.value) || 0.85)))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono text-on-surface" />
            </label>
            <div className="p-2 rounded bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant">VCAP Activo</div>
              <div className="font-mono font-bold text-[#ffcc29]">{fmtCOP(vcap)}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-mono">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant">Margen Contrib./Créd.</div>
              <div className={`text-sm font-extrabold ${breakEvenResult.viableMatematicamente ? 'text-emerald-300' : 'text-rose-400'}`}>
                {fmtCOP(breakEvenResult.margenContribucionPorCredito)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#ffcc29]/15 border border-[#ffcc29]/35">
              <div className="text-[10px] text-amber-200">Créditos de Equilibrio</div>
              <div className="text-sm font-extrabold text-[#ffcc29]">
                {breakEvenResult.creditosEquilibrio !== null ? `${breakEvenResult.creditosEquilibrio} cr` : 'Sin equilibrio'}
              </div>
              <div className="text-[10px] text-amber-200">
                {breakEvenResult.estudiantesEquivalentesRequeridos !== null ? `≈ ${breakEvenResult.estudiantesEquivalentesRequeridos} est.` : 'Margen ≤ 0'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant">Precio Mín. Sostenible</div>
              <div className="text-sm font-bold text-sky-300">
                {breakEvenResult.precioMinimoSosteniblePorCredito ? fmtCOP(breakEvenResult.precioMinimoSosteniblePorCredito) : 'N/A'}
              </div>
            </div>
          </div>

          <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${semaforoColors[breakEvenResult.semaforo]}`}>
            {breakEvenResult.semaforo === 'verde' ? <CheckCircle2 size={15} className="shrink-0 mt-0.5" /> : <AlertTriangle size={15} className="shrink-0 mt-0.5" />}
            <div>
              <div className="font-bold">{breakEvenResult.diagnostico}</div>
              <div className="text-[11px] opacity-90 mt-0.5">
                Ingreso neto disponible/crédito: {fmtCOP(breakEvenResult.ingresoNetoDisponiblePorCredito)} · Cobertura costos: {breakEvenResult.coberturaCostosRatio}x · Saldo período: {fmtCOP(breakEvenResult.excedenteODeficitPeriodo)}.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bloque 16: Proyección Multivigencia 2027–2036 (1 a 20 años) */}
      <ChartContainer
        title={`16. Proyección Multivigencia (${multiYearResult.rows[0]?.year}–${multiYearResult.rows[multiYearResult.rows.length - 1]?.year}) — SMLMV vs. Créditos vs. Transición`}
        subtitle={`Diferencial acumulado (${multiDisplayMode}): ${fmtM(multiYearResult.cumulativeDeltaCreditsVsSmlmv)} · CAGR SMLMV ${multiYearResult.cagrSmlmvPct}% vs Créditos ${multiYearResult.cagrCreditsPct}%.`}
        sourceLabel="Motor Multivigencia Posgrados 360°"
        exportFileName="vafi_posgrados_multivigencia"
        data={multiYearResult.rows.map((r) => ({
          year: r.year,
          smlmvM: Number(((multiDisplayMode === 'nominal' ? r.smlmvRevenueNominal : r.smlmvRevenueReal) / 1e6).toFixed(1)),
          creditosM: Number(((multiDisplayMode === 'nominal' ? r.creditsRevenueNominal : r.creditsRevenueReal) / 1e6).toFixed(1)),
          transicionM: Number(((multiDisplayMode === 'nominal' ? r.transitionRevenueNominal : r.transitionRevenueReal) / 1e6).toFixed(1)),
          estSmlmv: r.smlmvStudents,
          estCreditos: r.creditsStudents,
        }))}
        tableColumns={[
          { key: 'year', label: 'Vigencia' },
          { key: 'smlmvM', label: 'SMLMV ($M)', align: 'right' },
          { key: 'creditosM', label: 'Créditos ($M)', align: 'right' },
          { key: 'transicionM', label: 'Transición ($M)', align: 'right' },
          { key: 'estSmlmv', label: 'Est. SMLMV', align: 'right' },
          { key: 'estCreditos', label: 'Est. Créditos', align: 'right' },
        ]}
        headerRight={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Horizonte de proyección en años"
              value={multiYearHorizon}
              onChange={(e) => setMultiYearHorizon(Number(e.target.value))}
              className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1 text-xs font-mono text-on-surface"
            >
              <option value={4}>4 años (2027–2030)</option>
              <option value={10}>10 años (2027–2036)</option>
              <option value={15}>15 años</option>
              <option value={20}>20 años</option>
            </select>
            <button
              type="button"
              onClick={() => setMultiDisplayMode((m) => (m === 'nominal' ? 'real' : 'nominal'))}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-outline-variant text-[11px] font-mono text-sky-300 cursor-pointer"
            >
              {multiDisplayMode === 'nominal' ? 'Valores: Nominales' : 'Valores: Reales (Base 2026)'}
            </button>
          </div>
        }
      >
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={multiYearResult.rows.map((r) => ({
                year: r.year,
                SMLMV: Number(((multiDisplayMode === 'nominal' ? r.smlmvRevenueNominal : r.smlmvRevenueReal) / 1e6).toFixed(1)),
                Creditos: Number(((multiDisplayMode === 'nominal' ? r.creditsRevenueNominal : r.creditsRevenueReal) / 1e6).toFixed(1)),
                Transicion: Number(((multiDisplayMode === 'nominal' ? r.transitionRevenueNominal : r.transitionRevenueReal) / 1e6).toFixed(1)),
              }))}
              margin={{ top: 10, right: 16, left: 6, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="year" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `$${Math.round(v / 1000)}B`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }}
                formatter={(v: any, n: any) => [`$${Number(v).toLocaleString('es-CO')} M`, n]}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area type="monotone" dataKey="Creditos" name="Modelo por Créditos ($M)" stroke="#ffcc29" fill="#ffcc29" fillOpacity={0.2} strokeWidth={2.5} />
              <Area type="monotone" dataKey="Transicion" name="Transición Gradual ($M)" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.12} strokeWidth={2} />
              <Area type="monotone" dataKey="SMLMV" name="Continuidad SMLMV ($M)" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.1} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartContainer>

      {/* Bloque 17: Evaluación Financiera y VAN (2027–2030) — Estático vs Costeo Dinámico ABC */}
      <div className="glass-card p-5 border border-[#ffcc29]/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
              <TrendingUp size={18} className="text-[#ffcc29]" />
              17. Evaluación Financiera y Valor Actual Neto (VAN 2027–2030 · I₀ = $0)
            </h3>
            <p className="text-xs text-on-surface-variant">
              Separa explícitamente escenarios de <b>Costeo Dinámico ABC</b> frente a <b>Estrés Financiero Estático</b>. TIR: <b>{vanStress.base.tir.applicable ? `${vanStress.base.tir.valuePct}%` : 'No aplicable'}</b> ({vanStress.base.tir.reason}).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5">
              <span className="text-on-surface-variant">Tasa desc. E.A.:</span>
              <input
                type="number"
                step={0.5}
                min={1}
                max={25}
                value={discountRatePct}
                onChange={(e) => setDiscountRatePct(Math.max(1, Number(e.target.value) || 8))}
                className="w-16 bg-surface-container border border-outline-variant rounded-lg px-2 py-1 font-mono text-on-surface"
              />
              <span>%</span>
            </label>
            <button
              type="button"
              onClick={() => setVanStressMode('abc_dynamic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                vanStressMode === 'abc_dynamic'
                  ? 'bg-[#ffcc29] text-black border-[#ffcc29]'
                  : 'bg-white/5 text-on-surface-variant border-outline-variant'
              }`}
            >
              Costeo Dinámico ABC (Reconciliado)
            </button>
            <button
              type="button"
              onClick={() => setVanStressMode('static')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                vanStressMode === 'static'
                  ? 'bg-sky-500 text-black border-sky-300'
                  : 'bg-white/5 text-on-surface-variant border-outline-variant'
              }`}
            >
              Estrés Estático (±15% Ing / ±10% Egr)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {[
            { key: 'Pesimista (-15% Ing / +10% Cost)', data: vanStress.pesimista, accent: vanStress.pesimista.van >= 0 ? 'border-amber-500/40' : 'border-rose-500/40' },
            { key: 'Escenario Base (2027–2030)', data: vanStress.base, accent: 'border-[#ffcc29]/50' },
            { key: 'Optimista (+15% Ing / -10% Cost)', data: vanStress.optimista, accent: 'border-emerald-500/40' },
          ].map((sc) => (
            <div key={sc.key} className={`p-4 rounded-xl bg-white/5 border ${sc.accent} space-y-1.5 font-mono`}>
              <div className="font-sans font-bold text-on-surface">{sc.key}</div>
              <div className="flex justify-between text-[11px]"><span className="text-on-surface-variant">Ingresos acum.:</span><span>{fmtCOP(sc.data.ingresosAcumulados)}</span></div>
              <div className="flex justify-between text-[11px]"><span className="text-on-surface-variant">Egresos acum.:</span><span>{fmtCOP(sc.data.egresosAcumulados)}</span></div>
              <div className="flex justify-between text-[11px]"><span className="text-on-surface-variant">Flujo Neto acum.:</span><span className={sc.data.flujoNetoAcumulado >= 0 ? 'text-emerald-300' : 'text-rose-400'}>{fmtCOP(sc.data.flujoNetoAcumulado)}</span></div>
              <div className="flex justify-between pt-2 border-t border-white/10 text-sm">
                <span className="text-white font-bold">VAN ({discountRatePct}% E.A.):</span>
                <span className={`font-extrabold ${sc.data.van >= 0 ? 'text-[#ffcc29]' : 'text-rose-400'}`}>{fmtCOP(sc.data.van)}</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>RCCO: {sc.data.rcco}x</span>
                <span>TIR: {sc.data.tir.applicable ? `${sc.data.tir.valuePct}%` : 'No aplicable'}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-on-surface-variant">
          <b>Nota de Auditoría Matemática (Caso 5):</b> Con los flujos anuales aproximados redondeados (<code>$8.459,3M / $8.621,6M / $8.864,2M / $9.194,9M</code>) al 8% E.A., el motor reproduce exactamente <b>{fmtCOP(case5RoundedVan.van)}</b>; con los flujos al peso exacto de la Tabla 2, el VAN base es <b>{fmtCOP(vanStress.base.van)}</b> (diferencia atribuible exclusivamente a redondeo de cifras intermedias).
        </div>
      </div>
    </div>
  );
};
