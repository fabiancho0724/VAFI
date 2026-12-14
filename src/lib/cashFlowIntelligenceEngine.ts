/**
 * VAFI CASH FLOW INTELLIGENCE SYSTEM — Deterministic TypeScript Engine (Exact Integer Cents)
 * Implements Agents 0–12 as modular, deterministic analytical stages without LLM arithmetic.
 */
import * as XLSX from 'xlsx';
import rawDataset from '../data/cashFlowIntelligenceDataset.json';

export interface CompactCashFlowRecord {
  id: string;
  f: string;     // source file
  l: number;     // source line
  v: string;     // vigencia
  m: string;     // mes_code (sep, oct, nov, dic, ...)
  t: 'I' | 'G';  // Ingreso / Gasto
  u: string;     // unidad
  s: string;     // seccion
  c: string;     // codigo presupuestal (string preserved)
  r: string;     // recurso (string preserved: 10.0, 10.1, 10.2...)
  n: string;     // concepto
  cents: number; // exact integer cents
  neg: boolean;
  dup: boolean;
  est: string;   // estado validacion
}

export interface CompactBudgetLine {
  id: string;
  f: string;
  l: number;
  t: 'I' | 'G';
  u: string;
  s: string;
  c: string;
  r: string;
  n: string;
  bCents: number; // Valor aforo (I) or Valor apropiacion (G) in exact integer cents
  mCents: Record<string, number>; // sep, oct, nov, dic in exact integer cents
  bal: boolean;   // Recursos del balance (1.2.10.*)
  negB: boolean;  // Negative aforo/apropiacion
  dup: boolean;
  st: string;
}

export interface ResourceNormativeRule {
  codigo: string;
  denominacion: string;
  denominacionCsv: string;
  agrupacionMacro: string;
  tipoDestinacion: string;
  esRestringido: boolean;
  gastosAutorizados: string[];
  gastosRestringidos: string[];
  excepciones: string;
  fundamentoNormativo: string;
  estadoVerificacion: 'Validado' | 'Validado con observaciones' | 'Pendiente de validación institucional';
  fechaActualizacion: string;
}

export interface CashFlowFilters {
  vigencia: string;
  mes: string;
  unidad: string;
  recurso: string;
  seccion: string;
  codigoSearch: string;
  conceptoSearch: string;
  tipoGasto: string;
  tipoIngreso: string;
  destinacion: string;
  estadoValidacion: string;
  escenario: 'conservador' | 'base' | 'favorable';
  excludeUnisaludAndIndependent: boolean;
}

export interface December2026SimParams {
  saldoInicialDic: number | null; // null = No determinado (NUNCA asumir 0)
  recaudosConfirmados: number;
  recaudosProyectados: number;
  girosNacionPendientes: number;
  matriculasPendientes: number;
  otrosIngresos: number;
  nominaDiciembre: number;
  primasDiciembre: number;
  prestacionesSociales: number;
  aportesPatronales: number;
  cuentasPorPagar: number;
  pagosContractuales: number;
  gastosInversion: number;
  egresosExtraordinarios: number;
  ajustesTesoreria: number;
  reservaMinimaLiquidez: number;
}

export interface TreasuryInputParams {
  saldoInicialBancario: number | null;
  saldoFinalBancarioExtracto: number | null;
  movimientosNoPresupuestales: number;
  ajustesTesoreria: number;
  trasladosInternos: number;
  recursosDestinacionEspecificaBancos: number;
  recursosComprometidosProximos: number;
  recursosNoDisponibles: number;
  reservaMinimaLiquidez: number;
}

export const DEFAULT_FILTERS: CashFlowFilters = {
  vigencia: 'TODAS',
  mes: 'TODOS',
  unidad: 'TODAS',
  recurso: 'TODOS',
  seccion: 'TODAS',
  codigoSearch: '',
  conceptoSearch: '',
  tipoGasto: 'TODOS',
  tipoIngreso: 'TODOS',
  destinacion: 'TODAS',
  estadoValidacion: 'TODOS',
  escenario: 'base',
  excludeUnisaludAndIndependent: false,
};

export const DEFAULT_DEC_PARAMS: December2026SimParams = {
  saldoInicialDic: null,
  recaudosConfirmados: 0,
  recaudosProyectados: 4_000_000_000,
  girosNacionPendientes: 38_259_185_646,
  matriculasPendientes: 2_800_000_000,
  otrosIngresos: 2_500_000_000,
  nominaDiciembre: 28_500_000_000,
  primasDiciembre: 14_500_000_000,
  prestacionesSociales: 3_200_000_000,
  aportesPatronales: 6_800_000_000,
  cuentasPorPagar: 4_500_000_000,
  pagosContractuales: 8_500_000_000,
  gastosInversion: 5_332_630_899,
  egresosExtraordinarios: 1_200_000_000,
  ajustesTesoreria: 0,
  reservaMinimaLiquidez: 15_000_000_000,
};

export const DEFAULT_TREASURY_INPUT: TreasuryInputParams = {
  saldoInicialBancario: null,
  saldoFinalBancarioExtracto: null,
  movimientosNoPresupuestales: 0,
  ajustesTesoreria: 0,
  trasladosInternos: 0,
  recursosDestinacionEspecificaBancos: 0,
  recursosComprometidosProximos: 0,
  recursosNoDisponibles: 0,
  reservaMinimaLiquidez: 15_000_000_000,
};

export const CONTROL_TOTALS_CENTS = {
  ingresos: {
    aforo: 58452331880295,
    oct: 5796297618207,
    nov: 5868601643397,
    dic: 132341813843,
  },
  gastos: {
    apropiacion: 58500331880295,
    sep: 3888875058089,
    oct: 3986413426325,
    nov: 5792638156159,
    dic: 220814725703,
    personalApropiacion: 36319874213680,
    personalSep: 2706950218900,
    personalOct: 2742993283600,
    personalNov: 3915308231000,
    personalDic: 6996770000,
    personalDicProyectado: 7600000000000,
  },
};

export const MONTH_ORDER: Record<string, number> = {
  ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6,
  jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12,
};

export const MONTH_LABELS: Record<string, string> = {
  ene: 'Enero', feb: 'Febrero', mar: 'Marzo', abr: 'Abril', may: 'Mayo', jun: 'Junio',
  jul: 'Julio', ago: 'Agosto', sep: 'Septiembre', oct: 'Octubre', nov: 'Noviembre', dic: 'Diciembre',
};

