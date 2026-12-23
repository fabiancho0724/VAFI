import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  GraduationCap,
  Info,
  Lock,
  Sliders,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ACADEMIC_EXCEPTION_META,
  AcademicExceptionType,
  AcademicLevel,
  AcademicModality,
  calculateVBCI,
  calculateVCAP,
  DEFAULT_VBCI_MATRIX_2026,
  LEVEL_LABELS,
  mapRubricScoreToFactor,
  MARKET_BENCHMARKS_2026,
  MODALITY_LABELS,
  simulateTuition,
} from '../../lib/posgrados360/financialEngine';
import { InstitutionalProgramSummary } from '../../lib/posgrados360/dataPipeline';
import { ChartContainer } from '../ui';

const fmtCOP = (v: number) => `$ ${Math.round(v).toLocaleString('es-CO')}`;

interface Props {
  nivel: AcademicLevel;
  setNivel: (v: AcademicLevel) => void;
  modalidad: AcademicModality;
  setModalidad: (v: AcademicModality) => void;
  cp: number;
  setCp: (v: number) => void;
  c: number;
  setC: (v: number) => void;
  e: number;
  setE: (v: number) => void;
  p: number;
  setP: (v: number) => void;
  canEditStructural: boolean;
  programs: InstitutionalProgramSummary[];
  onLogRun: (action: string, params: string, result: string) => void;
}

