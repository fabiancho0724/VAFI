/**
 * VAFI POSGRADOS 360° — MOTOR FINANCIERO DETERMINÍSTICO Y AUDITABLE (UPTC)
 *
 * Implementa con exactitud matemática todas las ecuaciones, restricciones, excepciones
 * académicas, reglas de sostenibilidad R31, punto de equilibrio por créditos y evaluación
 * de Valor Actual Neto (VAN) del "Documento Técnico Acuerdo Financiero de Posgrados UPTC".
 *
 * Versión del modelo: POSGRADOS-360-v1.0 (Referencia metodológica 2026)
 * Precisión: operaciones en coma flotante IEEE-754 sin redondeo intermedio; redondeo
 * explícito únicamente en presentación o liquidación final auditable.
 */

export const POSGRADOS_MODEL_VERSION = 'POSGRADOS-360-v1.0-2026';

export type AcademicLevel = 'especializacion' | 'maestria' | 'doctorado';
export type AcademicModality = 'presencial' | 'hibrida' | 'virtual';

export const LEVEL_LABELS: Record<AcademicLevel, string> = {
  especializacion: 'Especialización',
  maestria: 'Maestría',
  doctorado: 'Doctorado',
};

export const MODALITY_LABELS: Record<AcademicModality, string> = {
  presencial: 'Presencial',
  hibrida: 'Híbrida',
  virtual: 'Virtual',
};

/** Coeficientes de modalidad educativa (Ecuación 2 del Documento Técnico) */
export const DEFAULT_MODALITY_COEFFICIENTS: Record<AcademicModality, number> = {
  presencial: 1.0,
  hibrida: 0.85,
  virtual: 0.7,
};

/**
 * Matriz de referencia metodológica VBCI 2026 (Figura 10 del Documento Técnico).
 * ADVERTENCIA: Valores de referencia metodológica 2026; no constituyen tarifas
 * oficialmente aprobadas para vigencias posteriores sin acto administrativo del CSU/Rectoría.
 */
export const DEFAULT_VBCI_MATRIX_2026: Record<AcademicLevel, Record<AcademicModality, number>> = {
  especializacion: { presencial: 450_000, hibrida: 382_500, virtual: 315_000 },
  maestria: { presencial: 630_000, hibrida: 535_500, virtual: 441_000 },
  doctorado: { presencial: 900_000, hibrida: 765_000, virtual: 630_000 },
};

/** PVI implícito 2026 (PVI = VBCI_presencial / 0.90) */
export const DEFAULT_PVI_2026: Record<AcademicLevel, number> = {
  especializacion: 500_000,
  maestria: 700_000,
  doctorado: 1_000_000,
};

/** Referentes de mercado 2026 documentados (Sección 2.3 Documento Técnico — COP/crédito) */
export const MARKET_BENCHMARKS_2026: Record<
  AcademicLevel,
  { uptcActual: number; minRegional: number; maxRegional: number; promedioRegional: number; minVirtualNacional: number; competidores: { nombre: string; valor: number; ambito: string }[] }
> = {
  especializacion: {
    uptcActual: 623_250,
    minRegional: 487_030,
    maxRegional: 623_250,
    promedioRegional: 553_222,
    minVirtualNacional: 437_000,
    competidores: [
      { nombre: 'UPTC (Actual SMLMV)', valor: 623_250, ambito: 'Boyacá' },
      { nombre: 'Uniminuto', valor: 595_290, ambito: 'Boyacá' },
      { nombre: 'U. Santo Tomás', valor: 557_920, ambito: 'Boyacá' },
      { nombre: 'U. de Boyacá', valor: 502_680, ambito: 'Boyacá' },
      { nombre: 'F.U. Juan de Castellanos', valor: 487_030, ambito: 'Boyacá' },
      { nombre: 'UNAD (Virtual)', valor: 598_000, ambito: 'Nacional Virtual' },
      { nombre: 'Politécnico Grancolombiano', valor: 437_000, ambito: 'Nacional Virtual' },
    ],
  },
  maestria: {
    uptcActual: 743_060,
    minRegional: 524_460,
    maxRegional: 826_180,
    promedioRegional: 659_558,
    minVirtualNacional: 527_700,
    competidores: [
      { nombre: 'Uniminuto', valor: 826_180, ambito: 'Boyacá' },
      { nombre: 'UPTC (Actual SMLMV)', valor: 743_060, ambito: 'Boyacá' },
      { nombre: 'U. Antonio Nariño', valor: 729_020, ambito: 'Boyacá' },
      { nombre: 'U. Santo Tomás', valor: 606_830, ambito: 'Boyacá' },
      { nombre: 'U. de Boyacá', valor: 529_000, ambito: 'Boyacá' },
      { nombre: 'F.U. Juan de Castellanos', valor: 524_460, ambito: 'Boyacá' },
    ],
  },
  doctorado: {
    uptcActual: 1_197_340,
    minRegional: 807_380,
    maxRegional: 1_197_340,
    promedioRegional: 954_350,
    minVirtualNacional: 807_380,
    competidores: [
      { nombre: 'UPTC (Actual SMLMV)', valor: 1_197_340, ambito: 'Boyacá' },
      { nombre: 'F.U. Juan de Castellanos', valor: 858_330, ambito: 'Boyacá' },
      { nombre: 'U. Santo Tomás', valor: 807_380, ambito: 'Boyacá' },
    ],
  },
};

// ============================================================================
// 5.1 MOTOR VBCI (VALOR BASE DEL CRÉDITO INSTITUCIONAL)
// ============================================================================
export interface PviProgramInput {
  nombre: string;
  nivel: AcademicLevel;
  costoTotal: number;
  creditos: number;
  estudiantes?: number;
}

export interface VbciCalculationResult {
  nivel: AcademicLevel;
  modalidad: AcademicModality;
  pviBase: number;
  factorDescuentoBase: number; // 0.90
  coeficienteModalidad: number; // 1.00 | 0.85 | 0.70
  factorTransicionEspecializacion: number; // 1.00 (o 1.12 en 2027 / 1.06 en 2028)
  vbciPresencial: number;
  vbciAplicable: number;
  criterioAgrupacion: string;
  esReferencia2026: boolean;
}

