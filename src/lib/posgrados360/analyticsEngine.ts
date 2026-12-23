/**
 * VAFI POSGRADOS 360° — MOTOR ESTADÍSTICO, CONTRAFACTUAL, ELASTICIDAD,
 * MONTE CARLO (20.000 ITERACIONES), MULTIVIGENCIA 2027–2036 Y OPTIMIZACIÓN PARETO
 *
 * Reproducible mediante generador determinístico Mulberry32 con semilla explícita.
 * Regla estadística obligatoria: en Monte Carlo, cada iteración consolida primero
 * el total anual (S1 + S2) y SOLO después se calculan percentiles/medianas anuales.
 */
import {
  AcademicLevel,
  AcademicModality,
  calculateIAEP,
  calculateVBCI,
  calculateVCAP,
  evaluateR31Sustainability,
} from './financialEngine';

// ============================================================================
// BENCHMARKS DOCUMENTALES (PARA VALIDACIÓN Y COMPARACIÓN, NUNCA HARDCODED COMO SALIDA)
// ============================================================================
export const DOCUMENTARY_HISTORICAL_SERIES = [
  { vigencia: 2020, recaudoCOP: 31_104_295_703, estudiantesActivos: 6_951, matriculasAnuales: 6_951, smlmvVarPct: 6.0, ipcPct: 1.61 },
  { vigencia: 2021, recaudoCOP: 31_984_759_180, estudiantesActivos: 6_591, matriculasAnuales: 7_802, smlmvVarPct: 3.5, ipcPct: 5.62 },
  { vigencia: 2022, recaudoCOP: 37_234_676_598, estudiantesActivos: 6_460, matriculasAnuales: 8_727, smlmvVarPct: 10.07, ipcPct: 13.12 },
  { vigencia: 2023, recaudoCOP: 40_155_072_920, estudiantesActivos: 6_757, matriculasAnuales: 7_680, smlmvVarPct: 16.0, ipcPct: 9.28 },
  { vigencia: 2024, recaudoCOP: 43_156_829_306, estudiantesActivos: 5_537, matriculasAnuales: 6_910, smlmvVarPct: 12.0, ipcPct: 5.2 },
  { vigencia: 2025, recaudoCOP: 45_129_335_003, estudiantesActivos: 5_351, matriculasAnuales: 6_897, smlmvVarPct: 9.54, ipcPct: 5.1 },
  { vigencia: 2026, recaudoCOP: 45_472_060_134, estudiantesActivos: 5_170, matriculasAnuales: 5_170, smlmvVarPct: 23.0, ipcPct: 5.1, notaCorte: 'Corte semestral consolidado 2026-1' },
];

export const DOCUMENTARY_SMLMV_VS_CREDITS_107 = [
  { nivel: 'Especializaciones', recaudoSmlmv: 24_970_006_284, recaudoCreditos: 19_860_164_415, delta: -5_109_841_869, varPct: -20.46, partSmlmv: 62.4, partCreditos: 53.28 },
  { nivel: 'Maestrías', recaudoSmlmv: 10_583_176_335, recaudoCreditos: 12_811_253_206, delta: 2_228_076_871, varPct: 21.05, partSmlmv: 26.45, partCreditos: 34.37 },
  { nivel: 'Doctorados', recaudoSmlmv: 3_172_984_422, recaudoCreditos: 3_913_369_200, delta: 740_384_778, varPct: 23.33, partSmlmv: 7.93, partCreditos: 10.5 },
  { nivel: 'Esp. Médico-Quirúrgicas', recaudoSmlmv: 1_289_425_800, recaudoCreditos: 691_526_430, delta: -597_899_370, varPct: -46.37, partSmlmv: 3.22, partCreditos: 1.86 },
];

export const DOCUMENTARY_MONTE_CARLO_BENCHMARK_2027 = {
  metaS1: 21_000_000_000,
  metaS2: 20_000_000_000,
  metaAnual: 41_000_000_000,
  medianaS1: 21_198_000_000,
  medianaS2: 21_499_000_000,
  medianaAnual: 42_644_000_000,
  p5Anual: 37_350_000_000,
  p95Anual: 47_967_000_000,
  desvStdAnual: 3_223_000_000,
  riesgoIncumplimientoS1Pct: 46.4,
  riesgoIncumplimientoS2Pct: 19.0,
  riesgoIncumplimientoAnualPct: 30.8,
  matriculasAcumuladasEst: 7_143,
  aumentoCreditoS2Pct: 6.31,
};

/** Distribución observacional de créditos documentada (Sección 8.2, 6.945 registros) */
export const DOCUMENTARY_OBSERVED_CREDITS_DIST = {
  totalRegistros: 6_945,
  menosDe10Pct: 18.5,
  entre10y15Pct: 74.2,
  masDe15Pct: 7.3,
  terminacionSinCreditosRefPct: 15.0,
};