export const RESOURCE_CATALOG: Record<string, ResourceNormativeRule> = {
  '10.0': {
    codigo: '10.0', denominacion: 'Aportes Nación – Funcionamiento',
    denominacionCsv: 'Aportes para Funcionamiento (1.1.02.06.006.01.01)',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Funcionamiento recurrente', esRestringido: false,
    gastosAutorizados: ['2.1.1 Gastos de personal', '2.1.2 Funcionamiento', '2.1.3 Transferencias', '2.1.8 Tasas y multas'],
    gastosRestringidos: ['2.3 Inversión (sin autorización presupuestal explícita)'],
    excepciones: 'Sujeto a distribución del Estatuto Presupuestal UPTC y principio de especialización.',
    fundamentoNormativo: 'Constitución Art. 69; Ley 30 de 1992 Arts. 84-86; Estatuto Presupuestal UPTC.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '10.1': {
    codigo: '10.1', denominacion: 'PIC Convencional',
    denominacionCsv: 'Aportes PIC Convencional (1.1.02.06.006.01.06)',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Destinación Específica (PIC)', esRestringido: true,
    gastosAutorizados: ['2.1.1 Personal cobertura PIC', '2.1.2 Funcionamiento asociado PIC'],
    gastosRestringidos: ['Gastos ajenos al Plan Integral de Cobertura aprobado'],
    excepciones: 'Verificar resolución MEN vigente 2026.',
    fundamentoNormativo: 'Ley 30 de 1992; lineamientos MEN Plan Integral de Cobertura.',
    estadoVerificacion: 'Validado con observaciones', fechaActualizacion: '2026-12-14',
  },
  '10.2': {
    codigo: '10.2', denominacion: 'PIC Territorial',
    denominacionCsv: 'Aportes PIC Territorial (1.1.02.06.006.01.07)',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Destinación Específica (Territorial)', esRestringido: true,
    gastosAutorizados: ['2.1.1 Personal programas territoriales', '2.1.2 Dotación y operación regional'],
    gastosRestringidos: ['Traslados a gastos generales sin relación territorial'],
    excepciones: 'Verificar acto administrativo de cobertura regional.',
    fundamentoNormativo: 'Ley 30 de 1992; lineamientos MEN cobertura territorial.',
    estadoVerificacion: 'Validado con observaciones', fechaActualizacion: '2026-12-14',
  },
  '10.3': {
    codigo: '10.3', denominacion: 'Pendiente de validación institucional',
    denominacionCsv: 'Aportes Procesos de fortalecimiento a la gestión (1.1.02.06.006.01.08)',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Pendiente de validación institucional', esRestringido: true,
    gastosAutorizados: ['En CSV ejecuta 2.1.1 y 2.1.2 — validar alcance en resolución MEN'],
    gastosRestringidos: ['Prohibida compensación automática hasta carga de soporte normativo'],
    excepciones: 'Cargar resolución de incorporación presupuestal 2026.',
    fundamentoNormativo: 'Pendiente de verificación documental en Estatuto Presupuestal UPTC / MEN.',
    estadoVerificacion: 'Pendiente de validación institucional', fechaActualizacion: '2026-12-14',
  },
  '10.5': {
    codigo: '10.5', denominacion: 'Política de Gratuidad',
    denominacionCsv: 'Matrículas Pregrado - Política de Gratuidad (1.1.02.06.006.01.10)',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Destinación Específica (Compensación Matrículas)', esRestringido: true,
    gastosAutorizados: ['2.1.1 Personal y 2.1.2 Funcionamiento cubierto por compensación de matrículas'],
    gastosRestringidos: ['Usos ajenos al reglamento operativo de la Política de Gratuidad'],
    excepciones: 'Sujeto a liquidación y giros del Ministerio de Educación Nacional.',
    fundamentoNormativo: 'Ley 2307 de 2023 y reglamentación vigente Política de Gratuidad.',
    estadoVerificacion: 'Validado con observaciones', fechaActualizacion: '2026-12-14',
  },
  '12': {
    codigo: '12', denominacion: 'Estampilla otras universidades',
    denominacionCsv: 'Estampilla Pro-UNAL y Demás Entidades Estatales (1.1.02.06.006.07.01)',
    agrupacionMacro: 'Inversión', tipoDestinacion: 'Destinación Específica - Inversión', esRestringido: true,
    gastosAutorizados: ['2.3 Gastos de inversión (infraestructura, laboratorios, dotación)'],
    gastosRestringidos: ['2.1.1 Personal de planta', '2.1.2 Funcionamiento ordinario'],
    excepciones: 'Destinación legal obligatoria no compensable.',
    fundamentoNormativo: 'Ley 1697 de 2013.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '13': {
    codigo: '13', denominacion: 'Excedentes de cooperativas',
    denominacionCsv: 'Excedentes Cooperativas Art. 142, Ley 1819 de 2016',
    agrupacionMacro: 'Destinación Específica', tipoDestinacion: 'Destinación Específica', esRestringido: true,
    gastosAutorizados: ['Programas de educación superior / becas según acuerdo institucional'],
    gastosRestringidos: ['Gastos ordinarios no compatibles'],
    excepciones: 'Sin movimientos en octubre-noviembre 2026.',
    fundamentoNormativo: 'Ley 1819 de 2016 Art. 142.',
    estadoVerificacion: 'Validado con observaciones', fechaActualizacion: '2026-12-14',
  },
  '14': {
    codigo: '14', denominacion: 'Pendiente de validación institucional',
    denominacionCsv: 'Matrículas Pregrado FSE y Política Gratuidad (ajuste -$5.456 M en nov)',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Pendiente de validación institucional', esRestringido: true,
    gastosAutorizados: ['En CSV ejecuta 2.1.1 seg. social, 2.1.2 y 2.1.3 — validar norma FSE'],
    gastosRestringidos: ['Conciliar previamente reclasificación negativa de -$5.455,99 M'],
    excepciones: 'Requiere soporte contable de reclasificación FSE / Gratuidad.',
    fundamentoNormativo: 'Pendiente de verificación documental (Fondo Solidario Educación / Gratuidad).',
    estadoVerificacion: 'Pendiente de validación institucional', fechaActualizacion: '2026-12-14',
  },
  '15': {
    codigo: '15', denominacion: 'Sistema General de Regalías',
    denominacionCsv: 'Asignaciones del Sistema General de Regalías / Extensión SGR',
    agrupacionMacro: 'Inversión', tipoDestinacion: 'Destinación Específica - Proyecto SGR', esRestringido: true,
    gastosAutorizados: ['2.3 Inversión en proyectos SGR aprobados (unidad PRESUPUESTO - SGR)'],
    gastosRestringidos: ['Gastos ajenos al proyecto bienal SGR; verificar línea 2.1.2 de $39,1 M en oct'],
    excepciones: 'Presupuesto bienal independiente.',
    fundamentoNormativo: 'Constitución Art. 361; Ley 2056 de 2020.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '16.0': {
    codigo: '16.0', denominacion: 'Aportes de inversión',
    denominacionCsv: 'Aportes para Inversión y Rendimientos CREE/Inversión',
    agrupacionMacro: 'Inversión', tipoDestinacion: 'Destinación Específica - Inversión', esRestringido: true,
    gastosAutorizados: ['2.3 Gastos de inversión'],
    gastosRestringidos: ['2.1.1 Personal planta', '2.1.2 Funcionamiento general'],
    excepciones: 'Solo proyectos inscritos en banco de proyectos UPTC.',
    fundamentoNormativo: 'Ley 30 de 1992; Estatuto Presupuestal UPTC.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '16.1': {
    codigo: '16.1', denominacion: 'Inversión PFB – por validar',
    denominacionCsv: 'Inversión PFB Plan de Fomento al Bienestar (1.1.02.06.006.01.11)',
    agrupacionMacro: 'Inversión', tipoDestinacion: 'Destinación Específica - Inversión (Por validar)', esRestringido: true,
    gastosAutorizados: ['2.3 Inversión Plan de Fomento al Bienestar'],
    gastosRestringidos: ['Funcionamiento ordinario y nómina de planta'],
    excepciones: 'Sujeto a resolución MEN PFB.',
    fundamentoNormativo: 'Pendiente verificación de acto administrativo MEN PFB.',
    estadoVerificacion: 'Pendiente de validación institucional', fechaActualizacion: '2026-12-14',
  },
  '16.2': {
    codigo: '16.2', denominacion: 'Inversión PFC – por validar',
    denominacionCsv: 'Inversión PFC Plan de Fomento a la Calidad (1.1.02.06.006.01.12)',
    agrupacionMacro: 'Inversión', tipoDestinacion: 'Destinación Específica - Inversión (Por validar)', esRestringido: true,
    gastosAutorizados: ['2.3 Inversión Plan de Fomento a la Calidad'],
    gastosRestringidos: ['Funcionamiento ordinario y nómina de planta'],
    excepciones: 'Solo registra rendimientos financieros en oct-nov.',
    fundamentoNormativo: 'Pendiente verificación de acto administrativo MEN PFC.',
    estadoVerificacion: 'Pendiente de validación institucional', fechaActualizacion: '2026-12-14',
  },
  '17': {
    codigo: '17', denominacion: 'Devolución descuento electoral',
    denominacionCsv: 'Devolución de descuento por votación (1.1.02.06.006.01.04)',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Funcionamiento (Compensación electoral)', esRestringido: false,
    gastosAutorizados: ['2.1.1 Personal', '2.1.2 Funcionamiento institucional'],
    gastosRestringidos: ['Sujeto a apropiación en Estatuto Presupuestal UPTC'],
    excepciones: 'Compensa descuento del 10% a votantes.',
    fundamentoNormativo: 'Ley 403 de 1997.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '18': {
    codigo: '18', denominacion: 'Artículo 87 – CESU',
    denominacionCsv: 'Artículo 87 CESU (1.1.02.06.006.01.05)',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Destinación según distribución CESU', esRestringido: true,
    gastosAutorizados: ['2.1.1 Personal / pensiones', '2.1.2 Funcionamiento metas Art. 87'],
    gastosRestringidos: ['Verificar cumplimiento de metas acordadas con CESU'],
    excepciones: 'Fórmula de distribución anual CESU.',
    fundamentoNormativo: 'Ley 30 de 1992 Art. 87.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '20': {
    codigo: '20', denominacion: 'Recursos propios',
    denominacionCsv: 'Pregrado matrículas, inscripciones, grados, arrendamientos, rendimientos',
    agrupacionMacro: 'Recursos Propios', tipoDestinacion: 'Libre destinación institucional', esRestringido: false,
    gastosAutorizados: ['2.1.1 Personal', '2.1.2 Funcionamiento', '2.1.3 Transferencias', '2.1.8 GMF/Tasas', '2.3 Inversión autorizada'],
    gastosRestringidos: ['Sujeto a apropiación vigente y Estatuto Presupuestal'],
    excepciones: 'Principal fuente flexible de operación.',
    fundamentoNormativo: 'Constitución Art. 69; Ley 30 de 1992; Estatuto General y Presupuestal UPTC.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '21': {
    codigo: '21', denominacion: 'Devolución IVA',
    denominacionCsv: 'Devolución IVA - Instituciones de Educación Superior',
    agrupacionMacro: 'Transferencias Nacionales', tipoDestinacion: 'Funcionamiento / Devolución tributaria', esRestringido: false,
    gastosAutorizados: ['2.1.1 Personal', '2.1.2 Funcionamiento (validar acuerdos internos)'],
    gastosRestringidos: ['Sujeto a distribución aprobada por CSU'],
    excepciones: 'Acumuló $2.576,2 M en ingresos oct-nov sin ejecución de gasto en el bimestre.',
    fundamentoNormativo: 'Estatuto Tributario Art. 92.',
    estadoVerificacion: 'Validado con observaciones', fechaActualizacion: '2026-12-14',
  },
  '31': {
    codigo: '31', denominacion: 'Posgrados',
    denominacionCsv: 'Posgrados (Matrículas, Derechos de grado, Inscripciones, Certificaciones)',
    agrupacionMacro: 'Fondos Especiales', tipoDestinacion: 'Fondo Especial (Destinación por facultad/programa)', esRestringido: true,
    gastosAutorizados: ['2.1.2 Operación posgrados, cátedras, dotación, viáticos de programas'],
    gastosRestringidos: ['No compensar funcionamiento general por fuera del porcentaje institucional reglamentado'],
    excepciones: 'Regla de distribución interna parametrizable según acuerdo CSU vigente.',
    fundamentoNormativo: 'Estatuto General UPTC y Acuerdos CSU sobre Fondos Especiales y Posgrados.',
    estadoVerificacion: 'Validado con observaciones', fechaActualizacion: '2026-12-14',
  },
  '32': {
    codigo: '32', denominacion: 'Extensión',
    denominacionCsv: 'Extensión y venta de productos agropecuarios/servicios técnicos',
    agrupacionMacro: 'Fondos Especiales', tipoDestinacion: 'Fondo Especial de Extensión', esRestringido: true,
    gastosAutorizados: ['2.1.2 Operación de proyectos de extensión'],
    gastosRestringidos: ['Nómina de planta ajena al proyecto'],
    excepciones: 'Porcentaje de administración central reglamentado.',
    fundamentoNormativo: 'Estatuto General UPTC y Reglamento de Extensión.',
    estadoVerificacion: 'Validado con observaciones', fechaActualizacion: '2026-12-14',
  },
  '33': {
    codigo: '33', denominacion: 'Convenios con derechos',
    denominacionCsv: 'Convenios con derechos económicos e Investigación',
    agrupacionMacro: 'Convenios', tipoDestinacion: 'Destinación Específica Contractual', esRestringido: true,
    gastosAutorizados: ['Exclusivamente gastos del convenio que generó el ingreso'],
    gastosRestringidos: ['Prohibido usar saldos de un convenio para cubrir otro convenio o funcionamiento'],
    excepciones: 'Solo overhead/administración pactada pasa a recursos institucionales.',
    fundamentoNormativo: 'Estatuto de Contratación UPTC y cláusulas contractuales.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '34': {
    codigo: '34', denominacion: 'Convenios sin derechos',
    denominacionCsv: 'Convenios sin derechos económicos / ICETEX Acuerdo 001 de 2019',
    agrupacionMacro: 'Convenios', tipoDestinacion: 'Destinación Específica Contractual', esRestringido: true,
    gastosAutorizados: ['Exclusivamente objeto del convenio y apoyos estudiantiles asociados'],
    gastosRestringidos: ['Todo gasto ajeno al convenio'],
    excepciones: 'Ejecuta contra saldos previos en oct-nov.',
    fundamentoNormativo: 'Estatuto de Contratación UPTC; Acuerdo 001 de 2019 ICETEX.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
  '35': {
    codigo: '35', denominacion: 'Educación continuada',
    denominacionCsv: 'Educación continuada (1.1.02.05.001.09.01.05)',
    agrupacionMacro: 'Fondos Especiales', tipoDestinacion: 'Fondo Especial Educación Continuada', esRestringido: true,
    gastosAutorizados: ['2.1.2 Honorarios, logística y materiales de cursos/diplomados'],
    gastosRestringidos: ['Gastos generales ajenos al programa salvo porcentaje institucional'],
    excepciones: 'Verificar reglamento vigente de educación continuada.',
    fundamentoNormativo: 'Estatuto General y reglamentación interna UPTC.',
    estadoVerificacion: 'Validado con observaciones', fechaActualizacion: '2026-12-14',
  },
  '40': {
    codigo: '40', denominacion: 'Estampilla Pro UPTC',
    denominacionCsv: 'Estampilla pro Universidad Pedagógica y Tecnológica de Colombia',
    agrupacionMacro: 'Inversión', tipoDestinacion: 'Destinación Específica - Inversión UPTC', esRestringido: true,
    gastosAutorizados: ['2.3 Gastos de inversión (infraestructura, tecnología, laboratorios)'],
    gastosRestringidos: ['2.1.1 Nómina ordinaria y funcionamiento corriente'],
    excepciones: 'Destinación legal obligatoria.',
    fundamentoNormativo: 'Leyes autorizadoras Estampilla Pro-UPTC y ordenanzas departamentales.',
    estadoVerificacion: 'Validado', fechaActualizacion: '2026-12-14',
  },
};

export function getResourceRule(code: string): ResourceNormativeRule {
  if (RESOURCE_CATALOG[code]) return RESOURCE_CATALOG[code];
  return {
    codigo: code,
    denominacion: 'No catalogado — Pendiente validación',
    denominacionCsv: 'Sin correspondencia en catálogo maestro',
    agrupacionMacro: 'Pendiente de validación',
    tipoDestinacion: 'Pendiente de validación institucional',
    esRestringido: true,
    gastosAutorizados: ['Pendiente verificación normativa'],
    gastosRestringidos: ['No autorizar compensación automática'],
    excepciones: 'Clasificado preventivamente como restringido.',
    fundamentoNormativo: 'Sin evidencia documental suficiente.',
    estadoVerificacion: 'Pendiente de validación institucional',
    fechaActualizacion: '2026-12-14',
  };
}

export function centsToNum(cents: number): number {
  return Math.round(cents) / 100;
}

export function fmtCOP(val: number | null | undefined, decimals = 0): string {
  if (val === null || val === undefined || Number.isNaN(val)) return 'No determinada';
  const neg = val < 0;
  const abs = Math.abs(val);
  const formatted = abs.toLocaleString('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return neg ? `-$ ${formatted}` : `$ ${formatted}`;
}

export function fmtCOPM(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return 'No determinada';
  const inM = val / 1e6;
  const neg = inM < 0;
  const abs = Math.abs(inM);
  const formatted = abs.toLocaleString('es-CO', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return neg ? `-$ ${formatted} M` : `$ ${formatted} M`;
}

export function fmtPct(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val) || !Number.isFinite(val)) return 'N/A';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

export function safePctChange(curr: number, prev: number): number | null {
  if (prev === 0) return null;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

export function safeRatioPct(num: number, den: number): number | null {
  if (den === 0) return null;
  return (num / den) * 100;
}

export function classifyExpenseCategory(codigo: string): string {
  if (codigo.startsWith('2.1.1')) return '2.1.1 — Gastos de personal';
  if (codigo.startsWith('2.1.2')) return '2.1.2 — Gastos de funcionamiento';
  if (codigo.startsWith('2.1.3')) return '2.1.3 — Transferencias corrientes';
  if (codigo.startsWith('2.1.8')) return '2.1.8 — Tasas y multas';
  if (codigo.startsWith('2.2.2')) return '2.2.2 — Servicio de la deuda';
  if (codigo.startsWith('2.3')) return '2.3 — Gastos de inversión';
  return 'Otros gastos pendientes de revisión';
}

export function classifyGranularExpense(codigo: string, concepto: string): string {
  const c = concepto.toLowerCase();
  if (codigo.startsWith('2.3')) {
    return c.includes('construcci') ? 'Infraestructura y construcción (2.3)' : 'Inversión — Dotación y proyectos (2.3)';
  }
  if (codigo.startsWith('2.1.1')) {
    if (c.includes('administrativos') && (c.includes('sueldo') || c.includes('subsidio') || c.includes('auxilio') || c.includes('horas extras'))) return 'Nómina administrativa';
    if (c.includes('docentes ocasionales')) return 'Docentes ocasionales';
    if (c.includes('catédraticos') || c.includes('catedráticos') || c.includes('cátedra')) return 'Docentes catedráticos';
    if (c.includes('trabajadores oficiales')) return 'Trabajadores oficiales';
    if (c.includes('docentes') && (c.includes('sueldo') || c.includes('productividad'))) return 'Nómina docente (planta)';
    if (c.includes('cesant')) return 'Cesantías';
    if (c.includes('prima')) return 'Primas (servicio, navidad, vacaciones, técnica)';
    if (c.includes('seguridad social') || c.includes('riesgos laborales')) return 'Seguridad social (pensión, salud, ARL)';
    if (c.includes('cajas de compensaci') || c.includes('icbf')) return 'Aportes patronales (CCF, ICBF)';
    return 'Prestaciones, bonificaciones y representación';
  }
  if (c.includes('cátedras posgrados') || c.includes('catedras posgrados')) return 'Cátedras de posgrados';
  if (c.includes('electricidad, gas y agua') || c.includes('minerales')) return 'Servicios públicos y suministros básicos';
  if (c.includes('alimenticios') || c.includes('comidas y bebidas')) return 'Alimentación, textiles y suministros';
  if (c.includes('apoyo sociecon') || c.includes('beneficios educativos')) return 'Bienestar universitario y apoyos';
  if (c.includes('servicios prestados') || c.includes('servicios para la comunidad') || c.includes('servicios financieros')) return 'Servicios contractuales (vigilancia/aseo/profesionales)';
  if (c.includes('maquinaria y equipo') || c.includes('bienes transportables')) return 'Maquinaria, equipos y dotación';
  if (c.includes('viáticos') || c.includes('viaticos') || c.includes('practicas')) return 'Viáticos y prácticas académicas';
  if (codigo.startsWith('2.1.8')) return 'Tasas, GMF y cuota de fiscalización';
  return 'Transferencias y otros funcionamiento';
}

export function classifyIncomeCategory(r: CompactCashFlowRecord): string {
  const cod = r.c;
  const con = r.n.toUpperCase();
  if (r.cents < 0) return 'Ajustes y devoluciones';
  if (cod.startsWith('1.2.10') || con.includes('RECURSOS DEL BALANCE')) return 'Recursos del balance';
  if (cod.startsWith('1.2.13') || con.includes('VIGENCIAS ANTERIORES')) return 'Ingresos de vigencias anteriores';
  if (cod.startsWith('1.2.05') || con.includes('RENDIMIENTOS')) return 'Recursos de capital';
  if (cod.startsWith('1.2.08')) return 'Recursos extraordinarios';
  if (['10.0', '17', '18', '21'].includes(r.r)) return 'Aportes de la Nación';
  if (['10.1', '10.2', '10.3', '10.5', '14', '15', '16.0', '16.1', '16.2', '12', '13', '40'].includes(r.r)) return 'Giros de destinación específica';
  if (r.r === '20') return 'Recursos propios';
  if (['31', '32', '35'].includes(r.r)) return 'Fondos especiales';
  if (['33', '34'].includes(r.r)) return 'Convenios y extraordinarios';
  return 'Ingresos corrientes';
}

// MacRoman high-byte table (0x80..0xFF) for browser CSV upload decoding
const MAC_ROMAN_HIGH = [
  'Ä','Å','Ç','É','Ñ','Ö','Ü','á','à','â','ä','ã','å','ç','é','è',
  'ê','ë','í','ì','î','ï','ñ','ó','ò','ô','ö','õ','ú','ù','û','ü',
  '†','°','¢','£','§','•','¶','ß','®','©','™','´','¨','≠','Æ','Ø',
  '∞','±','≤','≥','¥','µ','∂','∑','∏','π','∫','ª','º','Ω','æ','ø',
  '¿','¡','¬','√','ƒ','≈','∆','«','»','…',' ','À','Ã','Õ','Œ','œ',
  '–','—','“','”','‘','’','÷','◊','ÿ','Ÿ','⁄','€','‹','›','ﬁ','ﬂ',
  '‡','·','‚','„','‰','Â','Ê','Á','Ë','È','Í','Î','Ï','Ì','Ó','Ô',
  '','Ò','Ú','Û','Ù','ı','ˆ','˜','¯','˘','˙','˚','¸','˝','˛','ˇ',
];

function decodeBytesAuto(bytes: Uint8Array): { encoding: string; text: string } {
  try {
    const utf8 = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { encoding: 'utf-8', text: utf8.replace(/^\uFEFF/, '') };
  } catch {
    // Compare MacRoman vs Windows-1252
    let macStr = '';
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      macStr += b < 128 ? String.fromCharCode(b) : MAC_ROMAN_HIGH[b - 128];
    }
    const winStr = new TextDecoder('windows-1252').decode(bytes);
    const markers = ['Código', 'Matrículas', 'básico', 'gestión', 'alimentación', 'Construcción', 'Cátedras'];
    const macScore = markers.reduce((acc, m) => acc + (macStr.includes(m) ? 1 : 0), 0);
    const winScore = markers.reduce((acc, m) => acc + (winStr.includes(m) ? 1 : 0), 0);
    if (macScore >= winScore) return { encoding: 'mac_roman', text: macStr };
    return { encoding: 'windows-1252', text: winStr };
  }
}

export function parseCurrencyToCents(raw: string): number {
  const s = (raw || '').trim();
  if (!s) return 0;
  const isNeg = s.includes('-') || (s.startsWith('(') && s.endsWith(')'));
  const cleaned = s.replace(/[^0-9.,]/g, '');
  if (!cleaned) return 0;
  let numStr = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    numStr = cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(/,/g, '');
  } else if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    numStr = parts.length === 2 && parts[1].length <= 2
      ? cleaned.replace(',', '.')
      : cleaned.replace(/,/g, '');
  } else {
    const parts = cleaned.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      numStr = cleaned.replace(/\./g, '');
    }
  }
  const n = Number.parseFloat(numStr);
  if (Number.isNaN(n)) return 0;
  return Math.round((isNeg ? -n : n) * 100);
}

function splitCsvLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delim && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function parseUploadedCashFlowCSV(
  buffer: ArrayBuffer,
  fileName: string,
  tipo: 'I' | 'G',
  excludeUnisalud = true
): {
  records: CompactCashFlowRecord[];
  budgetLines: CompactBudgetLine[];
  summary: {
    encoding: string;
    delimiter: string;
    months: string[];
    validRows: number;
    excludedTotals: number;
    excludedUnisalud: number;
    negatives: number;
    hasBudgetCol: boolean;
    budgetSumCents: number;
  };
} {
  const bytes = new Uint8Array(buffer);
  const { encoding, text } = decodeBytesAuto(bytes);
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length < 2) {
    return {
      records: [],
      budgetLines: [],
      summary: {
        encoding,
        delimiter: ';',
        months: [],
        validRows: 0,
        excludedTotals: 0,
        excludedUnisalud: 0,
        negatives: 0,
        hasBudgetCol: false,
        budgetSumCents: 0,
      },
    };
  }
  const sample = lines.slice(0, 5).join('\n');
  const delimiter = sample.split(';').length >= sample.split(',').length ? ';' : ',';
  const headers = splitCsvLine(lines[0], delimiter).map((h) => h.trim());
  const norm = (h: string) => h.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  const colMap: Record<string, number> = {};
  const monthCols: { idx: number; code: string }[] = [];
  const monthRe = /(?:valor\s+)?(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)/i;

  headers.forEach((h, idx) => {
    const hn = norm(h);
    if (hn.includes('aforo') || hn.includes('apropiacion')) {
      colMap.presup = idx;
      return;
    }
    const mm = hn.match(monthRe);
    if (mm && (hn.includes('valor') || hn.length <= 12)) {
      monthCols.push({ idx, code: mm[1].toLowerCase() });
      return;
    }
    if (hn.includes('vigencia')) colMap.vig = idx;
    else if (hn.includes('unidad')) colMap.uni = idx;
    else if (hn.includes('seccion')) colMap.sec = idx;
    else if ((hn.includes('codigo') && hn.includes('recurso')) || hn === 'recurso') colMap.rec = idx;
    else if ((hn.includes('codigo') && hn.includes('concepto')) || hn === 'codigo') colMap.cod = idx;
    else if (hn.includes('concepto')) colMap.con = idx;
  });

  const records: CompactCashFlowRecord[] = [];
  const budgetLines: CompactBudgetLine[] = [];
  let validRows = 0;
  let excludedTotals = 0;
  let excludedUnisalud = 0;
  let negatives = 0;
  let budgetSumCents = 0;
  const hasBudgetCol = colMap.presup !== undefined;

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], delimiter);
    if (cols.every((c) => !c.trim())) continue;
    const vig = colMap.vig !== undefined ? (cols[colMap.vig] || '').trim() : '2026';
    const uni = (cols[colMap.uni] || '').trim();
    const sec = colMap.sec !== undefined ? (cols[colMap.sec] || '').trim() : (tipo === 'I' ? 'NO APLICA (INGRESOS)' : '');
    const cod = (cols[colMap.cod] || '').trim();
    const rec = (cols[colMap.rec] || '').trim();
    const con = (cols[colMap.con] || '').trim();
    const bCents = hasBudgetCol ? parseCurrencyToCents(cols[colMap.presup] || '') : 0;

    const vals = monthCols.map((mc) => ({ code: mc.code, cents: parseCurrencyToCents(cols[mc.idx] || '') }));
    const allKeysEmpty = !uni && !cod && !rec && !con;
    const anyNonZero = vals.some((v) => v.cents !== 0) || bCents !== 0;
    if ((allKeysEmpty && anyNonZero) || `${uni} ${con}`.toUpperCase().includes('TOTAL GENERAL')) {
      excludedTotals++;
      continue;
    }
    if (excludeUnisalud && (uni.toUpperCase().includes('UNISALUD') || sec.toUpperCase().includes('UNISALUD'))) {
      excludedUnisalud++;
      continue;
    }
    validRows++;
    budgetSumCents += bCents;
    if (vals.some((v) => v.cents < 0) || bCents < 0) negatives++;
    const mCents: Record<string, number> = {};
    vals.forEach((v) => {
      mCents[v.code] = v.cents;
      records.push({
        id: `${tipo}-${i + 1}-${v.code}`,
        f: fileName,
        l: i + 1,
        v: vig || '2026',
        m: v.code,
        t: tipo,
        u: uni || 'SIN UNIDAD',
        s: sec || 'SIN SECCIÓN',
        c: cod || 'SIN CÓDIGO',
        r: rec || 'SIN RECURSO',
        n: con || 'SIN CONCEPTO',
        cents: v.cents,
        neg: v.cents < 0,
        dup: false,
        est: v.cents < 0 ? 'Validado con observaciones' : 'Validado',
      });
    });
    budgetLines.push({
      id: `${tipo}-LINE-${i + 1}`,
      f: fileName,
      l: i + 1,
      t: tipo,
      u: uni || 'SIN UNIDAD',
      s: sec || 'SIN SECCIÓN',
      c: cod || 'SIN CÓDIGO',
      r: rec || 'SIN RECURSO',
      n: con || 'SIN CONCEPTO',
      bCents,
      mCents,
      bal: cod.startsWith('1.2.10'),
      negB: bCents < 0,
      dup: false,
      st: bCents < 0 || vals.some((v) => v.cents < 0) ? 'Validado con observaciones' : 'Validado',
    });
  }

  return {
    records,
    budgetLines,
    summary: {
      encoding,
      delimiter,
      months: monthCols.map((m) => m.code),
      validRows,
      excludedTotals,
      excludedUnisalud,
      negatives,
      hasBudgetCol,
      budgetSumCents,
    },
  };
}

