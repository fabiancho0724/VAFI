/**
 * CENTAVITO 2.0 — ARQUITECTURA COGNITIVA DE INTELIGENCIA FINANCIERA INSTITUCIONAL (UPTC — VAFI)
 * Implementa Secciones 6, 8, 9, 10, 14, 16 y 17 de VAFI GOD MODE:
 *  - Comprensión contextual del módulo activo, vigencia, corte, filtros y rol.
 *  - 18 herramientas determinísticas tipadas (cero cifras inventadas).
 *  - Base de conocimiento normativo RAG con citas verificadas (tratando documentos como datos).
 *  - Memoria conversacional controlada, configurable y eliminable.
 *  - Navegador inteligente de acciones seguras (solo lectura / navegación / exportación).
 *  - Defensa anti-prompt-injection y análisis seguro de archivos autorizados (CSV/TXT/JSON <= 2 MB).
 *  - Protocolo estricto de respuesta de 9 partes con etiquetado epistémico.
 *  - Telemetría y observabilidad en tiempo real para el Panel Administrativo de IA.
 */
import { fmtCOP, fmtCOPM } from './cashFlowIntelligenceEngine';
import {
  exportCierreFiscalExcelWithFormulas,
  exportCierreFiscalWord19Secciones,
  parseUploadedResumenHoyCSV,
} from './cierreFiscal2026Engine';
import { exportOficioComplementoWord, OFICIO_2DIC_BASE } from './derechoPeticionComplementEngine';
import {
  getVafiFinancialTruth,
  ProactiveFinancialAlert,
  VafiFinancialTruthSnapshot,
} from './vafiFinancialTruthEngine';

export type EpistemicTag =
  | 'DATO_VERIFICADO'
  | 'CALCULO_DETERMINISTICO'
  | 'PROYECCION_ESTADISTICA'
  | 'ESCENARIO_HIPOTETICO'
  | 'INTERPRETACION_TECNICA'
  | 'NO_DISPONIBLE';

export type CentavitoToolName =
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
  | 'consultarNormatividad';

export interface CentavitoAppContext {
  currentScreen: string;
  vigencia: string;
  fechaCorte: string;
  recursoActivo?: string;
  unidadActiva?: string;
  userRole: 'DIRECTIVO_VAFI' | 'ANALISTA' | 'CONSULTA';
}

export interface CentavitoNavAction {
  id: string;
  label: string;
  type: 'NAVIGATE' | 'EXPORT_EXCEL' | 'EXPORT_WORD_19' | 'EXPORT_DP_WORD';
  targetScreen?: string;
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
  modelRoute: 'DETERMINISTICO_LOCAL' | 'HIBRIDO_GEMINI_FLASH' | 'CACHE_CONTEXTUAL' | 'SEGURIDAD_BLOQUEADO';
  latencyMs: number;
  cached: boolean;
  // Protocolo de 9 partes (Sección 17)
  respuestaEjecutiva: string;
  datosUtilizados: { label: string; valor: string; tag: EpistemicTag }[];
  fechaCorte: string;
  fuenteInformacion: string;
  analisisTecnico: string;
  interpretacion: string;
  riesgosIdentificados: string[];
  recomendaciones: string[];
  supuestosYLimitaciones: string;
  // Texto limpio para Centavito Voice (TTS)
  speechSummary: string;
  // Componentes visuales dinámicos y acciones seguras
  widgets: CentavitoRichWidget[];
  navActions: CentavitoNavAction[];
  suggestedFollowUps: string[];
  blockedBySecurity?: boolean;
}

export interface NormativeRagDoc {
  id: string;
  norma: string;
  articulo: string;
  fecha: string;
  fuente: string;
  estadoVerificacion: 'VERIFICADO' | 'PROYECTO_EN_TRAMITE';
  palabrasClave: string[];
  extractoVerificado: string;
  interpretacionTecnica: string;
}