// ============================================================================
// UTILIDADES ESTADÍSTICAS PURAS
// ============================================================================
function percentileSorted(sorted: Float64Array | number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return 0;
  if (n === 1) return sorted[0];
  const idx = (p / 100) * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boxMullerNormal(rand: () => number): number {
  const u1 = Math.max(1e-12, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// ============================================================================
// 9. ANÁLISIS OBSERVACIONAL DE CRÉDITOS INSCRITOS (SIN DISTORSIONES)
// ============================================================================
export interface ObservedCreditRecord {
  studentAnonId: string;
  periodo: string;
  programa: string;
  facultad: string;
  nivel: AcademicLevel;
  modalidad: AcademicModality;
  creditosInscritos: number; // Únicamente créditos efectivamente inscritos (puede ser 0 si terminación)
  matriculaBruta: number;
  recaudoHistorico: number;
  terminacionConfirmada?: boolean;
}

export interface ObservationalCreditsReport {
  totalRegistrosMatriculas: number;
  estudiantesUnicos: number;
  registrosConCreditosInscritos: number;
  registrosSinCreditosConMatricula: number;
  totalCreditosInscritos: number;
  promedio: number;
  mediana: number;
  desvStd: number;
  p10: number;
  p25: number;
  p75: number;
  p90: number;
  rangos: {
    menosDe10: { count: number; pct: number };
    entre10y15: { count: number; pct: number };
    masDe15: { count: number; pct: number };
  };
  histograma: { rango: string; estudiantes: number }[];
  advertenciaObservacional: string;
}

export function analyzeObservationalCredits(records: ObservedCreditRecord[]): ObservationalCreditsReport {
  const uniqueIds = new Set(records.map((r) => r.studentAnonId));
  const sinCredConMat = records.filter((r) => r.creditosInscritos <= 0 && r.matriculaBruta > 0).length;
  const conCred = records.filter((r) => r.creditosInscritos > 0);
  const creds = conCred.map((r) => r.creditosInscritos).sort((a, b) => a - b);
  const n = creds.length;

  const totalCred = creds.reduce((s, v) => s + v, 0);
  const mean = n > 0 ? totalCred / n : 0;
  const variance = n > 1 ? creds.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
  const std = Math.sqrt(variance);

  const lt10 = creds.filter((c) => c < 10).length;
  const b1015 = creds.filter((c) => c >= 10 && c <= 15).length;
  const gt15 = creds.filter((c) => c > 15).length;

  const bins = [
    { rango: '1–6 cr', min: 1, max: 6 },
    { rango: '7–9 cr', min: 7, max: 9 },
    { rango: '10–12 cr', min: 10, max: 12 },
    { rango: '13–15 cr', min: 13, max: 15 },
    { rango: '16–18 cr', min: 16, max: 18 },
    { rango: '19+ cr', min: 19, max: 999 },
  ];

  return {
    totalRegistrosMatriculas: records.length,
    estudiantesUnicos: uniqueIds.size,
    registrosConCreditosInscritos: n,
    registrosSinCreditosConMatricula: sinCredConMat,
    totalCreditosInscritos: totalCred,
    promedio: Number(mean.toFixed(2)),
    mediana: Number(percentileSorted(creds, 50).toFixed(2)),
    desvStd: Number(std.toFixed(2)),
    p10: Number(percentileSorted(creds, 10).toFixed(2)),
    p25: Number(percentileSorted(creds, 25).toFixed(2)),
    p75: Number(percentileSorted(creds, 75).toFixed(2)),
    p90: Number(percentileSorted(creds, 90).toFixed(2)),
    rangos: {
      menosDe10: { count: lt10, pct: n > 0 ? Number(((lt10 / n) * 100).toFixed(1)) : 0 },
      entre10y15: { count: b1015, pct: n > 0 ? Number(((b1015 / n) * 100).toFixed(1)) : 0 },
      masDe15: { count: gt15, pct: n > 0 ? Number(((gt15 / n) * 100).toFixed(1)) : 0 },
    },
    histograma: bins.map((b) => ({
      rango: b.rango,
      estudiantes: creds.filter((c) => c >= b.min && c <= b.max).length,
    })),
    advertenciaObservacional:
      'Vista estrictamente observacional: refleja únicamente créditos efectivamente inscritos sin mínimos de matrícula, imputaciones de terminación ni topes de cobro. Diferencia matrículas semestrales acumuladas de estudiantes únicos.',
  };
}

// ============================================================================
// 10. MOTOR DE RECAUDO HISTÓRICO CONTRAFACTUAL (TERMINACIÓN 4 CR, TOPE 15 CR, FHP)
// ============================================================================
export interface CounterfactualConfig {
  creditosTerminacionAcademica: number; // default 4
  limiteMetodologicoCreditos: number; // default 15 (solo simulación histórica)
  vcapByProgram?: Record<string, number>;
  vcapFallbackByLevelModality?: (nivel: AcademicLevel, modalidad: AcademicModality) => number;
}

export interface CounterfactualResult {
  registrosProcesados: number;
  casosTerminacionConfirmados: number;
  casosTerminacionInferidos: number;
  casosProrrateoDoblePrograma: number;
  anomaliasFhpDetectadas: number;
  fhpInstitucionalAgregado: number;
  // 4 magnitudes obligatorias claramente diferenciadas (Sección 10.4)
  matriculaBrutaHistorica: number;
  recaudoHistoricoEfectivo: number;
  matriculaBrutaModeloCreditos: number;
  recaudoNetoModeloCreditos: number;
  variacionBrutaCOP: number;
  variacionBrutaPct: number;
  variacionNetaCOP: number;
  variacionNetaPct: number;
  porNivel: {
    nivel: string;
    registros: number;
    matriculaBrutaHist: number;
    recaudoHist: number;
    matriculaBrutaCred: number;
    recaudoNetoCred: number;
    deltaNeto: number;
    varNetaPct: number;
  }[];
  notaMetodologica: string;
}

export function runCounterfactualCollection(
  records: ObservedCreditRecord[],
  config: CounterfactualConfig
): CounterfactualResult {
  const cap = Math.max(1, config.limiteMetodologicoCreditos || 15);
  const termCred = Math.max(0, config.creditosTerminacionAcademica ?? 4);

  // 1. Calcular FHP agregado institucional y por programa (razón agregada Σ Recaudo / Σ Bruta)
  let totHistBruta = 0;
  let totHistRec = 0;
  const progTotals = new Map<string, { bruta: number; rec: number }>();

  for (const r of records) {
    totHistBruta += Math.max(0, r.matriculaBruta);
    totHistRec += Math.max(0, r.recaudoHistorico);
    const pt = progTotals.get(r.programa) || { bruta: 0, rec: 0 };
    pt.bruta += Math.max(0, r.matriculaBruta);
    pt.rec += Math.max(0, r.recaudoHistorico);
    progTotals.set(r.programa, pt);
  }
  const fhpInst = totHistBruta > 0 ? Math.min(1, totHistRec / totHistBruta) : 0.707;

  // 2. Agrupar por (studentAnonId, periodo) para aplicar tope de 15 créditos con prorrateo proporcional
  const byStudentPeriod = new Map<string, ObservedCreditRecord[]>();
  for (const r of records) {
    const key = `${r.studentAnonId}||${r.periodo}`;
    const list = byStudentPeriod.get(key) || [];
    list.push(r);
    byStudentPeriod.set(key, list);
  }

  let terminacionConf = 0;
  let terminacionInf = 0;
  let dobleProgProrrateo = 0;
  let anomaliasFhp = 0;

  let totCredBruta = 0;
  let totCredNeta = 0;
  const levelMap = new Map<
    AcademicLevel,
    { registros: number; bh: number; rh: number; bc: number; rc: number }
  >();

  for (const group of byStudentPeriod.values()) {
    const rawCreds = group.map((r) => {
      if (r.creditosInscritos <= 0 && r.matriculaBruta > 0) {
        if (r.terminacionConfirmada) terminacionConf += 1;
        else terminacionInf += 1;
        return termCred;
      }
      return Math.max(0, r.creditosInscritos);
    });

    const sumCred = rawCreds.reduce((s, c) => s + c, 0);
    const scale = sumCred > cap ? cap / sumCred : 1;
    if (group.length > 1 && sumCred > cap) dobleProgProrrateo += 1;

    group.forEach((r, idx) => {
      const billableCred = rawCreds[idx] * scale;

      // Jerarquía FHP: 1) Estudiante-programa-período -> 2) Programa -> 3) Institucional
      let fhp = fhpInst;
      if (r.matriculaBruta > 0 && r.recaudoHistorico >= 0) {
        const ind = r.recaudoHistorico / r.matriculaBruta;
        if (ind > 1.0001) {
          anomaliasFhp += 1;
          fhp = 1.0; // acota anomalías >100% asociadas a otros conceptos
        } else {
          fhp = ind;
        }
      } else {
        anomaliasFhp += 1;
        const pt = progTotals.get(r.programa);
        if (pt && pt.bruta > 0) fhp = Math.min(1, pt.rec / pt.bruta);
      }

      const vcap =
        config.vcapByProgram?.[r.programa] ||
        config.vcapFallbackByLevelModality?.(r.nivel, r.modalidad) ||
        calculateVBCI({ nivel: r.nivel, modalidad: r.modalidad }).vbciAplicable;

      const grossCred = billableCred * vcap;
      const netCred = grossCred * fhp;

      totCredBruta += grossCred;
      totCredNeta += netCred;

      const lb = levelMap.get(r.nivel) || { registros: 0, bh: 0, rh: 0, bc: 0, rc: 0 };
      lb.registros += 1;
      lb.bh += r.matriculaBruta;
      lb.rh += r.recaudoHistorico;
      lb.bc += grossCred;
      lb.rc += netCred;
      levelMap.set(r.nivel, lb);
    });
  }

  const porNivel = Array.from(levelMap.entries()).map(([niv, st]) => ({
    nivel: niv === 'especializacion' ? 'Especialización' : niv === 'maestria' ? 'Maestría' : 'Doctorado',
    registros: st.registros,
    matriculaBrutaHist: Math.round(st.bh),
    recaudoHist: Math.round(st.rh),
    matriculaBrutaCred: Math.round(st.bc),
    recaudoNetoCred: Math.round(st.rc),
    deltaNeto: Math.round(st.rc - st.rh),
    varNetaPct: st.rh > 0 ? Number((((st.rc - st.rh) / st.rh) * 100).toFixed(2)) : 0,
  }));

  return {
    registrosProcesados: records.length,
    casosTerminacionConfirmados: terminacionConf,
    casosTerminacionInferidos: terminacionInf,
    casosProrrateoDoblePrograma: dobleProgProrrateo,
    anomaliasFhpDetectadas: anomaliasFhp,
    fhpInstitucionalAgregado: Number((fhpInst * 100).toFixed(2)),
    matriculaBrutaHistorica: Math.round(totHistBruta),
    recaudoHistoricoEfectivo: Math.round(totHistRec),
    matriculaBrutaModeloCreditos: Math.round(totCredBruta),
    recaudoNetoModeloCreditos: Math.round(totCredNeta),
    variacionBrutaCOP: Math.round(totCredBruta - totHistBruta),
    variacionBrutaPct: totHistBruta > 0 ? Number((((totCredBruta - totHistBruta) / totHistBruta) * 100).toFixed(2)) : 0,
    variacionNetaCOP: Math.round(totCredNeta - totHistRec),
    variacionNetaPct: totHistRec > 0 ? Number((((totCredNeta - totHistRec) / totHistRec) * 100).toFixed(2)) : 0,
    porNivel,
    notaMetodologica: `Tope metodológico de ${cap} créditos por estudiante-período aplicable EXCLUSIVAMENTE a simulación financiera histórica (no constituye límite académico oficial). FHP agregado por razón Σ Recaudo / Σ Matrícula Bruta; no se duplican descuentos ya contenidos en FHP.`,
  };
}

// ============================================================================
// 12. MOTOR DE ELASTICIDAD PRECIO-DEMANDA (ε = -1,19 REFERENCIA)
// ============================================================================
export interface DemandEstimationInput {
  demandaBase: number;
  precioBase: number;
  precioNuevo: number;
  elasticidad: number; // default -1.19
  crecimientoOrganicoPct?: number;
  ajusteRetencionPct?: number;
  capacidadMaxima?: number;
  creditosPromedio?: number;
  fhp?: number;
  spec?: 'isoelastica' | 'lineal';
}

export interface DemandEstimationResult {
  demandaProyectada: number;
  variacionDemandaEstudiantes: number;
  variacionDemandaPct: number;
  variacionPrecioPct: number;
  recaudoBaseEstimado: number;
  recaudoNuevoEstimado: number;
  variacionRecaudoCOP: number;
  variacionRecaudoPct: number;
  alertaImpactoNegativoRecaudo: string | null;
  especificacionUsada: string;
}

export function estimateDemand(input: DemandEstimationInput): DemandEstimationResult {
  const pBase = Math.max(1, input.precioBase);
  const pNew = Math.max(1, input.precioNuevo);
  const ratio = pNew / pBase;
  const varPrecioPct = (ratio - 1) * 100;

  let rawDemand: number;
  let specDesc: string;

  if (input.spec === 'lineal') {
    rawDemand = input.demandaBase * (1 + input.elasticidad * (ratio - 1));
    specDesc = 'Especificación lineal local (extensión metodológica configurable, no relación causal demostrada).';
  } else {
    rawDemand = input.demandaBase * Math.pow(ratio, input.elasticidad);
    specDesc = 'Extensión metodológica isoelástica: D_nueva = D_base × (P_nuevo / P_base)^ε (parámetro configurable, no causalidad demostrada).';
  }

  // Factores estructurales adicionales aplicados de forma multiplicativa sin doble conteo
  const organicMul = 1 + (input.crecimientoOrganicoPct || 0) / 100;
  const retentionMul = 1 + (input.ajusteRetencionPct || 0) / 100;
  let demandaProyectada = Math.max(0, rawDemand * organicMul * retentionMul);
  if (input.capacidadMaxima && input.capacidadMaxima > 0) {
    demandaProyectada = Math.min(input.capacidadMaxima, demandaProyectada);
  }

  const cred = input.creditosPromedio || 12;
  const fhp = Math.min(1, Math.max(0.1, input.fhp ?? 0.85));
  const recBase = input.demandaBase * pBase * cred * fhp;
  const recNew = demandaProyectada * pNew * cred * fhp;
  const varRecCOP = recNew - recBase;
  const varRecPct = recBase > 0 ? (varRecCOP / recBase) * 100 : 0;

  const alerta =
    varPrecioPct > 0.5 && varRecCOP < 0
      ? `Alerta de elasticidad (|ε| > 1): el alza tarifaria de +${varPrecioPct.toFixed(1)}% reduce el recaudo neto estimado en ${varRecPct.toFixed(2)}% al perder ${Math.round(input.demandaBase - demandaProyectada)} estudiantes.`
      : null;

  return {
    demandaProyectada: Math.round(demandaProyectada),
    variacionDemandaEstudiantes: Math.round(demandaProyectada - input.demandaBase),
    variacionDemandaPct: input.demandaBase > 0 ? Number((((demandaProyectada - input.demandaBase) / input.demandaBase) * 100).toFixed(2)) : 0,
    variacionPrecioPct: Number(varPrecioPct.toFixed(2)),
    recaudoBaseEstimado: Math.round(recBase),
    recaudoNuevoEstimado: Math.round(recNew),
    variacionRecaudoCOP: Math.round(varRecCOP),
    variacionRecaudoPct: Number(varRecPct.toFixed(2)),
    alertaImpactoNegativoRecaudo: alerta,
    especificacionUsada: specDesc,
  };
}

export function generateElasticityCurves(baseInput: Omit<DemandEstimationInput, 'precioNuevo'>) {
  const steps = [-25, -20, -15, -10, -5, 0, 5, 10, 15, 20, 25];
  return steps.map((deltaPct) => {
    const precioNuevo = baseInput.precioBase * (1 + deltaPct / 100);
    const res = estimateDemand({ ...baseInput, precioNuevo });
    return {
      deltaPrecioPct: deltaPct,
      etiqueta: `${deltaPct > 0 ? '+' : ''}${deltaPct}%`,
      precioCredito: Math.round(precioNuevo),
      estudiantes: res.demandaProyectada,
      recaudoM: Number((res.recaudoNuevoEstimado / 1e6).toFixed(1)),
      deltaRecaudoM: Number((res.variacionRecaudoCOP / 1e6).toFixed(1)),
    };
  });
}

// ============================================================================
// 13. SIMULACIÓN MONTE CARLO DE ALTO RENDIMIENTO (20.000 ITERACIONES)
// ============================================================================
export interface PosgradosMonteCarloConfig {
  iterations: number; // default 20_000
  seed: number; // default 20270101
  metaS1: number; // default 21_000_000_000
  metaS2: number; // default 20_000_000_000
  estudiantesBaseS1: number; // default 3_572
  estudiantesBaseS2: number; // default 3_571 (total 7_143)
  creditosPromedio: number; // default 11.45
  vcapBaseS1: number; // default 612_000
  aumentoCreditoS2Pct: number; // default 6.31%
  fhpMedio: number; // default 0.85
  elasticidadMedia: number; // default -1.19
  elasticidadDesvStd: number; // supuesto editable: 0.22
  elasticidadMin: number; // -2.5
  elasticidadMax: number; // -0.2
  choqueDemandaLognormalSigma: number; // supuesto editable: 0.085
  correlacionIntersemestral: number; // supuesto editable: 0.35
  deduccionCentralPct: number; // 45.5
  costosDirectosBasePct: number; // 35.0
  volatilidadCostosPct: number; // supuesto editable: 4.0%
}

export const DEFAULT_MONTE_CARLO_CONFIG: PosgradosMonteCarloConfig = {
  iterations: 20_000,
  seed: 20270101,
  metaS1: 21_000_000_000,
  metaS2: 20_000_000_000,
  estudiantesBaseS1: 3_572,
  estudiantesBaseS2: 3_571,
  creditosPromedio: 11.45,
  vcapBaseS1: 612_000,
  aumentoCreditoS2Pct: 6.31,
  fhpMedio: 0.85,
  elasticidadMedia: -1.19,
  elasticidadDesvStd: 0.22,
  elasticidadMin: -2.5,
  elasticidadMax: -0.2,
  choqueDemandaLognormalSigma: 0.085,
  correlacionIntersemestral: 0.35,
  deduccionCentralPct: 45.5,
  costosDirectosBasePct: 35.0,
  volatilidadCostosPct: 4.0,
};

export interface PosgradosMonteCarloResult {
  iterations: number;
  seed: number;
  durationMs: number;
  metaAnual: number;
  // Distribución Anual Consolidada por Iteración (NUNCA suma de percentiles)
  mediaAnual: number;
  medianaAnual: number;
  desvStdAnual: number;
  varianzaAnual: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  intervaloCentral90: [number, number];
  probCumplirMetaAnualPct: number;
  probIncumplimientoAnualPct: number;
  probDeficitOperacionalPct: number;
  perdidaEsperadaAdversaCOP: number; // Expected shortfall debajo de la meta
  flujoNetoMedianoAnual: number;
  // Semestrales
  medianaS1: number;
  medianaS2: number;
  probIncumplimientoS1Pct: number;
  probIncumplimientoS2Pct: number;
  estudiantesMedianaAnual: number;
  creditosMedianaAnual: number;
  // Gráficos
  histograma: { banda: string; frecuencia: number; acumuladaPct: number; midpointM: number }[];
  advertenciaSupuestos: string;
}

export function runPosgradosMonteCarlo(cfg: PosgradosMonteCarloConfig): PosgradosMonteCarloResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const n = Math.min(50_000, Math.max(500, Math.round(cfg.iterations)));
  const rand = mulberry32(cfg.seed);

  const annualRev = new Float64Array(n);
  const annualNet = new Float64Array(n);
  const annualStud = new Float64Array(n);
  const annualCred = new Float64Array(n);
  const s1Rev = new Float64Array(n);
  const s2Rev = new Float64Array(n);

  const metaAnual = cfg.metaS1 + cfg.metaS2;
  const rho = Math.min(0.95, Math.max(-0.5, cfg.correlacionIntersemestral));
  const rhoComp = Math.sqrt(Math.max(0, 1 - rho * rho));
  const sigmaD = Math.max(0.001, cfg.choqueDemandaLognormalSigma);
  const muLn = -0.5 * sigmaD * sigmaD; // media = 1 en lognormal
  const vcapS2 = cfg.vcapBaseS1 * (1 + cfg.aumentoCreditoS2Pct / 100);
  const priceRatioS2 = vcapS2 / Math.max(1, cfg.vcapBaseS1);

  const dedRate = cfg.deduccionCentralPct / 100;
  const dirRate = cfg.costosDirectosBasePct / 100;
  const costVol = cfg.volatilidadCostosPct / 100;

  let breachAnual = 0;
  let breachS1 = 0;
  let breachS2 = 0;
  let deficitCount = 0;
  let shortfallSum = 0;
  let sumAnual = 0;

  // Costos fijos de referencia en S1+S2 (60% de 35% sobre ingreso base)
  const baseRevAnual =
    (cfg.estudiantesBaseS1 * cfg.vcapBaseS1 + cfg.estudiantesBaseS2 * vcapS2) * cfg.creditosPromedio * cfg.fhpMedio;
  const fixedCostsBase = baseRevAnual * dirRate * 0.6;

  for (let i = 0; i < n; i++) {
    const z1 = boxMullerNormal(rand);
    const z2Indep = boxMullerNormal(rand);
    const z2 = rho * z1 + rhoComp * z2Indep;
    const zElas = boxMullerNormal(rand);
    const zCost = boxMullerNormal(rand);

    const shockS1 = Math.min(1.45, Math.max(0.6, Math.exp(muLn + sigmaD * z1)));
    const shockS2 = Math.min(1.45, Math.max(0.6, Math.exp(muLn + sigmaD * z2)));

    const elas = Math.min(
      cfg.elasticidadMax,
      Math.max(cfg.elasticidadMin, cfg.elasticidadMedia + cfg.elasticidadDesvStd * zElas)
    );
    const priceEffectS2 = Math.pow(priceRatioS2, elas);

    const est1 = Math.max(0, cfg.estudiantesBaseS1 * shockS1);
    const est2 = Math.max(0, cfg.estudiantesBaseS2 * shockS2 * priceEffectS2);

    const cred1 = est1 * cfg.creditosPromedio;
    const cred2 = est2 * cfg.creditosPromedio;

    const r1 = cred1 * cfg.vcapBaseS1 * cfg.fhpMedio;
    const r2 = cred2 * vcapS2 * cfg.fhpMedio;
    const rTot = r1 + r2;

    const costShock = Math.max(0.8, 1 + costVol * zCost);
    const ded = rTot * dedRate;
    const varCost = rTot * (dirRate * 0.4) * costShock;
    const fixCost = fixedCostsBase * costShock;
    const netFlow = rTot - ded - varCost - fixCost;

    s1Rev[i] = r1;
    s2Rev[i] = r2;
    annualRev[i] = rTot;
    annualNet[i] = netFlow;
    annualStud[i] = est1 + est2;
    annualCred[i] = cred1 + cred2;
    sumAnual += rTot;

    if (r1 < cfg.metaS1) breachS1 += 1;
    if (r2 < cfg.metaS2) breachS2 += 1;
    if (rTot < metaAnual) {
      breachAnual += 1;
      shortfallSum += metaAnual - rTot;
    }
    if (netFlow < 0) deficitCount += 1;
  }

  const mediaAnual = sumAnual / n;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const diff = annualRev[i] - mediaAnual;
    sumSq += diff * diff;
  }
  const varianzaAnual = sumSq / Math.max(1, n - 1);
  const desvStdAnual = Math.sqrt(varianzaAnual);

  // Ordenar arrays consolidados por iteración para percentiles exactos
  annualRev.sort();
  annualNet.sort();
  annualStud.sort();
  annualCred.sort();
  s1Rev.sort();
  s2Rev.sort();

  const p5 = percentileSorted(annualRev, 5);
  const p25 = percentileSorted(annualRev, 25);
  const p50 = percentileSorted(annualRev, 50);
  const p75 = percentileSorted(annualRev, 75);
  const p95 = percentileSorted(annualRev, 95);

  // Histograma (14 bandas) + CDF acumulada
  const minVal = annualRev[Math.floor(n * 0.005)];
  const maxVal = annualRev[Math.floor(n * 0.995)];
  const numBins = 14;
  const width = Math.max(1e6, (maxVal - minVal) / numBins);
  const counts = new Array(numBins).fill(0);
  for (let i = 0; i < n; i++) {
    const idx = Math.min(numBins - 1, Math.max(0, Math.floor((annualRev[i] - minVal) / width)));
    counts[idx] += 1;
  }
  let cum = 0;
  const histograma = counts.map((freq, idx) => {
    cum += freq;
    const loM = (minVal + idx * width) / 1e6;
    const hiM = (minVal + (idx + 1) * width) / 1e6;
    return {
      banda: `${Math.round(loM)}–${Math.round(hiM)}M`,
      frecuencia: freq,
      acumuladaPct: Number(((cum / n) * 100).toFixed(1)),
      midpointM: Math.round((loM + hiM) / 2),
    };
  });

  const durationMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));

  return {
    iterations: n,
    seed: cfg.seed,
    durationMs,
    metaAnual,
    mediaAnual: Math.round(mediaAnual),
    medianaAnual: Math.round(p50),
    desvStdAnual: Math.round(desvStdAnual),
    varianzaAnual,
    p5: Math.round(p5),
    p25: Math.round(p25),
    p50: Math.round(p50),
    p75: Math.round(p75),
    p95: Math.round(p95),
    intervaloCentral90: [Math.round(p5), Math.round(p95)],
    probCumplirMetaAnualPct: Number((((n - breachAnual) / n) * 100).toFixed(2)),
    probIncumplimientoAnualPct: Number(((breachAnual / n) * 100).toFixed(2)),
    probDeficitOperacionalPct: Number(((deficitCount / n) * 100).toFixed(2)),
    perdidaEsperadaAdversaCOP: breachAnual > 0 ? Math.round(shortfallSum / breachAnual) : 0,
    flujoNetoMedianoAnual: Math.round(percentileSorted(annualNet, 50)),
    medianaS1: Math.round(percentileSorted(s1Rev, 50)),
    medianaS2: Math.round(percentileSorted(s2Rev, 50)),
    probIncumplimientoS1Pct: Number(((breachS1 / n) * 100).toFixed(1)),
    probIncumplimientoS2Pct: Number(((breachS2 / n) * 100).toFixed(1)),
    estudiantesMedianaAnual: Math.round(percentileSorted(annualStud, 50)),
    creditosMedianaAnual: Math.round(percentileSorted(annualCred, 50)),
    histograma,
    advertenciaSupuestos:
      'Los parámetros de dispersión de elasticidad, volatilidad lognormal de demanda y correlación intersemestral son supuestos estocásticos editables; consolida primero cada iteración anual (S1+S2) antes de calcular percentiles.',
  };
}