export function recalculatePVI(
  programs: PviProgramInput[],
  nivel: AcademicLevel,
  weighting: 'simple' | 'ponderado_creditos' | 'ponderado_estudiantes' = 'ponderado_creditos'
): { pvi: number; vbciPresencial: number; count: number; criterio: string } {
  const filtered = programs.filter((p) => p.nivel === nivel && p.creditos > 0 && p.costoTotal > 0);
  if (filtered.length === 0) {
    const fallbackPvi = DEFAULT_PVI_2026[nivel];
    return {
      pvi: fallbackPvi,
      vbciPresencial: fallbackPvi * 0.9,
      count: 0,
      criterio: 'Referencia metodológica 2026 (Figura 10 Documento Técnico)',
    };
  }

  let pvi = 0;
  let criterio = '';
  if (weighting === 'simple') {
    pvi = filtered.reduce((s, p) => s + p.costoTotal / p.creditos, 0) / filtered.length;
    criterio = `Promedio simple de ${filtered.length} programas (${LEVEL_LABELS[nivel]})`;
  } else if (weighting === 'ponderado_estudiantes') {
    const totW = filtered.reduce((s, p) => s + Math.max(1, p.estudiantes || 1), 0);
    pvi = filtered.reduce((s, p) => s + (p.costoTotal / p.creditos) * Math.max(1, p.estudiantes || 1), 0) / totW;
    criterio = `Promedio ponderado por estudiantes de ${filtered.length} programas`;
  } else {
    const totCost = filtered.reduce((s, p) => s + p.costoTotal, 0);
    const totCred = filtered.reduce((s, p) => s + p.creditos, 0);
    pvi = totCost / totCred;
    criterio = `Razón agregada (Σ Costo Total / Σ Créditos) de ${filtered.length} programas`;
  }

  return {
    pvi: Math.round(pvi),
    vbciPresencial: Math.round(pvi * 0.9),
    count: filtered.length,
    criterio,
  };
}

export function calculateVBCI(params: {
  nivel: AcademicLevel;
  modalidad: AcademicModality;
  pviCustom?: number;
  vbciMatrix?: Record<AcademicLevel, Record<AcademicModality, number>>;
  modalityCoeffs?: Record<AcademicModality, number>;
  applySpecializationTransitionYear?: 2027 | 2028 | null;
}): VbciCalculationResult {
  const coeffs = params.modalityCoeffs || DEFAULT_MODALITY_COEFFICIENTS;
  const kMod = coeffs[params.modalidad];
  const transitionFactor =
    params.nivel === 'especializacion' && params.applySpecializationTransitionYear === 2027
      ? 1.12
      : params.nivel === 'especializacion' && params.applySpecializationTransitionYear === 2028
        ? 1.06
        : 1.0;

  let pviBase: number;
  let vbciPresencial: number;
  let vbciAplicable: number;
  let esReferencia2026 = true;
  let criterio = 'Matriz de referencia metodológica 2026 (Figura 10)';

  if (params.pviCustom && params.pviCustom > 0) {
    pviBase = params.pviCustom;
    vbciPresencial = pviBase * 0.9;
    vbciAplicable = vbciPresencial * kMod * transitionFactor;
    esReferencia2026 = false;
    criterio = 'Recálculo directo desde PVI institucional personalizado (VBCI = 0,90 × PVI × k_modalidad)';
  } else {
    const matrix = params.vbciMatrix || DEFAULT_VBCI_MATRIX_2026;
    vbciPresencial = matrix[params.nivel].presencial;
    pviBase = vbciPresencial / 0.9;
    vbciAplicable = matrix[params.nivel][params.modalidad] * transitionFactor;
  }

  return {
    nivel: params.nivel,
    modalidad: params.modalidad,
    pviBase: Math.round(pviBase),
    factorDescuentoBase: 0.9,
    coeficienteModalidad: kMod,
    factorTransicionEspecializacion: transitionFactor,
    vbciPresencial: Math.round(vbciPresencial),
    vbciAplicable: Math.round(vbciAplicable),
    criterioAgrupacion: criterio,
    esReferencia2026,
  };
}

// ============================================================================
// 5.2 & 5.3 MOTOR VCAP (VALOR DEL CRÉDITO ACADÉMICO POR PROGRAMA)
// ============================================================================
export const VCAP_WEIGHTS = {
  CP: 0.2,
  C: 0.2,
  E: 0.3,
  P: 0.3,
} as const;

export const VCAP_BOUNDS = {
  MIN: 0.8,
  MAX: 2.5,
} as const;

/** Ecuación 5: Mapeo lineal desde baremo cualitativo [1..5] hacia [0.80..2.50] */
export function mapRubricScoreToFactor(score1to5: number): number {
  const clamped = Math.min(5, Math.max(1, score1to5));
  return Number((0.8 + 0.425 * (clamped - 1)).toFixed(4));
}

export interface VcapInput {
  vbci: number;
  cp: number; // [0.80, 2.50]
  c: number;  // [0.80, 2.50]
  e: number;  // [0.80, 2.50]
  p: number;  // [0.80, 2.50]
  costoUnitarioReferenciaPorCredito?: number;
}

export interface VcapResult {
  vbci: number;
  factors: { cp: number; c: number; e: number; p: number };
  weightedIndexRaw: number;
  weightedIndexClamped: number;
  wasClamped: boolean;
  limiteInferior: number;
  limiteSuperior: number;
  vcapExact: number;
  vcapRounded: number;
  deltaVsVbci: number;
  deltaVsVbciPct: number;
  waterfallBreakdown: { name: string; value: number; contribution: number }[];
  costCoverageAlert: string | null;
}

export function calculateVCAP(input: VcapInput): VcapResult {
  const clampFactor = (x: number) => Math.min(VCAP_BOUNDS.MAX, Math.max(VCAP_BOUNDS.MIN, Number.isFinite(x) ? x : 1.0));
  const cp = clampFactor(input.cp);
  const c = clampFactor(input.c);
  const e = clampFactor(input.e);
  const p = clampFactor(input.p);

  const weightedIndexRaw =
    VCAP_WEIGHTS.CP * cp +
    VCAP_WEIGHTS.C * c +
    VCAP_WEIGHTS.E * e +
    VCAP_WEIGHTS.P * p;

  const weightedIndexClamped = Math.min(VCAP_BOUNDS.MAX, Math.max(VCAP_BOUNDS.MIN, weightedIndexRaw));
  const wasClamped = Math.abs(weightedIndexClamped - weightedIndexRaw) > 1e-9;

  const limiteInferior = input.vbci * VCAP_BOUNDS.MIN;
  const limiteSuperior = input.vbci * VCAP_BOUNDS.MAX;
  const vcapExact = input.vbci * weightedIndexClamped;
  const vcapRounded = Math.round(vcapExact);
  const deltaVsVbci = vcapExact - input.vbci;
  const deltaVsVbciPct = input.vbci > 0 ? Number(((deltaVsVbci / input.vbci) * 100).toFixed(2)) : 0;

  // Contribución marginal desde factor neutro 1.00
  const contribCP = input.vbci * VCAP_WEIGHTS.CP * (cp - 1);
  const contribC = input.vbci * VCAP_WEIGHTS.C * (c - 1);
  const contribE = input.vbci * VCAP_WEIGHTS.E * (e - 1);
  const contribP = input.vbci * VCAP_WEIGHTS.P * (p - 1);

  const waterfallBreakdown = [
    { name: 'VBCI Base', value: Math.round(input.vbci), contribution: Math.round(input.vbci) },
    { name: 'Ajuste CP (20%)', value: Math.round(contribCP), contribution: Math.round(contribCP) },
    { name: 'Ajuste C (20%)', value: Math.round(contribC), contribution: Math.round(contribC) },
    { name: 'Ajuste E (30%)', value: Math.round(contribE), contribution: Math.round(contribE) },
    { name: 'Ajuste P (30%)', value: Math.round(contribP), contribution: Math.round(contribP) },
    { name: 'VCAP Final', value: vcapRounded, contribution: vcapRounded },
  ];

  let costCoverageAlert: string | null = null;
  if (
    input.costoUnitarioReferenciaPorCredito &&
    input.costoUnitarioReferenciaPorCredito > 0 &&
    vcapExact < input.costoUnitarioReferenciaPorCredito
  ) {
    costCoverageAlert =
      `Alerta de inviabilidad operativa: el VCAP calculado ($${vcapRounded.toLocaleString('es-CO')}) es inferior al costo directo de referencia por crédito ($${Math.round(input.costoUnitarioReferenciaPorCredito).toLocaleString('es-CO')}). No se ajusta automáticamente la tarifa; revise estructura de costos o soporte colegiado.`;
  }

  return {
    vbci: input.vbci,
    factors: { cp, c, e, p },
    weightedIndexRaw: Number(weightedIndexRaw.toFixed(4)),
    weightedIndexClamped: Number(weightedIndexClamped.toFixed(4)),
    wasClamped,
    limiteInferior: Math.round(limiteInferior),
    limiteSuperior: Math.round(limiteSuperior),
    vcapExact,
    vcapRounded,
    deltaVsVbci: Math.round(deltaVsVbci),
    deltaVsVbciPct,
    waterfallBreakdown,
    costCoverageAlert,
  };
}