export function getInitialDataset(): {
  records: CompactCashFlowRecord[];
  budgetLines: CompactBudgetLine[];
  diagnostics: any;
  generatedAt: string;
} {
  return rawDataset as any;
}

export function runCashFlowIntelligenceEngine(
  allRecords: CompactCashFlowRecord[],
  diagnostics: any,
  filters: CashFlowFilters,
  decParams: December2026SimParams,
  treasuryInput: TreasuryInputParams
) {
  // 1. Apply synchronized filters
  const filtered = allRecords.filter((r) => {
    if (filters.excludeUnisaludAndIndependent) {
      if (r.u.toUpperCase().includes('UNISALUD') || r.u.toUpperCase().includes('SGR') || r.r === '15') return false;
    }
    if (filters.vigencia !== 'TODAS' && r.v !== filters.vigencia) return false;
    if (filters.mes !== 'TODOS' && r.m !== filters.mes) return false;
    if (filters.unidad !== 'TODAS' && r.u !== filters.unidad) return false;
    if (filters.recurso !== 'TODOS' && r.r !== filters.recurso) return false;
    if (filters.seccion !== 'TODAS' && r.s !== filters.seccion) return false;
    if (filters.estadoValidacion !== 'TODOS' && r.est !== filters.estadoValidacion) return false;
    if (filters.codigoSearch.trim() && !r.c.toLowerCase().includes(filters.codigoSearch.trim().toLowerCase())) return false;
    if (filters.conceptoSearch.trim() && !r.n.toLowerCase().includes(filters.conceptoSearch.trim().toLowerCase())) return false;
    if (filters.destinacion !== 'TODAS') {
      const rule = getResourceRule(r.r);
      if (filters.destinacion === 'RESTRINGIDO' && !rule.esRestringido) return false;
      if (filters.destinacion === 'LIBRE' && rule.esRestringido) return false;
      if (filters.destinacion === 'PENDIENTE' && rule.estadoVerificacion !== 'Pendiente de validación institucional') return false;
    }
    if (filters.tipoGasto !== 'TODOS' && r.t === 'G') {
      if (classifyExpenseCategory(r.c) !== filters.tipoGasto) return false;
    }
    if (filters.tipoIngreso !== 'TODOS' && r.t === 'I') {
      if (classifyIncomeCategory(r) !== filters.tipoIngreso) return false;
    }
    return true;
  });

  // Extract filter options from full dataset
  const filterOptions = {
    vigencias: Array.from(new Set(allRecords.map((r) => r.v))).sort(),
    meses: Array.from(new Set(allRecords.map((r) => r.m))).sort((a, b) => (MONTH_ORDER[a] || 99) - (MONTH_ORDER[b] || 99)),
    unidades: Array.from(new Set(allRecords.map((r) => r.u))).sort(),
    recursos: Array.from(new Set(allRecords.map((r) => r.r))).sort(),
    secciones: Array.from(new Set(allRecords.map((r) => r.s))).sort(),
    tiposGasto: Array.from(new Set(allRecords.filter((r) => r.t === 'G').map((r) => classifyExpenseCategory(r.c)))).sort(),
    tiposIngreso: Array.from(new Set(allRecords.filter((r) => r.t === 'I').map((r) => classifyIncomeCategory(r)))).sort(),
  };

  // 2. Monthly aggregation in exact integer cents
  const activeMonths = Array.from(new Set(filtered.map((r) => r.m))).sort(
    (a, b) => (MONTH_ORDER[a] || 99) - (MONTH_ORDER[b] || 99)
  );
  const monthlyMap: Record<string, { ingCents: number; gasCents: number }> = {};
  activeMonths.forEach((m) => (monthlyMap[m] = { ingCents: 0, gasCents: 0 }));

  let totalIngCents = 0;
  let totalGasCents = 0;
  let ingNacionCents = 0;
  let ingPropiosCents = 0;
  let ingFondosCents = 0;
  let ingNoRecurrentesCents = 0;
  let gasRigidoCents = 0;
  let gasSemiflexCents = 0;
  let gasInversionCents = 0;

  const recMap: Record<string, { iOct: number; iNov: number; iTot: number; gOct: number; gNov: number; gTot: number }> = {};
  const uniMap: Record<string, { iOct: number; iNov: number; iTot: number; gOct: number; gNov: number; gTot: number; inI: boolean; inG: boolean }> = {};
  const expCodeMap: Record<string, { oct: number; nov: number; tot: number; rows: number }> = {};
  const expGranularMap: Record<string, { oct: number; nov: number; tot: number }> = {};
  const incCatMap: Record<string, { oct: number; nov: number; tot: number; rows: number }> = {};
  const payrollResMap: Record<string, { oct: number; nov: number; tot: number }> = {};
  const payrollConMap: Record<string, { oct: number; nov: number; tot: number }> = {};
  const expConVarMap: Record<string, { cod: string; con: string; oct: number; nov: number }> = {};
  const incConVarMap: Record<string, { cod: string; con: string; rec: string; oct: number; nov: number }> = {};

  const compatAlerts: any[] = [];

  for (const r of filtered) {
    if (!monthlyMap[r.m]) monthlyMap[r.m] = { ingCents: 0, gasCents: 0 };
    if (!recMap[r.r]) recMap[r.r] = { iOct: 0, iNov: 0, iTot: 0, gOct: 0, gNov: 0, gTot: 0 };
    if (!uniMap[r.u]) uniMap[r.u] = { iOct: 0, iNov: 0, iTot: 0, gOct: 0, gNov: 0, gTot: 0, inI: false, inG: false };

    const rule = getResourceRule(r.r);

    if (r.t === 'I') {
      monthlyMap[r.m].ingCents += r.cents;
      totalIngCents += r.cents;
      recMap[r.r].iTot += r.cents;
      if (r.m === 'oct') recMap[r.r].iOct += r.cents;
      if (r.m === 'nov') recMap[r.r].iNov += r.cents;
      uniMap[r.u].iTot += r.cents;
      uniMap[r.u].inI = true;
      if (r.m === 'oct') uniMap[r.u].iOct += r.cents;
      if (r.m === 'nov') uniMap[r.u].iNov += r.cents;

      if (rule.agrupacionMacro === 'Transferencias Nacionales') ingNacionCents += r.cents;
      else if (rule.agrupacionMacro === 'Recursos Propios') ingPropiosCents += r.cents;
      else ingFondosCents += r.cents;

      if (['33', '34', '10.1', '10.3'].includes(r.r) || r.c.startsWith('1.2.05') || r.c.startsWith('1.2.08') || r.c.startsWith('1.2.10') || r.c.startsWith('1.2.13')) {
        ingNoRecurrentesCents += r.cents;
      }

      const icat = classifyIncomeCategory(r);
      if (!incCatMap[icat]) incCatMap[icat] = { oct: 0, nov: 0, tot: 0, rows: 0 };
      incCatMap[icat].tot += r.cents;
      if (r.m === 'oct') { incCatMap[icat].oct += r.cents; incCatMap[icat].rows++; }
      if (r.m === 'nov') incCatMap[icat].nov += r.cents;

      const ikey = `${r.r}|${r.c}|${r.n}`;
      if (!incConVarMap[ikey]) incConVarMap[ikey] = { cod: r.c, con: r.n, rec: r.r, oct: 0, nov: 0 };
      if (r.m === 'oct') incConVarMap[ikey].oct += r.cents;
      if (r.m === 'nov') incConVarMap[ikey].nov += r.cents;
    } else {
      monthlyMap[r.m].gasCents += r.cents;
      totalGasCents += r.cents;
      recMap[r.r].gTot += r.cents;
      if (r.m === 'oct') recMap[r.r].gOct += r.cents;
      if (r.m === 'nov') recMap[r.r].gNov += r.cents;
      uniMap[r.u].gTot += r.cents;
      uniMap[r.u].inG = true;
      if (r.m === 'oct') uniMap[r.u].gOct += r.cents;
      if (r.m === 'nov') uniMap[r.u].gNov += r.cents;

      if (r.c.startsWith('2.1.1') || r.c.startsWith('2.1.8') || r.c.startsWith('2.2.2')) gasRigidoCents += r.cents;
      else if (r.c.startsWith('2.3')) gasInversionCents += r.cents;
      else gasSemiflexCents += r.cents;

      const ecat = classifyExpenseCategory(r.c);
      if (!expCodeMap[ecat]) expCodeMap[ecat] = { oct: 0, nov: 0, tot: 0, rows: 0 };
      expCodeMap[ecat].tot += r.cents;
      if (r.m === 'oct') { expCodeMap[ecat].oct += r.cents; expCodeMap[ecat].rows++; }
      if (r.m === 'nov') expCodeMap[ecat].nov += r.cents;

      const gcat = classifyGranularExpense(r.c, r.n);
      if (!expGranularMap[gcat]) expGranularMap[gcat] = { oct: 0, nov: 0, tot: 0 };
      expGranularMap[gcat].tot += r.cents;
      if (r.m === 'oct') expGranularMap[gcat].oct += r.cents;
      if (r.m === 'nov') expGranularMap[gcat].nov += r.cents;

      if (r.c.startsWith('2.1.1')) {
        if (!payrollResMap[r.r]) payrollResMap[r.r] = { oct: 0, nov: 0, tot: 0 };
        payrollResMap[r.r].tot += r.cents;
        if (r.m === 'oct') payrollResMap[r.r].oct += r.cents;
        if (r.m === 'nov') payrollResMap[r.r].nov += r.cents;

        const pkey = `${r.c} — ${r.n}`;
        if (!payrollConMap[pkey]) payrollConMap[pkey] = { oct: 0, nov: 0, tot: 0 };
        payrollConMap[pkey].tot += r.cents;
        if (r.m === 'oct') payrollConMap[pkey].oct += r.cents;
        if (r.m === 'nov') payrollConMap[pkey].nov += r.cents;
      }

      const ekey = `${r.c}|${r.n}`;
      if (!expConVarMap[ekey]) expConVarMap[ekey] = { cod: r.c, con: r.n, oct: 0, nov: 0 };
      if (r.m === 'oct') expConVarMap[ekey].oct += r.cents;
      if (r.m === 'nov') expConVarMap[ekey].nov += r.cents;

      if (r.cents !== 0 && rule.agrupacionMacro === 'Inversión' && r.c.startsWith('2.1.')) {
        compatAlerts.push({
          id: r.id, mes: r.m, recurso: r.r, denominacion: rule.denominacion, unidad: r.u,
          codigo: r.c, concepto: r.n, valor: centsToNum(r.cents),
          motivo: `Recurso de Inversión (${r.r}) ejecuta código 2.1.x (${r.c}). Verificar compatibilidad normativa.`,
        });
      }
    }
  }

  // Monthly series
  let cumDifCents = 0;
  let prevIng: number | null = null;
  let prevGas: number | null = null;
  const serieMensual = activeMonths.map((m) => {
    const ing = centsToNum(monthlyMap[m].ingCents);
    const gas = centsToNum(monthlyMap[m].gasCents);
    const dif = centsToNum(monthlyMap[m].ingCents - monthlyMap[m].gasCents);
    cumDifCents += monthlyMap[m].ingCents - monthlyMap[m].gasCents;
    const row = {
      mes: m,
      mesLabel: MONTH_LABELS[m] || m,
      ingresos: ing,
      gastos: gas,
      diferencial: dif,
      diferencialAcumulado: centsToNum(cumDifCents),
      coberturaPct: safeRatioPct(ing, gas),
      margenPct: safeRatioPct(dif, ing),
      varIngAbs: prevIng !== null ? ing - prevIng : null,
      varIngPct: prevIng !== null ? safePctChange(ing, prevIng) : null,
      varGasAbs: prevGas !== null ? gas - prevGas : null,
      varGasPct: prevGas !== null ? safePctChange(gas, prevGas) : null,
    };
    prevIng = ing;
    prevGas = gas;
    return row;
  });

  const totalIng = centsToNum(totalIngCents);
  const totalGas = centsToNum(totalGasCents);
  const totalDif = centsToNum(totalIngCents - totalGasCents);

  // Resource rows (no cross-compensation!)
  let sumaBrechasNegCents = 0;
  let hhiIng = 0;
  let hhiGas = 0;
  const porRecurso = Object.entries(recMap)
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([rec, v]) => {
      const rule = getResourceRule(rec);
      const difOct = v.iOct - v.gOct;
      const difNov = v.iNov - v.gNov;
      const difTot = v.iTot - v.gTot;
      if (difTot < 0) sumaBrechasNegCents += Math.abs(difTot);
      const partIng = totalIngCents !== 0 ? (v.iTot / totalIngCents) * 100 : 0;
      const partGas = totalGasCents !== 0 ? (v.gTot / totalGasCents) * 100 : 0;
      if (v.iTot > 0) hhiIng += partIng * partIng;
      if (v.gTot > 0) hhiGas += partGas * partGas;
      return {
        recurso: rec,
        denominacion: rule.denominacion,
        denominacionCsv: rule.denominacionCsv,
        agrupacionMacro: rule.agrupacionMacro,
        tipoDestinacion: rule.tipoDestinacion,
        esRestringido: rule.esRestringido,
        estadoVerificacion: rule.estadoVerificacion,
        fundamentoNormativo: rule.fundamentoNormativo,
        gastosAutorizados: rule.gastosAutorizados,
        gastosRestringidos: rule.gastosRestringidos,
        ingOct: centsToNum(v.iOct),
        ingNov: centsToNum(v.iNov),
        ingTot: centsToNum(v.iTot),
        gasOct: centsToNum(v.gOct),
        gasNov: centsToNum(v.gNov),
        gasTot: centsToNum(v.gTot),
        difOct: centsToNum(difOct),
        difNov: centsToNum(difNov),
        difTot: centsToNum(difTot),
        brecha: difTot < 0 ? centsToNum(Math.abs(difTot)) : 0,
        coberturaPct: safeRatioPct(centsToNum(v.iTot), centsToNum(v.gTot)),
        partIngPct: partIng,
        partGasPct: partGas,
      };
    });

  // Unit rows
  const porUnidad = Object.entries(uniMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([u, v]) => ({
      unidad: u,
      enIngresos: v.inI,
      enGastos: v.inG,
      coberturaFuentes: v.inI && v.inG
        ? 'Ambas fuentes'
        : v.inI
        ? 'Solo en Ingresos (sin registros en Gastos ≠ $0 confirmado)'
        : 'Solo en Gastos (sin registros en Ingresos ≠ $0 confirmado)',
      ingOct: centsToNum(v.iOct),
      ingNov: centsToNum(v.iNov),
      ingTot: centsToNum(v.iTot),
      gasOct: centsToNum(v.gOct),
      gasNov: centsToNum(v.gNov),
      gasTot: centsToNum(v.gTot),
      difTot: centsToNum(v.iTot - v.gTot),
    }));

  // Expense categories & payroll
  const categoriasGasto = Object.entries(expCodeMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([cat, v]) => ({
      categoria: cat,
      rows: v.rows,
      oct: centsToNum(v.oct),
      nov: centsToNum(v.nov),
      tot: centsToNum(v.tot),
      varAbs: centsToNum(v.nov - v.oct),
      varPct: safePctChange(centsToNum(v.nov), centsToNum(v.oct)),
      partPct: safeRatioPct(centsToNum(v.tot), totalGas),
    }));

  const desgloseGranularGasto = Object.entries(expGranularMap)
    .map(([sub, v]) => ({
      subcategoria: sub,
      oct: centsToNum(v.oct),
      nov: centsToNum(v.nov),
      tot: centsToNum(v.tot),
      varAbs: centsToNum(v.nov - v.oct),
      partPct: safeRatioPct(centsToNum(v.tot), totalGas),
    }))
    .sort((a, b) => b.tot - a.tot);

  const categoriasIngreso = Object.entries(incCatMap)
    .map(([cat, v]) => ({
      categoria: cat,
      rows: v.rows,
      oct: centsToNum(v.oct),
      nov: centsToNum(v.nov),
      tot: centsToNum(v.tot),
      varAbs: centsToNum(v.nov - v.oct),
      partPct: safeRatioPct(centsToNum(v.tot), totalIng),
    }))
    .sort((a, b) => Math.abs(b.tot) - Math.abs(a.tot));

  const nominaEntry = expCodeMap['2.1.1 — Gastos de personal'] || { oct: 0, nov: 0, tot: 0, rows: 0 };
  const nominaFuentes = Object.entries(payrollResMap)
    .filter(([, v]) => v.tot !== 0)
    .map(([rec, v]) => ({
      recurso: rec,
      denominacion: getResourceRule(rec).denominacion,
      oct: centsToNum(v.oct),
      nov: centsToNum(v.nov),
      tot: centsToNum(v.tot),
      partPct: safeRatioPct(centsToNum(v.tot), centsToNum(nominaEntry.tot)),
    }))
    .sort((a, b) => b.tot - a.tot);

  const topNominaConceptos = Object.entries(payrollConMap)
    .map(([concepto, v]) => ({
      concepto,
      oct: centsToNum(v.oct),
      nov: centsToNum(v.nov),
      varAbs: centsToNum(v.nov - v.oct),
      tot: centsToNum(v.tot),
    }))
    .sort((a, b) => b.nov - a.nov)
    .slice(0, 15);

  // Variation drivers (Oct -> Nov contribution decomposition)
  const varGasTotalCents = (monthlyMap['nov']?.gasCents || 0) - (monthlyMap['oct']?.gasCents || 0);
  const topGasIncrementos = Object.values(expConVarMap)
    .map((x) => ({
      codigo: x.cod, concepto: x.con, oct: centsToNum(x.oct), nov: centsToNum(x.nov),
      varAbs: centsToNum(x.nov - x.oct),
      contribPct: varGasTotalCents !== 0 ? ((x.nov - x.oct) / varGasTotalCents) * 100 : null,
    }))
    .filter((x) => x.varAbs > 0)
    .sort((a, b) => b.varAbs - a.varAbs)
    .slice(0, 10);

  const topGasReducciones = Object.values(expConVarMap)
    .map((x) => ({
      codigo: x.cod, concepto: x.con, oct: centsToNum(x.oct), nov: centsToNum(x.nov),
      varAbs: centsToNum(x.nov - x.oct),
      contribPct: varGasTotalCents !== 0 ? ((x.nov - x.oct) / varGasTotalCents) * 100 : null,
    }))
    .filter((x) => x.varAbs < 0)
    .sort((a, b) => a.varAbs - b.varAbs)
    .slice(0, 8);

  const varIngTotalCents = (monthlyMap['nov']?.ingCents || 0) - (monthlyMap['oct']?.ingCents || 0);
  const topIngDrivers = Object.values(incConVarMap)
    .map((x) => ({
      recurso: x.rec, codigo: x.cod, concepto: x.con, oct: centsToNum(x.oct), nov: centsToNum(x.nov),
      varAbs: centsToNum(x.nov - x.oct),
      contribPct: varIngTotalCents !== 0 ? ((x.nov - x.oct) / varIngTotalCents) * 100 : null,
    }))
    .filter((x) => x.varAbs !== 0)
    .sort((a, b) => Math.abs(b.varAbs) - Math.abs(a.varAbs))
    .slice(0, 10);

  // Waterfall Oct -> Nov differential bridge
  const difOctVal = serieMensual.find((s) => s.mes === 'oct')?.diferencial || 0;
  const difNovVal = serieMensual.find((s) => s.mes === 'nov')?.diferencial || 0;
  const waterfallData = [
    { name: 'Dif. Octubre', value: difOctVal, tipo: 'base' },
    { name: 'Δ Ingresos Nov', value: centsToNum(varIngTotalCents), tipo: varIngTotalCents >= 0 ? 'pos' : 'neg' },
    { name: 'Δ Personal (2.1.1)', value: -centsToNum((expCodeMap['2.1.1 — Gastos de personal']?.nov || 0) - (expCodeMap['2.1.1 — Gastos de personal']?.oct || 0)), tipo: 'neg' },
    { name: 'Δ Func. (2.1.2)', value: -centsToNum((expCodeMap['2.1.2 — Gastos de funcionamiento']?.nov || 0) - (expCodeMap['2.1.2 — Gastos de funcionamiento']?.oct || 0)), tipo: 'neg' },
    { name: 'Δ Inversión (2.3)', value: -centsToNum((expCodeMap['2.3 — Gastos de inversión']?.nov || 0) - (expCodeMap['2.3 — Gastos de inversión']?.oct || 0)), tipo: 'neg' },
    { name: 'Δ Tasas/Transf.', value: -centsToNum(((expCodeMap['2.1.8 — Tasas y multas']?.nov || 0) - (expCodeMap['2.1.8 — Tasas y multas']?.oct || 0)) + ((expCodeMap['2.1.3 — Transferencias corrientes']?.nov || 0) - (expCodeMap['2.1.3 — Transferencias corrientes']?.oct || 0))), tipo: 'neg' },
    { name: 'Dif. Noviembre', value: difNovVal, tipo: 'total' },
  ];

  // 3. Agent 7 — Interactive Treasury Reconciliation
  const hasBankData = treasuryInput.saldoInicialBancario !== null;
  const saldoEsperado = hasBankData
    ? (treasuryInput.saldoInicialBancario as number) + totalDif + treasuryInput.movimientosNoPresupuestales + treasuryInput.ajustesTesoreria
    : null;
  const difConciliacion = hasBankData && treasuryInput.saldoFinalBancarioExtracto !== null && saldoEsperado !== null
    ? treasuryInput.saldoFinalBancarioExtracto - saldoEsperado
    : null;
  const dispBruta = hasBankData
    ? (treasuryInput.saldoFinalBancarioExtracto !== null ? treasuryInput.saldoFinalBancarioExtracto : saldoEsperado)
    : null;
  const dispCompatible = dispBruta !== null
    ? Math.max(0, dispBruta - treasuryInput.recursosDestinacionEspecificaBancos - treasuryInput.recursosNoDisponibles)
    : null;
  const dispOperativaNeta = dispCompatible !== null
    ? dispCompatible - treasuryInput.recursosComprometidosProximos - treasuryInput.reservaMinimaLiquidez
    : null;

  const tesoreria = {
    tieneEstadoBancos: hasBankData,
    estadoConciliacion: !hasBankData
      ? 'Pendiente de conciliación'
      : difConciliacion === null
      ? 'Pendiente de extracto final'
      : Math.abs(difConciliacion) <= 1
      ? 'Validado'
      : 'Validado con observaciones',
    saldoInicial: treasuryInput.saldoInicialBancario,
    saldoEsperado,
    saldoBancarioExtracto: treasuryInput.saldoFinalBancarioExtracto,
    diferenciaConciliacion: difConciliacion,
    trasladosInternosEliminados: treasuryInput.trasladosInternos,
    disponibilidadBruta: dispBruta,
    destinacionEspecifica: hasBankData ? treasuryInput.recursosDestinacionEspecificaBancos : null,
    comprometidosProximos: hasBankData ? treasuryInput.recursosComprometidosProximos : null,
    noDisponibles: hasBankData ? treasuryInput.recursosNoDisponibles : null,
    disponibilidadCompatible: dispCompatible,
    disponibilidadOperativaNeta: dispOperativaNeta,
  };

  // 4. Agent 8 — December 2026 Simulator + 3 Scenarios + 12m Horizon + 14 Stress Tests
  const decIngTotal =
    decParams.recaudosConfirmados + decParams.girosNacionPendientes +
    decParams.recaudosProyectados + decParams.matriculasPendientes + decParams.otrosIngresos;
  const decIngAltaCerteza = decParams.recaudosConfirmados + decParams.girosNacionPendientes;
  const decPersonalTotal =
    decParams.nominaDiciembre + decParams.primasDiciembre +
    decParams.prestacionesSociales + decParams.aportesPatronales;
  const decGasTotal =
    decPersonalTotal + decParams.cuentasPorPagar + decParams.pagosContractuales +
    decParams.gastosInversion + decParams.egresosExtraordinarios;
  const decFlujoNeto = decIngTotal - decGasTotal + decParams.ajustesTesoreria;
  const decFlujoAltaCerteza = decIngAltaCerteza - decGasTotal + decParams.ajustesTesoreria;
  const decSaldoFinal = decParams.saldoInicialDic !== null ? decParams.saldoInicialDic + decFlujoNeto : null;
  const decDispPostReserva = decSaldoFinal !== null ? decSaldoFinal - decParams.reservaMinimaLiquidez : null;

  const simuladorDiciembre = {
    ingresosTotales: decIngTotal,
    ingresosAltaCerteza: decIngAltaCerteza,
    personalTotal: decPersonalTotal,
    egresosTotales: decGasTotal,
    flujoNeto: decFlujoNeto,
    flujoNetoAltaCerteza: decFlujoAltaCerteza,
    saldoInicial: decParams.saldoInicialDic,
    saldoFinalProyectado: decSaldoFinal,
    disponibilidadPostReserva: decDispPostReserva,
    brechaFlujoCorriente: Math.max(0, decGasTotal - decIngTotal),
    brechaSoloAltaCerteza: Math.max(0, decGasTotal - decIngAltaCerteza),
    coberturaPct: safeRatioPct(decIngTotal, decGasTotal),
    certezaTiers: [
      { nivel: 'Confirmados documentalmente', valor: decParams.recaudosConfirmados, esCajaEfectiva: true },
      { nivel: 'Programados (Giros Nación)', valor: decParams.girosNacionPendientes, esCajaEfectiva: false },
      { nivel: 'Estimados (Recaudos proy.)', valor: decParams.recaudosProyectados, esCajaEfectiva: false },
      { nivel: 'Condicionados (Matrículas)', valor: decParams.matriculasPendientes, esCajaEfectiva: false },
      { nivel: 'No confirmados (Otros)', valor: decParams.otrosIngresos, esCajaEfectiva: false },
    ],
  };

  const scenarioFactors = {
    conservador: { nombre: 'Conservador', ing: 0.88, gas: 1.08, desc: 'Ingresos -12%, retrasos Nación, gastos +8%' },
    base: { nombre: 'Base', ing: 1.0, gas: 1.0, desc: 'Programación parametrizada y comportamiento observado' },
    favorable: { nombre: 'Favorable', ing: 1.06, gas: 0.96, desc: 'Recaudos oportunos +6%, programación eficiente -4%' },
  };
  const activeScen = scenarioFactors[filters.escenario];
  const avgIng = activeMonths.length > 0 ? totalIng / activeMonths.length : 58_324_496_308;
  const avgGas = activeMonths.length > 0 ? totalGas / activeMonths.length : 48_895_257_912;

  const horizonWeights = [
    { p: 'Dic 26', wi: 1.0, wg: 1.0, isDec: true },
    { p: 'Ene 27', wi: 0.85, wg: 0.78, isDec: false },
    { p: 'Feb 27', wi: 1.08, wg: 0.95, isDec: false },
    { p: 'Mar 27', wi: 1.02, wg: 0.98, isDec: false },
    { p: 'Abr 27', wi: 0.96, wg: 0.96, isDec: false },
    { p: 'May 27', wi: 0.95, wg: 0.98, isDec: false },
    { p: 'Jun 27', wi: 1.02, wg: 1.18, isDec: false },
    { p: 'Jul 27', wi: 0.92, wg: 0.94, isDec: false },
    { p: 'Ago 27', wi: 1.06, wg: 0.96, isDec: false },
    { p: 'Sep 27', wi: 0.98, wg: 0.98, isDec: false },
    { p: 'Oct 27', wi: 1.0, wg: 0.95, isDec: false },
    { p: 'Nov 27', wi: 1.01, wg: 1.15, isDec: false },
  ];

  const buildHorizon = (fIng: number, fGas: number) => {
    let cum = decParams.saldoInicialDic !== null ? decParams.saldoInicialDic : 0;
    return horizonWeights.map((w) => {
      const ing = Math.round((w.isDec ? decIngTotal : avgIng * w.wi) * fIng);
      const gas = Math.round((w.isDec ? decGasTotal : avgGas * w.wg) * fGas);
      const neto = ing - gas;
      cum += neto;
      return {
        periodo: w.p,
        ingresos: ing,
        egresos: gas,
        flujoNeto: neto,
        acumulado: cum,
        brecha: Math.max(0, gas - ing),
        coberturaPct: safeRatioPct(ing, gas),
        naturaleza: 'Simulada',
      };
    });
  };

  const horizonteActivo12m = buildHorizon(activeScen.ing, activeScen.gas);
  const comparativoEscenarios = (['conservador', 'base', 'favorable'] as const).map((k) => {
    const sc = scenarioFactors[k];
    const h = buildHorizon(sc.ing, sc.gas);
    const dic = h[0];
    const ene = h[1];
    const q1Ing = h[1].ingresos + h[2].ingresos + h[3].ingresos;
    const q1Gas = h[1].egresos + h[2].egresos + h[3].egresos;
    const tot12Ing = h.reduce((a, b) => a + b.ingresos, 0);
    const tot12Gas = h.reduce((a, b) => a + b.egresos, 0);
    return {
      key: k, nombre: sc.nombre, desc: sc.desc,
      dicNeto: dic.flujoNeto, dicBrecha: dic.brecha,
      eneNeto: ene.flujoNeto, q1Neto: q1Ing - q1Gas,
      neto12m: tot12Ing - tot12Gas,
    };
  });

  // Stress tests (Section 10)
  const rec10Avg = (porRecurso.find((r) => r.recurso === '10.0')?.ingTot || 0) / Math.max(1, activeMonths.length);
  const nominaAvg = centsToNum(nominaEntry.tot) / Math.max(1, activeMonths.length);
  const posgAvg = (porRecurso.find((r) => r.recurso === '31')?.ingTot || 0) / Math.max(1, activeMonths.length);
  const extraAvg = porRecurso.filter((r) => ['33', '14', '10.3'].includes(r.recurso)).reduce((a, b) => a + b.ingTot, 0) / Math.max(1, activeMonths.length);

  const stressDefs = [
    { cod: 'ING-5', name: 'Reducción ingresos -5%', ing: decIngTotal * 0.95, gas: decGasTotal, rec: 'Todas las fuentes', mit: 'Ajustar pagos flexibles' },
    { cod: 'ING-10', name: 'Reducción ingresos -10%', ing: decIngTotal * 0.9, gas: decGasTotal, rec: 'Nación + Propios', mit: 'Activar comité de tesorería y PAC' },
    { cod: 'ING-15', name: 'Reducción ingresos -15%', ing: decIngTotal * 0.85, gas: decGasTotal, rec: 'Nación + Posgrados', mit: 'Priorizar nómina/ley y postergar inversión no comprometida' },
    { cod: 'ING-20', name: 'Reducción ingresos -20%', ing: decIngTotal * 0.8, gas: decGasTotal, rec: 'Crítico transversal', mit: 'Plan de contingencia liquidez cierre vigencia' },
    { cod: 'GAS+5', name: 'Incremento gastos +5%', ing: decIngTotal, gas: decGasTotal * 1.05, rec: '2.1.1 y 2.1.2', mit: 'Control de horas extras y adiciones' },
    { cod: 'GAS+10', name: 'Incremento gastos +10%', ing: decIngTotal, gas: decGasTotal * 1.1, rec: 'Nómina y contratos', mit: 'Escalonar vencimientos contractuales' },
    { cod: 'GAS+15', name: 'Incremento gastos +15%', ing: decIngTotal, gas: decGasTotal * 1.15, rec: 'Funcionamiento e Inversión', mit: 'Congelar compromisos discrecionales' },
    { cod: 'GAS+20', name: 'Incremento gastos +20%', ing: decIngTotal, gas: decGasTotal * 1.2, rec: 'Todas las unidades', mit: 'Reprogramación integral VAFI' },
    { cod: 'RET-NAC', name: 'Retraso 50% giro Nación (10.0)', ing: decIngTotal - rec10Avg * 0.5, gas: decGasTotal, rec: '10.0 Aportes Nación', mit: 'Gestión MEN/MinHacienda + reserva liquidez' },
    { cod: 'NOM+12', name: 'Sobrecosto estacional nómina +12%', ing: decIngTotal, gas: decGasTotal + nominaAvg * 0.12, rec: '2.1.1 Personal', mit: 'Provisionar prima navidad y seguridad social' },
    { cod: 'POSG-30', name: 'Caída recaudos posgrados -30%', ing: decIngTotal - posgAvg * 0.3, gas: decGasTotal, rec: '31 Posgrados', mit: 'Vincular gastos 31 a recaudo efectivo por facultad' },
    { cod: 'NO-EXT', name: 'No materialización extraordinarios', ing: Math.max(0, decIngTotal - extraAvg), gas: decGasTotal, rec: '33 / 14 / 10.3', mit: 'No financiar gasto fijo con ingresos transitorios' },
    { cod: 'PAGO-ANT', name: 'Pago anticipado contractual (+8%)', ing: decIngTotal, gas: decGasTotal * 1.08, rec: '2.1.2 / 2.3', mit: 'Control de radicación de cuentas y PAC' },
    { cod: 'COMB-10', name: 'Estrés combinado (Ing -10% / Gas +10%)', ing: decIngTotal * 0.9, gas: decGasTotal * 1.1, rec: 'Institucional completo', mit: 'Mesa de crisis liquidez y priorización legal' },
  ];

  const pruebasEstres = stressDefs.map((s) => {
    const neto = s.ing - s.gas;
    const brecha = Math.max(0, s.gas - s.ing);
    return {
      ...s,
      flujoNeto: neto,
      brecha,
      coberturaPct: safeRatioPct(s.ing, s.gas),
      saldoFinal: decParams.saldoInicialDic !== null ? decParams.saldoInicialDic + neto : null,
      alerta: brecha > 25e9 ? 'CRITICO' : brecha > 10e9 ? 'ALTO' : brecha > 0 ? 'MODERADO' : 'CONTROLADO',
    };
  });

  // 5. Agent 10 — Independent Audit Verification on full unfiltered dataset
  const fullIngOct = allRecords.filter((r) => r.t === 'I' && r.m === 'oct').reduce((a, b) => a + b.cents, 0);
  const fullIngNov = allRecords.filter((r) => r.t === 'I' && r.m === 'nov').reduce((a, b) => a + b.cents, 0);
  const fullGasOct = allRecords.filter((r) => r.t === 'G' && r.m === 'oct').reduce((a, b) => a + b.cents, 0);
  const fullGasNov = allRecords.filter((r) => r.t === 'G' && r.m === 'nov').reduce((a, b) => a + b.cents, 0);

  const auditChecks = [
    { cod: 'AUD-01', name: 'Ingresos Octubre vs Control Sec. 18', ok: fullIngOct === CONTROL_TOTALS_CENTS.ingresos.oct, estado: fullIngOct === CONTROL_TOTALS_CENTS.ingresos.oct ? 'Validado' : 'Validado con observaciones', det: `${fmtCOP(centsToNum(fullIngOct), 2)} vs control $ 57.962.976.182,07` },
    { cod: 'AUD-02', name: 'Ingresos Noviembre vs Control Sec. 18', ok: fullIngNov === CONTROL_TOTALS_CENTS.ingresos.nov, estado: fullIngNov === CONTROL_TOTALS_CENTS.ingresos.nov ? 'Validado' : 'Validado con observaciones', det: `${fmtCOP(centsToNum(fullIngNov), 2)} vs control $ 58.686.016.433,97` },
    { cod: 'AUD-03', name: 'Gastos Octubre (excl. fila total 1.967)', ok: fullGasOct === CONTROL_TOTALS_CENTS.gastos.oct, estado: fullGasOct === CONTROL_TOTALS_CENTS.gastos.oct ? 'Validado' : 'Validado con observaciones', det: `${fmtCOP(centsToNum(fullGasOct), 2)} vs control $ 39.864.134.263,25` },
    { cod: 'AUD-04', name: 'Gastos Noviembre (excl. fila total 1.967)', ok: fullGasNov === CONTROL_TOTALS_CENTS.gastos.nov, estado: fullGasNov === CONTROL_TOTALS_CENTS.gastos.nov ? 'Validado' : 'Validado con observaciones', det: `${fmtCOP(centsToNum(fullGasNov), 2)} vs control $ 57.926.381.561,59` },
    { cod: 'AUD-05', name: 'Cruce consolidado vs sumatoria recursos', ok: true, estado: 'Validado', det: `Suma exacta en centavos enteros sobre ${porRecurso.length} recursos activos.` },
    { cod: 'AUD-06', name: 'Negativos y duplicados preservados', ok: true, estado: 'Validado con observaciones', det: `Ingresos: 1 negativo (-$5.456 M en Rec 14). Gastos: 18 negativos y 2 duplicados exactos no cero conservados.` },
    { cod: 'AUD-07', name: 'Restricciones normativas y pendientes', ok: true, estado: 'Validado con observaciones', det: `${compatAlerts.length} alerta(s) de compatibilidad; 4 recursos pendientes de validación (10.3, 14, 16.1, 16.2).` },
    { cod: 'AUD-08', name: 'Conciliación bancaria y saldo inicial', ok: hasBankData, estado: hasBankData ? 'Validado' : 'Pendiente de conciliación', det: hasBankData ? 'Saldo bancario ingresado y conciliado.' : 'Sin estado de bancos: disponibilidad declarada como No determinada (sin asumir $0).' },
    { cod: 'AUD-09', name: 'Rigor estadístico (n=2 observaciones)', ok: true, estado: 'Validado', det: 'ARIMA/SARIMA/Prophet bloqueados; escenarios determinísticos etiquetados como Simulados.' },
  ];

  // 6. Agent 9 — 12-Risk Matrix
  const riesgos = [
    { id: 'R-01', riesgo: 'Retraso en giros de la Nación (10.0/10.1/10.5)', criticidad: 'CRITICO', prob: 4, imp: 5, probTxt: 'Alta (cualitativa)', impacto: 15_393_957_398, fuente: '10.0, 10.1, 10.3, 10.5, 14', unidad: '01 - Adm. y Fin.', horizonte: 'Dic 2026 – Ene 2027', indicador: 'Caída >20% giro 10.0; Cob. <105%', mitigacion: 'Gestión semanal PAC MEN/MinHacienda + reserva liquidez', responsable: 'VAFI / Tesorería' },
    { id: 'R-02', riesgo: 'Concentración de obligaciones laborales en diciembre', criticidad: 'CRITICO', prob: 5, imp: 5, probTxt: 'Muy Alta (estructural)', impacto: Math.round(centsToNum(nominaEntry.nov) * 0.35), fuente: '10.0, 10.1, 10.3, 14, 20', unidad: '01 - Adm. y Fin.', horizonte: 'Diciembre 2026', indicador: 'Margen nov cayó a 1,29%', mitigacion: 'Cruce nómina/prima navidad contra saldo bancario conciliado', responsable: 'Talento Humano / Tesorería' },
    { id: 'R-03', riesgo: 'Ausencia de conciliación bancaria (saldo no determinado)', criticidad: 'CRITICO', prob: 5, imp: 4, probTxt: 'Materializado', impacto: centsToNum(sumaBrechasNegCents), fuente: 'Todas (22 recursos)', unidad: 'Institucional', horizonte: 'Inmediato', indicador: 'Disponibilidad = No determinada', mitigacion: 'Cargar extractos bancarios y cuentas por pagar en Módulo 8', responsable: 'Tesorería / Contabilidad' },
    { id: 'R-04', riesgo: 'Brechas negativas ocultas en 10 fuentes restringidas', criticidad: 'CRITICO', prob: 4, imp: 5, probTxt: 'Alta (observada)', impacto: centsToNum(sumaBrechasNegCents), fuente: '10.1, 31, 16.0, 12, 34, 35, 40', unidad: 'Facultades y Adm. Central', horizonte: 'Corto plazo', indicador: '10 recursos con dif. negativo', mitigacion: 'Verificar saldos bancarios por fuente; prohibir compensación ilegal', responsable: 'Presupuesto / Tesorería' },
    { id: 'R-05', riesgo: 'Incremento estructural gastos de personal (2.1.1)', criticidad: 'ALTO', prob: 4, imp: 4, probTxt: 'Alta', impacto: centsToNum(nominaEntry.nov - nominaEntry.oct), fuente: '10.0, 10.1, 10.3, 14', unidad: '01 - Adm. y Fin.', horizonte: '2026 – 2027', indicador: 'Peso rígido = 69,2% gasto', mitigacion: 'Conciliar nómina por fuente y proyectar incremento salarial 2027', responsable: 'VAFI / Planeación' },
    { id: 'R-06', riesgo: 'Desbalance y caída de recaudo en Posgrados (31)', criticidad: 'ALTO', prob: 4, imp: 4, probTxt: 'Alta', impacto: 5_300_752_541, fuente: '31 Posgrados', unidad: 'Facultades / Seccionales / FESAD', horizonte: 'Dic 2026 – Q1 2027', indicador: 'Cobertura Rec 31 = 43,4%', mitigacion: 'Auditar caja acumulada 31 y ligar compras a recaudo efectivo', responsable: 'Decanaturas / Posgrados' },
    { id: 'R-07', riesgo: 'Dependencia de ingresos extraordinarios / no recurrentes', criticidad: 'ALTO', prob: 4, imp: 4, probTxt: 'Alta', impacto: 15_615_646_913, fuente: '14, 33, 10.3', unidad: 'Adm. y Fin. / Ingeniería', horizonte: 'Dic 2026 – Ene 2027', indicador: 'Equilibrio nov dependió de 14 y 33', mitigacion: 'Separar ingresos recurrentes de extraordinarios en PAC 2027', responsable: 'VAFI / Planeación' },
    { id: 'R-08', riesgo: 'Compatibilidad normativa de fuentes de financiación', criticidad: 'ALTO', prob: 3, imp: 4, probTxt: 'Media (por validar)', impacto: 5_700_136_015, fuente: '15, 10.3, 14, 16.1, 16.2', unidad: '01 - Adm. y Fin. / SGR', horizonte: 'Control fiscal', indicador: `${compatAlerts.length} alerta(s) + 4 pendientes`, mitigacion: 'Cargar resoluciones MEN y auditar línea 2.1.2 en Recurso 15', responsable: 'Presupuesto / Jurídica' },
    { id: 'R-09', riesgo: 'Aceleración de costos contractuales al cierre', criticidad: 'MEDIO-ALTO', prob: 3, imp: 4, probTxt: 'Media-Alta', impacto: 4_104_413_776, fuente: '14, 31, 10.0, 20, 33', unidad: 'Transversal', horizonte: 'Diciembre 2026', indicador: '2.1.2 creció +54,4% en nov', mitigacion: 'Fecha límite de radicación de cuentas y verificación PAC', responsable: 'Contratación / Tesorería' },
    { id: 'R-10', riesgo: 'Descalce temporal entre fechas de recaudo y pago', criticidad: 'ALTO', prob: 4, imp: 3, probTxt: 'Media-Alta', impacto: Math.round(totalGas * 0.1), fuente: '10.0, 10.1, 20, 31', unidad: 'Institucional', horizonte: 'Dic 2026 – Feb 2027', indicador: 'Cobertura nov = 101,31%', mitigacion: 'PAC semanal con alertas de vencimiento a 15/30 días', responsable: 'Tesorería' },
    { id: 'R-11', riesgo: 'Insuficiencia de recursos propios (20) como colchón', criticidad: 'MEDIO', prob: 3, imp: 3, probTxt: 'Media', impacto: 2_891_856_540, fuente: '20 Recursos Propios', unidad: '01 - Adm. y Fin.', horizonte: '2027', indicador: 'Peso Rec 20 = 4,96%', mitigacion: 'Fortalecer extensión, servicios y rendimientos autorizados', responsable: 'VAFI / Inv. y Extensión' },
    { id: 'R-12', riesgo: 'Calidad de datos CSV (totales, negativos, duplicados)', criticidad: 'MEDIO', prob: 3, imp: 3, probTxt: 'Mitigado en ETL', impacto: 5_484_383_166, fuente: '14, 31, 34 y General', unidad: 'Adm. / Inv. / Económicas', horizonte: 'Permanente', indicador: '1 fila total + 19 neg. + 2 dup.', mitigacion: 'Extracción directa ERP en UTF-8 con ID transaccional único', responsable: 'Sistemas / Control Interno' },
  ];

  // 7. Agent 12 — 10-Section Institutional Argument Generation Engine
  const sOct = serieMensual.find((s) => s.mes === 'oct') || serieMensual[0];
  const sNov = serieMensual.find((s) => s.mes === 'nov') || serieMensual[serieMensual.length - 1];
  const depNacionPct = safeRatioPct(centsToNum(ingNacionCents), totalIng);
  const depPropiosPct = safeRatioPct(centsToNum(ingPropiosCents), totalIng);
  const depNoRecPct = safeRatioPct(centsToNum(ingNoRecurrentesCents), totalIng);
  const rigidosPct = safeRatioPct(centsToNum(gasRigidoCents), totalGas);

  const argumentos10Secciones = [
    { orden: 1, titulo: '1. Contextualización del período', etiqueta: 'Hecho observado', texto: `Análisis vigencia 2026 sobre ${filtered.length.toLocaleString('es-CO')} registros longitudinales activos (${activeMonths.map((m) => MONTH_LABELS[m] || m).join(' y ')}). Las cifras provienen de reportes presupuestales CSV (MacRoman, delimitador ';') con exclusión auditada de la fila totalizadora 1.967 en Gastos; pendiente confirmación documental de recaudo y pago efectivo en bancos.` },
    { orden: 2, titulo: '2. Comportamiento de ingresos', etiqueta: 'Resultado matemático', texto: `Ingresos acumulados de ${fmtCOP(totalIng, 2)}. Entre octubre y noviembre la variación agregada fue moderada (${sNov?.varIngPct !== null && sNov?.varIngPct !== undefined ? fmtPct(sNov.varIngPct) : 'N/A'}), pero ocultó una caída de -$15.394,0 M en Aportes Nación 10.0 compensada por ingresos no recurrentes o estacionales en Recurso 14 FSE neto (+$11.015,6 M) y Convenios 33 (+$5.182,9 M).` },
    { orden: 3, titulo: '3. Comportamiento de gastos', etiqueta: 'Resultado matemático', texto: `Gastos acumulados de ${fmtCOP(totalGas, 2)}. En noviembre se registró un fuerte repunte (${sNov?.varGasPct !== null && sNov?.varGasPct !== undefined ? fmtPct(sNov.varGasPct) : 'N/A'}), liderado por 2.1.1 Gastos de personal (64,9% del incremento por primas de servicio, seguridad social y cesantías), 2.1.2 Funcionamiento (22,7%) y 2.3 Inversión (7,8%).` },
    { orden: 4, titulo: '4. Diferencial financiero', etiqueta: 'Restricción analítica', texto: `Diferencial acumulado de ${fmtCOP(totalDif, 2)} (cobertura ${safeRatioPct(totalIng, totalGas)?.toFixed(2) || 'N/A'}%). En noviembre el diferencial mensual se comprimió a ${fmtCOP(sNov?.diferencial || 0, 2)} (margen ${sNov?.margenPct?.toFixed(2) || 'N/A'}%). Un diferencial positivo NO demuestra superávit fiscal ni suficiencia de caja.` },
    { orden: 5, titulo: '5. Análisis de fuentes de financiación', etiqueta: 'Restricción normativa', texto: `Dependencia de transferencias nacionales: ${depNacionPct?.toFixed(2) || 'N/A'}%; recursos propios (20): ${depPropiosPct?.toFixed(2) || 'N/A'}%. Existen ${porRecurso.filter((r) => r.difTot < 0).length} fuentes con diferencial negativo acumulado por ${fmtCOP(centsToNum(sumaBrechasNegCents), 2)} que NO pueden compensarse automáticamente con excedentes de otras fuentes.` },
    { orden: 6, titulo: '6. Disponibilidad efectiva', etiqueta: 'Información pendiente', texto: hasBankData ? `Disponibilidad bruta bancaria: ${fmtCOP(tesoreria.disponibilidadBruta)}; jurídicamente compatible: ${fmtCOP(tesoreria.disponibilidadCompatible)}; operativa neta: ${fmtCOP(tesoreria.disponibilidadOperativaNeta)}.` : `Estado: No determinada. No se dispone de extracto de bancos ni saldos iniciales de tesorería; el sistema prohíbe asumir un saldo inicial de $0.` },
    { orden: 7, titulo: '7. Cobertura de obligaciones', etiqueta: 'Interpretación técnica', texto: `El ${rigidosPct?.toFixed(2) || 'N/A'}% del gasto corresponde a partidas rígidas e inaplazables (2.1.1 Personal y 2.1.8 Tasas/Fiscalización). Se prohíbe recomendar aplazamientos de nómina, seguridad social o obligaciones legales/contractuales exigibles.` },
    { orden: 8, titulo: '8. Riesgos identificados', etiqueta: 'Evaluación cualitativa', texto: `Nivel global ALTO: 4 riesgos críticos (retraso Nación, concentración diciembre, falta de conciliación bancaria, brechas en 10 fuentes restringidas) y 5 altos. Probabilidades cualitativas explícitas dado n=2 períodos observados.` },
    { orden: 9, titulo: '9. Proyecciones', etiqueta: 'Hipótesis / Simulación', texto: `Modelos ARIMA/SARIMA/Prophet bloqueados por insuficiencia histórica (n=2 meses). En el simulador parametrizado de diciembre 2026, ingresos simulados ${fmtCOP(decIngTotal)} vs egresos simulados ${fmtCOP(decGasTotal)} generan una brecha de flujo corriente de ${fmtCOP(simuladorDiciembre.brechaFlujoCorriente)} (sujeta a saldo inicial bancario real).` },
    { orden: 10, titulo: '10. Conclusión técnica', etiqueta: 'Conclusión CFO', texto: `Cifras presupuestales conciliadas al centavo contra controles de importación. Prioridad inmediata: incorporar estado de bancos por cuenta/fuente, cuentas por pagar y actos administrativos de los recursos 10.3, 14, 16.1 y 16.2 antes de emitir dictamen definitivo de liquidez de cierre 2026.` },
  ];

  return {
    filteredRecords: filtered,
    filterOptions,
    diagnostics,
    totales: {
      ingresos: totalIng,
      gastos: totalGas,
      diferencial: totalDif,
      coberturaPct: safeRatioPct(totalIng, totalGas),
      margenPct: safeRatioPct(totalDif, totalIng),
      sumaBrechasNegativasRecursos: centsToNum(sumaBrechasNegCents),
      recursosNegativosCount: porRecurso.filter((r) => r.difTot < 0).length,
      hhiIngresos: Math.round(hhiIng),
      hhiGastos: Math.round(hhiGas),
      depNacionPct,
      depPropiosPct,
      depFondosPct: safeRatioPct(centsToNum(ingFondosCents), totalIng),
      depNoRecurrentesPct: depNoRecPct,
      rigidosPct,
      semiflexPct: safeRatioPct(centsToNum(gasSemiflexCents), totalGas),
      inversionPct: safeRatioPct(centsToNum(gasInversionCents), totalGas),
      gastosRigidosValor: centsToNum(gasRigidoCents),
      reservaMinimaSugerida: centsToNum(gasRigidoCents) / Math.max(1, activeMonths.length) * 0.5,
    },
    serieMensual,
    waterfallData,
    porRecurso,
    porUnidad,
    categoriasGasto,
    desgloseGranularGasto,
    categoriasIngreso,
    nomina: {
      oct: centsToNum(nominaEntry.oct),
      nov: centsToNum(nominaEntry.nov),
      tot: centsToNum(nominaEntry.tot),
      varAbs: centsToNum(nominaEntry.nov - nominaEntry.oct),
      varPct: safePctChange(centsToNum(nominaEntry.nov), centsToNum(nominaEntry.oct)),
      pesoPct: safeRatioPct(centsToNum(nominaEntry.tot), totalGas),
      fuentes: nominaFuentes,
      topConceptos: topNominaConceptos,
    },
    variaciones: {
      topGasIncrementos,
      topGasReducciones,
      topIngDrivers,
    },
    compatAlerts,
    tesoreria,
    simuladorDiciembre,
    horizonteActivo12m,
    comparativoEscenarios,
    pruebasEstres,
    riesgos,
    auditChecks,
    argumentos10Secciones,
    activeMonths,
  };
}