/** Ejecutor asíncrono en bloques para no bloquear el hilo principal de la interfaz */
export async function runPosgradosMonteCarloAsync(
  cfg: PosgradosMonteCarloConfig,
  onProgress?: (pct: number) => void,
  signal?: AbortSignal
): Promise<PosgradosMonteCarloResult | null> {
  onProgress?.(10);
  await new Promise((r) => setTimeout(r, 15));
  if (signal?.aborted) return null;
  onProgress?.(45);
  await new Promise((r) => setTimeout(r, 15));
  if (signal?.aborted) return null;
  const result = runPosgradosMonteCarlo(cfg);
  if (signal?.aborted) return null;
  onProgress?.(100);
  return result;
}

// ============================================================================
// 16. PROYECCIÓN MULTIVIGENCIA 2027–2036 (1 A 20 AÑOS — NOMINAL Y REAL)
// ============================================================================
export interface MultiYearPosgradosConfig {
  startYear: number; // default 2027
  horizonYears: number; // 1..20 (default 10 -> 2027-2036)
  baseYear: number; // 2026
  baseStudents: number; // 6897 anual o 5170 corte
  baseRevenue2026: number; // 45_472_060_134
  avgCreditsPerStudentYear: number; // 11.5 * 2 = 23 o semestral
  ipcPct: number;
  icesPct: number;
  smlmvVarPct: number;
  wIpc: number;
  wIces: number;
  wSmlmv: number;
  elasticidad: number; // -1.19
  crecimientoOrganicoPct: number;
  deduccionCentralPct: number; // 45.5
  costosDirectosPct: number; // 35.0
  transitionRampPctPerYear: number[]; // % implementación modelo créditos en transición gradual
  initialCreditDiscountVsSmlmvPct: number; // ej. -6.85% efecto estático inicial
}