// ============================================================================
// 6. SIMULADOR INDIVIDUAL DE MATRÍCULA + MOTOR DE 9 EXCEPCIONES ACADÉMICAS
// ============================================================================
export type AcademicExceptionType =
  | 'ordinaria'
  | 'reprobados_pendientes'
  | 'creditos_restantes_menores_7'
  | 'maestria_radicacion_evaluacion_tg'
  | 'tg_creditos_plan_unico'
  | 'tg_periodo_adicional'
  | 'sustentacion_o_requisitos'
  | 'doctorado_tesis_progresiva'
  | 'doctorado_tesis_pasantia_50pct'
  | 'doctorado_solo_sustentacion';

export const ACADEMIC_EXCEPTION_META: Record<
  AcademicExceptionType,
  { label: string; ruleSummary: string; levelsAllowed: AcademicLevel[] }
> = {
  ordinaria: {
    label: 'Matrícula ordinaria regular (mínimo 7 créditos)',
    ruleSummary: 'Regla general: mínimo 7 créditos académicos e inscripción integral de actividades curriculares.',
    levelsAllowed: ['especializacion', 'maestria', 'doctorado'],
  },
  reprobados_pendientes: {
    label: 'Excepción 1: Créditos reprobados pendientes (<7)',
    ruleSummary: 'Cobra exclusivamente los créditos reprobados pendientes cuando procede la excepción académica.',
    levelsAllowed: ['especializacion', 'maestria', 'doctorado'],
  },
  creditos_restantes_menores_7: {
    label: 'Excepción 2: Créditos restantes inferiores a 7',
    ruleSummary: 'Cobra exclusivamente los créditos faltantes para finalizar el plan de estudios.',
    levelsAllowed: ['especializacion', 'maestria', 'doctorado'],
  },
  maestria_radicacion_evaluacion_tg: {
    label: 'Excepción 3: Maestría — Radicación y evaluación de trabajo de grado',
    ruleSummary: 'Liquidación fija equivalente a 4 créditos del VCAP del programa.',
    levelsAllowed: ['maestria'],
  },
  tg_creditos_plan_unico: {
    label: 'Excepción 4: Trabajo de grado con créditos específicos (cobro único)',
    ruleSummary: 'Cobra la totalidad de los créditos de trabajo de grado del plan por una única vez (evita doble cobro).',
    levelsAllowed: ['especializacion', 'maestria', 'doctorado'],
  },
  tg_periodo_adicional: {
    label: 'Excepción 5: Período adicional / prórroga de trabajo de grado',
    ruleSummary: 'Tarifa equivalente a 4 créditos por período adicional autorizado.',
    levelsAllowed: ['especializacion', 'maestria'],
  },
  sustentacion_o_requisitos: {
    label: 'Excepción 6: Solo sustentación o requisitos complementarios',
    ruleSummary: 'Tarifa equivalente a 2 créditos académicos del programa.',
    levelsAllowed: ['especializacion', 'maestria'],
  },
  doctorado_tesis_progresiva: {
    label: 'Excepción 7: Doctorado — Distribución progresiva de créditos de tesis',
    ruleSummary: 'Distribuye progresivamente los créditos de tesis preservando exactamente el total curricular.',
    levelsAllowed: ['doctorado'],
  },
  doctorado_tesis_pasantia_50pct: {
    label: 'Excepción 8: Doctorado — Tesis, pasantía o estancia (50% VCAP)',
    ruleSummary: 'Acompañamiento exclusivo de director/codirector o pasantía acreditada: tarifa del 50% del VCAP.',
    levelsAllowed: ['doctorado'],
  },
  doctorado_solo_sustentacion: {
    label: 'Excepción 9: Doctorando con créditos culminados — Solo sustentación',
    ruleSummary: 'Tarifa equivalente a 2 créditos académicos por período.',
    levelsAllowed: ['doctorado'],
  },
};

export interface TuitionSimulationInput {
  facultad: string;
  programa: string;
  codigoSnies: string;
  sede: string;
  nivel: AcademicLevel;
  modalidad: AcademicModality;
  periodo: string;
  cohorte: string;
  vcap: number;
  creditosPlanTotal: number;
  creditosInscritos: number;
  creditosPendientes: number;
  creditosTrabajoGradoPlan?: number;
  tgYaCobradoAnteriormente?: boolean;
  situacionAcademica: AcademicExceptionType;
  descuentoElectoral10Pct?: boolean;
  descuentoAdicionalPct?: number; // ej. convenios, egresados
  becaValorCOP?: number;
  otrosBeneficiosCOP?: number;
  otrosConceptosAutorizadosCOP?: number; // ej. seguro estudiantil, carné
  factorRecaudoEstimado?: number; // ej. 0.92 para distinguir liquidado vs recaudo estimado
  simularFraccionamiento6040?: boolean;
}

export interface TuitionSimulationResult {
  creditosCobrables: number;
  tarifaAplicablePorCredito: number;
  reglaAplicada: string;
  matriculaBruta: number;
  totalDescuentos: number;
  totalBecasYBeneficios: number;
  otrosConceptos: number;
  valorNetoLiquidado: number;
  recaudoEstimado: number;
  fraccionamiento6040: { cuota1_60: number; cuota2_40: number; nota: string } | null;
  advertencias: string[];
  bloqueadoPorRegla: boolean;
}

