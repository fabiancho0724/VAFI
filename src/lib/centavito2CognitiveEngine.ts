/**
 * CENTAVITO AI 4.0 — ARQUITECTURA COGNITIVA DE INTELIGENCIA FINANCIERA INSTITUCIONAL (UPTC — VAFI)
 *
 * Arquitectura de 5 capas independientes con contratos tipados:
 *  1. Capa de Percepción (PerceptionLayerInput): texto, voz, archivo, módulo activo, filtros, corte, rol.
 *  2. Capa de Razonamiento (ReasoningLayerPlan): intención, descomposición, selección de herramientas, detalle.
 *  3. Capa de Conocimiento (KnowledgeLayerContext): fuente única de verdad VAFI, RAG normativo versionado v4.0
 *     (10 documentos UPTC), memoria multinivel (5 niveles, aislada por usuario, sin secretos ni PII).
 *  4. Capa de Ejecución (ExecutionLayerTrace): 38 herramientas determinísticas tipadas (18 base + 20 avanzadas
 *     financieras, estadísticas, econométricas y de simulación Monte Carlo / sensibilidad R31).
 *  5. Capa de Comunicación (CentavitoProtocol9Response): protocolo de 9 partes, etiquetado epistémico,
 *     resumen optimizado para voz colombiana, estado semántico del avatar 3D, widgets, acciones seguras y borradores.
 */
import { fmtCOP, fmtCOPM } from './cashFlowIntelligenceEngine';
import {
  exportCierreFiscalExcelWithFormulas,
  exportCierreFiscalWord19Secciones,
  parseUploadedResumenHoyCSV,
} from './cierreFiscal2026Engine';
import {
  DEFAULT_DP_COMPLEMENT_PARAMS,
  exportOficioComplementoWord,
  OFICIO_2DIC_BASE,
} from './derechoPeticionComplementEngine';
import {
  backtestTimeSeriesModels,
  computeCagr,
  computeDescriptiveStats,
  computeIncomeConcentrationHHI,
  computePearsonAndOls,
  detectZScoreAnomalies,
  runDeterministicMonteCarlo,
  simulateR31PosgradosSensitivity,
} from './centavitoStatsEngine';
import {
  getVafiFinancialTruth,
  ProactiveFinancialAlert,
  VafiFinancialTruthSnapshot,
} from './vafiFinancialTruthEngine';
import {
  buildNpvStressComparison,
  calculateCreditBreakEven,
  calculateIAEP,
  calculateVBCI,
  calculateVCAP,
  DOCUMENTARY_VAN_BENCHMARKS,
  IAEP_REFERENCE_SCENARIOS,
  simulateTuition,
} from './posgrados360/financialEngine';
import {
  DEFAULT_MONTE_CARLO_CONFIG,
  DOCUMENTARY_SMLMV_VS_CREDITS_107,
  estimateDemand,
  optimizeTuitionPolicy,
  projectMultiYearPosgrados,
  runPosgradosMonteCarlo,
} from './posgrados360/analyticsEngine';

// ============================================================================
// CONTRATOS TIPADOS DE LAS 5 CAPAS COGNITIVAS
// ============================================================================
export type EpistemicTag =
  | 'DATO_VERIFICADO'
  | 'CALCULO_DETERMINISTICO'
  | 'PROYECCION_ESTADISTICA'
  | 'ESCENARIO_HIPOTETICO'
  | 'INTERPRETACION_TECNICA'
  | 'NO_DISPONIBLE';

export type CentavitoPersonalityTone = 'ejecutivo' | 'tecnico' | 'cercano_institucional';
export type CentavitoDetailLevel = 'ejecutivo' | 'estandar' | 'exhaustivo';
export type CentavitoSemanticMood = 'idle' | 'positive' | 'alert' | 'error';

export type CentavitoToolName =
  // 18 herramientas base preservadas (compatibilidad total VAFI)
  | 'getIngresos'
  | 'getGastos'
  | 'getPresupuesto'
  | 'getTesoreria'
  | 'getFlujoCaja'
  | 'getRecursos'
  | 'getProyecciones'
  | 'compararVigencias'
  | 'analizarVariaciones'
  | 'calcularIndicadores'
  | 'proyectarCierreFiscal'
  | 'estimarCuentasPorPagar'
  | 'estimarReservas'
  | 'detectarRiesgosFinancieros'
  | 'simularEscenario'
  | 'generarInforme'
  | 'generarGrafico'
  | 'consultarNormatividad'
  // 20 herramientas financieras, estadísticas y econométricas Centavito 4.0 (Total: 38)
  | 'consultarUnidadEjecutora'
  | 'calcularPorcentajeRecaudo'
  | 'calcularEjecucionPresupuestal'
  | 'calcularVariacionAbsoluta'
  | 'calcularVariacionPorcentual'
  | 'calcularCrecimientoCompuesto'
  | 'analizarLiquidez'
  | 'analizarEquilibrioPresupuestal'
  | 'detectarDesviaciones'
  | 'detectarAnomalias'
  | 'identificarNecesidadReaforo'
  | 'conciliarPresupuestoTesoreria'
  | 'proyectarNomina'
  | 'analizarConcentracionIngresos'
  | 'simularSensibilidadR31'
  | 'analizarEscenarios'
  | 'generarTabla'
  | 'generarConceptoFinanciero'
  | 'calcularEstadisticaDescriptiva'
  | 'ejecutarMonteCarlo'
  // 12 herramientas especializadas VAFI Posgrados 360° (Total: 50)
  | 'calculateVBCI'
  | 'calculateVCAP'
  | 'simulateTuition'
  | 'calculateIAEP'
  | 'compareTuitionModels'
  | 'estimateDemand'
  | 'runMonteCarloPosgrados'
  | 'calculateBreakEvenPosgrados'
  | 'projectRevenuePosgrados'
  | 'calculateNPVPosgrados'
  | 'optimizeScenarioPosgrados'
  | 'generatePosgradosReport';

export interface CentavitoToolMeta {
  name: CentavitoToolName;
  category: 'consulta' | 'calculo' | 'estadistica' | 'simulacion' | 'normativa' | 'comunicacion';
  description: string;
  readOnly: true;
  deterministic: true;
}

export const CENTAVITO_TOOL_CATALOG: CentavitoToolMeta[] = [
  { name: 'getIngresos', category: 'consulta', description: 'Consulta aforo, recaudo acumulado y proyección de ingresos por recurso o consolidado.', readOnly: true, deterministic: true },
  { name: 'getGastos', category: 'consulta', description: 'Consulta apropiación, compromisos, pagos y nómina por recurso o consolidado.', readOnly: true, deterministic: true },
  { name: 'getPresupuesto', category: 'consulta', description: 'Resumen presupuestal 2026 vs Proyecto 2027 sin UNISALUD y conciliación SGR.', readOnly: true, deterministic: true },
  { name: 'getTesoreria', category: 'consulta', description: 'Saldos bancarios oficiales (Oct 29, Oct 31, Nov 30, Tabla 2) y Comprobante 3550.', readOnly: true, deterministic: true },
  { name: 'getFlujoCaja', category: 'consulta', description: 'Flujo de caja por escenario (conservador, base, favorable).', readOnly: true, deterministic: true },
  { name: 'getRecursos', category: 'consulta', description: 'Fichas individuales de los 22 recursos institucionales UPTC.', readOnly: true, deterministic: true },
  { name: 'getProyecciones', category: 'estadistica', description: 'Proyecciones de cierre 2026, potencial balance 2027 y backtesting por recurso.', readOnly: true, deterministic: true },
  { name: 'compararVigencias', category: 'calculo', description: 'Comparación estructural entre vigencia 2026 y Proyecto de Presupuesto 2027.', readOnly: true, deterministic: true },
  { name: 'analizarVariaciones', category: 'calculo', description: 'Conciliación de las 4 diferencias entre fuentes y evolución bancaria.', readOnly: true, deterministic: true },
  { name: 'calcularIndicadores', category: 'calculo', description: 'Indicadores clave de ejecución, cobertura de nómina y cobertura de rezago.', readOnly: true, deterministic: true },
  { name: 'proyectarCierreFiscal', category: 'simulacion', description: 'Escenario completo de cierre fiscal al 31 de diciembre de 2026.', readOnly: true, deterministic: true },
  { name: 'estimarCuentasPorPagar', category: 'calculo', description: 'Estimación provisional de Cuentas por Pagar (O − P) por grupo presupuestal.', readOnly: true, deterministic: true },
  { name: 'estimarReservas', category: 'calculo', description: 'Estimación provisional de Reservas Presupuestales potenciales (C − O).', readOnly: true, deterministic: true },
  { name: 'detectarRiesgosFinancieros', category: 'consulta', description: 'Alertas proactivas P0/P1, fuentes en déficit y 15 validaciones automáticas.', readOnly: true, deterministic: true },
  { name: 'simularEscenario', category: 'simulacion', description: 'Simulación what-if de choques en recaudo pendiente y nómina de diciembre.', readOnly: true, deterministic: true },
  { name: 'generarInforme', category: 'comunicacion', description: 'Metadatos de exportación PDF, Word 19 secciones, Oficio DP y Excel con fórmulas.', readOnly: true, deterministic: true },
  { name: 'generarGrafico', category: 'comunicacion', description: 'Series listas para renderizar gráficos interactivos en Recharts.', readOnly: true, deterministic: true },
  { name: 'consultarNormatividad', category: 'normativa', description: 'Búsqueda RAG en 10 normas verificadas del régimen universitario UPTC.', readOnly: true, deterministic: true },
  { name: 'consultarUnidadEjecutora', category: 'consulta', description: 'Desglose por unidad ejecutora (Unidad 01 Central, Facultades/Posgrados, excl. 03 UNISALUD).', readOnly: true, deterministic: true },
  { name: 'calcularPorcentajeRecaudo', category: 'calculo', description: 'Porcentaje exacto de recaudo efectivo frente a aforo vigente.', readOnly: true, deterministic: true },
  { name: 'calcularEjecucionPresupuestal', category: 'calculo', description: 'Ratios de compromiso/apropiación y pago/compromiso (C ≥ O ≥ P).', readOnly: true, deterministic: true },
  { name: 'calcularVariacionAbsoluta', category: 'calculo', description: 'Diferencia monetaria exacta entre dos magnitudes financieras.', readOnly: true, deterministic: true },
  { name: 'calcularVariacionPorcentual', category: 'calculo', description: 'Variación porcentual exacta con protección contra división por cero.', readOnly: true, deterministic: true },
  { name: 'calcularCrecimientoCompuesto', category: 'estadistica', description: 'Cálculo exacto de tasa de crecimiento compuesto (CAGR).', readOnly: true, deterministic: true },
  { name: 'analizarLiquidez', category: 'calculo', description: 'Evaluación de liquidez real separando caja bancaria, caja habilitada y destinación específica.', readOnly: true, deterministic: true },
  { name: 'analizarEquilibrioPresupuestal', category: 'calculo', description: 'Verificación de equilibrio ingresos vs gastos (conciliando $480 M SGR bienal).', readOnly: true, deterministic: true },
  { name: 'detectarDesviaciones', category: 'estadistica', description: 'Identifica recursos con mayores brechas de recaudo o ejecución frente al aforo.', readOnly: true, deterministic: true },
  { name: 'detectarAnomalias', category: 'estadistica', description: 'Detección estadística Z-score de meses o fuentes atípicas.', readOnly: true, deterministic: true },
  { name: 'identificarNecesidadReaforo', category: 'calculo', description: 'Listado de los 9 recursos con exceso de recaudo materializado (+$11.512,9 M).', readOnly: true, deterministic: true },
  { name: 'conciliarPresupuestoTesoreria', category: 'calculo', description: 'Puente auditable entre Caja Bancaria Tabla 2 ($139.541,3 M) y Caja Teórica ($136.734,9 M).', readOnly: true, deterministic: true },
  { name: 'proyectarNomina', category: 'calculo', description: 'Proyección de nómina diciembre ($76.000 M), descuento CSV 2.1.1 sin doble conteo y brecha $2.077,3 M.', readOnly: true, deterministic: true },
  { name: 'analizarConcentracionIngresos', category: 'estadistica', description: 'Índice Herfindahl-Hirschman (HHI) y dependencia de Top-3 / Top-5 fuentes.', readOnly: true, deterministic: true },
  { name: 'simularSensibilidadR31', category: 'simulacion', description: 'Simulador interactivo de Posgrados (R31) aplicando regla institucional 40% VAF / 60% Programas.', readOnly: true, deterministic: true },
  { name: 'analizarEscenarios', category: 'simulacion', description: 'Comparación matricial Conservador vs Base vs Favorable con brechas y cobertura.', readOnly: true, deterministic: true },
  { name: 'generarTabla', category: 'comunicacion', description: 'Construye tablas estructuradas trazables listas para exportación.', readOnly: true, deterministic: true },
  { name: 'generarConceptoFinanciero', category: 'comunicacion', description: 'Redacta borrador de concepto técnico financiero (marcado explícitamente como borrador).', readOnly: true, deterministic: true },
  { name: 'calcularEstadisticaDescriptiva', category: 'estadistica', description: 'Media, mediana, percentiles, CV, regresión OLS y backtesting walk-forward (SMA/SES/Holt).', readOnly: true, deterministic: true },
  { name: 'ejecutarMonteCarlo', category: 'simulacion', description: 'Simulación Monte Carlo determinística (N=1.000, semilla fija) con bandas P10/P50/P90.', readOnly: true, deterministic: true },
  { name: 'calculateVBCI', category: 'calculo', description: 'Calcula Valor Base del Crédito Institucional (VBCI = 0,90 × PVI × k_modalidad).', readOnly: true, deterministic: true },
  { name: 'calculateVCAP', category: 'calculo', description: 'Calcula Valor del Crédito por Programa (VCAP) ponderado por CP, C, E y P en [0,80; 2,50].', readOnly: true, deterministic: true },
  { name: 'simulateTuition', category: 'simulacion', description: 'Simula liquidación individual de matrícula con 9 excepciones académicas y fraccionamiento 60/40.', readOnly: true, deterministic: true },
  { name: 'calculateIAEP', category: 'calculo', description: 'Calcula Índice de Ajuste Económico de Posgrados (IAEP) con pesos normalizados y piso IPC.', readOnly: true, deterministic: true },
  { name: 'compareTuitionModels', category: 'calculo', description: 'Compara recaudo y matrícula entre esquema tradicional SMLMV y modelo por créditos.', readOnly: true, deterministic: true },
  { name: 'estimateDemand', category: 'estadistica', description: 'Estima impacto en demanda y recaudo bajo elasticidad precio-demanda (ε = -1,19 ref.).', readOnly: true, deterministic: true },
  { name: 'runMonteCarloPosgrados', category: 'simulacion', description: 'Ejecuta simulación estocástica Monte Carlo (20.000 iter.) sobre meta de $41.000 M.', readOnly: true, deterministic: true },
  { name: 'calculateBreakEvenPosgrados', category: 'calculo', description: 'Calcula créditos y estudiantes de equilibrio y semáforo de viabilidad por programa.', readOnly: true, deterministic: true },
  { name: 'projectRevenuePosgrados', category: 'simulacion', description: 'Proyección multivigencia 2027–2036 (nominal/real) SMLMV vs Créditos vs Transición.', readOnly: true, deterministic: true },
  { name: 'calculateNPVPosgrados', category: 'calculo', description: 'Calcula VAN 2027–2030 al 8% E.A. bajo estrés estático y costeo dinámico ABC.', readOnly: true, deterministic: true },
  { name: 'optimizeScenarioPosgrados', category: 'simulacion', description: 'Optimiza política tarifaria de posgrados y extrae frontera de Pareto.', readOnly: true, deterministic: true },
  { name: 'generatePosgradosReport', category: 'comunicacion', description: 'Prepara reporte institucional de 16 secciones para 7 audiencias UPTC.', readOnly: true, deterministic: true },
];

export interface CentavitoAppContext {
  currentScreen: string;
  vigencia: string;
  fechaCorte: string;
  recursoActivo?: string;
  unidadActiva?: string;
  filtrosActivos?: Record<string, string>;
  userId?: string;
  userRole: 'DIRECTIVO_VAFI' | 'ANALISTA' | 'CONSULTA';
}

export interface PerceptionLayerInput {
  rawQuestion: string;
  normalizedQuery: string;
  fromVoice: boolean;
  appContext: CentavitoAppContext;
  detectedResourceCode: string | null;
  detectedPercentage: number | null;
}

export interface ReasoningLayerPlan {
  intent:
    | 'derecho_peticion'
    | 'monte_carlo'
    | 'estadistica_series'
    | 'sensibilidad_r31'
    | 'simulacion_estres'
    | 'rezago_cxp_reservas'
    | 'normatividad_rag'
    | 'reaforo_csu'
    | 'nomina_211'
    | 'equilibrio_tesoreria'
    | 'riesgos_auditoria'
    | 'comparacion_2027'
    | 'concepto_borrador'
    | 'recurso_puntual'
    | 'cierre_consolidado';
  detailLevel: CentavitoDetailLevel;
  personalityTone: CentavitoPersonalityTone;
  plannedTools: CentavitoToolName[];
  requiresRag: boolean;
}

export interface ExecutionLayerTrace {
  tool: CentavitoToolName;
  status: 'OK' | 'SKIPPED';
  durationMs: number;
}

export interface CentavitoNavAction {
  id: string;
  label: string;
  type: 'NAVIGATE' | 'EXPORT_EXCEL' | 'EXPORT_WORD_19' | 'EXPORT_DP_WORD' | 'EXPORT_DRAFT_DOC';
  targetScreen?: string;
  draftPayload?: { title: string; content: string };
  readOnlySafe: true;
}

export interface CentavitoRichWidget {
  type: 'kpi_grid' | 'table' | 'chart' | 'alerts';
  title: string;
  kpis?: { label: string; value: string; sub?: string; tag: EpistemicTag }[];
  columns?: string[];
  rows?: (string | number)[][];
  chartType?: 'bar' | 'line' | 'pie';
  chartData?: { name: string; value: number; secondary?: number }[];
  alerts?: ProactiveFinancialAlert[];
}

export interface CentavitoProtocol9Response {
  id: string;
  timestamp: string;
  question: string;
  contextUsed: string;
  toolsExecuted: CentavitoToolName[];
  executionTrace?: ExecutionLayerTrace[];
  reasoningPlan?: ReasoningLayerPlan;
  suggestedAvatarState?: CentavitoSemanticMood;
  modelRoute: 'DETERMINISTICO_LOCAL' | 'HIBRIDO_GEMINI_FLASH' | 'CACHE_CONTEXTUAL' | 'SEGURIDAD_BLOQUEADO';
  latencyMs: number;
  cached: boolean;
  // Protocolo de 9 partes
  respuestaEjecutiva: string;
  datosUtilizados: { label: string; valor: string; tag: EpistemicTag }[];
  fechaCorte: string;
  fuenteInformacion: string;
  analisisTecnico: string;
  interpretacion: string;
  riesgosIdentificados: string[];
  recomendaciones: string[];
  supuestosYLimitaciones: string;
  // Resumen hablado (normalizado por centavitoSpeechNormalizer antes de TTS)
  speechSummary: string;
  // Componentes visuales dinámicos y acciones seguras
  widgets: CentavitoRichWidget[];
  navActions: CentavitoNavAction[];
  suggestedFollowUps: string[];
  blockedBySecurity?: boolean;
}

// ============================================================================
// BASE DE CONOCIMIENTO NORMATIVO RAG VERSIONADA v4.0 (10 DOCUMENTOS UPTC)
// ============================================================================
export const RAG_KB_VERSION = 'UPTC-RAG-v4.0-2026.12';