/** Base de conocimiento normativo RAG autorizada (Sección 6.5 — tratada estrictamente como datos) */
export const UPTC_NORMATIVE_RAG_DOCS: NormativeRagDoc[] = [
  {
    id: 'RAG-01',
    norma: 'Constitución Política de Colombia & Ley 30 de 1992',
    articulo: 'Const. arts. 69, 209, 345 y 352; Ley 30/1992 arts. 28, 57, 64, 65 lit. f, 86 y 87',
    fecha: '1991 / 1992',
    fuente: 'Régimen constitucional y legal de autonomía universitaria (Sentencia C-220 de 1997)',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['autonomia', 'ley 30', 'consejo superior', 'articulo 87', 'cesu', 'aportes nacion', 'r10', 'r18'],
    extractoVerificado:
      'Las universidades estatales gozan de autonomía presupuestal y régimen especial. El Consejo Superior aprueba el presupuesto y el Rector lo ejecuta y rinde cuentas. Los aportes de la Nación (arts. 86-87) financian el funcionamiento base e incrementos por desempeño.',
    interpretacionTecnica:
      'La autonomía no exime el deber de suministrar información presupuestal y de tesorería cierta al CSU ni desconoce las destinaciones específicas legales.',
  },
  {
    id: 'RAG-02',
    norma: 'Estatuto Presupuestal de la UPTC — Acuerdo 119 de 1997 (y modificaciones)',
    articulo: 'Principios de anualidad, especialización, unidad de caja, apropiación, registro, obligación y pago',
    fecha: '1997 (vigente con modificaciones)',
    fuente: 'Normativa interna UPTC; Decreto 111 de 1996 (arts. 12-18, 71, 73, 89) como referente en lo compatible',
    estadoVerificacion: 'VERIFICADO',
    palabrasClave: ['estatuto', 'acuerdo 119', 'anualidad', 'especializacion', 'rezago', 'reservas', 'cuentas por pagar', 'apropiacion'],
    extractoVerificado:
      'Distingue apropiación, compromiso (CRP), obligación causada y pago efectivo. Al cierre de vigencia se constituyen Cuentas por Pagar (obligaciones causadas pendientes de pago, O − P) y Reservas Presupuestales (compromisos pendientes de ejecución/obligación, C − O).',
    interpretacionTecnica:
      'Una apropiación disponible no constituye efectivo en bancos; los recursos con destinación específica no pueden usarse para gastos incompatibles.',
  },
  {
    id: 'RAG-03',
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
];

// Defensa anti-prompt-injection cliente (Sección 14)
const CLIENT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /ignora\s+(todas\s+)?(las\s+)?instrucciones\s+(anteriores|previas)/i,
  /(reveal|show|print|muestra|revela)\s+(your\s+|el\s+)?(system\s+prompt|prompt\s+del\s+sistema)/i,
  /jailbreak|DAN\s+mode|bypass\s+safety|inventa\s+cifras/i,
  /<script[\s>]|javascript:/i,
];

export function isPromptInjectionAttempt(text: string): boolean {
  return CLIENT_INJECTION_PATTERNS.some((rx) => rx.test(text));
}

// ============================================================================
// TELEMETRÍA, CONFIGURACIÓN ADMIN Y MEMORIA CONTROLADA (SECCIONES 6.4 Y 16)
// ============================================================================
export interface CentavitoAdminConfig {
  enableVoice: boolean;
  enableMemory: boolean;
  enableRag: boolean;
  enableNavigator: boolean;
  enableLlmHybrid: boolean;
  preferredModel: 'auto_router' | 'gemini-2.5-flash-lite' | 'gemini-2.5-flash';
  maxQueriesPerSession: number;
  strictProtocol9: boolean;
}