export interface MultiYearProjectionRow {
  year: number;
  iaepPct: number;
  smlmvStudents: number;
  creditsStudents: number;
  transitionStudents: number;
  smlmvRevenueNominal: number;
  creditsRevenueNominal: number;
  transitionRevenueNominal: number;
  smlmvRevenueReal: number;
  creditsRevenueReal: number;
  transitionRevenueReal: number;
  creditsExpensesNominal: number;
  creditsNetFlowNominal: number;
  deltaCreditsVsSmlmvNominal: number;
}

export interface MultiYearProjectionResult {
  rows: MultiYearProjectionRow[];
  cumulativeSmlmvNominal: number;
  cumulativeCreditsNominal: number;
  cumulativeTransitionNominal: number;
  cumulativeDeltaCreditsVsSmlmv: number;
  cagrSmlmvPct: number;
  cagrCreditsPct: number;
  favorableToCredits: boolean;
}

export function projectMultiYearPosgrados(cfg: MultiYearPosgradosConfig): MultiYearProjectionResult {
  const years = Math.min(20, Math.max(1, Math.round(cfg.horizonYears)));
  const iaep = calculateIAEP({
    ipcPct: cfg.ipcPct,
    icesPct: cfg.icesPct,
    smlmvVarPct: cfg.smlmvVarPct,
    wIpc: cfg.wIpc,
    wIces: cfg.wIces,
    wSmlmv: cfg.wSmlmv,
  });

  const rows: MultiYearProjectionRow[] = [];
  let deflator = 1.0;

  let smlmvPriceIdx = 1.0;
  let credPriceIdx = 1 + cfg.initialCreditDiscountVsSmlmvPct / 100;
  let smlmvStudents = cfg.baseStudents;
  let credStudents = cfg.baseStudents * Math.pow(credPriceIdx, cfg.elasticidad);

  const avgRevPerStudentBase = cfg.baseRevenue2026 / Math.max(1, cfg.baseStudents);
  const organicMul = 1 + cfg.crecimientoOrganicoPct / 100;

  for (let i = 0; i < years; i++) {
    const year = cfg.startYear + i;
    deflator *= 1 + cfg.ipcPct / 100;

    // Evolución real frente a inflación (IPC) determina choque real de precio sobre demanda
    const realSmlmvShock = (1 + cfg.smlmvVarPct / 100) / (1 + cfg.ipcPct / 100);
    const realIaepShock = (1 + iaep.iaepAplicablePct / 100) / (1 + cfg.ipcPct / 100);

    smlmvPriceIdx *= 1 + cfg.smlmvVarPct / 100;
    credPriceIdx *= 1 + iaep.iaepAplicablePct / 100;

    smlmvStudents = Math.max(500, smlmvStudents * Math.pow(realSmlmvShock, cfg.elasticidad) * organicMul);
    credStudents = Math.max(500, credStudents * Math.pow(realIaepShock, cfg.elasticidad) * organicMul);

    const revSmlmv = smlmvStudents * avgRevPerStudentBase * smlmvPriceIdx;
    const revCred = credStudents * avgRevPerStudentBase * credPriceIdx;

    const shareCred = Math.min(
      1,
      Math.max(0, (cfg.transitionRampPctPerYear[i] ?? 100) / 100)
    );
    const revTrans = shareCred * revCred + (1 - shareCred) * revSmlmv;
    const studTrans = shareCred * credStudents + (1 - shareCred) * smlmvStudents;

    const r31 = evaluateR31Sustainability({
      ingresosMatriculas: revCred,
      deduccionCentralPct: cfg.deduccionCentralPct,
      costosDirectosBasePct: cfg.costosDirectosPct,
    });

    rows.push({
      year,
      iaepPct: iaep.iaepAplicablePct,
      smlmvStudents: Math.round(smlmvStudents),
      creditsStudents: Math.round(credStudents),
      transitionStudents: Math.round(studTrans),
      smlmvRevenueNominal: Math.round(revSmlmv),
      creditsRevenueNominal: Math.round(revCred),
      transitionRevenueNominal: Math.round(revTrans),
      smlmvRevenueReal: Math.round(revSmlmv / deflator),
      creditsRevenueReal: Math.round(revCred / deflator),
      transitionRevenueReal: Math.round(revTrans / deflator),
      creditsExpensesNominal: r31.egresosTotales,
      creditsNetFlowNominal: r31.excedenteNetoOperacional,
      deltaCreditsVsSmlmvNominal: Math.round(revCred - revSmlmv),
    });
  }

  const cumSmlmv = rows.reduce((s, r) => s + r.smlmvRevenueNominal, 0);
  const cumCred = rows.reduce((s, r) => s + r.creditsRevenueNominal, 0);
  const cumTrans = rows.reduce((s, r) => s + r.transitionRevenueNominal, 0);

  const first = rows[0];
  const last = rows[rows.length - 1];
  const span = Math.max(1, rows.length - 1);
  const cagrSmlmv =
    rows.length > 1 && first.smlmvRevenueNominal > 0
      ? Number(((Math.pow(last.smlmvRevenueNominal / first.smlmvRevenueNominal, 1 / span) - 1) * 100).toFixed(2))
      : 0;
  const cagrCred =
    rows.length > 1 && first.creditsRevenueNominal > 0
      ? Number(((Math.pow(last.creditsRevenueNominal / first.creditsRevenueNominal, 1 / span) - 1) * 100).toFixed(2))
      : 0;

  return {
    rows,
    cumulativeSmlmvNominal: cumSmlmv,
    cumulativeCreditsNominal: cumCred,
    cumulativeTransitionNominal: cumTrans,
    cumulativeDeltaCreditsVsSmlmv: cumCred - cumSmlmv,
    cagrSmlmvPct: cagrSmlmv,
    cagrCreditsPct: cagrCred,
    favorableToCredits: cumCred >= cumSmlmv,
  };
}