export function simulateTuition(input: TuitionSimulationInput): TuitionSimulationResult {
  const advertencias: string[] = [];
  let creditosCobrables = Math.max(0, input.creditosInscritos);
  let tarifaAplicable = input.vcap;
  let reglaAplicada = ACADEMIC_EXCEPTION_META[input.situacionAcademica].label;
  let bloqueadoPorRegla = false;

  // Validar indivisibilidad de actividades curriculares (no fracciones de crédito)
  if (!Number.isInteger(input.creditosInscritos)) {
    advertencias.push('Los créditos curriculares son indivisibles: se ajustó al entero superior para validar la regla académica.');
    creditosCobrables = Math.ceil(input.creditosInscritos);
  }

  // Validar compatibilidad nivel vs excepción
  if (!ACADEMIC_EXCEPTION_META[input.situacionAcademica].levelsAllowed.includes(input.nivel)) {
    advertencias.push(
      `La situación "${ACADEMIC_EXCEPTION_META[input.situacionAcademica].label}" no aplica para nivel ${LEVEL_LABELS[input.nivel]}; verifique la clasificación académica.`
    );
  }

  // Validar contra plan de estudios
  if (input.creditosPlanTotal > 0 && creditosCobrables > input.creditosPlanTotal) {
    advertencias.push(`Los créditos inscritos (${creditosCobrables}) exceden el total del plan de estudios (${input.creditosPlanTotal}).`);
  }

  switch (input.situacionAcademica) {
    case 'ordinaria':
      if (creditosCobrables < 7) {
        advertencias.push('Regla general: matrícula ordinaria mínima de 7 créditos. Se liquidan 7 créditos mínimos salvo que se seleccione una excepción académica justificada.');
        creditosCobrables = 7;
      }
      break;
    case 'reprobados_pendientes':
      creditosCobrables = Math.max(1, Math.min(creditosCobrables || input.creditosPendientes, input.creditosPendientes || creditosCobrables));
      break;
    case 'creditos_restantes_menores_7':
      if (input.creditosPendientes >= 7) {
        advertencias.push('El estudiante aún tiene 7 o más créditos pendientes; verifique si corresponde a matrícula ordinaria.');
      }
      creditosCobrables = Math.max(1, Math.min(6, input.creditosPendientes || creditosCobrables));
      break;
    case 'maestria_radicacion_evaluacion_tg':
      creditosCobrables = 4;
      break;
    case 'tg_creditos_plan_unico':
      if (input.tgYaCobradoAnteriormente) {
        bloqueadoPorRegla = true;
        creditosCobrables = 0;
        advertencias.push('Prevención de doble cobro: los créditos específicos de trabajo de grado ya fueron liquidados previamente. Si requiere prórroga, seleccione Excepción 5 (4 créditos) o Excepción 6 (2 créditos).');
      } else {
        creditosCobrables = Math.max(1, input.creditosTrabajoGradoPlan || creditosCobrables || 4);
      }
      break;
    case 'tg_periodo_adicional':
      creditosCobrables = 4;
      break;
    case 'sustentacion_o_requisitos':
      creditosCobrables = 2;
      break;
    case 'doctorado_tesis_progresiva':
      if (input.creditosPendientes > 0 && creditosCobrables > input.creditosPendientes) {
        advertencias.push(`Distribución progresiva acotada al saldo pendiente curricular de tesis (${input.creditosPendientes} créditos).`);
        creditosCobrables = input.creditosPendientes;
      }
      break;
    case 'doctorado_tesis_pasantia_50pct':
      tarifaAplicable = input.vcap * 0.5;
      reglaAplicada = 'Excepción 8: Tarifa doctoral al 50% del VCAP (tesis con acompañamiento exclusivo / pasantía / estancia)';
      if (creditosCobrables <= 0) creditosCobrables = Math.max(1, input.creditosPendientes || 4);
      break;
    case 'doctorado_solo_sustentacion':
      creditosCobrables = 2;
      break;
  }

  const matriculaBruta = creditosCobrables * tarifaAplicable;
  const pctDescuentoTotal = Math.min(
    100,
    (input.descuentoElectoral10Pct ? 10 : 0) + Math.max(0, input.descuentoAdicionalPct || 0)
  );
  const totalDescuentos = matriculaBruta * (pctDescuentoTotal / 100);
  const totalBecasYBeneficios = Math.max(0, input.becaValorCOP || 0) + Math.max(0, input.otrosBeneficiosCOP || 0);
  const otrosConceptos = Math.max(0, input.otrosConceptosAutorizadosCOP || 0);

  const valorNetoLiquidado = Math.max(0, matriculaBruta - totalDescuentos - totalBecasYBeneficios) + otrosConceptos;
  const fRecaudo = Math.min(1, Math.max(0, input.factorRecaudoEstimado ?? 0.94));
  const recaudoEstimado = valorNetoLiquidado * fRecaudo;

  const fraccionamiento6040 = input.simularFraccionamiento6040
    ? {
        cuota1_60: Math.round(valorNetoLiquidado * 0.6),
        cuota2_40: Math.round(valorNetoLiquidado * 0.4),
        nota: 'Simulación metodológica basada en antecedente Acuerdo 002 de 2025 (60% / 40%), condicionada a reglamentación institucional vigente.',
      }
    : null;

  return {
    creditosCobrables,
    tarifaAplicablePorCredito: Math.round(tarifaAplicable),
    reglaAplicada,
    matriculaBruta: Math.round(matriculaBruta),
    totalDescuentos: Math.round(totalDescuentos),
    totalBecasYBeneficios: Math.round(totalBecasYBeneficios),
    otrosConceptos: Math.round(otrosConceptos),
    valorNetoLiquidado: Math.round(valorNetoLiquidado),
    recaudoEstimado: Math.round(recaudoEstimado),
    fraccionamiento6040,
    advertencias,
    bloqueadoPorRegla,
  };
}

// ============================================================================
// 7. SIMULADOR DEL ÍNDICE DE AJUSTE ECONÓMICO DE POSGRADOS — IAEP
// ============================================================================
export interface IaepInput {
  ipcPct: number;        // Variación anual IPC (%)
  icesPct: number;       // Variación anual ICES (%)
  smlmvVarPct: number;   // Variación porcentual SMLMV (%), NO valor en COP
  wIpc: number;          // Peso no negativo
  wIces: number;         // Peso no negativo
  wSmlmv: number;        // Peso no negativo
  autoNormalizeWeights?: boolean;
}

export interface IaepResult {
  weightsNormalized: { wIpc: number; wIces: number; wSmlmv: number };
  sumWeightsRaw: number;
  iaepCalculadoPct: number;
  iaepAplicablePct: number;
  pisoIpcActivado: boolean;
  alertaPisoIpc: string | null;
  contribuciones: { ipc: number; ices: number; smlmv: number };
}