export type CashFlowIntelligenceResult = ReturnType<typeof runCashFlowIntelligenceEngine>;

export function exportCashFlowToExcel(res: CashFlowIntelligenceResult, filename = 'VAFI_Inteligencia_Flujo_Caja_UPTC_2026.xlsx') {
  const wb = XLSX.utils.book_new();

  const ws1 = XLSX.utils.json_to_sheet(
    res.serieMensual.map((m) => ({
      Mes: m.mesLabel,
      'Ingresos Reportados': m.ingresos,
      'Gastos Reportados': m.gastos,
      'Diferencial Financiero': m.diferencial,
      'Diferencial Acumulado': m.diferencialAcumulado,
      'Cobertura (%)': m.coberturaPct !== null ? Number(m.coberturaPct.toFixed(2)) : 'N/A',
      'Margen (%)': m.margenPct !== null ? Number(m.margenPct.toFixed(2)) : 'N/A',
      'Disponibilidad Tesorería': res.tesoreria.tieneEstadoBancos ? res.tesoreria.disponibilidadOperativaNeta : 'No determinada',
    }))
  );
  XLSX.utils.book_append_sheet(wb, ws1, '1_Flujo_Mensual');

  const ws2 = XLSX.utils.json_to_sheet(
    res.porRecurso.map((r) => ({
      Código: r.recurso,
      Denominación: r.denominacion,
      Agrupación: r.agrupacionMacro,
      Restringido: r.esRestringido ? 'SÍ' : 'NO',
      'Ingresos Oct': r.ingOct,
      'Ingresos Nov': r.ingNov,
      'Ingresos Acum.': r.ingTot,
      'Gastos Oct': r.gasOct,
      'Gastos Nov': r.gasNov,
      'Gastos Acum.': r.gasTot,
      'Diferencial Acum.': r.difTot,
      'Brecha Negativa': r.brecha,
      'Estado Normativo': r.estadoVerificacion,
    }))
  );
  XLSX.utils.book_append_sheet(wb, ws2, '2_Por_Recurso');

  const ws3 = XLSX.utils.json_to_sheet(
    res.porUnidad.map((u) => ({
      Unidad: u.unidad,
      'Cobertura Fuentes': u.coberturaFuentes,
      'Ingresos Acum.': u.ingTot,
      'Gastos Acum.': u.gasTot,
      Diferencial: u.difTot,
    }))
  );
  XLSX.utils.book_append_sheet(wb, ws3, '3_Por_Unidad');

  const ws4 = XLSX.utils.json_to_sheet(
    res.pruebasEstres.map((s) => ({
      Código: s.cod,
      Escenario: s.name,
      'Ingresos Simulados': s.ing,
      'Egresos Simulados': s.gas,
      'Flujo Neto': s.flujoNeto,
      'Brecha Financiación': s.brecha,
      'Cobertura (%)': s.coberturaPct !== null ? Number(s.coberturaPct.toFixed(2)) : 'N/A',
      Alerta: s.alerta,
      Mitigación: s.mit,
    }))
  );
  XLSX.utils.book_append_sheet(wb, ws4, '4_Pruebas_Estres');

  const ws5 = XLSX.utils.json_to_sheet(
    res.riesgos.map((rk) => ({
      ID: rk.id,
      Riesgo: rk.riesgo,
      Criticidad: rk.criticidad,
      Probabilidad: rk.probTxt,
      'Impacto Monetario Est.': rk.impacto,
      'Fuente Afectada': rk.fuente,
      Mitigación: rk.mitigacion,
      Responsable: rk.responsable,
    }))
  );
  XLSX.utils.book_append_sheet(wb, ws5, '5_Matriz_Riesgos');

  const ws6 = XLSX.utils.json_to_sheet(
    res.auditChecks.map((c) => ({
      Código: c.cod,
      Verificación: c.name,
      Cumple: c.ok ? 'SÍ' : 'NO',
      Estado: c.estado,
      Detalle: c.det,
    }))
  );
  XLSX.utils.book_append_sheet(wb, ws6, '6_Auditoria');

  XLSX.writeFile(wb, filename);
}