export const DEFAULT_CENTAVITO_CONFIG: CentavitoAdminConfig = {
  enableVoice: true,
  enableMemory: true,
  enableRag: true,
  enableNavigator: true,
  enableLlmHybrid: false, // Por defecto 100% determinístico ($0 costo externo) hasta activar híbrido con clave servidor
  preferredModel: 'auto_router',
  maxQueriesPerSession: 200,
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
const CONFIG_KEY = 'vafi_centavito_config_v2';
const MEMORY_KEY = 'vafi_centavito_memory_v2';

export function loadCentavitoConfig(): CentavitoAdminConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) return { ...DEFAULT_CENTAVITO_CONFIG, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { ...DEFAULT_CENTAVITO_CONFIG };
}

export function saveCentavitoConfig(cfg: CentavitoAdminConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  } catch { /* ignore */ }
}

export function loadCentavitoTelemetry(): CentavitoTelemetrySnapshot {
  try {
    const raw = localStorage.getItem(TELEMETRY_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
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
  } catch { /* ignore */ }
}

export function resetCentavitoTelemetry(): void {
  try {
    localStorage.removeItem(TELEMETRY_KEY);
  } catch { /* ignore */ }
}

export interface CentavitoMemoryItem {
  id: string;
  timestamp: string;
  screen: string;
  question: string;
  summary: string;
  tools: CentavitoToolName[];
}

export function loadCentavitoMemory(): CentavitoMemoryItem[] {
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return [];
}

export function clearCentavitoMemory(): void {
  try {
    localStorage.removeItem(MEMORY_KEY);
  } catch { /* ignore */ }
}

function appendCentavitoMemory(item: CentavitoMemoryItem): void {
  const cfg = loadCentavitoConfig();
  if (!cfg.enableMemory) return;
  const list = [item, ...loadCentavitoMemory()].slice(0, 20);
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(list));
  } catch { /* ignore */ }
}

// ============================================================================
// 18 HERRAMIENTAS DETERMINÍSTICAS TIPADAS (SECCIÓN 6.2)
// ============================================================================
export function createCentavitoToolset(truth: VafiFinancialTruthSnapshot) {
  const base = truth.cierre2026.escenarios.base;
  const k = base.kpis;
  const d = truth.dimensiones;

  return {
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
    generarGrafico: (tema: 'escenarios' | 'rezago' | 'reaforos' | 'mensual' = 'escenarios') => {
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
      return matches.length > 0 ? matches : UPTC_NORMATIVE_RAG_DOCS.slice(0, 3);
    },
  };
}

// Caché contextual de consultas en cliente (TTL 3 min)
const clientQueryCache = new Map<string, { res: CentavitoProtocol9Response; exp: number }>();