export const IAEP_REFERENCE_SCENARIOS = {
  estabilidad_2022: {
    id: 'estabilidad_2022',
    nombre: 'Escenario de Estabilidad (Referencia 2022)',
    nota: 'Ejercicio metodológico del Documento Técnico — no constituye parámetro oficial permanente.',
    ipcPct: 5.62,
    icesPct: 2.8,
    smlmvVarPct: 10.07,
    wIpc: 0.7,
    wIces: 0.1,
    wSmlmv: 0.2,
    esperadoPct: 6.228,
  },
  volatilidad_2026: {
    id: 'volatilidad_2026',
    nombre: 'Escenario de Alta Volatilidad (Simulación 2026)',
    nota: 'Ejercicio metodológico del Documento Técnico — no constituye parámetro oficial permanente.',
    ipcPct: 5.1,
    icesPct: 7.36,
    smlmvVarPct: 23.0,
    wIpc: 0.75,
    wIces: 0.1,
    wSmlmv: 0.15,
    esperadoPct: 8.011,
  },
} as const;

export function calculateIAEP(input: IaepInput): IaepResult {
  const w1 = Math.max(0, Number.isFinite(input.wIpc) ? input.wIpc : 0);
  const w2 = Math.max(0, Number.isFinite(input.wIces) ? input.wIces : 0);
  const w3 = Math.max(0, Number.isFinite(input.wSmlmv) ? input.wSmlmv : 0);
  const sumRaw = w1 + w2 + w3;

  let wIpc = w1;
  let wIces = w2;
  let wSmlmv = w3;

  if (sumRaw <= 0) {
    wIpc = 0.7;
    wIces = 0.1;
    wSmlmv = 0.2;
  } else if (input.autoNormalizeWeights !== false && Math.abs(sumRaw - 1) > 1e-9) {
    wIpc = w1 / sumRaw;
    wIces = w2 / sumRaw;
    wSmlmv = w3 / sumRaw;
  }

  const cIpc = wIpc * input.ipcPct;
  const cIces = wIces * input.icesPct;
  const cSmlmv = wSmlmv * input.smlmvVarPct;

  const iaepCalculadoPct = cIpc + cIces + cSmlmv;
  const pisoIpcActivado = iaepCalculadoPct < input.ipcPct - 1e-9;
  const iaepAplicablePct = Math.max(iaepCalculadoPct, input.ipcPct);

  return {
    weightsNormalized: {
      wIpc: Number(wIpc.toFixed(6)),
      wIces: Number(wIces.toFixed(6)),
      wSmlmv: Number(wSmlmv.toFixed(6)),
    },
    sumWeightsRaw: Number(sumRaw.toFixed(6)),
    iaepCalculadoPct: Number(iaepCalculadoPct.toFixed(4)),
    iaepAplicablePct: Number(iaepAplicablePct.toFixed(4)),
    pisoIpcActivado,
    alertaPisoIpc: pisoIpcActivado
      ? `Salvaguarda financiera activada: el IAEP calculado (${iaepCalculadoPct.toFixed(3)}%) es inferior al IPC (${input.ipcPct.toFixed(2)}%). Se aplica el piso mínimo obligatorio igual al IPC.`
      : null,
    contribuciones: {
      ipc: Number(cIpc.toFixed(4)),
      ices: Number(cIces.toFixed(4)),
      smlmv: Number(cSmlmv.toFixed(4)),
    },
  };
}

export function projectVbciByIaep(
  vbciInicial: number,
  annualIaepRatesPct: number[],
  startYear = 2026
): { year: number; iaepPct: number; vbci: number }[] {
  const out = [{ year: startYear, iaepPct: 0, vbci: Math.round(vbciInicial) }];
  let current = vbciInicial;
  for (let i = 0; i < annualIaepRatesPct.length; i++) {
    const rate = annualIaepRatesPct[i];
    current = current * (1 + rate / 100);
    out.push({ year: startYear + i + 1, iaepPct: rate, vbci: Math.round(current) });
  }
  return out;
}

// ============================================================================
// 14. SOSTENIBILIDAD FINANCIERA DEL RECURSO R31 Y COSTEO ABC
// ============================================================================
export interface R31SustainabilityInput {
  ingresosMatriculas: number;
  derechosInscripcion?: number;
  otrosIngresos?: number;
  deduccionCentralPct?: number; // Default 45.5% (40% admin + 5% inv + 0.5% institucional)
  costosDirectosBasePct?: number; // Default 35% sobre ingreso base
  componenteFijoPct?: number; // Default 60% de costos directos
  componenteVariablePct?: number; // Default 40% de costos directos
  variacionVolumenPct?: number; // Sensibilidad de volumen respecto a base (0 = base)
  inflacionCostosPct?: number; // Choque de inflación sobre costos directos
  /** Base sobre la cual se aplica la deducción central */
  baseDeduccion?: 'solo_matriculas' | 'ingresos_totales';
}

export interface R31AbcActivityLine {
  actividad: string;
  tipo: 'FIJO' | 'VARIABLE';
  participacionDirectosPct: number;
  valorCOP: number;
}

export interface R31SustainabilityResult {
  ingresosTotales: number;
  deduccionCentralCOP: number;
  desgloseReferenciaR31: {
    programasEInscripciones545: number;
    administracion40: number;
    investigacion5: number;
    componenteEspecifico05: number;
    notaSinDobleConteo: string;
  };
  recursosDisponiblesOperacion: number;
  costosFijosDirectos: number;
  costosVariablesDirectos: number;
  costosDirectosTotales: number;
  egresosTotales: number;
  egresosSobreIngresosPct: number;
  excedenteNetoOperacional: number;
  margenOperacionalPct: number;
  rcco: number;
  actividadesABC: R31AbcActivityLine[];
}

const ABC_ACTIVITY_TEMPLATE: { actividad: string; tipo: 'FIJO' | 'VARIABLE'; sharePct: number }[] = [
  { actividad: 'Docencia directa y cátedra externa/interna', tipo: 'VARIABLE', sharePct: 30 },
  { actividad: 'Acompañamiento de trabajos de grado y tesis', tipo: 'VARIABLE', sharePct: 10 },
  { actividad: 'Dirección y coordinación académica de programas', tipo: 'FIJO', sharePct: 16 },
  { actividad: 'Personal administrativo y apoyo operativo', tipo: 'FIJO', sharePct: 14 },
  { actividad: 'Infraestructura física, aulas y laboratorios', tipo: 'FIJO', sharePct: 10 },
  { actividad: 'Licencias, software especializado y plataformas', tipo: 'FIJO', sharePct: 8 },
  { actividad: 'Autoevaluación, registro calificado y acreditación', tipo: 'FIJO', sharePct: 7 },
  { actividad: 'Investigación formativa y actividades de apoyo', tipo: 'FIJO', sharePct: 5 },
];