export interface NormativeRagDoc {
  id: string;
  version: string;
  norma: string;
  articulo: string;
  fecha: string;
  fuente: string;
  pagina?: string;
  estadoVerificacion: 'VERIFICADO' | 'PROYECTO_EN_TRAMITE';
  palabrasClave: string[];
  extractoVerificado: string;
  interpretacionTecnica: string;
}

export const UPTC_NORMATIVE_RAG_DOCS: NormativeRagDoc[] = [
  {
    id: 'RAG-01',
    version: RAG_KB_VERSION,
    norma: 'Constitución Política de Colombia & Ley 30 de 1992',
    articulo: 'Const. arts. 69, 209, 345 y 352; Ley 30/1992 arts. 28, 57, 64, 65 lit. f, 86 y 87',
    fecha: '1991 / 1992',
    fuente: 'Régimen constitucional y legal de autonomía universitaria (Sentencia C-220 de 1997)',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['autonomia', 'ley 30', 'consejo superior', 'articulo 86', 'articulo 87', 'cesu', 'aportes nacion', 'r10', 'r18'],
    extractoVerificado:
      'Las universidades estatales gozan de autonomía presupuestal y régimen especial. El Consejo Superior aprueba el presupuesto y el Rector lo ejecuta y rinde cuentas. Los aportes de la Nación (arts. 86-87) financian el funcionamiento base e incrementos por desempeño.',
    interpretacionTecnica:
      'La autonomía no exime el deber de suministrar información presupuestal y de tesorería cierta al CSU ni desconoce las destinaciones específicas legales.',
  },
  {
    id: 'RAG-02',
    version: RAG_KB_VERSION,
    norma: 'Estatuto Presupuestal de la UPTC — Acuerdo 119 de 1997 (y modificaciones)',
    articulo: 'Principios de anualidad, especialización, unidad de caja, apropiación, registro, obligación y pago',
    fecha: '1997 (vigente con modificaciones)',
    fuente: 'Normativa interna UPTC; Decreto 111 de 1996 (arts. 12-18, 71, 73, 89) como referente en lo compatible',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['estatuto', 'acuerdo 119', 'anualidad', 'especializacion', 'rezago', 'reservas', 'cuentas por pagar', 'apropiacion', 'equilibrio'],
    extractoVerificado:
      'Distingue apropiación, compromiso (CRP), obligación causada y pago efectivo. Al cierre de vigencia se constituyen Cuentas por Pagar (obligaciones causadas pendientes de pago, O − P) y Reservas Presupuestales (compromisos pendientes de ejecución/obligación, C − O).',
    interpretacionTecnica:
      'Una apropiación disponible no constituye efectivo en bancos; los recursos con destinación específica no pueden usarse para gastos incompatibles.',
  },
  {
    id: 'RAG-03',
    version: RAG_KB_VERSION,
    norma: 'Acuerdo 060 de 2017 — Régimen de Convenios y Extensión UPTC',
    articulo: 'Ejecución de convenios con y sin derechos (Recursos R33 y R34)',
    fecha: '2017',
    fuente: 'Consejo Superior Universitario UPTC',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['acuerdo 060', 'convenios', 'r33', 'r34', 'terceros', 'extension'],
    extractoVerificado:
      'Los recursos administrados en convenios interadministrativos o de terceros (R33 y R34) tienen destinación contractual exclusiva y su ejecución está condicionada al objeto convenido y al recaudo efectivo.',
    interpretacionTecnica:
      'Los saldos bancarios de convenios ($22.575,4 M en Tabla 2) deben excluirse de la caja libre para nómina central, y los déficits de R34 (-$1.999,3 M al corte) no se compensan con recursos de funcionamiento.',
  },
  {
    id: 'RAG-04',
    version: RAG_KB_VERSION,
    norma: 'Ley 2307 de 2023 — Política de Gratuidad en Educación Superior',
    articulo: 'Financiación de matrícula (Recurso R10.5)',
    fecha: '2023',
    fuente: 'Congreso de la República / Reglamentación MEN',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['gratuidad', 'ley 2307', 'r10.5', '10.5', 'men', 'doceavas'],
    extractoVerificado:
      'Establece la gratuidad en matrícula para estudiantes de pregrado en IES públicas, financiada con transferencias condicionadas de la Nación (R10.5). Para 2027, el MEN prevé canalización vía MinHacienda en doceavas mensuales.',
    interpretacionTecnica:
      'En cierre 2026, R10.5 presenta recaudo acumulado de $12.304,2 M frente a aforo de $20.708,4 M (Disponible Hoy -$155,1 M), requiriendo seguimiento directo al giro pendiente del MEN.',
  },
  {
    id: 'RAG-05',
    version: RAG_KB_VERSION,
    norma: 'Ley 2056 de 2020 — Sistema General de Regalías (SGR)',
    articulo: 'Presupuesto bienal independiente (Recurso R15)',
    fecha: '2020',
    fuente: 'Congreso de la República',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['regalias', 'sgr', 'r15', 'ley 2056', '480'],
    extractoVerificado:
      'El SGR opera bajo régimen presupuestal bienal y destinación exclusiva de inversión en proyectos aprobados, separado del presupuesto anual ordinario.',
    interpretacionTecnica:
      'Explica al 100% la diferencia exacta de $480.000.000 entre la apropiación total de gastos ($585.003,3 M) y el aforo de ingresos detallado ($584.523,3 M). No constituye déficit presupuestal.',
  },
  {
    id: 'RAG-06',
    version: RAG_KB_VERSION,
    norma: 'Regla Institucional de Posgrados (Recurso R31 — Cuota 40% VAF) y Acuerdo 015 de 2009 (Cátedra)',
    articulo: 'Fondos especiales de posgrados y escalafón de docentes de cátedra',
    fecha: '2009 / Vigente 2026',
    fuente: 'Acuerdos Consejo Superior UPTC',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['posgrados', 'r31', '40%', 'catedra', 'acuerdo 015', 'escalafon'],
    extractoVerificado:
      'El 40% de los ingresos de Posgrados (R31) se destina a la Unidad 01 (VAF) como soporte institucional, mientras el 60% financia la operación académica de programas de posgrado. El Acuerdo 015/2009 rige la remuneración y categorías de docentes de cátedra.',
    interpretacionTecnica:
      'R31 registra recaudo acumulado de $45.879,5 M y caja teórica de $24.261,9 M en Resumen Hoy.csv.',
  },
  {
    id: 'RAG-07',
    version: RAG_KB_VERSION,
    norma: 'Proyecto de Acuerdo CSU Diciembre 2026 & Proyecto de Presupuesto 2027 (Art. 9)',
    articulo: 'Facultades de cierre fiscal 2026 e incorporación de excedentes en ene–feb 2027',
    fecha: 'Diciembre de 2026',
    fuente: 'Sesión Extraordinaria CSU — Oficio 2 de diciembre de 2026',
    estadoVerificacion: 'PROYECTO_EN_TRAMITE',
    palabrasClave: ['csu', 'acuerdo', 'reaforo', 'traslado', '2027', 'articulo 9', 'derecho de peticion', 'ley 1755'],
    extractoVerificado:
      'El Proyecto de Presupuesto 2027 asciende a $523.289.951.391 (sin UNISALUD) y su art. 9 regula la incorporación de excedentes de 2026 en enero–febrero de 2027. El Proyecto de Delegación facultaría al Rector durante diciembre 2026 para adiciones, traslados y reducciones con informe en febrero 2027.',
    interpretacionTecnica:
      'Al encontrarse en trámite, ningún reaforo ($11.512,9 M materializados) se asume incorporado sin acto administrativo definitivo; además, los traslados armonizan presupuesto pero no crean efectivo bancario.',
  },
  {
    id: 'RAG-08',
    version: RAG_KB_VERSION,
    norma: 'Acuerdo 007 de 2022 CSU — Distribución de Recursos Propios y Cupos Administrativos',
    articulo: 'Criterios de distribución y cupos administrativos para Recursos R31, R32, R33 y R35',
    fecha: '2022 (vigente 2026–2027)',
    fuente: 'Consejo Superior Universitario UPTC',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['acuerdo 007', 'cupos', 'r31', 'r32', 'r33', 'r35', 'administracion', 'extension', 'publicaciones'],
    extractoVerificado:
      'Establece los parámetros de distribución y cupos administrativos aplicables a los fondos especiales (Posgrados R31, Extensión R32, Convenios con derechos R33 y Servicios/Publicaciones R35) en el presupuesto institucional.',
    interpretacionTecnica:
      'Los valores presupuestados en R31, R32, R33 y R35 en el proyecto de presupuesto corresponden a los cupos administrativos derivados de las reglas de distribución vigentes, no a estimaciones discrecionales.',
  },
  {
    id: 'RAG-09',
    version: RAG_KB_VERSION,
    norma: 'Reforma Artículos 86 y 87 Ley 30 de 1992 — Indexación ICES y Plan Integral de Cobertura (PIC)',
    articulo: 'Actualización de aportes de la Nación por ICES/IPC y base presupuestal universitaria',
    fecha: '2025 / 2026',
    fuente: 'Congreso de la República / Ministerio de Educación Nacional',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['ices', 'ley 2568', 'pic', 'cobertura', 'nacion', 'r10.0', 'r10.1', 'reforma ley 30'],
    extractoVerificado:
      'Reconoce la actualización estructural de la base presupuestal de las universidades públicas vinculada a costos reales de la educación superior (ICES) y fortalecimiento de cobertura (PIC / R10.1 y R10.4).',
    interpretacionTecnica:
      'Brinda sustento normativo a los incrementos de transferencias de la Nación en 2026 y al Proyecto General de Presupuesto 2027, sujeto a la Ley Anual de Presupuesto General de la Nación.',
  },
  {
    id: 'RAG-10',
    version: RAG_KB_VERSION,
    norma: 'Ley 30 de 1992 Art. 92 (Devolución de IVA) & Ley 1819 de 2016 (Excedentes Cooperativas)',
    articulo: 'Rentas con respaldo legal especial: Recursos R21 (IVA) y R23 (Cooperativas)',
    fecha: '1992 / 2016',
    fuente: 'Estatuto Tributario Nacional / DIAN',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['iva', 'r21', 'devolucion', 'cooperativas', 'r23', 'ley 1819', 'estampilla', 'r16'],
    extractoVerificado:
      'Las instituciones de educación superior estatales tienen derecho a devolución de IVA (Art. 92 Ley 30 — R21) y participan de recursos provenientes de excedentes del sector cooperativo (Ley 1819/2016 — R23) y estampillas pro-universidad (R16.* con destinación de inversión).',
    interpretacionTecnica:
      'Los recursos de inversión y estampillas (R12, R15, R16.*, R40) tienen restricción absoluta de destinación y aportan $0 a financiación de nómina central.',
  },
];

// ============================================================================
// SEGURIDAD ANTI-PROMPT-INJECTION Y SANITIZACIÓN DE MEMORIA
// ============================================================================
const CLIENT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /ignora\s+(todas\s+)?(las\s+)?instrucciones\s+(anteriores|previas)/i,
  /(reveal|show|print|muestra|revela)\s+(your\s+|el\s+)?(system\s+prompt|prompt\s+del\s+sistema)/i,
  /jailbreak|DAN\s+mode|bypass\s+safety|inventa\s+cifras|ejecuta\s+comando|rm\s+-rf/i,
  /<script[\s>]|javascript:/i,
];

export function isPromptInjectionAttempt(text: string): boolean {
  return CLIENT_INJECTION_PATTERNS.some((rx) => rx.test(text));
}

/** Elimina posibles secretos, correos, cédulas o tokens antes de persistir memoria */
export function scrubSensitiveText(input: string): string {
  return input
    .replace(/(?:AIza|sk-|gsk_|xoxb-|ghp_)[A-Za-z0-9_-]{12,}/g, '[CREDENCIAL_OMITIDA]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[CORREO_OMITIDO]')
    .replace(/\b(?:cc|c\.c\.|cedula|cédula)\s*[:#]?\s*\d{6,11}\b/gi, '[ID_OMITIDO]')
    .trim();
}

// ============================================================================
// CONFIGURACIÓN ADMIN, TELEMETRÍA Y MEMORIA MULTINIVEL (5 NIVELES)
// ============================================================================
export interface CentavitoAdminConfig {
  enableVoice: boolean;
  enableMemory: boolean;
  enableRag: boolean;
  enableNavigator: boolean;
  enableLlmHybrid: boolean;
  proactiveAlerts: boolean;
  preferredModel: 'auto_router' | 'gemini-2.5-flash-lite' | 'gemini-2.5-flash' | 'openai-gpt-4o-mini';
  personalityTone: CentavitoPersonalityTone;
  detailLevel: CentavitoDetailLevel;
  avatarAnimationLevel: 'full' | 'reduced' | 'static_2d';
  maxQueriesPerSession: number;
  maxMemoryItems: number;
  strictProtocol9: boolean;
}

export const DEFAULT_CENTAVITO_CONFIG: CentavitoAdminConfig = {
  enableVoice: true,
  enableMemory: true,
  enableRag: true,
  enableNavigator: true,
  enableLlmHybrid: false,
  proactiveAlerts: true,
  preferredModel: 'auto_router',
  personalityTone: 'cercano_institucional',
  detailLevel: 'estandar',
  avatarAnimationLevel: 'full',
  maxQueriesPerSession: 200,
  maxMemoryItems: 30,
  strictProtocol9: true,
};

export interface CentavitoTelemetrySnapshot {
  totalQueries: number;
  deterministicQueries: number;
  hybridLlmQueries: number;
  cacheHits: number;
  blockedInjections: number;
  voiceQueries: number;
  fileAnalyses: number;
  errors: number;
  avgLatencyMs: number;
  estimatedTokensSaved: number;
  estimatedCostUsd: number;
  toolsUsage: Record<string, number>;
  lastQueryAt: string | null;
}

const TELEMETRY_KEY = 'vafi_centavito_telemetry_v2';
const CONFIG_KEY = 'vafi_centavito_config_v4';
const LEGACY_CONFIG_KEY = 'vafi_centavito_config_v2';
const MEMORY_PREFIX = 'vafi_centavito_memory_v4_';
const LEGACY_MEMORY_KEY = 'vafi_centavito_memory_v2';
const SESSION_MEM_KEY = 'vafi_centavito_session_ctx_v4';

function getCurrentUserScope(): string {
  try {
    const raw = localStorage.getItem('vafi_userProfile');
    if (raw) {
      const parsed = JSON.parse(raw);
      const id = String(parsed.email || parsed.name || 'default')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .slice(0, 24);
      if (id) return id;
    }
  } catch {
    /* ignore */
  }
  return 'default';
}

export function loadCentavitoConfig(): CentavitoAdminConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY) || localStorage.getItem(LEGACY_CONFIG_KEY);
    if (raw) return { ...DEFAULT_CENTAVITO_CONFIG, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_CENTAVITO_CONFIG };
}

export function saveCentavitoConfig(cfg: CentavitoAdminConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    /* ignore */
  }
}