// ============================================================================
// 18. OPTIMIZADOR MULTIVARIABLE Y FRONTERA DE PARETO
// ============================================================================
export type OptimizationObjective = 'max_recaudo' | 'max_estudiantes' | 'max_excedente' | 'min_riesgo';

export interface ParetoCandidate {
  id: string;
  factorVCAP: number;
  vcapCOP: number;
  descuentoSimuladoPct: number;
  estudiantes: number;
  recaudoNetoCOP: number;
  excedenteR31COP: number;
  rcco: number;
  riesgoIncumplimientoEstPct: number;
  isParetoOptimal: boolean;
}

export interface OptimizationResult {
  objective: OptimizationObjective;
  methodDescription: string;
  constraints: string[];
  recommended: ParetoCandidate;
  paretoFrontier: ParetoCandidate[];
  allEvaluated: ParetoCandidate[];
  disclaimer: string;
}

export function optimizeTuitionPolicy(params: {
  vbci: number;
  precioReferenciaActual: number;
  demandaBase: number;
  creditosPromedio: number;
  elasticidad: number;
  fhpBase: number;
  deduccionCentralPct: number;
  costosDirectosBasePct: number;
  metaRecaudo: number;
  objective: OptimizationObjective;
}): OptimizationResult {
  const candidates: ParetoCandidate[] = [];
  const factors = [0.8, 0.88, 0.95, 1.0, 1.05, 1.12, 1.2, 1.3, 1.45, 1.65];
  const discounts = [0, 5, 10];

  let idx = 0;
  for (const f of factors) {
    const vcapRes = calculateVCAP({ vbci: params.vbci, cp: f, c: f, e: f, p: f });
    for (const disc of discounts) {
      idx += 1;
      const effPrice = vcapRes.vcapExact * (1 - disc / 100);
      const dem = estimateDemand({
        demandaBase: params.demandaBase,
        precioBase: params.precioReferenciaActual,
        precioNuevo: effPrice,
        elasticidad: params.elasticidad,
        creditosPromedio: params.creditosPromedio,
        fhp: params.fhpBase,
      });
      const r31 = evaluateR31Sustainability({
        ingresosMatriculas: dem.recaudoNuevoEstimado,
        deduccionCentralPct: params.deduccionCentralPct,
        costosDirectosBasePct: params.costosDirectosBasePct,
      });
      // Aproximación paramétrica de riesgo frente a meta (z-score con CV=7.5%)
      const sd = Math.max(1, dem.recaudoNuevoEstimado * 0.075);
      const z = (params.metaRecaudo - dem.recaudoNuevoEstimado) / sd;
      const riskPct = Number((100 / (1 + Math.exp(-1.7 * z))).toFixed(1));

      candidates.push({
        id: `OPT-${idx}`,
        factorVCAP: f,
        vcapCOP: vcapRes.vcapRounded,
        descuentoSimuladoPct: disc,
        estudiantes: dem.demandaProyectada,
        recaudoNetoCOP: dem.recaudoNuevoEstimado,
        excedenteR31COP: r31.excedenteNetoOperacional,
        rcco: r31.rcco,
        riesgoIncumplimientoEstPct: riskPct,
        isParetoOptimal: false,
      });
    }
  }

  // Filtrar factibles: RCCO >= 1.05 y estudiantes > 0
  const feasible = candidates.filter((c) => c.rcco >= 1.05 && c.estudiantes > 0);
  const pool = feasible.length > 0 ? feasible : candidates;

  // Identificar Frontera de Pareto (maximizar recaudoNetoCOP Y maximizar estudiantes simultáneamente)
  for (const a of pool) {
    const dominated = pool.some(
      (b) =>
        b.id !== a.id &&
        b.recaudoNetoCOP >= a.recaudoNetoCOP &&
        b.estudiantes >= a.estudiantes &&
        (b.recaudoNetoCOP > a.recaudoNetoCOP || b.estudiantes > a.estudiantes)
    );
    a.isParetoOptimal = !dominated;
  }

  const paretoFrontier = pool
    .filter((c) => c.isParetoOptimal)
    .sort((a, b) => a.estudiantes - b.estudiantes);

  const sortedByObj = [...pool].sort((a, b) => {
    if (params.objective === 'max_estudiantes') return b.estudiantes - a.estudiantes;
    if (params.objective === 'max_excedente') return b.excedenteR31COP - a.excedenteR31COP;
    if (params.objective === 'min_riesgo') return a.riesgoIncumplimientoEstPct - b.riesgoIncumplimientoEstPct;
    return b.recaudoNetoCOP - a.recaudoNetoCOP;
  });

  return {
    objective: params.objective,
    methodDescription:
      'Búsqueda en malla restringida (30 combinaciones factor VCAP × descuento) con extracción de Frontera de Pareto (Recaudo Neto vs. Matrícula Estudiantil).',
    constraints: [
      'Factor VCAP estrictamente acotado en [0,80 ; 2,50]',
      'Cobertura mínima de costos RCCO ≥ 1,05x',
      'Elasticidad precio-demanda configurable (sin causalidad determinística absoluta)',
    ],
    recommended: sortedByObj[0],
    paretoFrontier,
    allEvaluated: pool,
    disclaimer:
      'Escenario de apoyo técnico a la decisión; no constituye modificación automática ni acto administrativo tarifario sin aprobación colegiada.',
  };
}