export function evaluateR31Sustainability(input: R31SustainabilityInput): R31SustainabilityResult {
  const ingMat = Math.max(0, input.ingresosMatriculas);
  const ingInsc = Math.max(0, input.derechosInscripcion || 0);
  const ingOtros = Math.max(0, input.otrosIngresos || 0);
  const volFactor = Math.max(0, 1 + (input.variacionVolumenPct || 0) / 100);
  const costInflFactor = Math.max(0, 1 + (input.inflacionCostosPct || 0) / 100);

  const ingresosBase = ingMat + ingInsc + ingOtros;
  const ingresosTotales = ingMat * volFactor + ingInsc * volFactor + ingOtros;

  const dedPct = (input.deduccionCentralPct ?? 45.5) / 100;
  const dirPct = (input.costosDirectosBasePct ?? 35.0) / 100;
  const fixShare = (input.componenteFijoPct ?? 60.0) / 100;
  const varShare = (input.componenteVariablePct ?? 40.0) / 100;

  const baseDed = input.baseDeduccion === 'solo_matriculas' ? ingMat * volFactor : ingresosTotales;
  const deduccionCentralCOP = baseDed * dedPct;

  // Costos fijos independientes de cambios inmediatos de demanda; variables escalan con volumen
  const costosDirectosBaseTotal = ingresosBase * dirPct;
  const costosFijosDirectos = costosDirectosBaseTotal * fixShare * costInflFactor;
  const costosVariablesDirectos = costosDirectosBaseTotal * varShare * volFactor * costInflFactor;
  const costosDirectosTotales = costosFijosDirectos + costosVariablesDirectos;

  const egresosTotales = deduccionCentralCOP + costosDirectosTotales;
  const recursosDisponiblesOperacion = ingresosTotales - deduccionCentralCOP;
  const excedenteNetoOperacional = ingresosTotales - egresosTotales;
  const egresosSobreIngresosPct = ingresosTotales > 0 ? Number(((egresosTotales / ingresosTotales) * 100).toFixed(2)) : 0;
  const margenOperacionalPct = ingresosTotales > 0 ? Number(((excedenteNetoOperacional / ingresosTotales) * 100).toFixed(2)) : 0;
  const rcco = egresosTotales > 0 ? Number((ingresosTotales / egresosTotales).toFixed(3)) : 0;

  const actividadesABC: R31AbcActivityLine[] = ABC_ACTIVITY_TEMPLATE.map((item) => {
    // Reparte dentro de su bloque fijo (60%) o variable (40%) respetando pesos relativos
    const valorCOP =
      item.tipo === 'VARIABLE'
        ? costosVariablesDirectos * (item.sharePct / 40)
        : costosFijosDirectos * (item.sharePct / 60);
    return {
      actividad: item.actividad,
      tipo: item.tipo,
      participacionDirectosPct: item.sharePct,
      valorCOP: Math.round(valorCOP),
    };
  });

  return {
    ingresosTotales: Math.round(ingresosTotales),
    deduccionCentralCOP: Math.round(deduccionCentralCOP),
    desgloseReferenciaR31: {
      programasEInscripciones545: Math.round(ingresosTotales * 0.545),
      administracion40: Math.round(ingresosTotales * 0.4),
      investigacion5: Math.round(ingresosTotales * 0.05),
      componenteEspecifico05: Math.round(ingresosTotales * 0.005),
      notaSinDobleConteo:
        'La deducción agregada de 45,5% ya incluye el 40% de administración, 5% de investigación y 0,5% institucional específico (40% + 5% + 0,5% = 45,5%). Nunca se suman como deducciones separadas.',
    },
    recursosDisponiblesOperacion: Math.round(recursosDisponiblesOperacion),
    costosFijosDirectos: Math.round(costosFijosDirectos),
    costosVariablesDirectos: Math.round(costosVariablesDirectos),
    costosDirectosTotales: Math.round(costosDirectosTotales),
    egresosTotales: Math.round(egresosTotales),
    egresosSobreIngresosPct,
    excedenteNetoOperacional: Math.round(excedenteNetoOperacional),
    margenOperacionalPct,
    rcco,
    actividadesABC,
  };
}

// ============================================================================
// 15. PUNTO DE EQUILIBRIO POR CRÉDITOS ACADÉMICOS
// ============================================================================
export interface CreditBreakEvenInput {
  vcap: number;
  factorEfectivoPago: number; // ej. 0.85 o 0.707
  deduccionCentralPct: number; // ej. 45.5%
  costoVariableUnitarioPorCredito: number;
  costosFijosPeriodo: number;
  creditosProyectadosPeriodo: number;
  creditosPromedioPorEstudiante: number;
  umbralVerdeMargenSeguridadPct?: number; // default 15%
  umbralAmarilloMargenSeguridadPct?: number; // default 0%
}

export interface CreditBreakEvenResult {
  viableMatematicamente: boolean;
  ingresoNetoDisponiblePorCredito: number;
  margenContribucionPorCredito: number;
  creditosEquilibrio: number | null;
  estudiantesEquivalentesRequeridos: number | null;
  ingresoMinimoEquilibrio: number | null;
  precioMinimoSosteniblePorCredito: number | null;
  margenSeguridadPct: number | null;
  excedenteODeficitPeriodo: number;
  coberturaCostosRatio: number;
  costoPromedioPorCredito: number;
  costoPromedioPorEstudiante: number;
  semaforo: 'verde' | 'amarillo' | 'rojo' | 'gris';
  diagnostico: string;
}