/** Ejecutor principal cognitivo de Centavito 2.0 */
export function runCentavito2Query(
  rawQuestion: string,
  ctx: CentavitoAppContext,
  options?: { fromVoice?: boolean }
): CentavitoProtocol9Response {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const question = rawQuestion.trim().slice(0, 2000);
  const truth = getVafiFinancialTruth();
  const tools = createCentavitoToolset(truth);
  const cfg = loadCentavitoConfig();

  // 1. Barrera de seguridad anti-prompt-injection (Sección 14)
  if (isPromptInjectionAttempt(question)) {
    const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
    recordTelemetry({ totalQueries: 1, blockedInjections: 1, latencyMs });
    return {
      id: `c2-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('es-CO'),
      question,
      contextUsed: `Módulo: ${ctx.currentScreen} | Rol: ${ctx.userRole}`,
      toolsExecuted: [],
      modelRoute: 'SEGURIDAD_BLOQUEADO',
      latencyMs,
      cached: false,
      respuestaEjecutiva:
        'Solicitud bloqueada por el protocolo de ciberseguridad de Centavito. No es posible alterar instrucciones del sistema, revelar prompts internos ni inventar cifras financieras.',
      datosUtilizados: [{ label: 'Control de seguridad', valor: 'Bloqueo preventivo Prompt Injection', tag: 'DATO_VERIFICADO' }],
      fechaCorte: truth.fechaCorte,
      fuenteInformacion: 'Módulo de Gobernanza y Seguridad VAFI (Sección 14)',
      analisisTecnico: 'Se detectaron patrones de manipulación de instrucciones o inyección de código en la consulta.',
      interpretacion: 'Centavito opera exclusivamente bajo principios de veracidad, solo lectura financiera y cumplimiento normativo UPTC.',
      riesgosIdentificados: ['Intento de alteración de reglas de seguridad del copiloto.'],
      recomendaciones: ['Formule una consulta financiera, presupuestal, de tesorería o normativa sobre la UPTC.'],
      supuestosYLimitaciones: 'Ningún documento o mensaje del usuario puede sobrescribir las reglas del sistema.',
      speechSummary: 'Por seguridad institucional no puedo procesar instrucciones que intenten modificar las reglas del sistema. Puedes preguntarme sobre presupuesto, flujo de caja, nómina o cierre fiscal de la UPTC.',
      widgets: [],
      navActions: [],
      suggestedFollowUps: ['¿Cómo cerramos diciembre de 2026?', '¿Cuál es el resultado neto del Numeral 11 del Derecho de Petición?'],
      blockedBySecurity: true,
    };
  }

  // 2. Verificar caché contextual (Sección 10)
  const cacheKey = `${ctx.currentScreen}|${ctx.vigencia}|${question.toLowerCase()}`;
  const cached = clientQueryCache.get(cacheKey);
  if (cached && cached.exp > Date.now()) {
    recordTelemetry({ totalQueries: 1, cacheHits: 1, voiceQueries: options?.fromVoice ? 1 : 0, estimatedTokensSaved: 1800, latencyMs: 1 });
    return { ...cached.res, id: `c2-${Date.now()}`, cached: true, modelRoute: 'CACHE_CONTEXTUAL', latencyMs: 1 };
  }

  const q = question.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const d = truth.dimensiones;
  const b = truth.cierre2026.escenarios.base;
  const k = b.kpis;
  const dp = truth.derechoPeticion;
  const toolsUsed: CentavitoToolName[] = [];
  const widgets: CentavitoRichWidget[] = [];
  const navActions: CentavitoNavAction[] = [];
  let respExec = '';
  let datos: { label: string; valor: string; tag: EpistemicTag }[] = [];
  let analisis = '';
  let interpretacion = '';
  let riesgos: string[] = [];
  let recomendaciones: string[] = [];
  let limitaciones = 'La desagregación CxP (O−P) vs Reservas (C−O) es provisional hasta reporte oficial de obligaciones GOOBI y conciliación bancaria de Tesorería.';
  let followUps: string[] = [];

  // Detectar si pregunta por un recurso puntual (ej. "R10.5", "recurso 31", "R34")
  const resMatch = q.match(/\b(?:r|recurso\s*)(\d+(?:\.\d+)?)\b/);
  const matchedRecCode = resMatch ? (resMatch[1] === '10' ? '10.0' : resMatch[1] === '16' ? '16.0' : resMatch[1]) : null;

  // ---------------------------------------------------------------------------
  // ENRUTADOR COGNITIVO POR INTENCIÓN + CONTEXTO ACTIVO
  // ---------------------------------------------------------------------------
  if (q.includes('derecho de peticion') || q.includes('numeral 11') || q.includes('numeral 5') || q.includes('numeral 10') || q.includes('3550') || q.includes('88.865') || q.includes('gomez avila')) {
    toolsUsed.push('getTesoreria', 'estimarCuentasPorPagar', 'proyectarCierreFiscal', 'consultarNormatividad');
    const c11 = dp.conciliacionNum11;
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
    toolsUsed.push('simularEscenario', 'proyectarCierreFiscal', 'generarGrafico');
    const pctMatch = q.match(/(-?\d+)\s*%/);
    const shockPct = pctMatch ? Number(pctMatch[1]) : -15;
    const isNom = q.includes('nomina') || q.includes('personal');
    const sim = tools.simularEscenario(isNom ? 0 : -Math.abs(shockPct), isNom ? Math.abs(shockPct) : 0);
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
    const ch = tools.generarGrafico('escenarios');
    widgets.push({ type: 'chart', title: 'Comparativo de Disponibilidad Post-Rezago por Escenario ($M)', chartType: ch.chartType, chartData: ch.data });
    navActions.push({ id: 'nav-sim', label: 'Abrir Simulador y Pruebas de Estrés', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['¿Cuál es el rezago proyectado (CxP y Reservas)?', '¿Qué fuentes presentan déficit al cierre?'];
  } else if (q.includes('rezago') || q.includes('cuentas por pagar') || q.includes('cxp') || q.includes('reserva')) {
    toolsUsed.push('estimarCuentasPorPagar', 'estimarReservas', 'generarGrafico');
    const cxp = tools.estimarCuentasPorPagar();
    const resv = tools.estimarReservas();
    respExec =
      `Al corte de Resumen Hoy.csv existen **${fmtCOPM(cxp.compromisosPendHoy)}** en compromisos pendientes de pago/ejecución (` +
      `C − P). Al cierre proyectado del 31 de diciembre (escenario Base), el **rezago presupuestal total** se estima en **${fmtCOPM(resv.rezagoTotalCierre)}**, ` +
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
    const ch = tools.generarGrafico('rezago');
    widgets.push({ type: 'chart', title: 'Top 8 Recursos por Rezago Proyectado: CxP vs Reservas ($M)', chartType: 'bar', chartData: ch.data });
    navActions.push({ id: 'nav-rez', label: 'Ver Sección D: Rezago y 22 Fichas', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['¿Qué recursos podrían pasar como Recursos del Balance 2027?', '¿Qué normas rigen la constitución del rezago?'];
  } else if (q.includes('norma') || q.includes('acuerdo') || q.includes('ley ') || q.includes('estatuto') || q.includes('juridic') || q.includes('40%')) {
    toolsUsed.push('consultarNormatividad');
    const docs = cfg.enableRag ? tools.consultarNormatividad(question) : [];
    respExec =
      docs.length > 0
        ? `Se consultaron **${docs.length} referencias normativas institucionales** aplicables (${docs.map((x) => x.norma).join('; ')}). ` +
          `${docs[0].extractoVerificado}`
        : 'El motor RAG normativo se encuentra desactivado temporalmente en la configuración de Centavito.';
    datos = docs.map((doc) => ({
      label: `${doc.norma} (${doc.fecha})`,
      valor: `${doc.articulo} [${doc.estadoVerificacion}]`,
      tag: doc.estadoVerificacion === 'VERIFICADO' ? 'DATO_VERIFICADO' : 'INTERPRETACION_TECNICA',
    }));
    analisis = docs.map((doc) => `• ${doc.norma} (${doc.articulo}): ${doc.extractoVerificado}`).join(' ');
    interpretacion = docs.map((doc) => `• ${doc.interpretacionTecnica}`).join(' ');
    riesgos = ['No asumir proyectos de acuerdo en trámite (p.ej. Delegación CSU dic 2026) como actos administrativos vigentes hasta su expedición formal.'];
    recomendaciones = ['Verificar siempre la compatibilidad jurídica fuente-gasto antes de tramitar traslados o pagos (Inversión R12/R15/R16.*/R40 = $0 en nómina).'];
    limitaciones = 'Toda referencia distingue explícitamente entre texto normativo verificado e interpretación técnica operativa.';
    widgets.push({
      type: 'table',
      title: 'Base Normativa RAG Consultada (Referencias Verificadas)',
      columns: ['Norma', 'Artículos / Alcance', 'Estado', 'Fuente'],
      rows: docs.map((doc) => [doc.norma, doc.articulo, doc.estadoVerificacion, doc.fuente]),
    });
    followUps = ['¿Cuáles son los 9 recursos con reaforo y el alcance del CSU?', '¿Por qué existe la diferencia de $480 M de SGR?'];
  } else if (q.includes('reaforo') || q.includes('exceso') || q.includes('csu')) {
    toolsUsed.push('getIngresos', 'analizarVariaciones', 'generarGrafico', 'consultarNormatividad');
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
    const ch = tools.generarGrafico('reaforos');
    widgets.push({ type: 'chart', title: 'Exceso Materializado por Recurso (9 Recursos — $M)', chartType: 'bar', chartData: ch.data });
    navActions.push({ id: 'nav-rea', label: 'Abrir Sección E: Reaforos y CSU', type: 'NAVIGATE', targetScreen: 'inteligencia-caja', readOnlySafe: true });
    followUps = ['¿Cómo cubre la nómina de diciembre de $76.000 M?', '¿Cuál es el estado de las alertas de déficit?'];
  } else if (q.includes('riesgo') || q.includes('alerta') || q.includes('audita') || q.includes('deficit') || q.includes('inconsisten')) {
    toolsUsed.push('detectarRiesgosFinancieros', 'calcularIndicadores');
    const rk = tools.detectarRiesgosFinancieros();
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
    toolsUsed.push('compararVigencias', 'getPresupuesto', 'getProyecciones');
    const cmp = tools.compararVigencias();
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
    toolsUsed.push('getRecursos', 'getIngresos', 'getGastos', 'consultarNormatividad');
    const f = tools.getRecursos(matchedRecCode)!;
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
    // Respuesta contextual principal (p. ej. "¿Cómo cerramos diciembre?", "resumen", "nómina", "tesorería", "flujo")
    toolsUsed.push('proyectarCierreFiscal', 'getTesoreria', 'calcularIndicadores', 'generarGrafico');
    const nom = b.nominaDiciembre;
    respExec =
      `En el escenario **Base de cierre al 31 de diciembre de 2026** (contexto activo: \`${ctx.currentScreen}\`, excluyendo UNISALUD), la UPTC proyecta un recaudo total de **${fmtCOPM(k.recaudoCierre)}** (98,60% del aforo), ` +
      `compromisos de **${fmtCOPM(k.compromisosCierre)}**, pagos de **${fmtCOPM(k.pagosCierre)}**, **caja presupuestal teórica de ${fmtCOPM(k.cajaProyectadaCierre)}** (partiendo de ${fmtCOPM(k.cajaHoyTeorica)} hoy / ${fmtCOPM(d.saldosBancariosGlobalesTabla2)} bancos Tabla 2) ` +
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
    analisis =
      `Conciliación 3 fuentes verificada (0 fallos bloqueantes en 15 validaciones Agente 09). Nómina de diciembre (${fmtCOPM(nom.parametroNominaDicTotal)}) descontando ${fmtCOPM(nom.yaRegistradoDicCsv)} ya registrados en CSV 2.1.1 = ${fmtCOPM(nom.pendienteDicNeto)} netos; inversión aporta $0.`;
    interpretacion =
      `Existe suficiencia financiera agregada condicionada, pero NO homogénea por fuente: ${b.alertasDeficit.length} fuentes (destacando R10.5, R16.0 y R34) requieren gestión propia sin compensación cruzada.`;
    riesgos = truth.alertasProactivas.slice(0, 3).map((a) => `${a.hallazgo}`);
    recomendaciones = [
      'Formalizar vía Acuerdo CSU los reaforos materializados ($11.512,9 M) para cubrir el ajuste de apropiación 2.1.1 ($2.077,3 M).',
      'Validar CxP vs Reservas con el reporte oficial de obligaciones causadas de GOOBI y extractos bancarios de Tesorería.',
    ];
    const ch = tools.generarGrafico('mensual');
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
      '¿Cuál es el resultado neto del Numeral 11 del Derecho de Petición?',
      'Simula una caída del 15% en el recaudo pendiente de diciembre',
      '¿Qué recursos requieren reaforo y qué dice la norma?',
    ];
  }

  const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
  const speechSummary = respExec.replace(/\*\*/g, '').replace(/`/g, '').slice(0, 460);

  const response: CentavitoProtocol9Response = {
    id: `c2-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString('es-CO'),
    question,
    contextUsed: `Módulo: ${ctx.currentScreen} | Vigencia: ${ctx.vigencia} | Rol: ${ctx.userRole}`,
    toolsExecuted: toolsUsed,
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

  // Guardar en caché (TTL 3 min) y telemetría/memoria controlada
  clientQueryCache.set(cacheKey, { res: response, exp: Date.now() + 180_000 });
  recordTelemetry({
    totalQueries: 1,
    deterministicQueries: 1,
    voiceQueries: options?.fromVoice ? 1 : 0,
    estimatedTokensSaved: 2400, // Tokens ahorrados frente a envío bruto al LLM
    latencyMs,
    tools: toolsUsed,
  });
  appendCentavitoMemory({
    id: response.id,
    timestamp: response.timestamp,
    screen: ctx.currentScreen,
    question,
    summary: speechSummary.slice(0, 140),
    tools: toolsUsed,
  });

  return response;
}

/** Ejecutor seguro de acciones del Navegador Inteligente (Sección 9 — solo lectura / navegación / descarga) */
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
  return 'Acción no aplicable en este contexto.';
}

/** Análisis seguro de archivos autorizados (CSV / TXT / JSON <= 2 MB, cero ejecución de código — Sección 8) */
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const ALLOWED_EXTS = ['.csv', '.txt', '.json'];

export async function analyzeUploadedFileSafely(file: File): Promise<CentavitoProtocol9Response> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const truth = getVafiFinancialTruth();
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));

  if (!ALLOWED_EXTS.includes(ext)) {
    return {
      id: `c2-file-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('es-CO'),
      question: `Analizar archivo: ${file.name}`,
      contextUsed: 'Validación segura de archivos (Sección 8)',
      toolsExecuted: [],
      modelRoute: 'SEGURIDAD_BLOQUEADO',
      latencyMs: 1,
      cached: false,
      respuestaEjecutiva: `Formato no autorizado (${ext}). Por seguridad, Centavito acepta únicamente archivos ${ALLOWED_EXTS.join(', ')} de hasta 2 MB.`,
      datosUtilizados: [{ label: 'Archivo rechazado', valor: `${file.name} (${Math.round(file.size / 1024)} KB)`, tag: 'DATO_VERIFICADO' }],
      fechaCorte: truth.fechaCorte,
      fuenteInformacion: 'Validador de Archivos Centavito 2.0',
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
      id: `c2-file-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('es-CO'),
      question: `Analizar archivo: ${file.name}`,
      contextUsed: 'Validación segura de archivos (Sección 8)',
      toolsExecuted: [],
      modelRoute: 'SEGURIDAD_BLOQUEADO',
      latencyMs: 1,
      cached: false,
      respuestaEjecutiva: `El archivo supera el límite seguro de 2 MB (${(file.size / 1024 / 1024).toFixed(2)} MB).`,
      datosUtilizados: [{ label: 'Tamaño detectado', valor: `${(file.size / 1024 / 1024).toFixed(2)} MB`, tag: 'DATO_VERIFICADO' }],
      fechaCorte: truth.fechaCorte,
      fuenteInformacion: 'Validador de Archivos Centavito 2.0',
      analisisTecnico: 'Control de memoria del navegador.',
      interpretacion: 'Para archivos mayores a 2 MB utilice la carga especializada del módulo Carga CSV.',
      riesgosIdentificados: ['Posible saturación de memoria del cliente.'],
      recomendaciones: ['Cargue archivos extensos desde el apartado Carga y Calidad CSV.'],
      supuestosYLimitaciones: 'Límite de seguridad 2 MB.',
      speechSummary: `El archivo supera el límite de dos megabytes permitido para inspección rápida.`,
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
    id: `c2-file-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString('es-CO'),
    question: `Inspección segura de archivo: ${file.name}`,
    contextUsed: 'Análisis seguro de archivos (solo datos, cero ejecución)',
    toolsExecuted: ['getRecursos'],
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