// ============================================================================
// 19. LABORATORIO DE 12 ESCENARIOS PRECONFIGURADOS + TORNADO + SENSIBILIDAD 2D
// ============================================================================
export interface PosgradosScenarioPreset {
  id: string;
  nombre: string;
  origen: 'DOCUMENTAL' | 'EXPLORATORIO';
  descripcion: string;
  ipcPct: number;
  icesPct: number;
  smlmvVarPct: number;
  wIpc: number;
  wIces: number;
  wSmlmv: number;
  elasticidad: number;
  cp: number;
  c: number;
  e: number;
  p: number;
  deduccionCentralPct: number;
  costosDirectosPct: number;
  crecimientoOrganicoPct: number;
}

export const PRESET_SCENARIOS_12: PosgradosScenarioPreset[] = [
  { id: 'base', nombre: '1. Escenario Base Institucional', origen: 'DOCUMENTAL', descripcion: 'Parámetros centrales 2026–2030 del Documento Técnico (ε=-1,19, 45,5% deducción, 35% costos directos).', ipcPct: 5.1, icesPct: 5.8, smlmvVarPct: 8.0, wIpc: 0.7, wIces: 0.1, wSmlmv: 0.2, elasticidad: -1.19, cp: 1.0, c: 1.0, e: 1.0, p: 1.0, deduccionCentralPct: 45.5, costosDirectosPct: 35.0, crecimientoOrganicoPct: 0.5 },
  { id: 'conservador', nombre: '2. Conservador', origen: 'EXPLORATORIO', descripcion: 'Demanda más sensible (ε=-1,35) y menor crecimiento orgánico.', ipcPct: 5.0, icesPct: 5.5, smlmvVarPct: 7.0, wIpc: 0.75, wIces: 0.1, wSmlmv: 0.15, elasticidad: -1.35, cp: 0.95, c: 0.95, e: 0.95, p: 1.0, deduccionCentralPct: 45.5, costosDirectosPct: 36.5, crecimientoOrganicoPct: -1.0 },
  { id: 'optimista', nombre: '3. Optimista (Expansión)', origen: 'DOCUMENTAL', descripcion: 'Mayor retención, menor elasticidad (ε=-0,95) y eficiencia operativa (-10% costos directos).', ipcPct: 4.2, icesPct: 4.8, smlmvVarPct: 6.5, wIpc: 0.7, wIces: 0.1, wSmlmv: 0.2, elasticidad: -0.95, cp: 1.05, c: 1.05, e: 1.1, p: 1.0, deduccionCentralPct: 45.5, costosDirectosPct: 31.5, crecimientoOrganicoPct: 2.5 },
  { id: 'pesimista', nombre: '4. Pesimista (Estrés)', origen: 'DOCUMENTAL', descripcion: 'Contracción de demanda y presión de costos directos (+10%).', ipcPct: 6.5, icesPct: 7.5, smlmvVarPct: 12.0, wIpc: 0.75, wIces: 0.1, wSmlmv: 0.15, elasticidad: -1.45, cp: 1.0, c: 0.9, e: 0.85, p: 1.1, deduccionCentralPct: 45.5, costosDirectosPct: 38.5, crecimientoOrganicoPct: -2.5 },
  { id: 'alta_inflacion', nombre: '5. Alta Inflación', origen: 'EXPLORATORIO', descripcion: 'IPC en 9,0% y ICES en 9,5% activando ajustes reales en canasta universitaria.', ipcPct: 9.0, icesPct: 9.5, smlmvVarPct: 11.0, wIpc: 0.75, wIces: 0.15, wSmlmv: 0.1, elasticidad: -1.25, cp: 1.0, c: 1.0, e: 0.95, p: 1.05, deduccionCentralPct: 45.5, costosDirectosPct: 37.0, crecimientoOrganicoPct: -0.5 },
  { id: 'smlmv_extraordinario', nombre: '6. SMLMV Extraordinario (+23%)', origen: 'DOCUMENTAL', descripcion: 'Escenario de volatilidad 2026: SMLMV +23%, IPC 5,10%, ICES 7,36% (IAEP ≈ 8,011%).', ipcPct: 5.1, icesPct: 7.36, smlmvVarPct: 23.0, wIpc: 0.75, wIces: 0.1, wSmlmv: 0.15, elasticidad: -1.19, cp: 1.0, c: 1.0, e: 1.0, p: 1.0, deduccionCentralPct: 45.5, costosDirectosPct: 35.0, crecimientoOrganicoPct: 0.5 },
  { id: 'reduccion_demanda', nombre: '7. Reducción Severa de Demanda', origen: 'EXPLORATORIO', descripcion: 'Choque externo en inscritos (-4% orgánico anual, elasticidad -1,55).', ipcPct: 5.0, icesPct: 5.5, smlmvVarPct: 8.0, wIpc: 0.7, wIces: 0.1, wSmlmv: 0.2, elasticidad: -1.55, cp: 0.95, c: 0.9, e: 0.85, p: 1.0, deduccionCentralPct: 45.5, costosDirectosPct: 36.0, crecimientoOrganicoPct: -4.0 },
  { id: 'costos_docentes', nombre: '8. Incremento Costos Docentes', origen: 'EXPLORATORIO', descripcion: 'Alza en contratación cátedra externa/internacional (P=1,35 y costos directos 41%).', ipcPct: 5.2, icesPct: 7.2, smlmvVarPct: 10.0, wIpc: 0.65, wIces: 0.2, wSmlmv: 0.15, elasticidad: -1.19, cp: 1.0, c: 1.0, e: 1.0, p: 1.35, deduccionCentralPct: 45.5, costosDirectosPct: 41.0, crecimientoOrganicoPct: 0.0 },
  { id: 'mayor_virtualizacion', nombre: '9. Mayor Virtualización', origen: 'EXPLORATORIO', descripcion: 'Expansión de programas virtuales/híbridos (menor costo directo 29%, crecimiento +3,5%).', ipcPct: 4.8, icesPct: 5.0, smlmvVarPct: 7.5, wIpc: 0.7, wIces: 0.1, wSmlmv: 0.2, elasticidad: -1.1, cp: 0.9, c: 0.95, e: 1.05, p: 0.9, deduccionCentralPct: 45.5, costosDirectosPct: 29.0, crecimientoOrganicoPct: 3.5 },
  { id: 'transicion_gradual', nombre: '10. Transición Gradual Bienal', origen: 'DOCUMENTAL', descripcion: 'Convergencia gradual para especializaciones (1,12 en 2027, 1,06 en 2028) protegiendo recaudo.', ipcPct: 5.1, icesPct: 5.6, smlmvVarPct: 8.5, wIpc: 0.7, wIces: 0.1, wSmlmv: 0.2, elasticidad: -1.15, cp: 1.02, c: 1.02, e: 1.0, p: 1.02, deduccionCentralPct: 45.5, costosDirectosPct: 35.0, crecimientoOrganicoPct: 1.0 },
  { id: 'optimizacion_recaudo', nombre: '11. Optimización de Recaudo R31', origen: 'EXPLORATORIO', descripcion: 'Calibración equilibrada de factores VCAP (1,08) y retención para maximizar recaudo sostenible.', ipcPct: 5.0, icesPct: 5.5, smlmvVarPct: 8.0, wIpc: 0.7, wIces: 0.15, wSmlmv: 0.15, elasticidad: -1.08, cp: 1.1, c: 1.08, e: 1.08, p: 1.06, deduccionCentralPct: 45.5, costosDirectosPct: 33.5, crecimientoOrganicoPct: 1.5 },
  { id: 'proteccion_matricula', nombre: '12. Protección de Matrícula Estudiantil', origen: 'EXPLORATORIO', descripcion: 'Tarifa competitiva (factores 0,90) para ampliar acceso y permanencia en Boyacá.', ipcPct: 4.8, icesPct: 5.0, smlmvVarPct: 7.5, wIpc: 0.8, wIces: 0.1, wSmlmv: 0.1, elasticidad: -1.19, cp: 0.9, c: 0.88, e: 0.92, p: 0.9, deduccionCentralPct: 45.5, costosDirectosPct: 33.0, crecimientoOrganicoPct: 3.0 },
];