export function calculateCreditBreakEven(input: CreditBreakEvenInput): CreditBreakEvenResult {
  if (input.vcap <= 0 || input.costosFijosPeriodo < 0 || input.creditosPromedioPorEstudiante <= 0) {
    return {
      viableMatematicamente: false,
      ingresoNetoDisponiblePorCredito: 0,
      margenContribucionPorCredito: 0,
      creditosEquilibrio: null,
      estudiantesEquivalentesRequeridos: null,
      ingresoMinimoEquilibrio: null,
      precioMinimoSosteniblePorCredito: null,
      margenSeguridadPct: null,
      excedenteODeficitPeriodo: 0,
      coberturaCostosRatio: 0,
      costoPromedioPorCredito: 0,
      costoPromedioPorEstudiante: 0,
      semaforo: 'gris',
      diagnostico: 'Datos insuficientes para calcular punto de equilibrio por créditos.',
    };
  }

  const fhp = Math.min(1, Math.max(0.01, input.factorEfectivoPago));
  const dedRate = Math.min(0.95, Math.max(0, input.deduccionCentralPct / 100));
  const ingresoEfectivoPorCredito = input.vcap * fhp;
  const deduccionPorCredito = ingresoEfectivoPorCredito * dedRate;
  const ingresoNetoDisponiblePorCredito = ingresoEfectivoPorCredito - deduccionPorCredito;
  const margenContribucionPorCredito = ingresoNetoDisponiblePorCredito - input.costoVariableUnitarioPorCredito;

  const creditosActivos = Math.max(0, input.creditosProyectadosPeriodo);
  const ingresoNetoTotal = creditosActivos * ingresoNetoDisponiblePorCredito;
  const costosTotales = input.costosFijosPeriodo + creditosActivos * input.costoVariableUnitarioPorCredito;
  const excedenteODeficitPeriodo = ingresoNetoTotal - costosTotales;
  const coberturaCostosRatio = costosTotales > 0 ? Number((ingresoNetoTotal / costosTotales).toFixed(3)) : 0;
  const costoPromedioPorCredito = creditosActivos > 0 ? costosTotales / creditosActivos : 0;
  const costoPromedioPorEstudiante = costoPromedioPorCredito * input.creditosPromedioPorEstudiante;

  if (margenContribucionPorCredito <= 0) {
    return {
      viableMatematicamente: false,
      ingresoNetoDisponiblePorCredito: Math.round(ingresoNetoDisponiblePorCredito),
      margenContribucionPorCredito: Math.round(margenContribucionPorCredito),
      creditosEquilibrio: null,
      estudiantesEquivalentesRequeridos: null,
      ingresoMinimoEquilibrio: null,
      precioMinimoSosteniblePorCredito:
        fhp * (1 - dedRate) > 0 ? Math.ceil(input.costoVariableUnitarioPorCredito / (fhp * (1 - dedRate))) : null,
      margenSeguridadPct: null,
      excedenteODeficitPeriodo: Math.round(excedenteODeficitPeriodo),
      coberturaCostosRatio,
      costoPromedioPorCredito: Math.round(costoPromedioPorCredito),
      costoPromedioPorEstudiante: Math.round(costoPromedioPorEstudiante),
      semaforo: 'rojo',
      diagnostico:
        'Sin punto de equilibrio finito: el margen de contribución por crédito es nulo o negativo. Cada crédito adicional incrementa la pérdida operativa.',
    };
  }

  const creditosEquilibrio = input.costosFijosPeriodo / margenContribucionPorCredito;
  const estudiantesEquivalentesRequeridos = creditosEquilibrio / input.creditosPromedioPorEstudiante;
  const ingresoMinimoEquilibrio = creditosEquilibrio * ingresoEfectivoPorCredito;
  const precioMinimoSosteniblePorCredito =
    creditosActivos > 0 && fhp * (1 - dedRate) > 0
      ? (input.costosFijosPeriodo / creditosActivos + input.costoVariableUnitarioPorCredito) / (fhp * (1 - dedRate))
      : null;

  const margenSeguridadPct =
    creditosActivos > 0 ? Number((((creditosActivos - creditosEquilibrio) / creditosActivos) * 100).toFixed(2)) : -100;

  const verdeMin = input.umbralVerdeMargenSeguridadPct ?? 15;
  const amarilloMin = input.umbralAmarilloMargenSeguridadPct ?? 0;

  let semaforo: 'verde' | 'amarillo' | 'rojo' | 'gris' = 'rojo';
  let diagnostico = '';
  if (creditosActivos === 0) {
    semaforo = 'gris';
    diagnostico = 'Defina créditos proyectados del período para evaluar margen de seguridad.';
  } else if (margenSeguridadPct >= verdeMin) {
    semaforo = 'verde';
    diagnostico = `Cobertura suficiente: margen de seguridad de +${margenSeguridadPct.toFixed(1)}% (${Math.round(creditosActivos - creditosEquilibrio)} créditos por encima del equilibrio).`;
  } else if (margenSeguridadPct >= amarilloMin) {
    semaforo = 'amarillo';
    diagnostico = `Margen de seguridad reducido (+${margenSeguridadPct.toFixed(1)}%): vulnerable ante deserciones menores; evaluar electivas compartidas.`;
  } else {
    semaforo = 'rojo';
    diagnostico = `Insuficiencia financiera: faltan ${Math.ceil(creditosEquilibrio - creditosActivos)} créditos para alcanzar equilibrio operativo.`;
  }

  return {
    viableMatematicamente: true,
    ingresoNetoDisponiblePorCredito: Math.round(ingresoNetoDisponiblePorCredito),
    margenContribucionPorCredito: Math.round(margenContribucionPorCredito),
    creditosEquilibrio: Math.ceil(creditosEquilibrio),
    estudiantesEquivalentesRequeridos: Number(estudiantesEquivalentesRequeridos.toFixed(1)),
    ingresoMinimoEquilibrio: Math.round(ingresoMinimoEquilibrio),
    precioMinimoSosteniblePorCredito: precioMinimoSosteniblePorCredito ? Math.ceil(precioMinimoSosteniblePorCredito) : null,
    margenSeguridadPct,
    excedenteODeficitPeriodo: Math.round(excedenteODeficitPeriodo),
    coberturaCostosRatio,
    costoPromedioPorCredito: Math.round(costoPromedioPorCredito),
    costoPromedioPorEstudiante: Math.round(costoPromedioPorEstudiante),
    semaforo,
    diagnostico,
  };
}

// ============================================================================
// 17. EVALUACIÓN FINANCIERA Y VALOR ACTUAL NETO (VAN) — ESTÁTICO VS ABC DINÁMICO
// ============================================================================
export interface AnnualCashFlowRow {
  year: number;
  t: number;
  ingresos: number;
  egresos: number;
  flujoNeto: number;
  factorDescuento: number;
  flujoDescontado: number;
}

export interface FinancialNpvResult {
  tasaDescuentoPct: number;
  inversionInicial: number;
  rows: AnnualCashFlowRow[];
  ingresosAcumulados: number;
  egresosAcumulados: number;
  flujoNetoAcumulado: number;
  vpIngresos: number;
  vpEgresos: number;
  van: number;
  rcco: number;
  tir: { applicable: boolean; valuePct: number | null; reason: string };
}

/** Flujos documentales base exactos (Tabla 2 Documento Técnico) y aproximados redondeados (Caso 5) */
export const DOCUMENTARY_VAN_BENCHMARKS = {
  baseAnnualFlowsExact: [
    { year: 2027, ingresos: 43_388_775_986, egresos: 34_929_524_604 },
    { year: 2028, ingresos: 44_213_584_778, egresos: 35_591_935_748 },
    { year: 2029, ingresos: 45_457_668_641, egresos: 36_593_423_256 },
    { year: 2030, ingresos: 47_153_468_853, egresos: 37_958_541_767 },
  ],
  roundedAnnualFneCase5: [8_459_300_000, 8_621_600_000, 8_864_200_000, 9_194_900_000],
  reportedVanBaseDocumento: 29_019_583_582,
  reportedVanBaseReconciliado: 29_019_584_258,
  staticStressBenchmarks: {
    pesimista: { ingresos: 153_174_672_748, egresos: 159_571_967_903, flujoNeto: -6_397_295_156, van: -5_283_052_396 },
    base: { ingresos: 180_205_497_350, egresos: 145_065_425_367, flujoNeto: 35_140_071_983, van: 29_019_583_582 },
    optimista: { ingresos: 207_236_321_952, egresos: 130_558_882_830, flujoNeto: 76_677_439_122, van: 63_322_219_559 },
  },
  abcDynamicBenchmarks: {
    pesimista: { ingresos: 153_181_473_519, egresos: 134_916_835_470, flujoNeto: 18_264_638_049, van: 15_082_247_935, rcco: 1.135 },
    base: { ingresos: 180_213_498_258, egresos: 145_073_425_375, flujoNeto: 35_140_072_883, van: 29_019_584_258, rcco: 1.242 },
    optimista: { ingresos: 207_245_522_997, egresos: 155_230_015_280, flujoNeto: 52_015_507_717, van: 42_956_920_581, rcco: 1.335 },
  },
};