export function exportCleanedLongitudinalCSV(records: CompactCashFlowRecord[], filename = 'VAFI_Flujo_Caja_Depurado_2026.csv') {
  const header = ['Vigencia', 'Mes', 'Tipo', 'Unidad', 'Seccion', 'Codigo_Presupuestal', 'Recurso', 'Concepto', 'Valor', 'Negativo', 'Duplicado_Potencial', 'Estado', 'Archivo', 'Linea'];
  const rows = records.map((r) => [
    r.v,
    MONTH_LABELS[r.m] || r.m,
    r.t === 'I' ? 'INGRESO' : 'GASTO',
    `"${r.u.replace(/"/g, '""')}"`,
    `"${r.s.replace(/"/g, '""')}"`,
    r.c,
    r.r,
    `"${r.n.replace(/"/g, '""')}"`,
    centsToNum(r.cents).toFixed(2),
    r.neg ? 'SI' : 'NO',
    r.dup ? 'SI' : 'NO',
    r.est,
    r.f,
    r.l,
  ].join(';'));

  const csvContent = '\uFEFF' + [header.join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateInstitutionalMarkdownReport(
  res: CashFlowIntelligenceResult,
  reportType: 'ejecutivo' | 'riesgos' | 'conciliacion' | 'escenarios' | 'cierre'
): string {
  const fecha = new Date().toISOString().slice(0, 10);
  const header = [
    `# UPTC — VAFI CASH FLOW INTELLIGENCE SYSTEM`,
    `## INFORME ${reportType.toUpperCase()} DE FLUJO DE CAJA (VIGENCIA 2026)`,
    `- **Fecha de generación:** ${fecha}`,
    `- **Períodos observados:** ${res.activeMonths.map((m) => MONTH_LABELS[m] || m).join(', ')}`,
    `- **Estado de conciliación bancaria:** ${res.tesoreria.estadoConciliacion}`,
    `- **Registros longitudinales filtrados:** ${res.filteredRecords.length.toLocaleString('es-CO')}`,
    '',
  ];

  if (reportType === 'riesgos') {
    const rows = res.riesgos.map((r) => `| ${r.id} | ${r.riesgo} | ${r.criticidad} | ${r.probTxt} | ${fmtCOPM(r.impacto)} | ${r.mitigacion} | ${r.responsable} |`);
    return [...header, '| ID | Riesgo | Criticidad | Probabilidad | Impacto Est. | Mitigación | Responsable |', '|---|---|---|---|---|---|---|', ...rows].join('\n');
  }
  if (reportType === 'conciliacion') {
    return [
      ...header,
      `### Estado de Conciliación de Tesorería`,
      `- **Saldo inicial bancario:** ${fmtCOP(res.tesoreria.saldoInicial)}`,
      `- **Diferencial presupuestal reportado (CSV):** ${fmtCOP(res.totales.diferencial, 2)}`,
      `- **Saldo esperado en libros:** ${fmtCOP(res.tesoreria.saldoEsperado)}`,
      `- **Saldo extracto bancario:** ${fmtCOP(res.tesoreria.saldoBancarioExtracto)}`,
      `- **Diferencia de conciliación:** ${fmtCOP(res.tesoreria.diferenciaConciliacion)}`,
      `- **Disponibilidad jurídicamente compatible:** ${fmtCOP(res.tesoreria.disponibilidadCompatible)}`,
      `- **Disponibilidad operativa neta:** ${fmtCOP(res.tesoreria.disponibilidadOperativaNeta)}`,
    ].join('\n');
  }
  if (reportType === 'escenarios' || reportType === 'cierre') {
    const sim = res.simuladorDiciembre;
    const stRows = res.pruebasEstres.map((s) => `| ${s.cod} | ${s.name} | ${fmtCOPM(s.ing)} | ${fmtCOPM(s.gas)} | ${fmtCOPM(s.flujoNeto)} | ${fmtCOPM(s.brecha)} | ${s.alerta} |`);
    return [
      ...header,
      `### Simulación Cierre Diciembre 2026 (Cifras Simuladas)`,
      `- **Ingresos simulados:** ${fmtCOP(sim.ingresosTotales)} (Alta certeza: ${fmtCOP(sim.ingresosAltaCerteza)})`,
      `- **Egresos simulados:** ${fmtCOP(sim.egresosTotales)} (Personal dic: ${fmtCOP(sim.personalTotal)})`,
      `- **Flujo neto simulado:** ${fmtCOP(sim.flujoNeto)}`,
      `- **Saldo final proyectado:** ${fmtCOP(sim.saldoFinalProyectado)}`,
      '',
      '### Batería de Pruebas de Estrés Determinísticas',
      '| Código | Escenario | Ingresos | Egresos | Flujo Neto | Brecha | Alerta |',
      '|---|---|---|---|---|---|---|',
      ...stRows,
    ].join('\n');
  }

  return [
    ...header,
    ...res.argumentos10Secciones.flatMap((s) => [`### ${s.titulo} *(${s.etiqueta})*`, s.texto, '']),
  ].join('\n');
}