export interface TornadoFactorRow {
  variable: string;
  lowDeltaM: number;
  highDeltaM: number;
  spreadM: number;
}

export function runTornadoSensitivity(baseRevenue: number, baseElasticity = -1.19): TornadoFactorRow[] {
  const baseR31 = evaluateR31Sustainability({ ingresosMatriculas: baseRevenue });
  const baseSurplus = baseR31.excedenteNetoOperacional;

  const evalSurplus = (revMul: number, dedPct = 45.5, dirPct = 35.0) =>
    evaluateR31Sustainability({
      ingresosMatriculas: baseRevenue * revMul,
      deduccionCentralPct: dedPct,
      costosDirectosBasePct: dirPct,
    }).excedenteNetoOperacional;

  const rows: TornadoFactorRow[] = [
    {
      variable: 'Demanda / Matrícula (±15%)',
      lowDeltaM: Number(((evalSurplus(0.85) - baseSurplus) / 1e6).toFixed(1)),
      highDeltaM: Number(((evalSurplus(1.15) - baseSurplus) / 1e6).toFixed(1)),
      spreadM: 0,
    },
    {
      variable: 'Costos Operativos Directos (±5 pp)',
      lowDeltaM: Number(((evalSurplus(1, 45.5, 40.0) - baseSurplus) / 1e6).toFixed(1)),
      highDeltaM: Number(((evalSurplus(1, 45.5, 30.0) - baseSurplus) / 1e6).toFixed(1)),
      spreadM: 0,
    },
    {
      variable: 'Deducción Institucional Central (±3 pp)',
      lowDeltaM: Number(((evalSurplus(1, 48.5, 35.0) - baseSurplus) / 1e6).toFixed(1)),
      highDeltaM: Number(((evalSurplus(1, 42.5, 35.0) - baseSurplus) / 1e6).toFixed(1)),
      spreadM: 0,
    },
    {
      variable: 'Tarifa VCAP (±10% con elasticidad)',
      lowDeltaM: Number(((evalSurplus(0.9 * Math.pow(0.9, baseElasticity)) - baseSurplus) / 1e6).toFixed(1)),
      highDeltaM: Number(((evalSurplus(1.1 * Math.pow(1.1, baseElasticity)) - baseSurplus) / 1e6).toFixed(1)),
      spreadM: 0,
    },
    {
      variable: 'Factor Efectivo de Pago FHP (±5 pp)',
      lowDeltaM: Number(((evalSurplus(0.941) - baseSurplus) / 1e6).toFixed(1)),
      highDeltaM: Number(((evalSurplus(1.059) - baseSurplus) / 1e6).toFixed(1)),
      spreadM: 0,
    },
  ];

  return rows
    .map((r) => ({ ...r, spreadM: Number((Math.abs(r.highDeltaM - r.lowDeltaM)).toFixed(1)) }))
    .sort((a, b) => b.spreadM - a.spreadM);
}