function computeRealIrrIfApplicable(inversionInicial: number, annualNetFlows: number[]): { applicable: boolean; valuePct: number | null; reason: string } {
  const fullSeries = [-Math.abs(inversionInicial), ...annualNetFlows];
  const hasNeg = fullSeries.some((v) => v < -1e-6);
  const hasPos = fullSeries.some((v) => v > 1e-6);

  if (inversionInicial === 0 && !hasNeg) {
    return {
      applicable: false,
      valuePct: null,
      reason: 'No aplicable: inversión inicial incremental igual a $0 y flujos netos estrictamente positivos (sin cambio de signo económico).',
    };
  }
  if (!hasNeg || !hasPos) {
    return {
      applicable: false,
      valuePct: null,
      reason: 'No aplicable: la serie de flujos no presenta cambio de signo requerido para una TIR económicamente interpretable.',
    };
  }

  // Búsqueda por bisección segura en [-0.95, 5.0]
  const npvAt = (r: number) => fullSeries.reduce((s, f, idx) => s + f / Math.pow(1 + r, idx), 0);
  let lo = -0.9;
  let hi = 5.0;
  let fLo = npvAt(lo);
  let fHi = npvAt(hi);
  if (fLo * fHi > 0) {
    return {
      applicable: false,
      valuePct: null,
      reason: 'No aplicable: no existe raíz real única en el dominio financiero estándar [-90%, +500%].',
    };
  }
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npvAt(mid);
    if (Math.abs(fMid) < 1e-4) {
      return { applicable: true, valuePct: Number((mid * 100).toFixed(2)), reason: 'TIR calculada por bisección exacta.' };
    }
    if (fLo * fMid < 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return {
    applicable: true,
    valuePct: Number((((lo + hi) / 2) * 100).toFixed(2)),
    reason: 'TIR calculada por bisección exacta.',
  };
}

export function calculateFinancialNPV(params: {
  annualFlows: { year: number; ingresos: number; egresos: number }[];
  tasaDescuentoPct: number;
  inversionInicial?: number;
}): FinancialNpvResult {
  const r = params.tasaDescuentoPct / 100;
  const inv0 = Math.max(0, params.inversionInicial || 0);

  let ingresosAcumulados = 0;
  let egresosAcumulados = 0;
  let flujoNetoAcumulado = 0;
  let vpIngresos = 0;
  let vpEgresos = 0;
  let sumVpNeto = 0;

  const rows: AnnualCashFlowRow[] = params.annualFlows.map((item, idx) => {
    const t = idx + 1;
    const fne = item.ingresos - item.egresos;
    const factor = 1 / Math.pow(1 + r, t);
    const fDesc = fne * factor;

    ingresosAcumulados += item.ingresos;
    egresosAcumulados += item.egresos;
    flujoNetoAcumulado += fne;
    vpIngresos += item.ingresos * factor;
    vpEgresos += item.egresos * factor;
    sumVpNeto += fDesc;

    return {
      year: item.year,
      t,
      ingresos: Math.round(item.ingresos),
      egresos: Math.round(item.egresos),
      flujoNeto: Math.round(fne),
      factorDescuento: Number(factor.toFixed(8)),
      flujoDescontado: Math.round(fDesc),
    };
  });

  const van = -inv0 + sumVpNeto;
  const rcco = egresosAcumulados > 0 ? Number((ingresosAcumulados / egresosAcumulados).toFixed(3)) : 0;
  const tir = computeRealIrrIfApplicable(inv0, params.annualFlows.map((x) => x.ingresos - x.egresos));

  return {
    tasaDescuentoPct: params.tasaDescuentoPct,
    inversionInicial: Math.round(inv0),
    rows,
    ingresosAcumulados: Math.round(ingresosAcumulados),
    egresosAcumulados: Math.round(egresosAcumulados),
    flujoNetoAcumulado: Math.round(flujoNetoAcumulado),
    vpIngresos: Math.round(vpIngresos),
    vpEgresos: Math.round(vpEgresos),
    van: Math.round(van),
    rcco,
    tir,
  };
}

/** Construye los 3 escenarios de evaluación financiera bajo estrés ESTÁTICO o COSTEO DINÁMICO ABC */
export function buildNpvStressComparison(params: {
  baseFlows: { year: number; ingresos: number; egresos: number }[];
  tasaDescuentoPct: number;
  inversionInicial?: number;
  stressRevenuePct?: number; // default 15%
  stressCostPct?: number; // default 10%
  mode: 'static' | 'abc_dynamic';
  deduccionCentralPct?: number; // 45.5%
  directCostsPct?: number; // 35.0%
  fixedSharePct?: number; // 60%
}) {
  const revShock = (params.stressRevenuePct ?? 15) / 100;
  const costShock = (params.stressCostPct ?? 10) / 100;
  const dedRate = (params.deduccionCentralPct ?? 45.5) / 100;
  const dirRate = (params.directCostsPct ?? 35.0) / 100;
  const fixShare = (params.fixedSharePct ?? 60) / 100;
  const varShare = 1 - fixShare;

  const transform = (direction: 'pesimista' | 'base' | 'optimista') => {
    if (direction === 'base') return params.baseFlows;
    const sign = direction === 'optimista' ? 1 : -1;
    const volMul = 1 + sign * revShock;
    const costMul = 1 - sign * costShock; // Pesimista: +10% costos; Optimista: -10% costos

    return params.baseFlows.map((row) => {
      const ing = row.ingresos * volMul;
      if (params.mode === 'static') {
        // Estrés estático: egresos totales ajustados directamente por ±10%
        return { year: row.year, ingresos: ing, egresos: row.egresos * costMul };
      }
      // Estrés dinámico ABC: deducción central (45.5%) escala con ingresos; costos variables (14%) escalan con volumen; fijos (21%) responden a eficiencia/inflación
      const ded = ing * dedRate;
      const fixedDirect = row.ingresos * dirRate * fixShare * costMul;
      const varDirect = row.ingresos * dirRate * varShare * volMul;
      return { year: row.year, ingresos: ing, egresos: ded + fixedDirect + varDirect };
    });
  };

  return {
    mode: params.mode,
    pesimista: calculateFinancialNPV({ annualFlows: transform('pesimista'), tasaDescuentoPct: params.tasaDescuentoPct, inversionInicial: params.inversionInicial }),
    base: calculateFinancialNPV({ annualFlows: transform('base'), tasaDescuentoPct: params.tasaDescuentoPct, inversionInicial: params.inversionInicial }),
    optimista: calculateFinancialNPV({ annualFlows: transform('optimista'), tasaDescuentoPct: params.tasaDescuentoPct, inversionInicial: params.inversionInicial }),
  };
}