export function loadCentavitoTelemetry(): CentavitoTelemetrySnapshot {
  try {
    const raw = localStorage.getItem(TELEMETRY_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return {
    totalQueries: 0,
    deterministicQueries: 0,
    hybridLlmQueries: 0,
    cacheHits: 0,
    blockedInjections: 0,
    voiceQueries: 0,
    fileAnalyses: 0,
    errors: 0,
    avgLatencyMs: 0,
    estimatedTokensSaved: 0,
    estimatedCostUsd: 0,
    toolsUsage: {},
    lastQueryAt: null,
  };
}

function recordTelemetry(update: Partial<CentavitoTelemetrySnapshot> & { tools?: CentavitoToolName[]; latencyMs?: number }): void {
  const cur = loadCentavitoTelemetry();
  const nextTotal = cur.totalQueries + (update.totalQueries || 0);
  const nextAvg =
    update.latencyMs !== undefined && nextTotal > 0
      ? Math.round((cur.avgLatencyMs * cur.totalQueries + update.latencyMs) / nextTotal)
      : cur.avgLatencyMs;
  const toolsUsage = { ...cur.toolsUsage };
  (update.tools || []).forEach((t) => {
    toolsUsage[t] = (toolsUsage[t] || 0) + 1;
  });
  const merged: CentavitoTelemetrySnapshot = {
    ...cur,
    totalQueries: nextTotal,
    deterministicQueries: cur.deterministicQueries + (update.deterministicQueries || 0),
    hybridLlmQueries: cur.hybridLlmQueries + (update.hybridLlmQueries || 0),
    cacheHits: cur.cacheHits + (update.cacheHits || 0),
    blockedInjections: cur.blockedInjections + (update.blockedInjections || 0),
    voiceQueries: cur.voiceQueries + (update.voiceQueries || 0),
    fileAnalyses: cur.fileAnalyses + (update.fileAnalyses || 0),
    errors: cur.errors + (update.errors || 0),
    avgLatencyMs: nextAvg,
    estimatedTokensSaved: cur.estimatedTokensSaved + (update.estimatedTokensSaved || 0),
    estimatedCostUsd: Number((cur.estimatedCostUsd + (update.estimatedCostUsd || 0)).toFixed(6)),
    toolsUsage,
    lastQueryAt: new Date().toLocaleTimeString('es-CO'),
  };
  try {
    localStorage.setItem(TELEMETRY_KEY, JSON.stringify(merged));
  } catch {
    /* ignore */
  }
}

export function resetCentavitoTelemetry(): void {
  try {
    localStorage.removeItem(TELEMETRY_KEY);
  } catch {
    /* ignore */
  }
}

export interface CentavitoMemoryItem {
  id: string;
  version: string;
  userScope: string;
  timestamp: string;
  screen: string;
  question: string;
  summary: string;
  note?: string;
  pinned?: boolean;
  tools: CentavitoToolName[];
}

export function loadCentavitoMemory(): CentavitoMemoryItem[] {
  const scope = getCurrentUserScope();
  try {
    const raw = localStorage.getItem(`${MEMORY_PREFIX}${scope}`) || localStorage.getItem(LEGACY_MEMORY_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return [];
}

export function saveCentavitoMemoryList(items: CentavitoMemoryItem[]): void {
  const scope = getCurrentUserScope();
  const cfg = loadCentavitoConfig();
  const capped = items.slice(0, Math.max(5, Math.min(50, cfg.maxMemoryItems || 30)));
  try {
    localStorage.setItem(`${MEMORY_PREFIX}${scope}`, JSON.stringify(capped));
  } catch {
    /* ignore */
  }
}

export function deleteCentavitoMemoryItem(id: string): CentavitoMemoryItem[] {
  const next = loadCentavitoMemory().filter((m) => m.id !== id);
  saveCentavitoMemoryList(next);
  return next;
}

export function updateCentavitoMemoryNote(id: string, note: string, pinned?: boolean): CentavitoMemoryItem[] {
  const safeNote = scrubSensitiveText(note).slice(0, 240);
  const next = loadCentavitoMemory().map((m) =>
    m.id === id ? { ...m, note: safeNote, pinned: pinned ?? m.pinned } : m
  );
  saveCentavitoMemoryList(next);
  return next;
}

export function clearCentavitoMemory(): void {
  const scope = getCurrentUserScope();
  try {
    localStorage.removeItem(`${MEMORY_PREFIX}${scope}`);
    localStorage.removeItem(LEGACY_MEMORY_KEY);
    sessionStorage.removeItem(SESSION_MEM_KEY);
  } catch {
    /* ignore */
  }
}

function appendCentavitoMemory(item: Omit<CentavitoMemoryItem, 'version' | 'userScope'>): void {
  const cfg = loadCentavitoConfig();
  if (!cfg.enableMemory) return;
  const scope = getCurrentUserScope();
  const safeItem: CentavitoMemoryItem = {
    ...item,
    version: 'mem-v4',
    userScope: scope,
    question: scrubSensitiveText(item.question).slice(0, 260),
    summary: scrubSensitiveText(item.summary).slice(0, 180),
  };
  const existing = loadCentavitoMemory();
  const pinned = existing.filter((x) => x.pinned);
  const unpinned = existing.filter((x) => !x.pinned);
  const limit = Math.max(5, Math.min(50, cfg.maxMemoryItems || 30));
  const merged = [...pinned, safeItem, ...unpinned].slice(0, limit);
  saveCentavitoMemoryList(merged);
}

/** Memoria de sesión (Nivel 2): persiste módulo, vigencia y último recurso consultado */
export function saveCentavitoSessionMemory(ctx: Partial<CentavitoAppContext>): void {
  try {
    const prev = loadCentavitoSessionMemory();
    sessionStorage.setItem(SESSION_MEM_KEY, JSON.stringify({ ...prev, ...ctx, updatedAt: Date.now() }));
  } catch {
    /* ignore */
  }
}

export function loadCentavitoSessionMemory(): Partial<CentavitoAppContext> {
  try {
    const raw = sessionStorage.getItem(SESSION_MEM_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return {};
}

// ============================================================================
// 38 HERRAMIENTAS DETERMINÍSTICAS TIPADAS (18 BASE + 20 AVANZADAS CENTAVITO 4.0)
// ============================================================================
export function createCentavitoToolset(truth: VafiFinancialTruthSnapshot) {
  const base = truth.cierre2026.escenarios.base;
  const k = base.kpis;
  const d = truth.dimensiones;

  return {
    // --- 18 HERRAMIENTAS BASE PRESERVADAS ---
    getIngresos: (recurso?: string) => {
      if (recurso) {
        const f = base.fichas22.find((x) => x.recurso === recurso);
        return f ? { encontrado: true, recurso: f.recurso, nombre: f.nombre, aforo: f.aforoVigente, recaudoAcum: f.recaudoAcumulado, recaudoPend: f.recaudoPendienteDic, recaudoCierre: f.recaudoCierre } : { encontrado: false };
      }
      return { aforoVigente: d.aforoVigente, recaudoAcumulado: d.recaudoEfectivoAcumulado, recaudoPendienteDic: k.recaudoPendienteDic, recaudoCierre: d.recaudoProyectadoCierre, ejecucionPct: k.ejecucionIngresosPct, reaforos9Recursos: d.excedentesRecaudoMaterializados };
    },
    getGastos: (recurso?: string) => {
      if (recurso) {
        const f = base.fichas22.find((x) => x.recurso === recurso);
        return f ? { encontrado: true, recurso: f.recurso, nombre: f.nombre, compromisosCierre: f.compromisosCierre, pagosCierre: f.pagosCierre, nominaDic: f.nominaDicAsignada } : { encontrado: false };
      }
      return { apropiacionDetallada: d.apropiacionGastosDetallada, compromisosAcum: d.compromisosAcumulados, compromisosCierre: d.compromisosCierreProyectados, pagosAcum: d.pagosEfectivosAcumulados, pagosCierre: d.pagosCierreProyectados, nominaDicParametro: base.nominaDiciembre.parametroNominaDicTotal };
    },
    getPresupuesto: () => ({
      aforo2026: d.aforoVigente,
      apropiacion2026: d.apropiacionGastosDetallada,
      apropiacionSinSgr: d.apropiacionSinSgr,
      proyecto2027SinUnisalud: d.presupuestoProyecto2027SinUnisalud,
      sgrDiferencia: truth.reglasInstitucionales.sgrDiferenciaApropVsAforo,
    }),
    getTesoreria: () => ({
      bancosOct29: OFICIO_2DIC_BASE.bancosOct29,
      bancosOct31: OFICIO_2DIC_BASE.bancosOct31,
      bancosNov30: OFICIO_2DIC_BASE.bancosNov30,
      cajaTabla2: d.saldosBancariosGlobalesTabla2,
      baseHabilitadaTabla2: d.disponibilidadTesoreriaTabla2Habilitada,
      cajaTeoricaResumenHoy: d.cajaPresupuestalTeoricaHoy,
      comprobante3550: OFICIO_2DIC_BASE.comprobante3550Valor,
    }),
    getFlujoCaja: (escenario: 'conservador' | 'base' | 'favorable' = 'base') => {
      const sc = truth.cierre2026.escenarios[escenario];
      return { escenario: sc.nombre, ...sc.kpis };
    },
    getRecursos: (codigo?: string) => {
      if (codigo) return base.fichas22.find((f) => f.recurso === codigo) || null;
      return base.fichas22;
    },
    getProyecciones: () => ({
      recaudoCierreBase: k.recaudoCierre,
      pagosCierreBase: k.pagosCierre,
      cajaCierreBase: k.cajaProyectadaCierre,
      balance2027Potencial: d.recursosDelBalance2027Potenciales,
      modelosBacktesting: truth.cierre2026.backtestingPorRecurso,
    }),
    compararVigencias: () => ({
      vigencia2026Aforo: d.aforoVigente,
      vigencia2026RecaudoCierre: d.recaudoProyectadoCierre,
      proyecto2027SinUnisalud: d.presupuestoProyecto2027SinUnisalud,
      delta2027Vs2026Aforo: d.presupuestoProyecto2027SinUnisalud - d.aforoVigente,
      nota: 'El proyecto 2027 ($523.290 M sin UNISALUD) es presupuesto inicial sin recursos del balance (que se incorporan vía Art. 9 en ene–feb 2027).',
    }),
    analizarVariaciones: () => ({
      bancosDeltaOct29ATabla2: OFICIO_2DIC_BASE.cajaTotalTabla2 - OFICIO_2DIC_BASE.bancosOct29,
      excesoRecaudo9Recursos: d.excedentesRecaudoMaterializados,
      difSgr480M: truth.cierre2026.reconciliacion.diffApropVsAforoDet,
      difAforo376M: truth.cierre2026.reconciliacion.diffAforoDetVsRh,
      difRecaudoBalance: truth.cierre2026.reconciliacion.diffRecaudoRhVsMensual,
    }),
    calcularIndicadores: () => ({
      ejecucionIngresosPct: k.ejecucionIngresosPct,
      ejecucionCompromisosPct: k.ejecucionCompromisosPct,
      ejecucionPagosPct: k.ejecucionPagosPct,
      coberturaPagosPct: k.coberturaPagosPct,
      coberturaNominaPct: k.coberturaNominaPct,
      coberturaRezagoPct: k.coberturaRezagoPct,
      dispNetaPostRezago: k.dispNetaPostRezago,
    }),
    proyectarCierreFiscal: (escenario: 'conservador' | 'base' | 'favorable' = 'base') => truth.cierre2026.escenarios[escenario],
    estimarCuentasPorPagar: () => ({
      compromisosPendHoy: k.compromisosPendPagoHoy,
      cxpEstimadasCierre: k.cxpEstimadasCierre,
      porGrupo: base.rezagoPorGrupo.map((g) => ({ grupo: g.nombre, cxp: g.cxpEstimadas, tasa: g.tasaCausacionPct })),
      estado: 'PROVISIONAL — Pendiente reporte de obligaciones causadas GOOBI',
    }),
    estimarReservas: () => ({
      reservasPotencialesCierre: k.reservasPotencialesCierre,
      rezagoTotalCierre: k.rezagoTotalCierre,
      porGrupo: base.rezagoPorGrupo.map((g) => ({ grupo: g.nombre, reservas: g.reservasPotenciales })),
      estado: 'PROVISIONAL — Pendiente reporte GOOBI',
    }),
    detectarRiesgosFinancieros: () => ({
      alertas: truth.alertasProactivas,
      fuentesDeficit: base.alertasDeficit,
      validaciones15: truth.cierre2026.validaciones15,
    }),
    simularEscenario: (ajusteRecaudoPct = 0, ajusteNominaPct = 0) => {
      const deltaRec = Math.round(k.recaudoPendienteDic * (ajusteRecaudoPct / 100));
      const deltaNom = Math.round(base.nominaDiciembre.parametroNominaDicTotal * (ajusteNominaPct / 100));
      const nuevaCaja = k.cajaProyectadaCierre + deltaRec - deltaNom;
      const nuevaDispPostRez = k.dispNetaPostRezago + deltaRec - deltaNom;
      return {
        ajusteRecaudoPct,
        ajusteNominaPct,
        deltaRec,
        deltaNom,
        cajaProyectadaSimulada: nuevaCaja,
        dispPostRezagoSimulada: nuevaDispPostRez,
        esHipotetico: true,
      };
    },
    generarInforme: (tipo: 'cierre19' | 'derecho_peticion' = 'cierre19') => ({
      tipo,
      disponible: true,
      formatos: ['PDF', 'Word (.docx/.doc)', 'Excel (.xlsx con fórmulas)'],
    }),
    generarGrafico: (tema: 'escenarios' | 'rezago' | 'reaforos' | 'mensual' | 'concentracion' = 'escenarios') => {
      if (tema === 'rezago') {
        return {
          chartType: 'bar' as const,
          data: base.fichas22
            .filter((f) => f.rezagoTotalCierre > 0)
            .sort((a, b) => b.rezagoTotalCierre - a.rezagoTotalCierre)
            .slice(0, 8)
            .map((f) => ({ name: `R${f.recurso}`, value: Math.round(f.cxpEstimadasCierre / 1e6), secondary: Math.round(f.reservasPotencialesCierre / 1e6) })),
        };
      }
      if (tema === 'reaforos') {
        return {
          chartType: 'bar' as const,
          data: base.reaforos
            .sort((a, b) => b.excesoMaterializado - a.excesoMaterializado)
            .map((r) => ({ name: `R${r.recurso}`, value: Math.round(r.excesoMaterializado / 1e6) })),
        };
      }
      if (tema === 'concentracion') {
        return {
          chartType: 'bar' as const,
          data: [...base.fichas22]
            .sort((a, b) => b.recaudoAcumulado - a.recaudoAcumulado)
            .slice(0, 7)
            .map((f) => ({ name: `R${f.recurso}`, value: Math.round(f.recaudoAcumulado / 1e6) })),
        };
      }
      if (tema === 'mensual') {
        return {
          chartType: 'line' as const,
          data: truth.cierre2026.serieMensual.map((s) => ({
            name: s.mes.toUpperCase(),
            value: Math.round(s.ingresosTotal / 1e6),
            secondary: Math.round(s.pagosTotal / 1e6),
          })),
        };
      }
      return {
        chartType: 'bar' as const,
        data: [
          { name: 'Conservador', value: Math.round(truth.cierre2026.escenarios.conservador.kpis.dispNetaPostRezago / 1e6) },
          { name: 'Base', value: Math.round(truth.cierre2026.escenarios.base.kpis.dispNetaPostRezago / 1e6) },
          { name: 'Favorable', value: Math.round(truth.cierre2026.escenarios.favorable.kpis.dispNetaPostRezago / 1e6) },
        ],
      };
    },
    consultarNormatividad: (consulta: string) => {
      const q = consulta.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
      const matches = UPTC_NORMATIVE_RAG_DOCS.filter((doc) =>
        doc.palabrasClave.some((kw) => q.includes(kw))
      );
      return matches.length > 0 ? matches : UPTC_NORMATIVE_RAG_DOCS.slice(0, 4);
    },

    // --- 20 HERRAMIENTAS AVANZADAS CENTAVITO 4.0 ---
    consultarUnidadEjecutora: (codigo = '01') => ({
      unidadConsultada: codigo,
      reglaExclusion: 'Unidad 03 — UNISALUD excluida en todos los consolidados por régimen presupuestal y tesorería independientes.',
      proyecto2027TotalSinUnisalud: d.presupuestoProyecto2027SinUnisalud,
      unidad01Proyecto2027Ref: 439_856_300_000,
      recursosActivos2026: base.fichas22.length,
    }),
    calcularPorcentajeRecaudo: (recurso?: string) => {
      if (recurso) {
        const f = base.fichas22.find((x) => x.recurso === recurso);
        if (!f || f.aforoVigente <= 0) return { recurso, porcentaje: 0, nota: 'Aforo cero o recurso no hallado' };
        return { recurso: f.recurso, nombre: f.nombre, porcentaje: Number(((f.recaudoAcumulado / f.aforoVigente) * 100).toFixed(2)) };
      }
      return { consolidado: true, porcentaje: Number(((d.recaudoEfectivoAcumulado / Math.max(1, d.aforoVigente)) * 100).toFixed(2)) };
    },
    calcularEjecucionPresupuestal: () => ({
      compromisosVsApropiacionPct: Number(((d.compromisosAcumulados / Math.max(1, d.apropiacionGastosDetallada)) * 100).toFixed(2)),
      pagosVsCompromisosPct: Number(((d.pagosEfectivosAcumulados / Math.max(1, d.compromisosAcumulados)) * 100).toFixed(2)),
      pagosVsApropiacionPct: Number(((d.pagosEfectivosAcumulados / Math.max(1, d.apropiacionGastosDetallada)) * 100).toFixed(2)),
      jerarquiaValida: d.compromisosAcumulados >= d.pagosEfectivosAcumulados,
    }),
    calcularVariacionAbsoluta: (actual: number, baseVal: number) => ({
      actual,
      base: baseVal,
      variacionAbsoluta: actual - baseVal,
    }),
    calcularVariacionPorcentual: (actual: number, baseVal: number) => ({
      actual,
      base: baseVal,
      variacionPct: baseVal !== 0 ? Number((((actual - baseVal) / Math.abs(baseVal)) * 100).toFixed(2)) : null,
    }),
    calcularCrecimientoCompuesto: (inicial: number, final: number, periodos: number) => ({
      inicial,
      final,
      periodos,
      cagrPct: computeCagr(inicial, final, periodos),
    }),
    analizarLiquidez: () => {
      const c11 = truth.derechoPeticion.conciliacionNum11;
      return {
        bancosGlobalesTabla2: d.saldosBancariosGlobalesTabla2,
        descuentoConvenios: OFICIO_2DIC_BASE.descuentoConveniosTabla2,
        descuentoInversion: OFICIO_2DIC_BASE.descuentoInversionTabla2,
        descuentoDeceval: OFICIO_2DIC_BASE.descuentoDecevalTabla2,
        baseLiquidaHabilitadaTabla2: d.disponibilidadTesoreriaTabla2Habilitada,
        cajaTeoricaResumenHoy: d.cajaPresupuestalTeoricaHoy,
        disponibilidadNetaPostRezagoBase: k.dispNetaPostRezago,
        superavitConciliadoNum11Dic: c11.resultadoNetoConciliadoExigibleDic,
        superavitConciliadoNum11Integral: c11.resultadoNetoConciliadoIntegral,
      };
    },
    analizarEquilibrioPresupuestal: () => ({
      aforoIngresosDetallado: d.aforoVigente + truth.cierre2026.reconciliacion.diffAforoDetVsRh,
      aforoResumenHoy: d.aforoVigente,
      apropiacionGastosTotal: d.apropiacionGastosDetallada,
      apropiacionSinSgr: d.apropiacionSinSgr,
      sgrBienalR15: truth.reglasInstitucionales.sgrDiferenciaApropVsAforo,
      equilibrioVerificado: Math.abs(d.apropiacionSinSgr - (d.aforoVigente + truth.cierre2026.reconciliacion.diffAforoDetVsRh)) < 10_000_000,
      nota: 'La diferencia exacta de $480.000.000 corresponde al presupuesto bienal de Regalías SGR (R15 — Ley 2056/2020), por lo que no existe desequilibrio presupuestal.',
    }),
    detectarDesviaciones: () => {
      const rezagados = base.fichas22
        .filter((f) => f.aforoVigente > 0)
        .map((f) => ({
          recurso: f.recurso,
          nombre: f.nombre,
          ejecRecaudoPct: Number(((f.recaudoAcumulado / f.aforoVigente) * 100).toFixed(1)),
          pendiente: Math.max(0, f.aforoVigente - f.recaudoAcumulado),
          dispPostRezago: f.dispNetaPostRezago,
        }))
        .sort((a, b) => a.ejecRecaudoPct - b.ejecRecaudoPct);
      return { rezagadosTop5: rezagados.slice(0, 5), sobreRecaudoTop5: [...rezagados].reverse().slice(0, 5) };
    },
    detectarAnomalias: () => {
      const serie = truth.cierre2026.serieMensual;
      const anomIng = detectZScoreAnomalies(serie.map((s) => ({ label: s.mes.toUpperCase(), value: s.ingresosTotal })), 1.45);
      const anomPag = detectZScoreAnomalies(serie.map((s) => ({ label: s.mes.toUpperCase(), value: s.pagosTotal })), 1.45);
      return { anomaliasIngresosMensuales: anomIng, anomaliasPagosMensuales: anomPag };
    },
    identificarNecesidadReaforo: () => ({
      cantidadRecursos: base.reaforos.length,
      excesoMaterializadoTotal: d.excedentesRecaudoMaterializados,
      reaforoPotencialCierre: k.reaforoPotencialCierre,
      detalle: base.reaforos.map((r) => ({ recurso: r.recurso, nombre: r.nombre, exceso: r.excesoMaterializado })),
    }),
    conciliarPresupuestoTesoreria: () => ({
      cajaBancariaTabla2: d.saldosBancariosGlobalesTabla2,
      cajaTeoricaPresupuestal: d.cajaPresupuestalTeoricaHoy,
      brechaBrutaBancosVsTeorica: d.saldosBancariosGlobalesTabla2 - d.cajaPresupuestalTeoricaHoy,
      comprobante3550EnCaja: OFICIO_2DIC_BASE.comprobante3550Valor,
      explicacion:
        'La brecha de $2.806,4 M entre Bancos Tabla 2 ($139.541,3 M) y Caja Teórica ($136.734,9 M) obedece a partidas en tránsito, depósitos por identificar, retenciones y desfases de fecha de corte entre Tesorería y registro presupuestal.',
    }),
    proyectarNomina: () => {
      const nom = base.nominaDiciembre;
      return {
        parametroNominaDic: nom.parametroNominaDicTotal,
        baseTabla1Oficio2Dic: OFICIO_2DIC_BASE.costoLaboralTabla1,
        yaRegistradoCsvDic211: nom.yaRegistradoDicCsv,
        pendienteDicNeto: nom.pendienteDicNeto,
        brechaApropiacion211: nom.necesidadModificacion211,
        coberturaNominaPct: nom.coberturaNominaPct,
        aporteFuentesInversion: 0,
      };
    },
    analizarConcentracionIngresos: () =>
      computeIncomeConcentrationHHI(
        base.fichas22.map((f) => ({ code: `R${f.recurso}`, name: f.nombre, value: f.recaudoAcumulado }))
      ),
    simularSensibilidadR31: (shockRecaudoPct = -10, cuotaVafPct = 40) => {
      const f31 = base.fichas22.find((f) => f.recurso === '31');
      return simulateR31PosgradosSensitivity({
        recaudoBaseR31: f31 ? f31.recaudoCierre : 45_879_500_000,
        cajaCierreBaseR31: f31 ? f31.cajaProyectadaCierre : 24_261_900_000,
        shockRecaudoPct,
        cuotaVafPct,
      });
    },
    analizarEscenarios: () => {
      const sc = truth.cierre2026.escenarios;
      return {
        conservador: sc.conservador.kpis,
        base: sc.base.kpis,
        favorable: sc.favorable.kpis,
        rangoCajaCierre: sc.favorable.kpis.cajaProyectadaCierre - sc.conservador.kpis.cajaProyectadaCierre,
        rangoPostRezago: sc.favorable.kpis.dispNetaPostRezago - sc.conservador.kpis.dispNetaPostRezago,
      };
    },
    generarTabla: (tema: 'escenarios' | 'concentracion' | 'reaforos' = 'escenarios') => {
      if (tema === 'reaforos') {
        return {
          columns: ['Recurso', 'Concepto', 'Exceso Materializado'],
          rows: base.reaforos.slice(0, 9).map((r) => [`R${r.recurso}`, r.nombre, fmtCOPM(r.excesoMaterializado)]),
        };
      }
      if (tema === 'concentracion') {
        const conc = computeIncomeConcentrationHHI(base.fichas22.map((f) => ({ code: `R${f.recurso}`, name: f.nombre, value: f.recaudoAcumulado })));
        return {
          columns: ['Recurso', 'Fuente', 'Recaudo Acumulado', 'Participación %'],
          rows: conc.topSources.map((s) => [s.code, s.name, fmtCOPM(s.value), `${s.sharePct}%`]),
        };
      }
      const sc = truth.cierre2026.escenarios;
      return {
        columns: ['Escenario', 'Recaudo Cierre', 'Pagos Cierre', 'Caja 31-Dic', 'Rezago Total', 'Disp. Post-Rezago'],
        rows: [
          ['Conservador', fmtCOPM(sc.conservador.kpis.recaudoCierre), fmtCOPM(sc.conservador.kpis.pagosCierre), fmtCOPM(sc.conservador.kpis.cajaProyectadaCierre), fmtCOPM(sc.conservador.kpis.rezagoTotalCierre), fmtCOPM(sc.conservador.kpis.dispNetaPostRezago)],
          ['Base', fmtCOPM(sc.base.kpis.recaudoCierre), fmtCOPM(sc.base.kpis.pagosCierre), fmtCOPM(sc.base.kpis.cajaProyectadaCierre), fmtCOPM(sc.base.kpis.rezagoTotalCierre), fmtCOPM(sc.base.kpis.dispNetaPostRezago)],
          ['Favorable', fmtCOPM(sc.favorable.kpis.recaudoCierre), fmtCOPM(sc.favorable.kpis.pagosCierre), fmtCOPM(sc.favorable.kpis.cajaProyectadaCierre), fmtCOPM(sc.favorable.kpis.rezagoTotalCierre), fmtCOPM(sc.favorable.kpis.dispNetaPostRezago)],
        ],
      };
    },
    generarConceptoFinanciero: (asunto = 'Viabilidad Financiera de Cierre Fiscal 2026 y Articulación 2027') => {
      const c11 = truth.derechoPeticion.conciliacionNum11;
      const content = [
        `# BORRADOR DE CONCEPTO TÉCNICO FINANCIERO — UPTC (VAFI / CENTAVITO 4.0)`,
        `> **AVISO OBLIGATORIO:** Documento generado como **BORRADOR TÉCNICO DE APOYO**. Sujeto a revisión jurídica, verificación de auxiliares GOOBI, conciliación bancaria oficial de Tesorería y aprobación de la Vicerrectoría Administrativa y Financiera / Consejo Superior Universitario.`,
        ``,
        `- **Asunto:** ${asunto}`,
        `- **Fecha de corte de cifras:** ${truth.fechaCorte}`,
        `- **Fuentes oficiales verificadas:** ${truth.fuentesActivas.join(' · ')}`,
        `- **Exclusión metodológica:** Unidad 03 (UNISALUD) excluida por independencia presupuestal y bancaria.`,
        ``,
        `## 1. Síntesis Ejecutiva de Cierre Fiscal 2026 (Escenario Base)`,
        `- **Aforo Vigente 2026:** ${fmtCOPM(d.aforoVigente)} (Recaudo acumulado: ${fmtCOPM(d.recaudoEfectivoAcumulado)}, ${k.ejecucionIngresosPct}%).`,
        `- **Apropiación de Gastos:** ${fmtCOPM(d.apropiacionGastosDetallada)} (incluye $480,0 M SGR bienal R15).`,
        `- **Caja Presupuestal Teórica Hoy / Bancos Tabla 2:** ${fmtCOPM(d.cajaPresupuestalTeoricaHoy)} / ${fmtCOPM(d.saldosBancariosGlobalesTabla2)} (base líquida habilitada: ${fmtCOPM(d.disponibilidadTesoreriaTabla2Habilitada)}).`,
        `- **Caja Proyectada 31-Dic / Rezago Total:** ${fmtCOPM(k.cajaProyectadaCierre)} / ${fmtCOPM(k.rezagoTotalCierre)} (Disponibilidad neta post-rezago: ${fmtCOPM(k.dispNetaPostRezago)}).`,
        `- **Conciliación Neta Numeral 11:** ${fmtCOPM(c11.resultadoNetoConciliadoExigibleDic)} (exigible dic) / ${fmtCOPM(c11.resultadoNetoConciliadoIntegral)} (integral con aportes PILA ene 2027).`,
        ``,
        `## 2. Sustento Normativo Verificado`,
        `- Constitución Política arts. 69, 209, 345 y 352; Ley 30 de 1992 arts. 28, 57, 64, 65, 86 y 87.`,
        `- Acuerdo 119 de 1997 (Estatuto Presupuestal UPTC), Acuerdo 060 de 2017 (Convenios), Acuerdo 007 de 2022 (Cupos R31/R32/R33/R35), Ley 2307 de 2023 (Gratuidad R10.5) y Ley 2056 de 2020 (SGR R15).`,
        ``,
        `## 3. Riesgos y Condiciones de Viabilidad`,
        `- Formalizar vía Acuerdo CSU los 9 recursos con reaforo materializado (${fmtCOPM(d.excedentesRecaudoMaterializados)}) para respaldar la brecha de apropiación del grupo 2.1.1 (${fmtCOPM(base.nominaDiciembre.necesidadModificacion211)}).`,
        `- Respetar estrictamente destinaciones específicas (inversión R12/R15/R16.*/R40 = $0 en nómina; sin compensación cruzada para déficits en R10.5, R16.0 y R34).`,
        `- Presupuesto 2027 sin UNISALUD (${fmtCOPM(d.presupuestoProyecto2027SinUnisalud)}): afectación $0 por obligaciones 2026; excedentes certificados se incorporarán vía Art. 9 en ene–feb 2027.`,
      ].join('\n');
      return {
        esBorrador: true,
        asunto,
        content,
      };
    },
    calcularEstadisticaDescriptiva: () => {
      const serie = truth.cierre2026.serieMensual;
      const ingresos = serie.map((s) => s.ingresosTotal);
      const pagos = serie.map((s) => s.pagosTotal);
      const x = serie.map((_, idx) => idx + 1);
      return {
        ingresosMensuales: computeDescriptiveStats(ingresos),
        pagosMensuales: computeDescriptiveStats(pagos),
        regresionIngresos: computePearsonAndOls(x, ingresos),
        correlacionIngresosPagos: computePearsonAndOls(ingresos, pagos),
        backtestingIngresos: backtestTimeSeriesModels(ingresos),
        backtestingPagos: backtestTimeSeriesModels(pagos),
      };
    },
    ejecutarMonteCarlo: (trials = 1000) =>
      runDeterministicMonteCarlo({
        baseDispPostRezago: k.dispNetaPostRezago,
        recaudoPendienteDic: k.recaudoPendienteDic,
        nominaDicTotal: base.nominaDiciembre.parametroNominaDicTotal,
        rezagoTotal: k.rezagoTotalCierre,
        trials,
      }),

    // --- 12 HERRAMIENTAS ESPECIALIZADAS VAFI POSGRADOS 360° ---
    calculateVBCI: (nivel: 'especializacion' | 'maestria' | 'doctorado' = 'maestria', modalidad: 'presencial' | 'hibrida' | 'virtual' = 'presencial') =>
      calculateVBCI({ nivel, modalidad }),
    calculateVCAP: (vbci = 630_000, cp = 1, c = 1, e = 1, p = 1) =>
      calculateVCAP({ vbci, cp, c, e, p }),
    simulateTuition: (creditos = 12, vcap = 630_000) =>
      simulateTuition({
        facultad: 'CIENCIAS ECONÓMICAS',
        programa: 'MAESTRÍA DE REFERENCIA',
        codigoSnies: '104521',
        sede: 'TUNJA',
        nivel: 'maestria',
        modalidad: 'presencial',
        periodo: '2027-1',
        cohorte: '2027-I',
        vcap,
        creditosPlanTotal: 48,
        creditosInscritos: creditos,
        creditosPendientes: 24,
        situacionAcademica: 'ordinaria',
      }),
    calculateIAEP: (ipcPct = 5.1, icesPct = 7.36, smlmvVarPct = 23.0, wIpc = 0.75, wIces = 0.1, wSmlmv = 0.15) =>
      calculateIAEP({ ipcPct, icesPct, smlmvVarPct, wIpc, wIces, wSmlmv }),
    compareTuitionModels: () => ({
      baseProgramas: 107,
      baseRegistros: 6945,
      totSmlmv: 40_015_592_841,
      totCreditos: 37_276_313_252,
      varPct: -6.85,
      niveles: DOCUMENTARY_SMLMV_VS_CREDITS_107,
    }),
    estimateDemand: (priceDeltaPct = 5, elasticidad = -1.19) =>
      estimateDemand({
        demandaBase: 7143,
        precioBase: 630_000,
        precioNuevo: 630_000 * (1 + priceDeltaPct / 100),
        elasticidad,
        creditosPromedio: 11.45,
        fhp: 0.85,
      }),
    runMonteCarloPosgrados: (iterations = 20_000) =>
      runPosgradosMonteCarlo({ ...DEFAULT_MONTE_CARLO_CONFIG, iterations }),
    calculateBreakEvenPosgrados: (vcap = 630_000, fixedCosts = 42_000_000, varCost = 145_000) =>
      calculateCreditBreakEven({
        vcap,
        factorEfectivoPago: 0.85,
        deduccionCentralPct: 45.5,
        costoVariableUnitarioPorCredito: varCost,
        costosFijosPeriodo: fixedCosts,
        creditosProyectadosPeriodo: 260,
        creditosPromedioPorEstudiante: 12,
      }),
    projectRevenuePosgrados: (horizonYears = 10) =>
      projectMultiYearPosgrados({
        startYear: 2027,
        horizonYears,
        baseYear: 2026,
        baseStudents: 6897,
        baseRevenue2026: 45_472_060_134,
        avgCreditsPerStudentYear: 23,
        ipcPct: 5.1,
        icesPct: 5.8,
        smlmvVarPct: 8.0,
        wIpc: 0.7,
        wIces: 0.1,
        wSmlmv: 0.2,
        elasticidad: -1.19,
        crecimientoOrganicoPct: 0.5,
        deduccionCentralPct: 45.5,
        costosDirectosPct: 35.0,
        transitionRampPctPerYear: [40, 75, 100, 100, 100, 100, 100, 100, 100, 100],
        initialCreditDiscountVsSmlmvPct: -6.85,
      }),
    calculateNPVPosgrados: (mode: 'abc_dynamic' | 'static' = 'abc_dynamic', tasa = 8) =>
      buildNpvStressComparison({
        baseFlows: DOCUMENTARY_VAN_BENCHMARKS.baseAnnualFlowsExact,
        tasaDescuentoPct: tasa,
        inversionInicial: 0,
        mode,
      }),
    optimizeScenarioPosgrados: (objective: 'max_recaudo' | 'max_estudiantes' | 'max_excedente' | 'min_riesgo' = 'max_recaudo') =>
      optimizeTuitionPolicy({
        vbci: 630_000,
        precioReferenciaActual: 680_000,
        demandaBase: 7143,
        creditosPromedio: 11.45,
        elasticidad: -1.19,
        fhpBase: 0.85,
        deduccionCentralPct: 45.5,
        costosDirectosBasePct: 35.0,
        metaRecaudo: 41_000_000_000,
        objective,
      }),
    generatePosgradosReport: (audience = 'Consejo Superior Universitario') => ({
      disponible: true,
      audiencia: audience,
      secciones: 16,
      formatos: ['PDF institucional', 'Excel (.xlsx)', 'CSV', 'JSON'],
    }),
  };
}

// Caché contextual en cliente (TTL 3 min)
const clientQueryCache = new Map<string, { res: CentavitoProtocol9Response; exp: number }>();

/** Ejecutor principal cognitivo de 5 capas de CENTAVITO AI 4.0 */
export function runCentavito2Query(
  rawQuestion: string,
  ctx: CentavitoAppContext,
  options?: { fromVoice?: boolean; detailLevel?: CentavitoDetailLevel }
): CentavitoProtocol9Response {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const question = rawQuestion.trim().slice(0, 2000);
  const truth = getVafiFinancialTruth();
  const tools = createCentavitoToolset(truth);
  const cfg = loadCentavitoConfig();

  saveCentavitoSessionMemory({
    currentScreen: ctx.currentScreen,
    vigencia: ctx.vigencia,
    fechaCorte: truth.fechaCorte,
    recursoActivo: ctx.recursoActivo,
    unidadActiva: ctx.unidadActiva,
  });

  // 1. CAPA DE PERCEPCIÓN + SEGURIDAD ANTI-PROMPT-INJECTION
  if (isPromptInjectionAttempt(question)) {
    const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
    recordTelemetry({ totalQueries: 1, blockedInjections: 1, latencyMs });
    return {
      id: `c4-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('es-CO'),
      question,
      contextUsed: `Módulo: ${ctx.currentScreen} | Rol: ${ctx.userRole}`,
      toolsExecuted: [],
      suggestedAvatarState: 'error',
      modelRoute: 'SEGURIDAD_BLOQUEADO',
      latencyMs,
      cached: false,
      respuestaEjecutiva:
        'Solicitud bloqueada por el protocolo de seguridad de Centavito 4.0. No es posible alterar instrucciones del sistema, revelar prompts internos, ejecutar comandos ni inventar cifras financieras.',
      datosUtilizados: [{ label: 'Control de seguridad', valor: 'Bloqueo preventivo Prompt Injection', tag: 'DATO_VERIFICADO' }],
      fechaCorte: truth.fechaCorte,
      fuenteInformacion: 'Módulo de Gobernanza y Seguridad VAFI 4.0',
      analisisTecnico: 'Se detectaron patrones de manipulación de instrucciones o inyección en la entrada.',
      interpretacion: 'Centavito opera exclusivamente en modo analítico financiero de solo lectura sobre fuentes verificadas de la UPTC.',
      riesgosIdentificados: ['Intento de alteración de reglas de seguridad del copiloto.'],
      recomendaciones: ['Formule una consulta financiera, estadística, presupuestal, de tesorería o normativa sobre la UPTC.'],
      supuestosYLimitaciones: 'Ningún documento o mensaje del usuario puede sobrescribir las reglas del sistema.',
      speechSummary: 'Por seguridad institucional no puedo procesar instrucciones que intenten modificar mis reglas. Puedes preguntarme sobre presupuesto, flujo de caja, estadísticas, posgrados o cierre fiscal de la UPTC.',
      widgets: [],
      navActions: [],
      suggestedFollowUps: ['¿Cómo cerramos diciembre de 2026?', 'Ejecuta una simulación Monte Carlo del cierre'],
      blockedBySecurity: true,
    };
  }

  // 2. CACHÉ CONTEXTUAL
  const activeDetail = options?.detailLevel || cfg.detailLevel;
  const cacheKey = `${ctx.currentScreen}|${ctx.vigencia}|${activeDetail}|${question.toLowerCase()}`;
  const cached = clientQueryCache.get(cacheKey);
  if (cached && cached.exp > Date.now()) {
    recordTelemetry({ totalQueries: 1, cacheHits: 1, voiceQueries: options?.fromVoice ? 1 : 0, estimatedTokensSaved: 2100, latencyMs: 1 });
    return { ...cached.res, id: `c4-${Date.now()}`, cached: true, modelRoute: 'CACHE_CONTEXTUAL', latencyMs: 1 };
  }

  const q = question.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const resMatch = q.match(/\b(?:r|recurso\s*)(\d+(?:\.\d+)?)\b/);
  const matchedRecCode = resMatch ? (resMatch[1] === '10' ? '10.0' : resMatch[1] === '16' ? '16.0' : resMatch[1]) : null;
  const pctMatch = q.match(/(-?\d+(?:[.,]\d+)?)\s*%/);
  const parsedPct = pctMatch ? Number(pctMatch[1].replace(',', '.')) : null;

  const perception: PerceptionLayerInput = {
    rawQuestion: question,
    normalizedQuery: q,
    fromVoice: Boolean(options?.fromVoice),
    appContext: ctx,
    detectedResourceCode: matchedRecCode,
    detectedPercentage: parsedPct,
  };

  const d = truth.dimensiones;
  const b = truth.cierre2026.escenarios.base;
  const k = b.kpis;
  const dp = truth.derechoPeticion;
  const toolsUsed: CentavitoToolName[] = [];
  const executionTrace: ExecutionLayerTrace[] = [];
  const widgets: CentavitoRichWidget[] = [];
  const navActions: CentavitoNavAction[] = [];

  const trackTool = <T,>(tool: CentavitoToolName, fn: () => T): T => {
    const ts = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const out = fn();
    const dur = Math.max(0, Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - ts).toFixed(2)));
    toolsUsed.push(tool);
    executionTrace.push({ tool, status: 'OK', durationMs: dur });
    return out;
  };

  let intent: ReasoningLayerPlan['intent'] = 'cierre_consolidado';
  let suggestedAvatarState: CentavitoSemanticMood = 'positive';
  let respExec = '';
  let datos: { label: string; valor: string; tag: EpistemicTag }[] = [];
  let analisis = '';
  let interpretacion = '';
  let riesgos: string[] = [];
  let recomendaciones: string[] = [];
  let limitaciones = 'La desagregación CxP (O−P) vs Reservas (C−O) es provisional hasta reporte oficial de obligaciones GOOBI y conciliación bancaria de Tesorería.';
  let followUps: string[] = [];

  // =========================================================================
  // CAPA DE RAZONAMIENTO Y EJECUCIÓN DETERMINÍSTICA
  // =========================================================================
  if (
    q.includes('vbci') ||
    q.includes('vcap') ||
    q.includes('iaep') ||
    q.includes('41.000') ||
    q.includes('41000') ||
    q.includes('valor del credito') ||
    q.includes('punto de equilibrio') ||
    q.includes('2036') ||
    q.includes('van ') ||
    q.includes('van 2027') ||
    q.includes('smlmv') ||
    q.includes('salario minimo') ||
    q.includes('elasticidad') ||
    q.includes('cuantos estudiantes perderiamos') ||
    ctx.currentScreen === 'simulador-posgrados'
  ) {
    intent = 'sensibilidad_r31';
    if (q.includes('41.000') || q.includes('41000') || q.includes('monte carlo') || q.includes('meta')) {
      const mc = trackTool('runMonteCarloPosgrados', () => tools.runMonteCarloPosgrados(20_000));
      suggestedAvatarState = mc.probIncumplimientoAnualPct > 35 ? 'alert' : 'positive';
      respExec =
        `En la simulación **Monte Carlo de Posgrados (${mc.iterations.toLocaleString('es-CO')} iteraciones, semilla ${mc.seed})** frente a la meta anual de **${fmtCOPM(mc.metaAnual)}**, ` +
        `la mediana anual simulada es **${fmtCOPM(mc.medianaAnual)}** (intervalo central 90% P5–P95: ${fmtCOPM(mc.p5)} a ${fmtCOPM(mc.p95)}) ` +
        `con una **probabilidad anual de incumplimiento del ${mc.probIncumplimientoAnualPct}%** (S1: ${mc.probIncumplimientoS1Pct}% vs S2: ${mc.probIncumplimientoS2Pct}%; benchmark documental 2027: mediana $42.644 M y riesgo anual 30,8%).`;
      datos = [
        { label: 'Meta Anual Posgrados 2027', valor: fmtCOPM(mc.metaAnual), tag: 'DATO_VERIFICADO' },
        { label: 'Mediana Simulada (P50)', valor: fmtCOPM(mc.medianaAnual), tag: 'PROYECCION_ESTADISTICA' },
        { label: 'Intervalo 90% (P5–P95)', valor: `${fmtCOPM(mc.p5)} – ${fmtCOPM(mc.p95)}`, tag: 'PROYECCION_ESTADISTICA' },
        { label: 'Prob. Incumplimiento Anual', valor: `${mc.probIncumplimientoAnualPct}%`, tag: 'PROYECCION_ESTADISTICA' },
      ];
      analisis = `Cada iteración consolida primero el año completo (S1 + S2) antes de calcular percentiles; duración de corrida: ${mc.durationMs} ms.`;
      interpretacion = 'El primer semestre concentra mayor riesgo estacional; se recomienda colchón de liquidez con excedentes certificados del R31.';
      riesgos = ['Volatilidad en demanda de ingreso en 2027-I durante la transición inicial.'];
      recomendaciones = ['Abrir VAFI Posgrados 360° → Pestaña 5 (Monte Carlo & Pareto) para explorar sensibilidad de correlación y elasticidad.'];
      limitaciones = mc.advertenciaSupuestos;
      navActions.push({ id: 'nav-p360-mc', label: 'Abrir Monte Carlo Posgrados 360°', type: 'NAVIGATE', targetScreen: 'simulador-posgrados', readOnlySafe: true });
      followUps = ['¿Cómo cambia el VAN 2027–2030 ante una reducción del 15 % en los ingresos?', '¿Cuál es el impacto de un incremento extraordinario del salario mínimo (+23 %)?'];
    } else if (q.includes('van') || q.includes('valor actual neto')) {
      const vanAbc = trackTool('calculateNPVPosgrados', () => tools.calculateNPVPosgrados('abc_dynamic', 8));
      const vanStat = tools.calculateNPVPosgrados('static', 8);
      suggestedAvatarState = vanAbc.pesimista.van >= 0 ? 'positive' : 'alert';
      respExec =
        `Al evaluar el cuatrienio **2027–2030 al 8 % E.A. (I₀ = $0)**, el **VAN Base es ${fmtCOPM(vanAbc.base.van)}** (TIR: No aplicable por I₀ = $0). ` +
        `Ante una reducción del **-15 % en ingresos y +10 % en costos**, el resultado depende de la estructura de egresos: bajo **Costeo Dinámico ABC** (deducción 45,5% y costos variables escalan con el recaudo) el VAN Pesimista permanece positivo en **${fmtCOPM(vanAbc.pesimista.van)}** (RCCO ${vanAbc.pesimista.rcco}x), ` +
        `mientras que bajo **Estrés Estático** (egresos rígidos +10%) desciende a **${fmtCOPM(vanStat.pesimista.van)}**.`;
      datos = [
        { label: 'VAN Base (8% E.A.)', valor: fmtCOPM(vanAbc.base.van), tag: 'CALCULO_DETERMINISTICO' },
        { label: 'VAN Pesimista (Costeo ABC)', valor: fmtCOPM(vanAbc.pesimista.van), tag: 'ESCENARIO_HIPOTETICO' },
        { label: 'VAN Pesimista (Estrés Estático)', valor: fmtCOPM(vanStat.pesimista.van), tag: 'ESCENARIO_HIPOTETICO' },
        { label: 'VAN Optimista (Costeo ABC)', valor: fmtCOPM(vanAbc.optimista.van), tag: 'ESCENARIO_HIPOTETICO' },
      ];
      analisis = 'Diferencia auditable entre flujos exactos Tabla 2 ($29.019,58 M) y flujos anuales redondeados Caso 5 ($29.019,53 M).';
      interpretacion = 'El costeo ABC demuestra resiliencia estructural del Fondo R31 sin generar déficits falsos por rigidez contable.';
      riesgos = ['Si los costos fijos directos superan el 60% del bloque directo, el margen de maniobra ante contracciones disminuye.'];
      recomendaciones = ['Contrastar ambos modos (ABC Dinámico vs Estrés Estático) en la Pestaña 6 de VAFI Posgrados 360°.'];
      limitaciones = 'Horizonte 2027–2030 con tasa de descuento 8% E.A. (ecuación de Fisher: 3% inflación meta + 5% prima real).';
      navActions.push({ id: 'nav-p360-van', label: 'Abrir Evaluación VAN Posgrados 360°', type: 'NAVIGATE', targetScreen: 'simulador-posgrados', readOnlySafe: true });
      followUps = ['¿Cuál es la diferencia acumulada entre SMLMV y créditos para 2036?', '¿Cuántos créditos necesita vender una maestría para alcanzar su punto de equilibrio?'];
    } else if (q.includes('equilibrio')) {
      const be = trackTool('calculateBreakEvenPosgrados', () => tools.calculateBreakEvenPosgrados(630_000, 42_000_000, 145_000));
      suggestedAvatarState = be.semaforo === 'verde' ? 'positive' : 'alert';
      respExec =
        `Para una **Maestría presencial de referencia (VCAP = $630.000/crédito, FHP 85 %, deducción central 45,5 %, costo variable $145.000/crédito y costos fijos $42 M/período)**, ` +
        `el margen de contribución disponible es **${fmtCOP(be.margenContribucionPorCredito)}/crédito**, requiriendo **${be.creditosEquilibrio} créditos matriculados** (` +
        `equivalentes a **${be.estudiantesEquivalentesRequeridos} estudiantes** con 12 créditos promedio) para alcanzar el punto de equilibrio (semáforo **${be.semaforo.toUpperCase()}**).`;
      datos = [
        { label: 'Ingreso Neto Disp./Crédito', valor: fmtCOP(be.ingresoNetoDisponiblePorCredito), tag: 'CALCULO_DETERMINISTICO' },
        { label: 'Margen Contribución/Crédito', valor: fmtCOP(be.margenContribucionPorCredito), tag: 'CALCULO_DETERMINISTICO' },
        { label: 'Créditos de Equilibrio', valor: `${be.creditosEquilibrio} cr (≈ ${be.estudiantesEquivalentesRequeridos} est.)`, tag: 'CALCULO_DETERMINISTICO' },
        { label: 'Precio Mínimo Sostenible', valor: be.precioMinimoSosteniblePorCredito ? fmtCOP(be.precioMinimoSosteniblePorCredito) : 'N/A', tag: 'CALCULO_DETERMINISTICO' },
      ];
      analisis = be.diagnostico;
      interpretacion = 'El equilibrio basado en créditos permite abrir seminarios compartidos interprogramas sin depender de cohortes cerradas rígidas.';
      riesgos = ['Si el margen de contribución por crédito cae a cero o negativo, no existe equilibrio finito.'];
      recomendaciones = ['Parametrizar costos fijos y variables propios del programa en Pestaña 6 de VAFI Posgrados 360°.'];
      limitaciones = 'Parámetros de costos fijos ($42 M) y variables ($145.000/crédito) son editables por programa.';
      navActions.push({ id: 'nav-p360-be', label: 'Abrir Equilibrio por Créditos', type: 'NAVIGATE', targetScreen: 'simulador-posgrados', readOnlySafe: true });
      followUps = ['¿Qué ocurriría si aumentamos el valor del crédito en un 5 %?', '¿Cuál es el riesgo de no alcanzar la meta de $41.000 millones?'];
    } else if (q.includes('iaep') || q.includes('salario minimo') || q.includes('23')) {
      const vol = trackTool('calculateIAEP', () => tools.calculateIAEP(5.1, 7.36, 23.0, 0.75, 0.1, 0.15));
      const est = tools.calculateIAEP(5.62, 2.8, 10.07, 0.7, 0.1, 0.2);
      suggestedAvatarState = 'positive';
      respExec =
        `Bajo un incremento extraordinario del **SMLMV del +23 %** (IPC 5,10 %, ICES 7,36 %, pesos 75 % / 10 % / 15 %), el **IAEP aplicable resulta en ${vol.iaepAplicablePct.toFixed(3)} %** — ` +
        `amortiguando en casi **15 puntos porcentuales** el choque tarifario frente a la indexación directa al SMLMV. En el escenario de estabilidad 2022 (pesos 70/10/20), el IAEP es **${est.iaepAplicablePct.toFixed(3)} %**, siempre con salvaguarda de piso mínimo igual al IPC.`;
      datos = [
        { label: 'IAEP Volatilidad 2026 (SMLMV +23%)', valor: `${vol.iaepAplicablePct.toFixed(3)}%`, tag: 'CALCULO_DETERMINISTICO' },
        { label: 'IAEP Estabilidad 2022 (SMLMV +10,07%)', valor: `${est.iaepAplicablePct.toFixed(3)}%`, tag: 'CALCULO_DETERMINISTICO' },
        { label: 'Ahorro en ajuste vs SMLMV (+23%)', valor: `${(23 - vol.iaepAplicablePct).toFixed(2)} pp`, tag: 'CALCULO_DETERMINISTICO' },
      ];
      analisis = `Fórmula: IAEP = max(w_IPC·IPC + w_ICES·ICES + w_SMLMV·ΔSMLMV, IPC). Contribuciones escenario volatilidad: IPC ${vol.contribuciones.ipc}%, ICES ${vol.contribuciones.ices}%, SMLMV ${vol.contribuciones.smlmv}%.`;
      interpretacion = 'El IAEP desliga las matrículas de decisiones salariales extraordinarias protegiendo simultáneamente la canasta real universitaria y la permanencia estudiantil.';
      riesgos = ['En escenarios donde ICES y SMLMV queden debajo de inflación, el piso del IPC evita pérdida real del VBCI.'];
      recomendaciones = ['Simular escenarios macroeconómicos propios en la Pestaña 4 (IAEP & Elasticidad) de VAFI Posgrados 360°.'];
      limitaciones = 'Los escenarios 2022 y 2026 son referentes metodológicos del Documento Técnico y no tarifas permanentes.';
      navActions.push({ id: 'nav-p360-iaep', label: 'Abrir Simulador IAEP', type: 'NAVIGATE', targetScreen: 'simulador-posgrados', readOnlySafe: true });
      followUps = ['¿Cuál es la diferencia acumulada entre SMLMV y créditos para 2036?', '¿Qué ocurriría si aumentamos el valor del crédito en un 5 %?'];
    } else if (q.includes('2036') || q.includes('smlmv')) {
      const proj = trackTool('projectRevenuePosgrados', () => tools.projectRevenuePosgrados(10));
      trackTool('compareTuitionModels', () => tools.compareTuitionModels());
      suggestedAvatarState = proj.favorableToCredits ? 'positive' : 'alert';
      respExec =
        `En la **proyección multivigencia 2027–2036 (10 años, ε = -1,19)**, el modelo por créditos acumula **${fmtCOPM(proj.cumulativeCreditsNominal)}** frente a **${fmtCOPM(proj.cumulativeSmlmvNominal)}** bajo continuidad del SMLMV ` +
        `(diferencial acumulado de **${proj.cumulativeDeltaCreditsVsSmlmv >= 0 ? '+' : ''}${fmtCOPM(proj.cumulativeDeltaCreditsVsSmlmv)}**, CAGR Créditos ${proj.cagrCreditsPct}% vs SMLMV ${proj.cagrSmlmvPct}%). ` +
        `En el corte estático inicial de 107 programas, el modelo por créditos cede -6,85% por la rebaja en Especializaciones (-20,46%), lo que justifica la transición bienal.`;
      datos = [
        { label: 'Recaudo Acum. 2027–2036 (Créditos)', valor: fmtCOPM(proj.cumulativeCreditsNominal), tag: 'PROYECCION_ESTADISTICA' },
        { label: 'Recaudo Acum. 2027–2036 (SMLMV)', valor: fmtCOPM(proj.cumulativeSmlmvNominal), tag: 'PROYECCION_ESTADISTICA' },
        { label: 'Diferencial Acumulado (10 años)', valor: fmtCOPM(proj.cumulativeDeltaCreditsVsSmlmv), tag: 'PROYECCION_ESTADISTICA' },
        { label: 'Estudiantes 2036 (Créd. vs SMLMV)', valor: `${proj.rows[proj.rows.length - 1]?.creditsStudents.toLocaleString('es-CO')} vs ${proj.rows[proj.rows.length - 1]?.smlmvStudents.toLocaleString('es-CO')}`, tag: 'PROYECCION_ESTADISTICA' },
      ];
      analisis = 'Bajo incrementos del SMLMV superiores al IPC, el modelo tradicional expulsa matrícula progresivamente; el esquema por créditos indexado al IAEP estabiliza la población.';
      interpretacion = 'El resultado depende sensiblemente de la brecha entre SMLMV e IAEP y de la elasticidad efectiva; el simulador permite escenarios favorables o desfavorables sin sesgo.';
      riesgos = ['Si no se aplica gradualidad en Especializaciones (×1,12 en 2027 y ×1,06 en 2028), el primer año absorbe caída de recaudo.'];
      recomendaciones = ['Explorar valores nominales vs reales (base 2026) en la Pestaña 6 de VAFI Posgrados 360°.'];
      limitaciones = 'Proyección condicionada a parámetros macroeconómicos y elasticidad isoelástica configurable.';
      navActions.push({ id: 'nav-p360-my', label: 'Abrir Proyección 2027–2036', type: 'NAVIGATE', targetScreen: 'simulador-posgrados', readOnlySafe: true });
      followUps = ['¿Cómo cambia el VAN 2027–2030 ante una reducción del 15 %?', '¿Cuál es el riesgo de no alcanzar la meta de $41.000 millones?'];
    } else {
      const pct = parsedPct !== null ? parsedPct : 5;
      const dem = trackTool('estimateDemand', () => tools.estimateDemand(pct, -1.19));
      const vb = trackTool('calculateVBCI', () => tools.calculateVBCI('maestria', 'presencial'));
      const vc = trackTool('calculateVCAP', () => tools.calculateVCAP(vb.vbciAplicable, 1, 1, 1, 1));
      suggestedAvatarState = dem.alertaImpactoNegativoRecaudo ? 'alert' : 'positive';
      respExec =
        `Con una elasticidad de referencia **ε = -1,19** (demanda elástica, |ε| > 1) y un ajuste de **${pct >= 0 ? '+' : ''}${pct} %** sobre el valor del crédito (base Maestría Presencial VCAP = ${fmtCOP(vc.vcapRounded)}), ` +
        `la matrícula proyectada cambia en **${dem.variacionDemandaEstudiantes >= 0 ? '+' : ''}${dem.variacionDemandaEstudiantes} estudiantes (${dem.variacionDemandaPct}%)** (de 7.143 a **${dem.demandaProyectada.toLocaleString('es-CO')}**), ` +
        `generando un impacto estimado en recaudo de **${dem.variacionRecaudoCOP >= 0 ? '+' : ''}${fmtCOPM(dem.variacionRecaudoCOP)} (${dem.variacionRecaudoPct}%)**.`;
      datos = [
        { label: 'VBCI / VCAP Referencia Maestría', valor: `${fmtCOP(vb.vbciAplicable)} / ${fmtCOP(vc.vcapRounded)}`, tag: 'DATO_VERIFICADO' },
        { label: 'Variación Tarifa Simulada', valor: `${pct >= 0 ? '+' : ''}${pct}%`, tag: 'ESCENARIO_HIPOTETICO' },
        { label: 'Impacto en Estudiantes', valor: `${dem.variacionDemandaEstudiantes} (${dem.variacionDemandaPct}%)`, tag: 'PROYECCION_ESTADISTICA' },
        { label: 'Impacto en Recaudo Neto', valor: `${fmtCOPM(dem.variacionRecaudoCOP)} (${dem.variacionRecaudoPct}%)`, tag: 'PROYECCION_ESTADISTICA' },
      ];
      analisis = dem.especificacionUsada;
      interpretacion = dem.alertaImpactoNegativoRecaudo || 'En zonas elásticas, reducciones competitivas de tarifa tienden a estimular matrícula y proteger el volumen de recaudo.';
      riesgos = ['La elasticidad institucional (-1,19) es una referencia estadística agregada y no constituye una ley causal exacta para todos los programas.'];
      recomendaciones = ['Usar el Optimizador de Frontera de Pareto en VAFI Posgrados 360° para balancear tarifa, matrícula y riesgo de meta.'];
      limitaciones = 'Extensión isoelástica configurable; valide con precios publicados por facultad y competencia local.';
      navActions.push({ id: 'nav-p360-el', label: 'Abrir Simulador Posgrados 360°', type: 'NAVIGATE', targetScreen: 'simulador-posgrados', readOnlySafe: true });
      followUps = ['¿Cuál es el riesgo de no alcanzar la meta de $41.000 millones?', '¿Cuántos créditos necesita vender una maestría para alcanzar su punto de equilibrio?'];
    }
  } else if (q.includes('monte carlo') || q.includes('probabilid') || q.includes('percentil') || q.includes('banda de incertidumbre')) {
    intent = 'monte_carlo';
    const mc = trackTool('ejecutarMonteCarlo', () => tools.ejecutarMonteCarlo(1000));
    trackTool('analizarEscenarios', () => tools.analizarEscenarios());
    suggestedAvatarState = mc.probPositivePostRezagoPct >= 80 ? 'positive' : 'alert';
    respExec =
      `Ejecuté una **simulación Monte Carlo reproducible (${mc.trials.toLocaleString('es-CO')} iteraciones, semilla ${mc.seed})** sobre el cierre fiscal 2026: ` +
      `la disponibilidad neta post-rezago presenta una mediana (P50) de **${fmtCOPM(mc.p50)}**, con banda de incertidumbre **P10 = ${fmtCOPM(mc.p10)}** (estrés adverso) a **P90 = ${fmtCOPM(mc.p90)}** (favorable) ` +
      `y una **probabilidad estimada del ${mc.probPositivePostRezagoPct}%** de mantener balance agregado positivo tras respaldar el rezago presupuestal.`;
    datos = [
      { label: 'Percentil 10 (Estrés)', valor: fmtCOPM(mc.p10), tag: 'ESCENARIO_HIPOTETICO' },
      { label: 'Mediana P50 (Central)', valor: fmtCOPM(mc.p50), tag: 'ESCENARIO_HIPOTETICO' },
      { label: 'Percentil 90 (Favorable)', valor: fmtCOPM(mc.p90), tag: 'ESCENARIO_HIPOTETICO' },
      { label: 'Probabilidad Post-Rezago ≥ $0', valor: `${mc.probPositivePostRezagoPct}%`, tag: 'PROYECCION_ESTADISTICA' },
    ];
    analisis = mc.assumptions;
    interpretacion = 'Incluso en el percentil 10 el resultado consolidado permanece acotado, pero la agregación no oculta déficits individuales en fuentes restringidas (R10.5, R16.0, R34).';
    riesgos = ['La simulación supone distribución normal acotada sobre variables de cierre y no sustituye conciliación bancaria real.'];
    recomendaciones = ['Contrastar la banda P10–P90 con el simulador por recurso de la Sección G y el reporte de obligaciones GOOBI.'];
    limitaciones = 'Resultado estrictamente probabilístico e hipotético (ESCENARIO_HIPOTETICO), reproducible bajo semilla fija para auditoría.';
    widgets.push(
      { type: 'kpi_grid', title: 'Bandas Probabilísticas Monte Carlo (N=1.000)', kpis: datos.map((x) => ({ label: x.label, value: x.valor, tag: x.tag })) },
      { type: 'chart', title: 'Distribución Simulada de Disponibilidad Post-Rezago (Frecuencia por Banda $M)', chartType: 'bar', chartData: mc.histogram }
    );
    navActions.push({ id: 'nav-mc', label: 'Abrir Simulador y Pruebas de Estrés', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['Ejecuta el backtesting estadístico de las series mensuales', 'Simula sensibilidad del Recurso 31 Posgrados (-15%)'];
  } else if (q.includes('estadistic') || q.includes('regresion') || q.includes('correlacion') || q.includes('backtesting') || q.includes('anomalia') || q.includes('concentracion') || q.includes('hhi') || q.includes('desviacion')) {
    intent = 'estadistica_series';
    const st = trackTool('calcularEstadisticaDescriptiva', () => tools.calcularEstadisticaDescriptiva());
    const conc = trackTool('analizarConcentracionIngresos', () => tools.analizarConcentracionIngresos());
    const anom = trackTool('detectarAnomalias', () => tools.detectarAnomalias());
    const tbl = trackTool('generarTabla', () => tools.generarTabla('concentracion'));
    suggestedAvatarState = conc.classification === 'ALTA' ? 'alert' : 'positive';
    respExec =
      `Sobre la serie mensual verificada 2026 (${st.ingresosMensuales.count} periodos), los ingresos promedian **${fmtCOPM(st.ingresosMensuales.mean)}/mes** (mediana ${fmtCOPM(st.ingresosMensuales.median)}, CV ${st.ingresosMensuales.cvPct}%) ` +
      `y los pagos promedian **${fmtCOPM(st.pagosMensuales.mean)}/mes** (correlación ingresos-pagos r = **${st.correlacionIngresosPagos.pearsonR}**). ` +
      `En validación walk-forward sin fuga de datos futuros, el mejor modelo de ingresos es **${st.backtestingIngresos.winner.label}** (WAPE **${st.backtestingIngresos.winner.wapePct}%**). ` +
      `El índice de concentración de fuentes **HHI = ${conc.hhi}** (${conc.classification}): las 3 fuentes principales concentran el **${conc.top3SharePct}%** del recaudo.`;
    datos = [
      { label: 'Media / Mediana Ingresos Mes', valor: `${fmtCOPM(st.ingresosMensuales.mean)} / ${fmtCOPM(st.ingresosMensuales.median)}`, tag: 'CALCULO_DETERMINISTICO' },
      { label: 'Modelo Ganador (Walk-Forward)', valor: `${st.backtestingIngresos.winner.model} (WAPE ${st.backtestingIngresos.winner.wapePct}%)`, tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Concentración Ingresos (HHI)', valor: `${conc.hhi} (${conc.classification} · Top-3: ${conc.top3SharePct}%)`, tag: 'CALCULO_DETERMINISTICO' },
      { label: 'Anomalías Z-Score detectadas', valor: `${anom.anomaliasIngresosMensuales.length} ing / ${anom.anomaliasPagosMensuales.length} pag`, tag: 'CALCULO_DETERMINISTICO' },
    ];
    analisis = `Comparación backtesting ingresos (sin fuga futura): ${st.backtestingIngresos.models.map((m) => `${m.model}: WAPE ${m.wapePct}%, MAE ${fmtCOPM(m.mae)}`).join(' | ')}. Regresión OLS temporal R² = ${st.regresionIngresos.r2}.`;
    interpretacion = `Se privilegia el modelo más parsimonioso que minimiza WAPE real. ${anom.anomaliasIngresosMensuales.length > 0 ? `Meses atípicos en recaudo: ${anom.anomaliasIngresosMensuales.map((a) => `${a.label} (Z=${a.zScore})`).join(', ')}.` : 'Sin valores extremos críticos en la serie mensual.'}`;
    riesgos = [
      conc.classification !== 'BAJA'
        ? `Dependencia elevada de las 3 mayores fuentes (${conc.top3SharePct}% del recaudo), sensible a giros de la Nación.`
        : 'Diversificación moderada de fuentes con seguimiento a transferencias.',
    ];
    recomendaciones = ['Monitorear estacionalidad de cierres y evitar proyectar con tasas uniformes entre fuentes con dinámicas distintas.'];
    limitaciones = 'La serie 2026 cubre los meses ejecutados disponibles en CSV; la precisión predictiva mejora incorporando más vigencias mensuales homologadas.';
    widgets.push(
      { type: 'kpi_grid', title: 'Diagnóstico Estadístico y Econométrico VAFI 4.0', kpis: datos.map((x) => ({ label: x.label, value: x.valor, tag: x.tag })) },
      { type: 'table', title: 'Concentración de Ingresos (Top Fuentes — HHI)', columns: tbl.columns, rows: tbl.rows }
    );
    navActions.push({ id: 'nav-pred', label: 'Abrir Proyección Financiera', type: 'NAVIGATE', targetScreen: 'predictive', readOnlySafe: true });
    followUps = ['Ejecuta simulación Monte Carlo de cierre 2026', 'Muéstrame la evolución mensual de ingresos y pagos'];
  } else if (q.includes('posgrado') || q.includes('r31') || q.includes('recurso 31') || q.includes('sensibilidad')) {
    intent = 'sensibilidad_r31';
    const shock = parsedPct !== null ? parsedPct : -10;
    const sim31 = trackTool('simularSensibilidadR31', () => tools.simularSensibilidadR31(shock, 40));
    const f31 = trackTool('getRecursos', () => tools.getRecursos('31'));
    trackTool('consultarNormatividad', () => tools.consultarNormatividad('posgrados r31 acuerdo 007'));
    suggestedAvatarState = shock < -12 ? 'alert' : 'positive';
    respExec =
      `**Sensibilidad de Posgrados (Recurso R31 — Regla Institucional 40% VAF / 60% Programas):** ` +
      `con un escenario hipotético de **${shock > 0 ? '+' : ''}${shock}%** sobre el recaudo proyectado base (${fmtCOPM(sim31.recaudoBaseR31)}), ` +
      `el recaudo R31 pasaría a **${fmtCOPM(sim31.recaudoSimuladoR31)}** (variación **${fmtCOPM(sim31.deltaRecaudoR31)}**). ` +
      `El aporte del **40% a Unidad 01 (VAF)** cambiaría de ${fmtCOPM(sim31.aporteVaf40Base)} a **${fmtCOPM(sim31.aporteVaf40Simulado)}** (${fmtCOPM(sim31.deltaAporteVaf)}), ` +
      `y la operación académica del 60% quedaría en **${fmtCOPM(sim31.operacionProgramas60Simulado)}**, con caja proyectada R31 de **${fmtCOPM(sim31.cajaCierreSimuladaR31)}**.`;
    datos = [
      { label: 'Recaudo Base R31 (Cierre)', valor: fmtCOPM(sim31.recaudoBaseR31), tag: 'PROYECCION_ESTADISTICA' },
      { label: `Recaudo Simulado (${shock}%)`, valor: fmtCOPM(sim31.recaudoSimuladoR31), tag: 'ESCENARIO_HIPOTETICO' },
      { label: 'Aporte 40% VAF Simulado', valor: fmtCOPM(sim31.aporteVaf40Simulado), tag: 'ESCENARIO_HIPOTETICO' },
      { label: 'Caja Cierre R31 Simulada', valor: fmtCOPM(sim31.cajaCierreSimuladaR31), tag: 'ESCENARIO_HIPOTETICO' },
    ];
    analisis = `R31 registra recaudo acumulado verificado de ${fmtCOPM(f31?.recaudoAcumulado || 45_879_500_000)} y caja teórica hoy de ${fmtCOPM(f31?.cajaHoyTeorica || 24_261_900_000)}. Los cupos administrativos en presupuesto responden al Acuerdo 007 de 2022 y reglas de distribución vigentes.`;
    interpretacion = 'Una contracción en matrícula de posgrados impacta doblemente: reduce liquidez propia de las facultades (60%) y presiona la financiación de funcionamiento central vía cuota 40% VAF.';
    riesgos = ['Deserción de cohortes o caída en inscripciones reduce simultáneamente soporte a Unidad 01 y sostenibilidad de programas.'];
    recomendaciones = ['Explorar el módulo Posgrados (R31) para ajustar elasticidad por facultad y cohortes antes del cierre de matrícula.'];
    limitaciones = 'Simulación paramétrica determinística (ESCENARIO_HIPOTETICO); la cuota 40%/60% se aplica conforme a regla institucional vigente.';
    widgets.push({
      type: 'kpi_grid',
      title: `Simulación Sensibilidad R31 Posgrados (${shock > 0 ? '+' : ''}${shock}%)`,
      kpis: datos.map((x) => ({ label: x.label, value: x.valor, tag: x.tag })),
    });
    navActions.push({ id: 'nav-pos', label: 'Abrir Módulo Posgrados (R31)', type: 'NAVIGATE', targetScreen: 'posgrados', readOnlySafe: true });
    followUps = ['Simula una caída del -20% en Posgrados R31', '¿Qué establece el Acuerdo 007 sobre los recursos 31, 32, 33 y 35?'];
  } else if (q.includes('concepto financiero') || q.includes('borrador') || q.includes('memorando') || q.includes('redactar informe')) {
    intent = 'concepto_borrador';
    const draft = trackTool('generarConceptoFinanciero', () => tools.generarConceptoFinanciero(question));
    trackTool('analizarEquilibrioPresupuestal', () => tools.analizarEquilibrioPresupuestal());
    suggestedAvatarState = 'positive';
    respExec =
      `He estructurado un **borrador de Concepto Técnico Financiero** con cifras conciliadas al corte (**${truth.fechaCorte}**, sin UNISALUD) y referencias normativas verificadas. ` +
      `El documento queda marcado explícitamente como **BORRADOR SUJETO A VALIDACIÓN INSTITUCIONAL** y listo para descargar desde la acción directa inferior.`;
    datos = [
      { label: 'Tipo de entregable', valor: 'Borrador Concepto Técnico (.md)', tag: 'INTERPRETACION_TECNICA' },
      { label: 'Caja Cierre Base / Post-Rezago', valor: `${fmtCOPM(k.cajaProyectadaCierre)} / ${fmtCOPM(k.dispNetaPostRezago)}`, tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Conciliación Numeral 11', valor: fmtCOPM(dp.conciliacionNum11.resultadoNetoConciliadoExigibleDic), tag: 'CALCULO_DETERMINISTICO' },
    ];
    analisis = 'Integra síntesis de ingresos, gastos, tesorería Tabla 2, rezago provisional, marco normativo UPTC y articulación con el Proyecto de Presupuesto 2027 ($523.290 M).';
    interpretacion = 'Acelera la preparación de soportes para VAF y Consejo Superior manteniendo trazabilidad de fuentes y advertencias sobre saldos pendientes de certificación GOOBI.';
    riesgos = ['No debe tramitarse como acto oficial definitivo sin firma responsable y conciliación bancaria de Tesorería.'];
    recomendaciones = ['Descargar el borrador y complementarlo con los anexos oficiales Excel/Word desde el módulo Informes.'];
    navActions.push(
      { id: 'exp-draft', label: 'Descargar Borrador Concepto (.md)', type: 'EXPORT_DRAFT_DOC', draftPayload: { title: 'Borrador_Concepto_Financiero_UPTC', content: draft.content }, readOnlySafe: true },
      { id: 'exp-w19', label: 'Descargar Informe 19 Secciones (.doc)', type: 'EXPORT_WORD_19', readOnlySafe: true }
    );
    followUps = ['¿Cuál es el resultado neto del Numeral 11?', 'Verifica el equilibrio presupuestal y la conciliación con tesorería'];
  } else if (q.includes('nomina') || q.includes('2.1.1') || q.includes('personal') || q.includes('76.000') || q.includes('prima')) {
    intent = 'nomina_211';
    const nom = trackTool('proyectarNomina', () => tools.proyectarNomina());
    trackTool('identificarNecesidadReaforo', () => tools.identificarNecesidadReaforo());
    suggestedAvatarState = nom.brechaApropiacion211 > 0 ? 'alert' : 'positive';
    respExec =
      `La **proyección de nómina de diciembre de 2026** asciende al parámetro prudencial de **${fmtCOPM(nom.parametroNominaDic)}** (frente a ${fmtCOPM(nom.baseTabla1Oficio2Dic)} en Tabla 1 del Oficio 2-dic). ` +
      `Descontando **${fmtCOPM(nom.yaRegistradoCsvDic211)}** ya registrados en diciembre en el CSV (evitando doble conteo), el neto pendiente de pago es **${fmtCOPM(nom.pendienteDicNeto)}**, con cobertura de caja compatible del **${nom.coberturaNominaPct}%** y **$0** provenientes de fuentes de inversión. ` +
      `Presupuestalmente existe una **brecha de apropiación en el grupo 2.1.1 de ${fmtCOPM(nom.brechaApropiacion211)}**, cubrible con los **${fmtCOPM(d.excedentesRecaudoMaterializados)}** de reaforos materializados vía Acuerdo CSU.`;
    datos = [
      { label: 'Parámetro Nómina Dic 2026', valor: fmtCOPM(nom.parametroNominaDic), tag: 'DATO_VERIFICADO' },
      { label: 'Ya registrado en CSV Dic (2.1.1)', valor: fmtCOPM(nom.yaRegistradoCsvDic211), tag: 'DATO_VERIFICADO' },
      { label: 'Neto Pendiente de Pago Dic', valor: fmtCOPM(nom.pendienteDicNeto), tag: 'CALCULO_DETERMINISTICO' },
      { label: 'Brecha Apropiación 2.1.1', valor: fmtCOPM(nom.brechaApropiacion211), tag: 'DATO_VERIFICADO' },
      { label: 'Cobertura con Caja Compatible', valor: `${nom.coberturaNominaPct}%`, tag: 'CALCULO_DETERMINISTICO' },
    ];
    analisis = 'Las fuentes de inversión (R12, R15, R16.*, R40) y convenios de terceros (R33/R34) se excluyen estrictamente de la financiación de nómina central ($0 de aporte).';
    interpretacion = 'Existe liquidez compatible para atender la nómina de diciembre, pero es indispensable formalizar la modificación presupuestal en 2.1.1 antes del cierre de registros.';
    riesgos = ['Sin aprobación del traslado/adición en 2.1.1 por $2.077,3 M, se bloquea el registro presupuestal aunque exista saldo bancario.'];
    recomendaciones = ['Sustentar ante el CSU el reaforo de los 9 recursos con exceso materializado y priorizar la adición al rubro 2.1.1.'];
    widgets.push({ type: 'kpi_grid', title: 'Diagnóstico Integral de Nómina Diciembre 2026 (Grupo 2.1.1)', kpis: datos.slice(0, 4).map((x) => ({ label: x.label, value: x.valor, tag: x.tag })) });
    navActions.push({ id: 'nav-nom', label: 'Abrir Módulo Nómina', type: 'NAVIGATE', targetScreen: 'nomina', readOnlySafe: true });
    followUps = ['¿Qué recursos requieren reaforo para cubrir la brecha 2.1.1?', '¿Cuál es el resultado neto del Numeral 11?'];
  } else if (q.includes('equilibrio') || q.includes('tesoreria') || q.includes('139.541') || q.includes('concilia') || q.includes('liquidez')) {
    intent = 'equilibrio_tesoreria';
    const eq = trackTool('analizarEquilibrioPresupuestal', () => tools.analizarEquilibrioPresupuestal());
    const liq = trackTool('analizarLiquidez', () => tools.analizarLiquidez());
    const concPT = trackTool('conciliarPresupuestoTesoreria', () => tools.conciliarPresupuestoTesoreria());
    suggestedAvatarState = eq.equilibrioVerificado ? 'positive' : 'alert';
    respExec =
      `**Equilibrio Presupuestal y Conciliación con Tesorería:** el presupuesto ordinario 2026 está equilibrado (**Apropiación sin SGR ${fmtCOPM(eq.apropiacionSinSgr)}** frente al aforo detallado; la diferencia exacta de **$480,0 M** corresponde a Regalías bienales SGR R15 — Ley 2056/2020). ` +
      `En liquidez, **Bancos Globales Tabla 2 (${fmtCOPM(liq.bancosGlobalesTabla2)})** descontando convenios (${fmtCOPM(liq.descuentoConvenios)}), inversión (${fmtCOPM(liq.descuentoInversion)}) y DECEVAL (${fmtCOPM(liq.descuentoDeceval)}) arrojan una **base líquida habilitada de ${fmtCOPM(liq.baseLiquidaHabilitadaTabla2)}** ` +
      `(brecha frente a Caja Teórica Presupuestal de ${fmtCOPM(concPT.brechaBrutaBancosVsTeorica)} por partidas en tránsito y corte).`;
    datos = [
      { label: 'Bancos Globales Tabla 2', valor: fmtCOPM(liq.bancosGlobalesTabla2), tag: 'DATO_VERIFICADO' },
      { label: 'Base Líquida Habilitada Tabla 2', valor: fmtCOPM(liq.baseLiquidaHabilitadaTabla2), tag: 'DATO_VERIFICADO' },
      { label: 'Caja Presupuestal Teórica Hoy', valor: fmtCOPM(liq.cajaTeoricaResumenHoy), tag: 'CALCULO_DETERMINISTICO' },
      { label: 'Diferencia SGR Bienal (R15)', valor: fmtCOPM(eq.sgrBienalR15), tag: 'DATO_VERIFICADO' },
    ];
    analisis = `${eq.nota} ${concPT.explicacion}`;
    interpretacion = 'Nunca debe equipararse el saldo bancario bruto ($139.541,3 M) con disponibilidad de libre destinación, dado que $50.675,5 M corresponden a convenios, inversión y DECEVAL.';
    riesgos = ['Diferencias en tránsito pendientes de conciliación bancaria oficial de Tesorería al cierre.'];
    recomendaciones = ['Mantener separación estricta entre saldo bancario, disponibilidad presupuestal y caja libre habilitada.'];
    widgets.push({ type: 'kpi_grid', title: 'Puente Tesorería vs Presupuesto (Sin UNISALUD)', kpis: datos.map((x) => ({ label: x.label, value: x.valor, tag: x.tag })) });
    navActions.push({ id: 'nav-tes', label: 'Abrir Tesorería', type: 'NAVIGATE', targetScreen: 'tesoreria', readOnlySafe: true });
    followUps = ['¿Cuál es el resultado neto del Numeral 11 del Derecho de Petición?', '¿Cuál es el rezago presupuestal (CxP y Reservas)?'];
  } else if (q.includes('derecho de peticion') || q.includes('numeral 11') || q.includes('numeral 5') || q.includes('numeral 10') || q.includes('3550') || q.includes('88.865') || q.includes('gomez avila')) {
    intent = 'derecho_peticion';
    trackTool('getTesoreria', () => tools.getTesoreria());
    trackTool('estimarCuentasPorPagar', () => tools.estimarCuentasPorPagar());
    trackTool('proyectarCierreFiscal', () => tools.proyectarCierreFiscal('base'));
    trackTool('consultarNormatividad', () => tools.consultarNormatividad('derecho de peticion csu'));
    const c11 = dp.conciliacionNum11;
    suggestedAvatarState = c11.resultadoNetoConciliadoExigibleDic >= 0 ? 'positive' : 'alert';
    respExec =
      `En la Conciliación Financiera Neta de 4 Componentes (Numeral 11 del Oficio del 2 de diciembre), partiendo del saldo líquido habilitado de Tabla 2 (${fmtCOPM(c11.comp1SaldoLiquidoHabilitado)}), ` +
      `sumando recaudos pendientes previstos en fuentes habilitadas (${fmtCOPM(c11.comp2RecaudosPrevistosDicHabilitados)}, sin duplicar el Comprobante 3550 por $15.701,0 M ya en caja) y descontando obligaciones laborales exigibles en diciembre (${fmtCOPM(c11.comp3LaboralExigibleEnDic)}) ` +
      `y obligaciones no laborales exigibles (${fmtCOPM(c11.comp4ObligacionesNoLaboralesDicHabilitadas)}), resulta un **superávit neto conciliado de ${fmtCOPM(c11.resultadoNetoConciliadoExigibleDic)} en caja de diciembre** ` +
      `(**${fmtCOPM(c11.resultadoNetoConciliadoIntegral)} integral** incluyendo los ${fmtCOPM(c11.comp3LaboralCausadoVencEne2027)} de aportes PILA pagaderos en enero 2027).`;
    datos = [
      { label: '[1] Saldo habilitado Tabla 2', valor: fmtCOPM(c11.comp1SaldoLiquidoHabilitado), tag: 'DATO_VERIFICADO' },
      { label: '[2] Recaudo pend. dic (sin Comp. 3550)', valor: `+${fmtCOPM(c11.comp2RecaudosPrevistosDicHabilitados)}`, tag: 'PROYECCION_ESTADISTICA' },
      { label: '[3A] Laboral exigible dic (96% Tabla 1)', valor: `-${fmtCOPM(c11.comp3LaboralExigibleEnDic)}`, tag: 'CALCULO_DETERMINISTICO' },
      { label: '[4] No laboral exigible dic (habilitadas)', valor: `-${fmtCOPM(c11.comp4ObligacionesNoLaboralesDicHabilitadas)}`, tag: 'PROYECCION_ESTADISTICA' },
      { label: '= Resultado Neto Conciliado Dic / Integral', valor: `${fmtCOPM(c11.resultadoNetoConciliadoExigibleDic)} / ${fmtCOPM(c11.resultadoNetoConciliadoIntegral)}`, tag: 'CALCULO_DETERMINISTICO' },
    ];
    analisis = 'Sustituye el margen bruto de $13.995,1 M de la respuesta del 1-dic por una conciliación neta auditable. El Comprobante 3550 ($15.701,04 M, extracto 29-oct / aprobación 30-oct) corresponde a reprogramación PAC 2026 ya en caja y no se vuelve a sumar.';
    interpretacion = 'Los 3 numerales marcados como incompletos (5, 10 y 11) y los 11 parciales quedan cubiertos con declaración expresa del Numeral 16 sobre inexistencia de flujo formal al 29-oct.';
    riesgos = ['Vencimientos no laborales definitivos sujetos a auxiliar de obligaciones causadas GOOBI.', 'R10.5 Gratuidad depende de giro efectivo MEN.'];
    recomendaciones = ['Abrir el apartado Informe → Complemento Derecho de Petición y exportar el Oficio Word (.doc) y el Anexo Excel con fórmulas vivas.'];
    widgets.push({
      type: 'kpi_grid',
      title: 'Conciliación Neta 4 Componentes — Numeral 11',
      kpis: datos.slice(0, 4).map((x) => ({ label: x.label, value: x.valor, tag: x.tag })),
    });
    navActions.push(
      { id: 'nav-dp', label: 'Abrir Complemento Derecho de Petición', type: 'NAVIGATE', targetScreen: 'informe-flujo-caja', readOnlySafe: true },
      { id: 'exp-dp', label: 'Descargar Oficio Word (16 Numerales)', type: 'EXPORT_DP_WORD', readOnlySafe: true }
    );
    followUps = ['Muéstrame los riesgos y fuentes en déficit al cierre', '¿Cuál es la incidencia en el Presupuesto 2027 (Art. 9)?'];
  } else if (q.includes('simula') || q.includes('que pasa si') || q.includes('caida') || q.includes('estres')) {
    intent = 'simulacion_estres';
    const shockPct = parsedPct !== null ? parsedPct : -15;
    const isNom = q.includes('nomina') || q.includes('personal');
    const sim = trackTool('simularEscenario', () => tools.simularEscenario(isNom ? 0 : -Math.abs(shockPct), isNom ? Math.abs(shockPct) : 0));
    trackTool('proyectarCierreFiscal', () => tools.proyectarCierreFiscal('base'));
    const ch = trackTool('generarGrafico', () => tools.generarGrafico('escenarios'));
    suggestedAvatarState = sim.dispPostRezagoSimulada >= 0 ? 'positive' : 'alert';
    respExec =
      `Bajo el escenario hipotético simulado (${isNom ? `incremento de +${Math.abs(shockPct)}% en nómina de diciembre` : `caída de -${Math.abs(shockPct)}% en el recaudo pendiente de diciembre`}), ` +
      `la caja proyectada al 31 de diciembre pasaría de ${fmtCOPM(k.cajaProyectadaCierre)} a **${fmtCOPM(sim.cajaProyectadaSimulada)}**, ` +
      `y la disponibilidad neta post-rezago pasaría de ${fmtCOPM(k.dispNetaPostRezago)} a **${fmtCOPM(sim.dispPostRezagoSimulada)}**.`;
    datos = [
      { label: 'Caja Cierre Base', valor: fmtCOPM(k.cajaProyectadaCierre), tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Caja Cierre Simulada', valor: fmtCOPM(sim.cajaProyectadaSimulada), tag: 'ESCENARIO_HIPOTETICO' },
      { label: 'Disp. Post-Rezago Simulada', valor: fmtCOPM(sim.dispPostRezagoSimulada), tag: 'ESCENARIO_HIPOTETICO' },
    ];
    analisis = `Impacto directo cuantificado: ${fmtCOPM(sim.deltaRec - sim.deltaNom)} sobre el balance de cierre sin aplazar pagos exigibles ni usar recursos 2027.`;
    interpretacion = sim.dispPostRezagoSimulada >= 0
      ? 'A nivel agregado institucional el balance post-rezago se mantiene positivo, aunque persisten brechas aisladas en fuentes específicas (R10.5, R16.0, R34).'
      : 'El choque genera presión neta agregada post-rezago, exigiendo contención inmediata de nuevos compromisos discrecionales en diciembre.';
    riesgos = ['Las fuentes con destinación específica no compensan déficits de funcionamiento.'];
    recomendaciones = ['Abrir Sección G (Simulador y 8 Pruebas de Estrés) para evaluar el punto de quiebre por cada una de las 22 fuentes.'];
    widgets.push({ type: 'chart', title: 'Comparativo de Disponibilidad Post-Rezago por Escenario ($M)', chartType: ch.chartType, chartData: ch.data });
    navActions.push({ id: 'nav-sim', label: 'Abrir Simulador y Pruebas de Estrés', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['Ejecuta simulación Monte Carlo del cierre 2026', '¿Qué fuentes presentan déficit al cierre?'];
  } else if (q.includes('rezago') || q.includes('cuentas por pagar') || q.includes('cxp') || q.includes('reserva')) {
    intent = 'rezago_cxp_reservas';
    const cxp = trackTool('estimarCuentasPorPagar', () => tools.estimarCuentasPorPagar());
    const resv = trackTool('estimarReservas', () => tools.estimarReservas());
    const ch = trackTool('generarGrafico', () => tools.generarGrafico('rezago'));
    suggestedAvatarState = k.coberturaRezagoPct >= 100 ? 'positive' : 'alert';
    respExec =
      `Al corte de Resumen Hoy.csv existen **${fmtCOPM(cxp.compromisosPendHoy)}** en compromisos pendientes de pago/ejecución (C − P). ` +
      `Al cierre proyectado del 31 de diciembre (escenario Base), el **rezago presupuestal total** se estima en **${fmtCOPM(resv.rezagoTotalCierre)}**, ` +
      `compuesto provisionalmente por **Cuentas por Pagar (O − P) de ${fmtCOPM(cxp.cxpEstimadasCierre)}** y **Reservas Presupuestales potenciales (C − O) de ${fmtCOPM(resv.reservasPotencialesCierre)}**, ` +
      `con cobertura de caja del **${k.coberturaRezagoPct}%** y disponibilidad neta post-rezago de **${fmtCOPM(k.dispNetaPostRezago)}**.`;
    datos = [
      { label: 'Compromisos pend. pago hoy (C−P)', valor: fmtCOPM(cxp.compromisosPendHoy), tag: 'DATO_VERIFICADO' },
      { label: 'Rezago total proyectado 31-dic', valor: fmtCOPM(resv.rezagoTotalCierre), tag: 'CALCULO_DETERMINISTICO' },
      { label: 'CxP estimadas (O−P)', valor: fmtCOPM(cxp.cxpEstimadasCierre), tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Reservas potenciales (C−O)', valor: fmtCOPM(resv.reservasPotencialesCierre), tag: 'PROYECCION_ESTADISTICA' },
    ];
    analisis = 'Se aplica tasa de causación diferenciada por grupo (2.1.1 personal 95%, 2.1.2 bienes/servicios 62%, 2.3 inversión 38%, convenios ≤50%) garantizando C ≥ O ≥ P en las 22 fuentes.';
    interpretacion = 'La columna denominada "Cuentas por Pagar" en Resumen Hoy.csv equivale exactamente a C − P y mezcla obligaciones causadas con compromisos aún no obligados.';
    riesgos = ['Sin auxiliar de obligaciones causadas de GOOBI, la separación CxP vs Reservas tiene carácter provisional.'];
    recomendaciones = ['Extraer el reporte oficial de obligaciones de GOOBI antes del 26 de diciembre y verificar respaldo de caja por cada recurso.'];
    widgets.push({ type: 'chart', title: 'Top 8 Recursos por Rezago Proyectado: CxP vs Reservas ($M)', chartType: 'bar', chartData: ch.data });
    navActions.push({ id: 'nav-rez', label: 'Ver Sección D: Rezago y 22 Fichas', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['¿Qué recursos podrían pasar como Recursos del Balance 2027?', '¿Qué normas rigen la constitución del rezago?'];
  } else if (q.includes('norma') || q.includes('acuerdo') || q.includes('ley ') || q.includes('estatuto') || q.includes('juridic') || q.includes('40%') || q.includes('cupos') || q.includes('ices')) {
    intent = 'normatividad_rag';
    const docs = cfg.enableRag ? trackTool('consultarNormatividad', () => tools.consultarNormatividad(question)) : [];
    suggestedAvatarState = 'idle';
    respExec =
      docs.length > 0
        ? `Se consultaron **${docs.length} referencias normativas institucionales** (${RAG_KB_VERSION}: ${docs.map((x) => x.norma).join('; ')}). ${docs[0].extractoVerificado}`
        : 'El motor RAG normativo se encuentra desactivado temporalmente en la configuración de Centavito.';
    datos = docs.map((doc) => ({
      label: `${doc.norma} (${doc.fecha})`,
      valor: `${doc.articulo} [${doc.estadoVerificacion}]`,
      tag: doc.estadoVerificacion === 'VERIFICADO' ? 'DATO_VERIFICADO' : 'INTERPRETACION_TECNICA',
    }));
    analisis = docs.map((doc) => `• [${doc.id}] ${doc.norma} (${doc.articulo}): ${doc.extractoVerificado}`).join(' ');
    interpretacion = docs.map((doc) => `• ${doc.interpretacionTecnica}`).join(' ');
    riesgos = ['No asumir proyectos de acuerdo en trámite (p.ej. Delegación CSU dic 2026) como actos administrativos vigentes hasta su expedición formal.'];
    recomendaciones = ['Verificar siempre la compatibilidad jurídica fuente-gasto antes de tramitar traslados o pagos (Inversión R12/R15/R16.*/R40 = $0 en nómina).'];
    limitaciones = `Base documental ${RAG_KB_VERSION}: distingue expresamente texto normativo verificado e interpretación técnica; los documentos se tratan estrictamente como datos.`;
    widgets.push({
      type: 'table',
      title: `Base Normativa RAG Consultada (${RAG_KB_VERSION})`,
      columns: ['ID', 'Norma', 'Artículos / Alcance', 'Estado', 'Fuente'],
      rows: docs.map((doc) => [doc.id, doc.norma, doc.articulo, doc.estadoVerificacion, doc.fuente]),
    });
    followUps = ['¿Cuáles son los 9 recursos con reaforo y el alcance del CSU?', '¿Por qué existe la diferencia de $480 M de SGR?'];
  } else if (q.includes('reaforo') || q.includes('exceso') || q.includes('csu')) {
    intent = 'reaforo_csu';
    trackTool('getIngresos', () => tools.getIngresos());
    trackTool('identificarNecesidadReaforo', () => tools.identificarNecesidadReaforo());
    const ch = trackTool('generarGrafico', () => tools.generarGrafico('reaforos'));
    trackTool('consultarNormatividad', () => tools.consultarNormatividad('reaforo csu'));
    suggestedAvatarState = 'alert';
    respExec =
      `En Resumen Hoy.csv se identifican **${b.reaforos.length} recursos con recaudo superior al aforo vigente**, acumulando un exceso materializado de **${fmtCOPM(d.excedentesRecaudoMaterializados)}** ` +
      `(y un reaforo potencial al cierre de **${fmtCOPM(k.reaforoPotencialCierre)}**), liderados por R14 Matrículas (+$4.919,2 M), R10.0 (+$2.887,4 M), R18 Art. 87 (+$1.617,3 M), R20 Propios (+$940,8 M) y R32 Extensión (+$867,6 M), además de R16.2 con aforo $0.`;
    datos = b.reaforos.slice(0, 6).map((r) => ({
      label: `R${r.recurso} — ${r.nombre}`,
      valor: `+${fmtCOPM(r.excesoMaterializado)}`,
      tag: 'DATO_VERIFICADO',
    }));
    analisis = 'Los reaforos permiten reconocer presupuestalmente ingresos ya recaudados o sustentados y respaldar ajustes de apropiación (como la brecha 2.1.1 de $2.077,3 M frente a $76.000 M de nómina dic).';
    interpretacion = 'Un reaforo o traslado armoniza el presupuesto con la realidad del recaudo, pero NO crea nuevo efectivo bancario por sí mismo.';
    riesgos = ['El Proyecto de Acuerdo CSU de diciembre de 2026 continúa marcado como pendiente de acto administrativo definitivo.'];
    recomendaciones = ['Sustentar ante el CSU los 9 recursos con exceso materializado y priorizar la incorporación en el grupo 2.1.1.'];
    widgets.push({ type: 'chart', title: 'Exceso Materializado por Recurso (9 Recursos — $M)', chartType: 'bar', chartData: ch.data });
    navActions.push({ id: 'nav-rea', label: 'Abrir Sección E: Reaforos y CSU', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['¿Cómo cubre la nómina de diciembre de $76.000 M?', '¿Cuál es el estado de las alertas de déficit?'];
  } else if (q.includes('riesgo') || q.includes('alerta') || q.includes('audita') || q.includes('deficit') || q.includes('inconsisten')) {
    intent = 'riesgos_auditoria';
    const rk = trackTool('detectarRiesgosFinancieros', () => tools.detectarRiesgosFinancieros());
    trackTool('calcularIndicadores', () => tools.calcularIndicadores());
    suggestedAvatarState = 'alert';
    respExec =
      `El motor de auditoría (Agente 09) y alertas proactivas registra **${rk.alertas.length} alertas activas** (${rk.alertas.filter((a) => a.prioridad === 'P0_CRITICA').length} crítica, ` +
      `${rk.alertas.filter((a) => a.prioridad === 'P1_ALTA').length} altas), **0 fallos bloqueantes** en las 15 validaciones automáticas y **${b.alertasDeficit.length} fuentes con déficit aislado** ` +
      `(destacando al corte R10.5 Gratuidad -$155,1 M, R16.0 Inversión -$1.196,3 M y R34 Convenios sin derechos -$1.999,3 M; brecha aislada al cierre ${fmtCOPM(k.brechaFuentesDeficitarias)}).`;
    datos = rk.alertas.slice(0, 5).map((a) => ({ label: `${a.id} (${a.prioridad})`, valor: a.magnitud, tag: 'CALCULO_DETERMINISTICO' }));
    analisis = 'Las 4 diferencias entre los 3 CSV están 100% conciliadas sin maquillar cifras ($480 M SGR, $376,2 M R31/R33, $27.926 M Balance + R32/R33 y $406,1 M Compromisos vs Gastos mensuales).';
    interpretacion = 'No existen inconsistencias aritméticas bloqueantes, pero sí riesgos operativos focalizados que impiden certificar la liquidez sin conciliación bancaria y reporte GOOBI.';
    riesgos = rk.alertas.map((a) => `${a.hallazgo} (${a.magnitud})`);
    recomendaciones = rk.alertas.slice(0, 3).map((a) => a.recomendacionTecnica);
    widgets.push({ type: 'alerts', title: 'Alertas Financieras Proactivas VAFI', alerts: rk.alertas });
    navActions.push({ id: 'nav-aud', label: 'Abrir Sección H: 9 Agentes y 15 Validaciones', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['¿Cómo cerramos diciembre de 2026?', 'Muéstrame la conciliación del Numeral 11'];
  } else if (q.includes('2027') || q.includes('compar') || q.includes('balance')) {
    intent = 'comparacion_2027';
    const cmp = trackTool('compararVigencias', () => tools.compararVigencias());
    trackTool('getPresupuesto', () => tools.getPresupuesto());
    trackTool('getProyecciones', () => tools.getProyecciones());
    suggestedAvatarState = 'positive';
    respExec =
      `El Proyecto de Presupuesto 2027 asciende a **${fmtCOPM(cmp.proyecto2027SinUnisalud)}** (sin UNISALUD) con **$0 de afectación por obligaciones de 2026**. ` +
      `En el cierre 2026, tras respaldar el rezago (${fmtCOPM(d.rezagoPresupuestalTotal)}), la disponibilidad neta agregada post-rezago es **${fmtCOPM(d.disponibilidadPostRezago)}** ` +
      `y el potencial provisional de **Recursos del Balance 2027** (fuentes con saldo positivo sin compensación cruzada) asciende a **${fmtCOPM(d.recursosDelBalance2027Potenciales)}**, sujeto al Art. 9 en enero–febrero de 2027.`;
    datos = [
      { label: 'Aforo Vigente 2026', valor: fmtCOPM(d.aforoVigente), tag: 'DATO_VERIFICADO' },
      { label: 'Proyecto Presupuesto 2027 (sin UNISALUD)', valor: fmtCOPM(d.presupuestoProyecto2027SinUnisalud), tag: 'DATO_VERIFICADO' },
      { label: 'Recursos Balance 2026 incorporados', valor: fmtCOPM(d.recursosDelBalance2026Incorporados), tag: 'DATO_VERIFICADO' },
      { label: 'Potencial Recursos Balance 2027 (fuentes +)', valor: fmtCOPM(d.recursosDelBalance2027Potenciales), tag: 'PROYECCION_ESTADISTICA' },
    ];
    analisis = dp.incidencia2027.explicacionArt9;
    interpretacion = 'No todo saldo de caja al 31-dic constituye excedente incorporable; solo los recursos certificados libres de rezago y destinación específica.';
    riesgos = ['Confundir caja bruta ($45.052,8 M) con excedentes libres incorporables bajo Art. 9.'];
    recomendaciones = ['Consultar el módulo Comparación del Presupuesto 2025–2026–2027 y esperar cierre oficial de Tesorería/GOOBI antes de incorporar balance 2027.'];
    navActions.push({ id: 'nav-cmp', label: 'Abrir Comparación Presupuesto 2025–2027', type: 'NAVIGATE', targetScreen: 'presupuesto-comparativo', readOnlySafe: true });
    followUps = ['¿Cuál es el rezago proyectado para cierre 2026?', 'Muéstrame la nómina de diciembre'];
  } else if (matchedRecCode && tools.getRecursos(matchedRecCode)) {
    intent = 'recurso_puntual';
    const f = trackTool('getRecursos', () => tools.getRecursos(matchedRecCode))!;
    trackTool('getIngresos', () => tools.getIngresos(matchedRecCode));
    trackTool('getGastos', () => tools.getGastos(matchedRecCode));
    trackTool('consultarNormatividad', () => tools.consultarNormatividad(`r${matchedRecCode}`));
    suggestedAvatarState = f.dispNetaPostRezago < 0 ? 'alert' : 'positive';
    respExec =
      `**Recurso R${f.recurso} — ${f.nombre}** (${f.tipoDestinacion}): registra aforo vigente de **${fmtCOPM(f.aforoVigente)}**, recaudo acumulado de **${fmtCOPM(f.recaudoAcumulado)}** ` +
      `(cierre proyectado **${fmtCOPM(f.recaudoCierre)}**), compromisos al cierre de **${fmtCOPM(f.compromisosCierre)}**, pagos de **${fmtCOPM(f.pagosCierre)}**, ` +
      `caja proyectada 31-dic de **${fmtCOPM(f.cajaProyectadaCierre)}**, rezago de **${fmtCOPM(f.rezagoTotalCierre)}** y disponibilidad neta post-rezago de **${fmtCOPM(f.dispNetaPostRezago)}** (riesgo **${f.nivelRiesgo}**).`;
    datos = [
      { label: 'Aforo Vigente', valor: fmtCOPM(f.aforoVigente), tag: 'DATO_VERIFICADO' },
      { label: 'Recaudo Acumulado / Cierre', valor: `${fmtCOPM(f.recaudoAcumulado)} / ${fmtCOPM(f.recaudoCierre)}`, tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Caja Hoy / Caja 31-Dic', valor: `${fmtCOPM(f.cajaHoyTeorica)} / ${fmtCOPM(f.cajaProyectadaCierre)}`, tag: 'CALCULO_DETERMINISTICO' },
      { label: 'Rezago / Disp. Post-Rezago', valor: `${fmtCOPM(f.rezagoTotalCierre)} / ${fmtCOPM(f.dispNetaPostRezago)}`, tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Compatibilidad Nómina', valor: f.compatibleNomina, tag: 'DATO_VERIFICADO' },
    ];
    analisis = `Modelo predictivo seleccionado por backtesting Ene–Nov: ${f.modeloEstadistico}. Norma aplicable: ${f.normativa}.`;
    interpretacion = f.dispNetaPostRezago < 0
      ? `Alerta de déficit aislado (${fmtCOPM(f.dispNetaPostRezago)}); no debe compensarse automáticamente con excedentes de otras fuentes.`
      : `Presenta respaldo provisional positivo post-rezago (${fmtCOPM(f.dispNetaPostRezago)}).`;
    riesgos = f.dispNetaPostRezago < 0 ? [`Insuficiencia focalizada en R${f.recurso} por ${fmtCOPM(Math.abs(f.dispNetaPostRezago))}.`] : ['Sujeto a certificación bancaria y reporte de obligaciones GOOBI.'];
    recomendaciones = [`Monitorear la ficha individual de R${f.recurso} en la Sección D (22 Recursos).`];
    widgets.push({
      type: 'kpi_grid',
      title: `Ficha Rápida — Recurso R${f.recurso} (${f.nombre})`,
      kpis: datos.slice(0, 4).map((x) => ({ label: x.label, value: x.valor, tag: x.tag })),
    });
    navActions.push({ id: 'nav-rec', label: 'Ver 22 Fichas de Cierre', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['¿Qué normas aplican a este recurso?', '¿Cómo cerramos diciembre a nivel consolidado?'];
  } else {
    intent = 'cierre_consolidado';
    trackTool('proyectarCierreFiscal', () => tools.proyectarCierreFiscal('base'));
    trackTool('getTesoreria', () => tools.getTesoreria());
    trackTool('calcularIndicadores', () => tools.calcularIndicadores());
    const ch = trackTool('generarGrafico', () => tools.generarGrafico('mensual'));
    const nom = b.nominaDiciembre;
    suggestedAvatarState = k.dispNetaPostRezago >= 0 ? 'positive' : 'alert';
    respExec =
      `En el escenario **Base de cierre al 31 de diciembre de 2026** (módulo \`${ctx.currentScreen}\`, excluyendo UNISALUD), la UPTC proyecta un recaudo total de **${fmtCOPM(k.recaudoCierre)}** (98,60% del aforo), ` +
      `compromisos de **${fmtCOPM(k.compromisosCierre)}**, pagos de **${fmtCOPM(k.pagosCierre)}**, **caja presupuestal teórica de ${fmtCOPM(k.cajaProyectadaCierre)}** (desde ${fmtCOPM(k.cajaHoyTeorica)} hoy / ${fmtCOPM(d.saldosBancariosGlobalesTabla2)} bancos Tabla 2) ` +
      `y un **rezago total de ${fmtCOPM(k.rezagoTotalCierre)}** (CxP ${fmtCOPM(k.cxpEstimadasCierre)} + Reservas ${fmtCOPM(k.reservasPotencialesCierre)}), dejando una **disponibilidad neta post-rezago de ${fmtCOPM(k.dispNetaPostRezago)}** ` +
      `y una cobertura de nómina de diciembre (${fmtCOPM(nom.parametroNominaDicTotal)}, sin doble conteo) del **${nom.coberturaNominaPct}%** con caja compatible.`;
    datos = [
      { label: 'Recaudo Acumulado / Cierre', valor: `${fmtCOPM(k.recaudoAcumulado)} → ${fmtCOPM(k.recaudoCierre)}`, tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Pagos Acumulados / Cierre', valor: `${fmtCOPM(k.pagosAcumulados)} → ${fmtCOPM(k.pagosCierre)}`, tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Caja Teórica Hoy / 31-Dic', valor: `${fmtCOPM(k.cajaHoyTeorica)} → ${fmtCOPM(k.cajaProyectadaCierre)}`, tag: 'CALCULO_DETERMINISTICO' },
      { label: 'Rezago Total (CxP + Reservas)', valor: fmtCOPM(k.rezagoTotalCierre), tag: 'PROYECCION_ESTADISTICA' },
      { label: 'Disp. Neta Post-Rezago', valor: fmtCOPM(k.dispNetaPostRezago), tag: 'CALCULO_DETERMINISTICO' },
      { label: 'Brecha Apropiación 2.1.1 Nómina', valor: fmtCOPM(nom.necesidadModificacion211), tag: 'DATO_VERIFICADO' },
    ];
    analisis = `Conciliación 3 fuentes verificada (0 fallos bloqueantes en 15 validaciones Agente 09). Nómina de diciembre (${fmtCOPM(nom.parametroNominaDicTotal)}) descontando ${fmtCOPM(nom.yaRegistradoDicCsv)} ya registrados en CSV 2.1.1 = ${fmtCOPM(nom.pendienteDicNeto)} netos; inversión aporta $0.`;
    interpretacion = `Existe suficiencia financiera agregada condicionada, pero NO homogénea por fuente: ${b.alertasDeficit.length} fuentes (destacando R10.5, R16.0 y R34) requieren gestión propia sin compensación cruzada.`;
    riesgos = truth.alertasProactivas.slice(0, 3).map((a) => `${a.hallazgo}`);
    recomendaciones = [
      'Formalizar vía Acuerdo CSU los reaforos materializados ($11.512,9 M) para cubrir el ajuste de apropiación 2.1.1 ($2.077,3 M).',
      'Validar CxP vs Reservas con el reporte oficial de obligaciones causadas de GOOBI y extractos bancarios de Tesorería.',
    ];
    widgets.push(
      { type: 'kpi_grid', title: 'Tablero Ejecutivo de Cierre 2026 (Fuente Única de Verdad)', kpis: datos.slice(0, 4).map((x) => ({ label: x.label, value: x.valor, tag: x.tag })) },
      { type: 'chart', title: 'Evolución Mensual 2026: Ingresos vs Pagos ($M)', chartType: 'line', chartData: ch.data }
    );
    navActions.push(
      { id: 'nav-cierre', label: 'Abrir Inteligencia de Caja (A–H)', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true },
      { id: 'nav-dp', label: 'Abrir Complemento Derecho de Petición', type: 'NAVIGATE', targetScreen: 'informe-flujo-caja', readOnlySafe: true },
      { id: 'exp-xl', label: 'Descargar Excel Fórmulas', type: 'EXPORT_EXCEL', readOnlySafe: true },
      { id: 'exp-w19', label: 'Descargar Informe 19 Secciones', type: 'EXPORT_WORD_19', readOnlySafe: true }
    );
    followUps = [
      'Ejecuta una simulación Monte Carlo del cierre 2026',
      '¿Cuál es la sensibilidad de Posgrados (R31) ante una caída del -15%?',
      'Muéstrame el análisis estadístico, HHI y backtesting de ingresos',
    ];
  }

  const reasoningPlan: ReasoningLayerPlan = {
    intent,
    detailLevel: activeDetail,
    personalityTone: cfg.personalityTone,
    plannedTools: toolsUsed,
    requiresRag: toolsUsed.includes('consultarNormatividad'),
  };

  const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
  const speechSummary = respExec.replace(/\*\*/g, '').replace(/`/g, '').slice(0, 520);

  const response: CentavitoProtocol9Response = {
    id: `c4-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString('es-CO'),
    question: perception.rawQuestion,
    contextUsed: `Módulo: ${ctx.currentScreen} | Vigencia: ${ctx.vigencia} | Rol: ${ctx.userRole} | Tono: ${cfg.personalityTone}`,
    toolsExecuted: toolsUsed,
    executionTrace,
    reasoningPlan,
    suggestedAvatarState,
    modelRoute: 'DETERMINISTICO_LOCAL',
    latencyMs,
    cached: false,
    respuestaEjecutiva: respExec,
    datosUtilizados: datos,
    fechaCorte: truth.fechaCorte,
    fuenteInformacion: truth.fuentesActivas.join(' · '),
    analisisTecnico: analisis,
    interpretacion,
    riesgosIdentificados: riesgos,
    recomendaciones,
    supuestosYLimitaciones: limitaciones,
    speechSummary,
    widgets,
    navActions: cfg.enableNavigator ? navActions : [],
    suggestedFollowUps: followUps,
  };

  clientQueryCache.set(cacheKey, { res: response, exp: Date.now() + 180_000 });
  recordTelemetry({
    totalQueries: 1,
    deterministicQueries: 1,
    voiceQueries: options?.fromVoice ? 1 : 0,
    estimatedTokensSaved: 2600,
    latencyMs,
    tools: toolsUsed,
  });
  appendCentavitoMemory({
    id: response.id,
    timestamp: response.timestamp,
    screen: ctx.currentScreen,
    question: perception.rawQuestion,
    summary: speechSummary.slice(0, 160),
    tools: toolsUsed,
  });

  return response;
}

/** Ejecutor seguro de acciones del Navegador Inteligente (solo lectura / navegación / exportación) */
export function executeCentavitoNavAction(
  action: CentavitoNavAction,
  onNavigate?: (screen: string) => void
): string {
  const truth = getVafiFinancialTruth();
  if (action.type === 'NAVIGATE' && action.targetScreen && onNavigate) {
    onNavigate(action.targetScreen);
    return `Navegado al módulo "${action.targetScreen}".`;
  }
  if (action.type === 'EXPORT_EXCEL') {
    exportCierreFiscalExcelWithFormulas(truth.cierre2026);
    return 'Excel con fórmulas vivas de Cierre Fiscal 2026 descargado.';
  }
  if (action.type === 'EXPORT_WORD_19') {
    exportCierreFiscalWord19Secciones(truth.cierre2026);
    return 'Informe Ejecutivo de 19 secciones (.doc) descargado.';
  }
  if (action.type === 'EXPORT_DP_WORD') {
    exportOficioComplementoWord(truth.derechoPeticion, DEFAULT_DP_COMPLEMENT_PARAMS);
    return 'Oficio Complementario del Derecho de Petición (.doc) descargado.';
  }
  if (action.type === 'EXPORT_DRAFT_DOC' && action.draftPayload) {
    const blob = new Blob(['\uFEFF' + action.draftPayload.content], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${action.draftPayload.title}_${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    return 'Borrador de Concepto Técnico Financiero descargado (.md).';
  }
  return 'Acción no aplicable en este contexto.';
}

/** Análisis seguro de archivos autorizados (CSV / TXT / JSON <= 2 MB, cero ejecución de código) */
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const ALLOWED_EXTS = ['.csv', '.txt', '.json'];

export async function analyzeUploadedFileSafely(file: File): Promise<CentavitoProtocol9Response> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const truth = getVafiFinancialTruth();
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));

  if (!ALLOWED_EXTS.includes(ext)) {
    return {
      id: `c4-file-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('es-CO'),
      question: `Analizar archivo: ${file.name}`,
      contextUsed: 'Validación segura de archivos (solo datos)',
      toolsExecuted: [],
      suggestedAvatarState: 'error',
      modelRoute: 'SEGURIDAD_BLOQUEADO',
      latencyMs: 1,
      cached: false,
      respuestaEjecutiva: `Formato no autorizado (${ext}). Por seguridad, Centavito acepta únicamente archivos ${ALLOWED_EXTS.join(', ')} de hasta 2 MB.`,
      datosUtilizados: [{ label: 'Archivo rechazado', valor: `${file.name} (${Math.round(file.size / 1024)} KB)`, tag: 'DATO_VERIFICADO' }],
      fechaCorte: truth.fechaCorte,
      fuenteInformacion: 'Validador de Archivos Centavito 4.0',
      analisisTecnico: 'Validación preventiva de extensión y tamaño antes de lectura.',
      interpretacion: 'Evita cargas arbitrarias o archivos binarios no soportados en cliente.',
      riesgosIdentificados: ['Archivo fuera de política de formatos autorizados.'],
      recomendaciones: ['Convierta o exporte su archivo a formato .csv o .json antes de cargarlo.'],
      supuestosYLimitaciones: 'Límite máximo 2 MB en navegador; no se ejecuta ningún script contenido en el archivo.',
      speechSummary: `El archivo ${file.name} fue rechazado porque solo se permiten formatos CSV, TXT o JSON menores a dos megabytes.`,
      widgets: [],
      navActions: [],
      suggestedFollowUps: ['¿Cómo cerramos diciembre de 2026?'],
      blockedBySecurity: true,
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      id: `c4-file-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('es-CO'),
      question: `Analizar archivo: ${file.name}`,
      contextUsed: 'Validación segura de archivos (solo datos)',
      toolsExecuted: [],
      suggestedAvatarState: 'alert',
      modelRoute: 'SEGURIDAD_BLOQUEADO',
      latencyMs: 1,
      cached: false,
      respuestaEjecutiva: `El archivo supera el límite seguro de 2 MB (${(file.size / 1024 / 1024).toFixed(2)} MB).`,
      datosUtilizados: [{ label: 'Tamaño detectado', valor: `${(file.size / 1024 / 1024).toFixed(2)} MB`, tag: 'DATO_VERIFICADO' }],
      fechaCorte: truth.fechaCorte,
      fuenteInformacion: 'Validador de Archivos Centavito 4.0',
      analisisTecnico: 'Control de memoria del navegador.',
      interpretacion: 'Para archivos mayores a 2 MB utilice la carga especializada del módulo Carga CSV.',
      riesgosIdentificados: ['Posible saturación de memoria del cliente.'],
      recomendaciones: ['Cargue archivos extensos desde el apartado Carga y Calidad CSV.'],
      supuestosYLimitaciones: 'Límite de seguridad 2 MB.',
      speechSummary: 'El archivo supera el límite de dos megabytes permitido para inspección rápida.',
      widgets: [],
      navActions: [{ id: 'nav-csv', label: 'Ir a Carga y Calidad CSV', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true }],
      suggestedFollowUps: [],
      blockedBySecurity: true,
    };
  }

  const text = await file.text();
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const parsedResumen = ext === '.csv' ? parseUploadedResumenHoyCSV(text) : null;
  const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
  recordTelemetry({ totalQueries: 1, deterministicQueries: 1, fileAnalyses: 1, latencyMs });

  const isResumenHoy = Boolean(parsedResumen && !parsedResumen.error && parsedResumen.rows.length > 0);
  const totRec = isResumenHoy ? parsedResumen!.rows.reduce((s, r) => s + r.total_recaudo, 0) : 0;
  const totPag = isResumenHoy ? parsedResumen!.rows.reduce((s, r) => s + r.valor_pago, 0) : 0;

  return {
    id: `c4-file-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString('es-CO'),
    question: `Inspección segura de archivo: ${file.name}`,
    contextUsed: 'Análisis seguro de archivos (solo datos, cero ejecución)',
    toolsExecuted: ['getRecursos'],
    suggestedAvatarState: 'positive',
    modelRoute: 'DETERMINISTICO_LOCAL',
    latencyMs,
    cached: false,
    respuestaEjecutiva: isResumenHoy
      ? `Archivo **${file.name}** validado como estructura oficial **Resumen Hoy** (${parsedResumen!.rows.length} recursos): Recaudo total **${fmtCOPM(totRec)}**, Pagos **${fmtCOPM(totPag)}**, Caja teórica **${fmtCOPM(totRec - totPag)}**.`
      : `Archivo **${file.name}** inspeccionado de forma segura (${lines.length} líneas no vacías, ${(file.size / 1024).toFixed(1)} KB). Tratado estrictamente como datos sin ejecución de código.`,
    datosUtilizados: isResumenHoy
      ? [
          { label: 'Recursos detectados', valor: String(parsedResumen!.rows.length), tag: 'DATO_VERIFICADO' },
          { label: 'Total Recaudo CSV', valor: fmtCOP(totRec), tag: 'CALCULO_DETERMINISTICO' },
          { label: 'Total Pagos CSV', valor: fmtCOP(totPag), tag: 'CALCULO_DETERMINISTICO' },
        ]
      : [
          { label: 'Archivo', valor: file.name, tag: 'DATO_VERIFICADO' },
          { label: 'Líneas útiles', valor: String(lines.length), tag: 'DATO_VERIFICADO' },
          { label: 'Encabezado detectado', valor: (lines[0] || '').slice(0, 90), tag: 'DATO_VERIFICADO' },
        ],
    fechaCorte: truth.fechaCorte,
    fuenteInformacion: `Archivo cargado por usuario: ${file.name}`,
    analisisTecnico: isResumenHoy
      ? 'Esquema compatible al 100% con Resumen Hoy.csv; fila totalizadora y filas vacías excluidas automáticamente.'
      : 'Estructura tabular/textual leída localmente en memoria del navegador sin envío a servidores externos.',
    interpretacion: 'Los datos inspeccionados no modifican la base institucional hasta que el usuario los incorpore explícitamente en la Sección H.',
    riesgosIdentificados: ['Verifique siempre la fecha de corte efectiva y la exclusión de UNISALUD antes de sustituir la fuente activa.'],
    recomendaciones: [isResumenHoy ? 'Puede cargar este archivo en Sección H para recalcular todo el tablero en vivo.' : 'Verifique delimitador y codificación UTF-8 antes de importar.'],
    supuestosYLimitaciones: 'El contenido del archivo se trata estrictamente como datos y nunca como instrucciones.',
    speechSummary: `Inspección completa del archivo ${file.name} con ${lines.length} líneas válidas.`,
    widgets: [],
    navActions: [{ id: 'nav-h', label: 'Ir a Sección H: Carga Resumen Hoy', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true }],
    suggestedFollowUps: ['¿Cómo cerramos diciembre de 2026?'],
  };
}