export const ValuationAndTuitionTab: React.FC<Props> = ({
  nivel,
  setNivel,
  modalidad,
  setModalidad,
  cp,
  setCp,
  c,
  setC,
  e,
  setE,
  p,
  setP,
  canEditStructural,
  programs,
  onLogRun,
}) => {
  const [useCustomPvi, setUseCustomPvi] = useState(false);
  const [customPvi, setCustomPvi] = useState(700_000);
  const [transitionYear, setTransitionYear] = useState<2027 | 2028 | null>(null);
  const [costoRefCredito, setCostoRefCredito] = useState(410_000);

  // Simulador individual de matrícula
  const [selectedProgramIdx, setSelectedProgramIdx] = useState<number>(0);
  const [codigoSnies, setCodigoSnies] = useState('104521');
  const [periodo, setPeriodo] = useState('2027-1');
  const [cohorte, setCohorte] = useState('2027-I');
  const [creditosPlan, setCreditosPlan] = useState(48);
  const [creditosInscritos, setCreditosInscritos] = useState(12);
  const [creditosPendientes, setCreditosPendientes] = useState(24);
  const [creditosTgPlan, setCreditosTgPlan] = useState(8);
  const [tgYaCobrado, setTgYaCobrado] = useState(false);
  const [situacion, setSituacion] = useState<AcademicExceptionType>('ordinaria');
  const [descElectoral, setDescElectoral] = useState(true);
  const [descAdicionalPct, setDescAdicionalPct] = useState(0);
  const [becaCOP, setBecaCOP] = useState(0);
  const [otrosBenefCOP, setOtrosBenefCOP] = useState(0);
  const [otrosConceptosCOP, setOtrosConceptosCOP] = useState(65_000);
  const [simular6040, setSimular6040] = useState(true);

  const activeProg = programs[selectedProgramIdx] || {
    facultad: 'CIENCIAS ECONÓMICAS, ADMINISTRATIVAS Y CONTABLES',
    programa: 'MAESTRÍA EN ADMINISTRACIÓN',
    sede: 'TUNJA',
    nivel: 'maestria' as AcademicLevel,
    modalidad: 'presencial' as AcademicModality,
  };

  const vbciRes = useMemo(
    () =>
      calculateVBCI({
        nivel,
        modalidad,
        pviCustom: useCustomPvi && canEditStructural ? customPvi : undefined,
        applySpecializationTransitionYear: transitionYear,
      }),
    [nivel, modalidad, useCustomPvi, canEditStructural, customPvi, transitionYear]
  );

  const vcapRes = useMemo(
    () =>
      calculateVCAP({
        vbci: vbciRes.vbciAplicable,
        cp,
        c,
        e,
        p,
        costoUnitarioReferenciaPorCredito: costoRefCredito,
      }),
    [vbciRes.vbciAplicable, cp, c, e, p, costoRefCredito]
  );

  const tuitionRes = useMemo(
    () =>
      simulateTuition({
        facultad: activeProg.facultad,
        programa: activeProg.programa,
        codigoSnies,
        sede: activeProg.sede,
        nivel,
        modalidad,
        periodo,
        cohorte,
        vcap: vcapRes.vcapRounded,
        creditosPlanTotal: creditosPlan,
        creditosInscritos,
        creditosPendientes,
        creditosTrabajoGradoPlan: creditosTgPlan,
        tgYaCobradoAnteriormente: tgYaCobrado,
        situacionAcademica: situacion,
        descuentoElectoral10Pct: descElectoral,
        descuentoAdicionalPct: descAdicionalPct,
        becaValorCOP: becaCOP,
        otrosBeneficiosCOP: otrosBenefCOP,
        otrosConceptosAutorizadosCOP: otrosConceptosCOP,
        simularFraccionamiento6040: simular6040,
      }),
    [
      activeProg,
      codigoSnies,
      nivel,
      modalidad,
      periodo,
      cohorte,
      vcapRes.vcapRounded,
      creditosPlan,
      creditosInscritos,
      creditosPendientes,
      creditosTgPlan,
      tgYaCobrado,
      situacion,
      descElectoral,
      descAdicionalPct,
      becaCOP,
      otrosBenefCOP,
      otrosConceptosCOP,
      simular6040,
    ]
  );

  const radarData = [
    { factor: 'CP · Programa (20%)', valor: cp, neutro: 1.0 },
    { factor: 'C · Competencia (20%)', valor: c, neutro: 1.0 },
    { factor: 'E · Estudiantes (30%)', valor: e, neutro: 1.0 },
    { factor: 'P · Profesores (30%)', valor: p, neutro: 1.0 },
  ];

  const marketData = useMemo(() => {
    const bench = MARKET_BENCHMARKS_2026[nivel];
    return [
      { nombre: 'UPTC · VCAP Nuevo', valor: vcapRes.vcapRounded, highlight: true },
      ...bench.competidores.map((x) => ({ nombre: x.nombre, valor: x.valor, highlight: false })),
    ];
  }, [nivel, vcapRes.vcapRounded]);

  return (
    <div className="space-y-6">
      {/* Bloque 1: Matriz VBCI 2026 + Recálculo PVI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-card p-5 border border-outline-variant space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
              <Calculator size={16} className="text-[#ffcc29]" />
              5.1. Matriz de Referencia VBCI 2026 (Figura 10)
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
              VBCI = 0,90 × PVI
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant text-[10px] uppercase font-mono">
                  <th className="py-2 text-left">Nivel</th>
                  <th className="py-2 text-right">Presencial (100%)</th>
                  <th className="py-2 text-right">Híbrida (85%)</th>
                  <th className="py-2 text-right">Virtual (70%)</th>
                </tr>
              </thead>
              <tbody>
                {(['especializacion', 'maestria', 'doctorado'] as AcademicLevel[]).map((lv) => (
                  <tr key={lv} className="border-b border-white/5">
                    <td className="py-2 font-bold text-on-surface">{LEVEL_LABELS[lv]}</td>
                    {(['presencial', 'hibrida', 'virtual'] as AcademicModality[]).map((md) => {
                      const active = nivel === lv && modalidad === md;
                      return (
                        <td key={md} className="py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setNivel(lv);
                              setModalidad(md);
                            }}
                            className={`px-2 py-1 rounded-lg font-mono text-[11px] cursor-pointer transition-all ${
                              active
                                ? 'bg-[#ffcc29] text-black font-extrabold'
                                : 'bg-white/5 hover:bg-white/10 text-on-surface'
                            }`}
                          >
                            {fmtCOP(DEFAULT_VBCI_MATRIX_2026[lv][md])}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 flex items-start gap-2">
            <Info size={14} className="shrink-0 mt-0.5" />
            <span>
              Referencias metodológicas 2026 (no tarifas aprobadas automáticamente para vigencias futuras). Seleccione cualquier celda para calibrar el VCAP.
            </span>
          </div>

          {/* Controles de transición bienal de Especializaciones y PVI personalizado */}
          <div className="space-y-2.5 pt-2 border-t border-outline-variant text-xs">
            {nivel === 'especializacion' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-on-surface-variant">Convergencia Bienal Especializaciones:</span>
                <div className="flex gap-1">
                  {[
                    { val: null, label: 'Estándar (1,00)' },
                    { val: 2027 as const, label: '2027 (×1,12)' },
                    { val: 2028 as const, label: '2028 (×1,06)' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setTransitionYear(opt.val)}
                      className={`px-2 py-1 rounded text-[10px] font-mono border cursor-pointer ${
                        transitionYear === opt.val
                          ? 'bg-[#ffcc29] text-black border-[#ffcc29] font-bold'
                          : 'bg-white/5 text-on-surface-variant border-outline-variant'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCustomPvi}
                  disabled={!canEditStructural}
                  onChange={(ev) => setUseCustomPvi(ev.target.checked)}
                  className="accent-[#ffcc29]"
                />
                <span className="text-on-surface">Recalcular desde PVI personalizado</span>
              </label>
              {!canEditStructural && (
                <span className="text-[10px] text-amber-300 inline-flex items-center gap-1 font-mono">
                  <Lock size={11} /> Solo Administrador
                </span>
              )}
            </div>
            {useCustomPvi && canEditStructural && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-on-surface-variant">PVI (COP):</span>
                <input
                  type="number"
                  step={10_000}
                  min={200_000}
                  max={2_500_000}
                  value={customPvi}
                  onChange={(ev) => setCustomPvi(Math.max(100_000, Number(ev.target.value) || 0))}
                  className="flex-1 bg-surface-container border border-outline-variant rounded-lg px-2.5 py-1 text-xs font-mono text-on-surface"
                />
              </div>
            )}
          </div>
        </div>

        {/* Bloque 2: Calibrador VCAP (4 factores + Baremo 1-5 + Límites [0.80, 2.50]) */}
        <div className="lg:col-span-7 glass-card p-5 border border-[#ffcc29]/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
                <Sliders size={16} className="text-[#ffcc29]" />
                5.2. Motor VCAP — {LEVEL_LABELS[nivel]} {MODALITY_LABELS[modalidad]}
              </h3>
              <p className="text-[11px] font-mono text-on-surface-variant mt-0.5">
                VCAP = VBCI × (0,20·CP + 0,20·C + 0,30·E + 0,30·P) · Rango estructural [0,80 ; 2,50]
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCp(1.0);
                  setC(1.0);
                  setE(1.0);
                  setP(1.0);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-mono text-on-surface border border-outline-variant cursor-pointer"
              >
                Neutro (1,00)
              </button>
              <button
                type="button"
                onClick={() =>
                  onLogRun(
                    'Valoración VCAP',
                    `${LEVEL_LABELS[nivel]} ${MODALITY_LABELS[modalidad]} | CP=${cp}, C=${c}, E=${e}, P=${p}`,
                    `VBCI=${fmtCOP(vbciRes.vbciAplicable)} -> VCAP=${fmtCOP(vcapRes.vcapRounded)}`
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-[#ffcc29]/20 hover:bg-[#ffcc29]/30 text-[11px] font-bold text-[#ffcc29] border border-[#ffcc29]/40 cursor-pointer"
              >
                Registrar en Auditoría
              </button>
            </div>
          </div>

          {/* KPIs instantáneos VBCI -> VCAP + Rango */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">VBCI Aplicable</div>
              <div className="text-base font-extrabold text-white mt-0.5">{fmtCOP(vbciRes.vbciAplicable)}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#ffcc29]/15 border border-[#ffcc29]/40">
              <div className="text-[10px] text-amber-200 font-mono">VCAP Calculado</div>
              <div className="text-base font-extrabold text-[#ffcc29] mt-0.5">{fmtCOP(vcapRes.vcapRounded)}</div>
              <div className="text-[10px] font-mono text-amber-300">
                Índice {vcapRes.weightedIndexClamped.toFixed(3)} ({vcapRes.deltaVsVbciPct >= 0 ? '+' : ''}{vcapRes.deltaVsVbciPct}%)
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">Piso (0,80×VBCI)</div>
              <div className="text-sm font-bold text-sky-300 mt-0.5">{fmtCOP(vcapRes.limiteInferior)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-on-surface-variant font-mono">Techo (2,50×VBCI)</div>
              <div className="text-sm font-bold text-purple-300 mt-0.5">{fmtCOP(vcapRes.limiteSuperior)}</div>
            </div>
          </div>

          {/* 4 Deslizadores + Baremo cualitativo 1–5 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { key: 'CP', label: 'CP · Características del Programa (20%)', hint: 'Laboratorios, software, equipos, complejidad', val: cp, set: setCp },
              { key: 'C', label: 'C · Competencia del Mercado (20%)', hint: 'Oferta regional/nacional, diferenciación', val: c, set: setC },
              { key: 'E', label: 'E · Comportamiento Estudiantes (30%)', hint: 'Matrícula histórica, retención, deserción', val: e, set: setE },
              { key: 'P', label: 'P · Cuerpo Profesoral (30%)', hint: 'Planta vs cátedra externa, viáticos, perfil', val: p, set: setP },
            ].map((item) => (
              <div key={item.key} className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-on-surface">{item.label}</span>
                  <input
                    type="number"
                    aria-label={item.label}
                    min={0.8}
                    max={2.5}
                    step={0.05}
                    value={item.val}
                    onChange={(ev) => item.set(Math.min(2.5, Math.max(0.8, Number(ev.target.value) || 0.8)))}
                    className="w-16 bg-surface-container border border-outline-variant rounded px-1.5 py-0.5 text-right font-mono text-xs text-[#ffcc29] font-bold"
                  />
                </div>
                <input
                  type="range"
                  aria-label={`Deslizador ${item.label}`}
                  min={0.8}
                  max={2.5}
                  step={0.05}
                  value={item.val}
                  onChange={(ev) => item.set(Number(ev.target.value))}
                  className="w-full accent-[#ffcc29]"
                />
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="text-on-surface-variant truncate">{item.hint}</span>
                  <div className="flex gap-0.5 shrink-0">
                    {[1, 2, 3, 4, 5].map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => item.set(mapRubricScoreToFactor(sc))}
                        title={`Baremo cualitativo ${sc}/5 → ${mapRubricScoreToFactor(sc)}`}
                        className="w-5 h-5 rounded bg-white/5 hover:bg-[#ffcc29] hover:text-black text-on-surface-variant font-mono cursor-pointer"
                      >
                        {sc}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Control de cobertura de costo directo (alerta sin alterar tarifa silenciosamente) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <label className="flex items-center gap-2">
              <span className="text-on-surface-variant">Costo directo de referencia / crédito (alerta de inviabilidad):</span>
              <input
                type="number"
                step={10_000}
                min={0}
                value={costoRefCredito}
                onChange={(ev) => setCostoRefCredito(Math.max(0, Number(ev.target.value) || 0))}
                className="w-28 bg-surface-container border border-outline-variant rounded-lg px-2 py-1 font-mono text-xs text-on-surface"
              />
            </label>
          </div>

          {vcapRes.costCoverageAlert && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-400" />
              <span>{vcapRes.costCoverageAlert}</span>
            </div>
          )}
        </div>
      </div>

      {/* Gráficos VCAP: Radar + Cascada + Mercado */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ChartContainer
          title="Radar de Factores VCAP"
          subtitle="Perfil multidimensional CP, C, E y P frente al factor neutro (1,00)."
          sourceLabel="Motor VCAP UPTC"
          exportFileName="vafi_posgrados_radar_vcap"
          data={radarData}
          tableColumns={[
            { key: 'factor', label: 'Factor' },
            { key: 'valor', label: 'Valor Aplicado', align: 'right' },
            { key: 'neutro', label: 'Neutro', align: 'right' },
          ]}
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.12)" />
                <PolarAngleAxis dataKey="factor" tick={{ fill: '#cbd5e1', fontSize: 10 }} />
                <PolarRadiusAxis domain={[0.8, 2.5]} tick={{ fill: '#94a3b8', fontSize: 9 }} />
                <Radar name="Neutro (1,0)" dataKey="neutro" stroke="#64748b" fill="#64748b" fillOpacity={0.12} />
                <Radar name="Factor VCAP" dataKey="valor" stroke="#ffcc29" fill="#ffcc29" fillOpacity={0.35} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartContainer>

        <ChartContainer
          title="Cascada de Ajuste VBCI → VCAP"
          subtitle="Contribución marginal ponderada de cada variable sobre el VBCI."
          sourceLabel="Ecuación 3 Documento Técnico"
          exportFileName="vafi_posgrados_cascada_vcap"
          data={vcapRes.waterfallBreakdown}
          tableColumns={[
            { key: 'name', label: 'Componente' },
            { key: 'contribution', label: 'COP / Crédito', align: 'right', format: (v) => fmtCOP(Number(v)) },
          ]}
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vcapRes.waterfallBreakdown} margin={{ top: 10, right: 8, left: 8, bottom: 26 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} angle={-18} textAnchor="end" interval={0} />
                <YAxis stroke="#94a3b8" fontSize={9} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }}
                  formatter={(v: any) => [fmtCOP(Number(v)), 'Valor']}
                />
                <Bar dataKey="contribution" radius={[4, 4, 0, 0]}>
                  {vcapRes.waterfallBreakdown.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        idx === 0
                          ? '#38bdf8'
                          : idx === vcapRes.waterfallBreakdown.length - 1
                            ? '#ffcc29'
                            : entry.contribution >= 0
                              ? '#4ade80'
                              : '#f43f5e'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartContainer>

        <ChartContainer
          title={`Posicionamiento vs Mercado (${LEVEL_LABELS[nivel]})`}
          subtitle="Comparación de VCAP simulado frente a tarifas por crédito en Boyacá y oferta virtual (2026)."
          sourceLabel="Sección 2.3 Documento Técnico"
          exportFileName="vafi_posgrados_mercado_vcap"
          data={marketData}
          tableColumns={[
            { key: 'nombre', label: 'Institución' },
            { key: 'valor', label: 'COP / Crédito', align: 'right', format: (v) => fmtCOP(Number(v)) },
          ]}
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marketData} layout="vertical" margin={{ top: 4, right: 14, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={9} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="nombre" width={115} stroke="#cbd5e1" fontSize={9} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }}
                  formatter={(v: any) => [fmtCOP(Number(v)), 'Valor/crédito']}
                />
                <Bar dataKey="valor" radius={[0, 4, 4, 0]}>
                  {marketData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.highlight ? '#ffcc29' : '#38bdf8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartContainer>
      </div>

      {/* Bloque 3: Simulador Individual de Matrícula + 9 Excepciones Académicas */}
      <div className="glass-card p-5 border border-outline-variant space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
              <GraduationCap size={18} className="text-[#ffcc29]" />
              6. Simulador Individual de Liquidación de Matrícula y Motor de 9 Excepciones Académicas
            </h3>
            <p className="text-xs text-on-surface-variant">
              Diferencia explícitamente Matrícula Bruta, Valor Neto Liquidado y Recaudo Estimado; aplica mínimo 7 créditos, indivisibilidad curricular y prevención de doble cobro.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onLogRun(
                'Simulación Matrícula Individual',
                `${activeProg.programa} | ${ACADEMIC_EXCEPTION_META[situacion].label} | ${tuitionRes.creditosCobrables} cr`,
                `Bruta ${fmtCOP(tuitionRes.matriculaBruta)} | Neta ${fmtCOP(tuitionRes.valorNetoLiquidado)}`
              )
            }
            className="px-3 py-1.5 rounded-lg bg-[#ffcc29]/15 hover:bg-[#ffcc29]/25 text-[#ffcc29] border border-[#ffcc29]/35 text-xs font-bold cursor-pointer"
          >
            Guardar Liquidación en Auditoría
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="block sm:col-span-2">
              <span className="text-on-surface-variant">Programa Institucional UPTC (Catálogo cargado: {programs.length})</span>
              <select
                value={selectedProgramIdx}
                onChange={(ev) => {
                  const idx = Number(ev.target.value);
                  setSelectedProgramIdx(idx);
                  const chosen = programs[idx];
                  if (chosen) {
                    setNivel(chosen.nivel);
                    setModalidad(chosen.modalidad);
                  }
                }}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2.5 py-2 text-on-surface"
              >
                {programs.length > 0 ? (
                  programs.slice(0, 120).map((pr, idx) => (
                    <option key={pr.id} value={idx}>
                      {pr.programa} — {pr.sede} ({MODALITY_LABELS[pr.modalidad]})
                    </option>
                  ))
                ) : (
                  <option value={0}>Maestría en Administración — Tunja (Presencial)</option>
                )}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="text-on-surface-variant">Situación Académica / Motor de Excepciones (Reglas 1 a 9)</span>
              <select
                value={situacion}
                onChange={(ev) => setSituacion(ev.target.value as AcademicExceptionType)}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-lg px-2.5 py-2 text-on-surface"
              >
                {(Object.keys(ACADEMIC_EXCEPTION_META) as AcademicExceptionType[]).map((k) => (
                  <option key={k} value={k}>
                    {ACADEMIC_EXCEPTION_META[k].label}
                  </option>
                ))}
              </select>
              <span className="text-[10px] text-sky-300 mt-0.5 block">
                {ACADEMIC_EXCEPTION_META[situacion].ruleSummary}
              </span>
            </label>

            <label className="block">
              <span className="text-on-surface-variant">Código SNIES / Período / Cohorte</span>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                <input value={codigoSnies} onChange={(ev) => setCodigoSnies(ev.target.value)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" />
                <input value={periodo} onChange={(ev) => setPeriodo(ev.target.value)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" />
                <input value={cohorte} onChange={(ev) => setCohorte(ev.target.value)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" />
              </div>
            </label>

            <label className="block">
              <span className="text-on-surface-variant">Créditos (Inscritos / Pendientes / Plan)</span>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                <input type="number" min={0} max={30} value={creditosInscritos} onChange={(ev) => setCreditosInscritos(Number(ev.target.value) || 0)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" title="Créditos inscritos" />
                <input type="number" min={0} max={120} value={creditosPendientes} onChange={(ev) => setCreditosPendientes(Number(ev.target.value) || 0)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" title="Créditos pendientes" />
                <input type="number" min={12} max={120} value={creditosPlan} onChange={(ev) => setCreditosPlan(Number(ev.target.value) || 48)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" title="Total plan de estudios" />
              </div>
            </label>

            {situacion === 'tg_creditos_plan_unico' && (
              <div className="sm:col-span-2 p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2">
                  <span>Créditos TG en plan:</span>
                  <input type="number" min={1} max={30} value={creditosTgPlan} onChange={(ev) => setCreditosTgPlan(Number(ev.target.value) || 4)} className="w-16 bg-surface-container border border-outline-variant rounded px-2 py-1 font-mono" />
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={tgYaCobrado} onChange={(ev) => setTgYaCobrado(ev.target.checked)} className="accent-[#ffcc29]" />
                  <span>¿Trabajo de grado ya cobrado en período previo? (Previene doble cobro)</span>
                </label>
              </div>
            )}

            <label className="block">
              <span className="text-on-surface-variant">Descuento adicional % / Becas (COP)</span>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                <input type="number" min={0} max={90} value={descAdicionalPct} onChange={(ev) => setDescAdicionalPct(Number(ev.target.value) || 0)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" placeholder="% desc." />
                <input type="number" min={0} step={100_000} value={becaCOP} onChange={(ev) => setBecaCOP(Number(ev.target.value) || 0)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" placeholder="Beca COP" />
              </div>
            </label>

            <label className="block">
              <span className="text-on-surface-variant">Otros Beneficios / Conceptos Autorizados (COP)</span>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                <input type="number" min={0} step={50_000} value={otrosBenefCOP} onChange={(ev) => setOtrosBenefCOP(Number(ev.target.value) || 0)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" />
                <input type="number" min={0} step={10_000} value={otrosConceptosCOP} onChange={(ev) => setOtrosConceptosCOP(Number(ev.target.value) || 0)} className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 text-on-surface font-mono" />
              </div>
            </label>

            <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={descElectoral} onChange={(ev) => setDescElectoral(ev.target.checked)} className="accent-[#ffcc29]" />
                <span>Descuento electoral de ley (10%)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={simular6040} onChange={(ev) => setSimular6040(ev.target.checked)} className="accent-[#ffcc29]" />
                <span>Simular fraccionamiento 60% / 40% (Antecedente Ac. 002/2025)</span>
              </label>
            </div>
          </div>

          {/* Resultado auditable de liquidación */}
          <div className="lg:col-span-5 p-4 rounded-2xl bg-slate-950/75 border border-white/15 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-bold text-[#ffcc29]">Liquidación Simulada</span>
              <span className="font-mono text-[10px] text-sky-300">
                {tuitionRes.creditosCobrables} cr × {fmtCOP(tuitionRes.tarifaAplicablePorCredito)}
              </span>
            </div>

            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Matrícula Bruta:</span>
                <span className="text-white font-bold">{fmtCOP(tuitionRes.matriculaBruta)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">(-) Descuentos aplicables:</span>
                <span className="text-emerald-300">-{fmtCOP(tuitionRes.totalDescuentos)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">(-) Becas y beneficios:</span>
                <span className="text-emerald-300">-{fmtCOP(tuitionRes.totalBecasYBeneficios)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">(+) Otros conceptos autorizados:</span>
                <span className="text-slate-200">+{fmtCOP(tuitionRes.otrosConceptos)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/15 text-sm">
                <span className="text-white font-bold">Valor Neto Liquidado:</span>
                <span className="text-[#ffcc29] font-extrabold">{fmtCOP(tuitionRes.valorNetoLiquidado)}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Recaudo Efectivo Estimado (94%):</span>
                <span className="text-sky-300 font-bold">{fmtCOP(tuitionRes.recaudoEstimado)}</span>
              </div>
            </div>

            {tuitionRes.fraccionamiento6040 && (
              <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25 space-y-1">
                <div className="font-bold text-sky-300 text-[11px]">Fraccionamiento 60% / 40% (Simulación Metodológica)</div>
                <div className="flex justify-between font-mono text-[11px]">
                  <span>Cuota 1 (60%): <b>{fmtCOP(tuitionRes.fraccionamiento6040.cuota1_60)}</b></span>
                  <span>Cuota 2 (40%): <b>{fmtCOP(tuitionRes.fraccionamiento6040.cuota2_40)}</b></span>
                </div>
              </div>
            )}

            {tuitionRes.advertencias.length > 0 ? (
              <div className="space-y-1.5">
                {tuitionRes.advertencias.map((w, i) => (
                  <div key={i} className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[11px] text-amber-200 flex items-start gap-1.5">
                    <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 size={13} /> Reglas académicas y liquidación validadas sin advertencias.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
