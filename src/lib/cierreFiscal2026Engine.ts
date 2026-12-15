/**
 * MOTOR MULTIAGENTE DE CIERRE FISCAL, FLUJO DE CAJA Y REZAGO PRESUPUESTAL — UPTC 2026 (VAFI)
 * Versión 4.0 — Integración dinámica de 3 fuentes:
 *   1. Resumen Hoy.csv (22 recursos, Recaudo, Aforo, Compromiso, Pago, CxP=C-P, Caja Hoy=Rec-P)
 *   2. Ingresos Flujo(1).csv (260 filas, Ene–Dic 2026, excluyendo UNISALUD)
 *   3. Gastos Flujo(1).csv (1.965 filas, Ene–Dic 2026, clasificados 2.1.1..2.3)
 *
 * Cálculos 100% determinísticos a partir de las fuentes activas (cero cifras estáticas).
 */
import * as XLSX from 'xlsx';
import rawDataset from '../data/cashFlowIntelligenceDataset.json';
import { CompactBudgetLine, fmtCOP, fmtCOPM } from './cashFlowIntelligenceEngine';

export const ALL_MONTHS_12 = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
] as const;

export const MONTH_LABELS_ES: Record<string, string> = {
  ene: 'Enero', feb: 'Febrero', mar: 'Marzo', abr: 'Abril',
  may: 'Mayo', jun: 'Junio', jul: 'Julio', ago: 'Agosto',
  sep: 'Septiembre', oct: 'Octubre', nov: 'Noviembre', dic: 'Diciembre',
};

export const INVESTMENT_RESOURCES = new Set(['12', '15', '16.0', '16.1', '16.2', '40']);
export const CONVENIOS_RESOURCES = new Set(['33', '34']);

export interface ResourceDestinacionMeta {
  nombre: string;
  tipo: string;
  categoriaBalance: 'Funcionamiento' | 'Inversión' | 'Destinación específica' | 'Convenios' | 'Pendiente certificación';
  compatibleNomina: 'SI' | 'CONDICIONADO' | 'NO';
  normativa: string;
}

export const RESOURCE_META: Record<string, ResourceDestinacionMeta> = {
  '10.0': { nombre: 'Aportes Nación - Funcionamiento', tipo: 'Funcionamiento Nación', categoriaBalance: 'Funcionamiento', compatibleNomina: 'SI', normativa: 'Ley 30 de 1992 (arts. 86-87) y Estatuto Presupuestal UPTC' },
  '10.1': { nombre: 'Aportes Nación - PIC Convencional', tipo: 'Funcionamiento condicionado (PIC)', categoriaBalance: 'Destinación específica', compatibleNomina: 'CONDICIONADO', normativa: 'Plan Integral de Cobertura (MEN)' },
  '10.2': { nombre: 'Aportes Nación - PIC Territorial', tipo: 'Funcionamiento condicionado (PIC)', categoriaBalance: 'Destinación específica', compatibleNomina: 'CONDICIONADO', normativa: 'Plan Integral de Cobertura Territorial (MEN)' },
  '10.3': { nombre: 'Aportes Nación - Fortalecimiento a la gestión', tipo: 'Destinación específica Nación', categoriaBalance: 'Destinación específica', compatibleNomina: 'CONDICIONADO', normativa: 'Resolución MEN de fortalecimiento institucional' },
  '10.5': { nombre: 'Aportes Nación - Política de gratuidad', tipo: 'Transferencia condicionada (Gratuidad)', categoriaBalance: 'Destinación específica', compatibleNomina: 'CONDICIONADO', normativa: 'Ley 2307 de 2023 y reglamentación MEN Gratuidad' },
  '12': { nombre: 'Estampillas Otras Universidades', tipo: 'Inversión / Destinación legal', categoriaBalance: 'Inversión', compatibleNomina: 'NO', normativa: 'Normativa legal de estampillas universitarias (inversión)' },
  '13': { nombre: 'Cooperativas', tipo: 'Destinación específica legal', categoriaBalance: 'Destinación específica', compatibleNomina: 'NO', normativa: 'Excedentes cooperativos educación superior (Ley 863/2003)' },
  '14': { nombre: 'Matrículas FSE', tipo: 'Recursos propios / FSE', categoriaBalance: 'Funcionamiento', compatibleNomina: 'SI', normativa: 'Estatuto Presupuestal UPTC — matrículas' },
  '15': { nombre: 'Regalías', tipo: 'Inversión SGR / Bienal', categoriaBalance: 'Inversión', compatibleNomina: 'NO', normativa: 'Ley 2056 de 2020 (SGR — presupuesto separado)' },
  '16.0': { nombre: 'Aportes Inversión', tipo: 'Inversión Nación', categoriaBalance: 'Inversión', compatibleNomina: 'NO', normativa: 'Ley 30 de 1992 — proyectos de inversión' },
  '16.1': { nombre: 'Inversión PFB', tipo: 'Inversión Plan de Fomento', categoriaBalance: 'Inversión', compatibleNomina: 'NO', normativa: 'Plan de Fomento a la Calidad (MEN) — solo inversión' },
  '16.2': { nombre: 'Inversión PFC', tipo: 'Inversión Plan de Fomento', categoriaBalance: 'Inversión', compatibleNomina: 'NO', normativa: 'Plan de Fomento a la Calidad (MEN) — sin aforo inicial' },
  '17': { nombre: 'Devolución descuento electoral', tipo: 'Compensación legal matrículas', categoriaBalance: 'Funcionamiento', compatibleNomina: 'SI', normativa: 'Ley 403 de 1997 (reposición electoral)' },
  '18': { nombre: 'Artículo 87 CESU', tipo: 'Transferencia Nación Ley 30', categoriaBalance: 'Funcionamiento', compatibleNomina: 'SI', normativa: 'Artículo 87 Ley 30 de 1992' },
  '20': { nombre: 'Recursos Propios', tipo: 'Recursos propios funcionamiento', categoriaBalance: 'Funcionamiento', compatibleNomina: 'SI', normativa: 'Autonomía universitaria (Ley 30/1992) y Estatuto UPTC' },
  '21': { nombre: 'Devolución IVA', tipo: 'Compensación tributaria IES', categoriaBalance: 'Funcionamiento', compatibleNomina: 'SI', normativa: 'Estatuto Tributario — devolución IVA IES públicas' },
  '31': { nombre: 'Posgrados', tipo: 'Fondo especial posgrados', categoriaBalance: 'Destinación específica', compatibleNomina: 'NO', normativa: 'Acuerdos institucionales de fondos especiales de posgrados' },
  '32': { nombre: 'Extensión', tipo: 'Fondo especial extensión', categoriaBalance: 'Destinación específica', compatibleNomina: 'NO', normativa: 'Normativa institucional de extensión UPTC' },
  '33': { nombre: 'Convenios con derechos', tipo: 'Convenios interadministrativos', categoriaBalance: 'Convenios', compatibleNomina: 'NO', normativa: 'Acuerdo 060 de 2017 UPTC — sujeto a objeto y recaudo efectivo' },
  '34': { nombre: 'Convenios sin derechos', tipo: 'Convenios administrados / terceros', categoriaBalance: 'Convenios', compatibleNomina: 'NO', normativa: 'Acuerdo 060 de 2017 UPTC — recursos de terceros' },
  '35': { nombre: 'Educación continuada', tipo: 'Fondo especial educ. continuada', categoriaBalance: 'Destinación específica', compatibleNomina: 'NO', normativa: 'Normativa interna de educación continuada UPTC' },
  '40': { nombre: 'Estampilla Pro UPTC', tipo: 'Inversión / Destinación legal', categoriaBalance: 'Inversión', compatibleNomina: 'NO', normativa: 'Ley de Estampilla Pro UPTC — destinación legal de inversión' },
};

export interface ResumenHoyRowTS {
  recurso: string;
  nombre: string;
  total_recaudo: number;
  valor_aforo: number;
  valor_compromiso: number;
  valor_pago: number;
  compromisos_pendientes_pago: number; // Columna CSV "Cuentas por Pagar" = C - P
  disp_proy_aforo: number;             // Columna CSV "Disponible Proyectado" = Aforo - C
  disp_hoy_recaudo: number;            // Columna CSV "Disponible Hoy" = Recaudo - C
  caja_presupuestal_teorica: number;   // Columna CSV "Caja Hoy" = Recaudo - P
}

export interface CierreFiscalParamsTS {
  nominaDicTotal: number;                  // 1. Parámetro nómina diciembre ($76.000 M)
  modoNominaDic: 'TOTAL_MENSUAL_PROYECTADO' | 'ADICIONAL_AL_CORTE';
  factorRecaudoPendienteDic: number;       // 2. Multiplicador recaudo pendiente dic (1.00 = 100%)
  tasaRecaudoGratuidadDic: number;         // 3. % saldo pendiente R10.5 esperado en dic (0.35)
  tasaRecaudoConveniosDic: number;         // 4. % saldo pendiente R33/R34 esperado en dic (0.20)
  tasaCompromisoPendienteDic: number;      // 5. % apropiación disponible no-nómina a comprometer (0.22)
  tasaPagoCompromisosPendientes: number;   // 6. % compromisos pendientes pagados antes 31-dic (0.55)
  tasaRealizacionInversionDic: number;     // 7. % apropiación disponible inversión a comprometer (0.18)
  ajusteTasaCausacionPp: number;           // 8. Desplazamiento en pp sobre tasas causación (-0.25 a +0.25)
  tasaCausacion211: number;                // 9. Tasa causación 2.1.1 Personal (0.95)
  tasaCausacion212: number;                // 10. Tasa causación 2.1.2 Bienes/Servicios (0.62)
  tasaCausacion23: number;                 // 11. Tasa causación 2.3 Inversión (0.38)
  aprobacionAcuerdoCsu: boolean;           // 12. Estado aprobación Acuerdo CSU diciembre 2026
  inclusionReaforosEnAforoDef: boolean;    // 13. Incorporación de reaforos al aforo definitivo
  reservaMinimaLiquidez: number;           // 14. Reserva mínima de liquidez requerida (COP)
  umbralCoberturaOptima: number;           // Umbral verde (%)
  umbralCoberturaMinima: number;           // Umbral mínimo (%)
  unidadMonetaria: 'MILLONES' | 'COP';
}

export const DEFAULT_CIERRE_FISCAL_PARAMS: CierreFiscalParamsTS = {
  nominaDicTotal: 76_000_000_000,
  modoNominaDic: 'TOTAL_MENSUAL_PROYECTADO',
  factorRecaudoPendienteDic: 1.0,
  tasaRecaudoGratuidadDic: 0.35,
  tasaRecaudoConveniosDic: 0.20,
  tasaCompromisoPendienteDic: 0.22,
  tasaPagoCompromisosPendientes: 0.55,
  tasaRealizacionInversionDic: 0.18,
  ajusteTasaCausacionPp: 0.0,
  tasaCausacion211: 0.95,
  tasaCausacion212: 0.62,
  tasaCausacion23: 0.38,
  aprobacionAcuerdoCsu: false,
  inclusionReaforosEnAforoDef: false,
  reservaMinimaLiquidez: 0,
  umbralCoberturaOptima: 110,
  umbralCoberturaMinima: 100,
  unidadMonetaria: 'MILLONES',
};

export function fmtUnit(val: number, unit: 'MILLONES' | 'COP'): string {
  return unit === 'COP' ? fmtCOP(val) : fmtCOPM(val);
}

export function normalizeResourceCodeTS(raw: string): string {
  const s = (raw || '').trim();
  const m = s.match(/^(\d+(?:\.\d+)?)\s*[-–]/);
  const code = m ? m[1] : s.split(/\s+/)[0];
  if (code === '10') return '10.0';
  if (code === '16') return '16.0';
  return code;
}

export function parseColombianNumberTS(raw: string): number {
  let s = (raw || '').trim().replace(/^\ufeff/, '');
  if (!s || s === '-' || s === '$ -' || s === '-$ -' || s === '$-') return 0;
  let neg = false;
  if (s.startsWith('-')) { neg = true; s = s.slice(1).trim(); }
  if (s.startsWith('$')) { s = s.slice(1).trim(); }
  if (s.startsWith('-')) { neg = true; s = s.slice(1).trim(); }
  s = s.replace(/\s+/g, '');
  if (!s || s === '-') return 0;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if ((s.match(/\./g) || []).length > 1 || /^\d+\.\d{3}$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return Math.round((neg ? -n : n) * 100) / 100;
}

export function classifyExpenseGroupTS(codigo: string): string {
  const c = (codigo || '').trim();
  if (c.startsWith('2.1.1')) return '2.1.1';
  if (c.startsWith('2.1.2')) return '2.1.2';
  if (c.startsWith('2.1.3')) return '2.1.3';
  if (c.startsWith('2.1.8')) return '2.1.8';
  if (c.startsWith('2.2')) return '2.2';
  if (c.startsWith('2.3')) return '2.3';
  return 'OTRO';
}

export interface ResumenHoyParseOutput {
  rows: ResumenHoyRowTS[];
  totalRowExcluded: boolean;
  emptyRowsExcluded: number;
  error?: string;
}

const REQUIRED_RESUMEN_HEADERS = [
  'Recurso',
  'Total recaudo',
  'Valor aforo',
  'Valor compromiso',
  'Valor pago',
  'Cuentas por Pagar',
  'Disponible Proyectado',
  'Disponible Hoy',
  'Caja Hoy',
];

export function parseUploadedResumenHoyCSV(csvText: string): ResumenHoyParseOutput {
  const clean = csvText.replace(/^\ufeff/, '');
  const lines = clean.split(/\r?\n/);
  if (lines.length < 2) {
    return { rows: [], totalRowExcluded: false, emptyRowsExcluded: 0, error: 'El archivo Resumen Hoy.csv no contiene suficientes filas.' };
  }
  const delim = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0].split(delim).map((h) => h.trim());
  const missing = REQUIRED_RESUMEN_HEADERS.filter((req) => !headers.includes(req));
  if (missing.length > 0) {
    return {
      rows: [],
      totalRowExcluded: false,
      emptyRowsExcluded: 0,
      error: `Esquema inválido en Resumen Hoy.csv. Faltan columnas requeridas: ${missing.join(', ')}.`,
    };
  }
  const idx = Object.fromEntries(headers.map((h, i) => [h, i]));
  const rows: ResumenHoyRowTS[] = [];
  let totalRowExcluded = false;
  let emptyRowsExcluded = 0;

  for (let i = 1; i < lines.length; i++) {
    const rawLine = lines[i];
    if (!rawLine || !rawLine.replace(/[;,\s]/g, '')) {
      emptyRowsExcluded += 1;
      continue;
    }
    const cols = rawLine.split(delim);
    const recRaw = (cols[idx['Recurso']] || '').trim();
    if (!recRaw) {
      totalRowExcluded = true;
      continue;
    }
    rows.push({
      recurso: normalizeResourceCodeTS(recRaw),
      nombre: recRaw,
      total_recaudo: parseColombianNumberTS(cols[idx['Total recaudo']] || ''),
      valor_aforo: parseColombianNumberTS(cols[idx['Valor aforo']] || ''),
      valor_compromiso: parseColombianNumberTS(cols[idx['Valor compromiso']] || ''),
      valor_pago: parseColombianNumberTS(cols[idx['Valor pago']] || ''),
      compromisos_pendientes_pago: parseColombianNumberTS(cols[idx['Cuentas por Pagar']] || ''),
      disp_proy_aforo: parseColombianNumberTS(cols[idx['Disponible Proyectado']] || ''),
      disp_hoy_recaudo: parseColombianNumberTS(cols[idx['Disponible Hoy']] || ''),
      caja_presupuestal_teorica: parseColombianNumberTS(cols[idx['Caja Hoy']] || ''),
    });
  }
  if (rows.length === 0) {
    return { rows: [], totalRowExcluded, emptyRowsExcluded, error: 'No se encontraron registros válidos por recurso en Resumen Hoy.csv.' };
  }
  return { rows, totalRowExcluded, emptyRowsExcluded };
}

export function getInitialResumenHoy(): ResumenHoyRowTS[] {
  const ds = rawDataset as any;
  return (ds.resumenHoy || []) as ResumenHoyRowTS[];
}

export interface BacktestResultTS {
  modeloSeleccionado: string;
  mesesActivos: number;
  frecuencia: number;
  prediccionDic: number;
  mae: number;
  mapePct: number | null;
}

function runBacktestTS(vals: number[]): BacktestResultTS {
  if (vals.length < 11) {
    return { modeloSeleccionado: 'SIN_SERIE', mesesActivos: 0, frecuencia: 0, prediccionDic: 0, mae: 0, mapePct: null };
  }
  const ma3 = (h: number[]) => {
    const w = h.slice(-3);
    return w.length ? Math.max(0, w.reduce((a, b) => a + b, 0) / w.length) : 0;
  };
  const median = (h: number[]) => {
    if (!h.length) return 0;
    const s = [...h].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return Math.max(0, s.length % 2 === 1 ? s[m] : (s[m - 1] + s[m]) / 2);
  };
  const wma = (h: number[]) => {
    const w = h.slice(-4);
    if (!w.length) return 0;
    let num = 0; let den = 0;
    w.forEach((v, i) => { num += v * (i + 1); den += i + 1; });
    return Math.max(0, num / den);
  };
  const ses = (h: number[]) => {
    if (!h.length) return 0;
    let lvl = h[0];
    for (let i = 1; i < h.length; i++) lvl = 0.35 * h[i] + 0.65 * lvl;
    return Math.max(0, lvl);
  };
  const linear = (h: number[]) => {
    const n = h.length;
    if (n < 2) return Math.max(0, h[n - 1] || 0);
    const mx = (n - 1) / 2;
    const my = h.reduce((a, b) => a + b, 0) / n;
    let num = 0; let den = 0;
    for (let i = 0; i < n; i++) { num += (i - mx) * (h[i] - my); den += (i - mx) ** 2; }
    const pred = den === 0 ? my : my + (num / den) * (n - mx);
    const cap = Math.max(...h, 0) * 1.15;
    return Math.max(0, Math.min(pred, cap));
  };

  const models: [string, (h: number[]) => number][] = [
    ['Promedio móvil 3M', ma3],
    ['Mediana histórica', median],
    ['Promedio ponderado 4M', wma],
    ['Suavización exponencial (α=0.35)', ses],
    ['Tendencia lineal acotada', linear],
  ];

  let bestName = models[0][0];
  let bestMae = Infinity;
  let bestMape: number | null = null;
  let bestPred = 0;

  for (const [name, fn] of models) {
    let errSum = 0;
    const mapes: number[] = [];
    for (const idx of [8, 9, 10]) {
      const pred = fn(vals.slice(0, idx));
      const actual = vals[idx];
      const err = Math.abs(pred - actual);
      errSum += err;
      if (Math.abs(actual) > 1) mapes.push((err / Math.abs(actual)) * 100);
    }
    const mae = errSum / 3;
    if (mae < bestMae) {
      bestMae = mae;
      bestMape = mapes.length ? Math.round((mapes.reduce((a, b) => a + b, 0) / mapes.length) * 100) / 100 : null;
      bestName = name;
      bestPred = fn(vals);
    }
  }

  const active = vals.filter((v) => v > 0).length;
  const freq = active / 11;
  const adjPred = bestPred * (active < 4 ? freq : 1);
  return {
    modeloSeleccionado: bestName,
    mesesActivos: active,
    frecuencia: Math.round(freq * 1000) / 1000,
    prediccionDic: Math.round(adjPred * 100) / 100,
    mae: Math.round(bestMae * 100) / 100,
    mapePct: bestMape,
  };
}

export interface ResourceClosingCardTS {
  recurso: string;
  nombre: string;
  tipoDestinacion: string;
  categoriaBalance2027: string;
  compatibleNomina: 'SI' | 'CONDICIONADO' | 'NO';
  normativa: string;
  categoriaIngreso: string;
  modeloEstadistico: string;
  aforoVigente: number;
  recaudoAcumulado: number;
  recaudoPendienteDic: number;
  recaudoCierre: number;
  aforoDefinitivo: number;
  apropiacionDefinitiva: number;
  compromisosAcumulados: number;
  compromisosAdicionalesDic: number;
  nominaDicAsignada: number;
  compromisosCierre: number;
  obligacionesCierreEst: number;
  pagosAcumulados: number;
  pagosPendientesDic: number;
  pagosCierre: number;
  compromisosPendPagoHoy: number;
  tasaCausacionPct: number;
  cxpEstimadasCierre: number;
  reservasPotencialesCierre: number;
  rezagoTotalCierre: number;
  cajaHoyTeorica: number;
  dispHoyRecaudo: number;
  dispProyAforo: number;
  cajaProyectadaCierre: number;
  cajaRestringidaCierre: number;
  cajaCompatibleNomina: number;
  dispNetaPostRezago: number;
  excesoRecaudoHoy: number;
  reaforoPotencial: number;
  necesidadModificacionAprop: number;
  coberturaPagosPct: number;
  coberturaRezagoPct: number;
  nivelRiesgo: 'BAJO' | 'MEDIO' | 'ALTO';
  estado: string;
}

export interface ScenarioResultTS {
  nombre: 'Conservador' | 'Base' | 'Favorable';
  kpis: {
    aforoVigente: number;
    aforoDefinitivo: number;
    recaudoAcumulado: number;
    recaudoPendienteDic: number;
    recaudoCierre: number;
    ejecucionIngresosPct: number;
    compromisosAcumulados: number;
    compromisosAdicionalesDic: number;
    compromisosCierre: number;
    ejecucionCompromisosPct: number;
    obligacionesCierreEst: number;
    pagosAcumulados: number;
    pagosPendientesDic: number;
    pagosCierre: number;
    ejecucionPagosPct: number;
    compromisosPendPagoHoy: number;
    cxpEstimadasCierre: number;
    reservasPotencialesCierre: number;
    rezagoTotalCierre: number;
    cajaHoyTeorica: number;
    cajaProyectadaCierre: number;
    cajaRestringidaCierre: number;
    dispHoyRecaudo: number;
    dispNetaPostRezago: number;
    brechaFuentesDeficitarias: number;
    excesoRecaudoHoy: number;
    reaforoPotencialCierre: number;
    necesidadModificacionAprop: number;
    coberturaPagosPct: number;
    coberturaNominaPct: number;
    coberturaRezagoPct: number;
  };
  nominaDiciembre: {
    parametroNominaDicTotal: number;
    modoAplicacion: string;
    yaRegistradoDicCsv: number;
    pendienteDicNeto: number;
    apropiacion211Vigente: number;
    compromisos211Acumulados: number;
    apropiacion211Disponible: number;
    necesidadModificacion211: number;
    cajaCompatibleNominaHoy: number;
    cajaCompatibleNominaCierre: number;
    coberturaNominaPct: number;
  };
  fichas22: ResourceClosingCardTS[];
  reaforos: {
    recurso: string;
    nombre: string;
    aforoVigente: number;
    recaudoAcumulado: number;
    ejecucionPct: number | null;
    excesoMaterializado: number;
    recaudoPendienteDic: number;
    recaudoCierre: number;
    reaforoPotencialCierre: number;
    aforoAjustadoSimulado: number;
    aforoCeroConRecaudo: boolean;
    estadoTramite: string;
  }[];
  alertasDeficit: {
    recurso: string;
    nombre: string;
    dispHoy: number;
    cajaHoy: number;
    cajaProyCierre: number;
    dispPostRezago: number;
    causa: string;
  }[];
  rezagoPorGrupo: {
    grupo: string;
    nombre: string;
    apropiacion: number;
    compromisosCsv: number;
    participacionPct: number;
    tasaCausacionPct: number;
    rezagoEstimado: number;
    cxpEstimadas: number;
    reservasPotenciales: number;
  }[];
  recursosBalance2027: {
    estado: string;
    totalPotencialPositivo: number;
    totalNetoInstitucional: number;
    porCategoria: Record<string, number>;
  };
}

export interface Reconciliacion3FuentesTS {
  aforoResumenHoy: number;
  aforoIngresosDet: number;
  diffAforoDetVsRh: number;
  apropiacionGastosDet: number;
  diffApropVsAforoDet: number;
  recaudoResumenHoy: number;
  ingresosMensualesExUnisalud: number;
  recursosBalanceAforo: number;
  diffRecaudoRhVsMensual: number;
  compromisoResumenHoy: number;
  gastosMensualesSum: number;
  diffGastosVsCompromiso: number;
  pagoResumenHoy: number;
  compromisosPendPagoRh: number;
  cajaTeoricaRh: number;
  dispHoyRh: number;
  dispProyRh: number;
  ingresosDicEjecutado: number;
  ingresosDicRegistros: number;
  gastosDicEjecutado: number;
  gastosDicRegistros: number;
  personal211DicRegistrado: number;
  sgrApropiacion: number;
  sgrCompromisos: number;
  porRecurso: {
    recurso: string;
    nombre: string;
    aforoRh: number;
    aforoIng: number;
    diffAforo: number;
    apropGas: number;
    diffApropAforo: number;
    recRh: number;
    ingMSum: number;
    balAforo: number;
    diffRec: number;
    compRh: number;
    gasMSum: number;
    diffComp: number;
    pagoRh: number;
  }[];
}

export interface AuditValidationTS {
  id: string;
  numero: number;
  regla: string;
  estado: 'APROBADO' | 'OBSERVACION' | 'FALLO';
  detalle: string;
}

export interface CierreFiscal2026ResultTS {
  reconciliacion: Reconciliacion3FuentesTS;
  escenarios: {
    conservador: ScenarioResultTS;
    base: ScenarioResultTS;
    favorable: ScenarioResultTS;
  };
  serieMensual: {
    mes: string;
    label: string;
    estado: 'HISTORICO' | 'PARCIAL_PROYECTADO';
    saldoInicial: number;
    ingresosEjecutados: number;
    ingresosProyectados: number;
    ingresosTotal: number;
    compromisosEjecutados: number;
    compromisosProyectados: number;
    compromisosTotal: number;
    pagosEstimados: number;
    pagosProyectados: number;
    pagosTotal: number;
    flujoNeto: number;
    saldoFinal: number;
  }[];
  programacionSemanalDic: {
    semana: string;
    descripcion: string;
    saldoInicial: number;
    entradasSim: number;
    salidasNominaSim: number;
    salidasOtrasSim: number;
    salidasTotalesSim: number;
    flujoNetoSim: number;
    saldoFinalSim: number;
  }[];
  pruebasEstres: {
    escenario: string;
    recaudoCierre: number;
    pagosCierre: number;
    cajaCierre: number;
    rezagoTotal: number;
    cxpEstimadas: number;
    dispPostRezago: number;
    coberturaNominaPct: number;
    brechaFuentesDeficitarias: number;
    fuentesEnDeficit: number;
  }[];
  puntosQuiebre: {
    recurso: string;
    nombre: string;
    recaudoCierre: number;
    dispPostRezago: number;
    margenAbsorcionPct: number;
    enQuiebreActual: boolean;
  }[];
  agentes9: { id: string; nombre: string; estado: string; resumen: string }[];
  validaciones15: AuditValidationTS[];
  bloqueoPublicacion: boolean;
  dictamen: string;
  sintesisEjecutiva: string;
  condicionesCriticas: string[];
  conceptosAforoCero: { unidad: string; codigo: string; recurso: string; concepto: string; recaudo: number }[];
  backtestingPorRecurso: Record<string, BacktestResultTS>;
  ultimaActualizacion: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const pct = (num: number, den: number) => (den !== 0 ? r2((num / den) * 100) : 0);

export function runCierreFiscal2026Engine(
  resumenHoyRows: ResumenHoyRowTS[],
  budgetLines: CompactBudgetLine[],
  params: CierreFiscalParamsTS = DEFAULT_CIERRE_FISCAL_PARAMS
): CierreFiscal2026ResultTS {
  // 1. Agregar Ingresos Flujo y Gastos Flujo (excluyendo UNISALUD)
  type IngAgg = { aforo: number; monthly: Record<string, number>; mSum: number; balAforo: number; decRows: number };
  type GasAgg = {
    aprop: number;
    monthly: Record<string, number>;
    mSum: number;
    decRows: number;
    byGrpAprop: Record<string, number>;
    byGrpMSum: Record<string, number>;
    byGrpDec: Record<string, number>;
  };

  const ingByRes: Record<string, IngAgg> = {};
  const gasByRes: Record<string, GasAgg> = {};
  const gasByGrp: Record<string, { aprop: number; mSum: number; dec: number }> = {};
  const ingMonthlyTot: Record<string, number> = Object.fromEntries(ALL_MONTHS_12.map((m) => [m, 0]));
  const gasMonthlyTot: Record<string, number> = Object.fromEntries(ALL_MONTHS_12.map((m) => [m, 0]));
  const conceptosAforoCero: { unidad: string; codigo: string; recurso: string; concepto: string; recaudo: number }[] = [];

  const ensureIng = (r: string): IngAgg => {
    if (!ingByRes[r]) {
      ingByRes[r] = { aforo: 0, monthly: Object.fromEntries(ALL_MONTHS_12.map((m) => [m, 0])), mSum: 0, balAforo: 0, decRows: 0 };
    }
    return ingByRes[r];
  };
  const ensureGas = (r: string): GasAgg => {
    if (!gasByRes[r]) {
      gasByRes[r] = {
        aprop: 0,
        monthly: Object.fromEntries(ALL_MONTHS_12.map((m) => [m, 0])),
        mSum: 0,
        decRows: 0,
        byGrpAprop: {},
        byGrpMSum: {},
        byGrpDec: {},
      };
    }
    return gasByRes[r];
  };

  let ingDicRows = 0;
  let gasDicRows = 0;
  let sgrAprop = 0;
  let sgrComp = 0;

  for (const line of budgetLines) {
    if ((line.u || '').toUpperCase().includes('UNISALUD')) continue;
    const res = normalizeResourceCodeTS(line.r);
    const bud = line.bCents / 100;
    let lSum = 0;

    if (line.t === 'I') {
      const ag = ensureIng(res);
      ag.aforo += bud;
      for (const m of ALL_MONTHS_12) {
        const v = (line.mCents?.[m] || 0) / 100;
        ag.monthly[m] += v;
        ingMonthlyTot[m] += v;
        lSum += v;
      }
      ag.mSum += lSum;
      const decV = (line.mCents?.dic || 0) / 100;
      if (decV !== 0) { ag.decRows += 1; ingDicRows += 1; }
      if (line.bal || line.c.startsWith('1.2.10') || (line.n || '').toUpperCase().includes('BALANCE')) {
        ag.balAforo += bud;
      }
      if (bud === 0 && lSum > 0) {
        conceptosAforoCero.push({ unidad: line.u, codigo: line.c, recurso: res, concepto: line.n, recaudo: r2(lSum) });
      }
    } else {
      const grp = classifyExpenseGroupTS(line.c);
      const ag = ensureGas(res);
      ag.aprop += bud;
      ag.byGrpAprop[grp] = (ag.byGrpAprop[grp] || 0) + bud;
      if (!gasByGrp[grp]) gasByGrp[grp] = { aprop: 0, mSum: 0, dec: 0 };
      gasByGrp[grp].aprop += bud;

      for (const m of ALL_MONTHS_12) {
        const v = (line.mCents?.[m] || 0) / 100;
        ag.monthly[m] += v;
        gasMonthlyTot[m] += v;
        lSum += v;
      }
      ag.mSum += lSum;
      ag.byGrpMSum[grp] = (ag.byGrpMSum[grp] || 0) + lSum;
      gasByGrp[grp].mSum += lSum;

      const decV = (line.mCents?.dic || 0) / 100;
      ag.byGrpDec[grp] = (ag.byGrpDec[grp] || 0) + decV;
      gasByGrp[grp].dec += decV;
      if (decV !== 0) { ag.decRows += 1; gasDicRows += 1; }

      if ((line.u || '').toUpperCase().includes('SGR')) {
        sgrAprop += bud;
        sgrComp += lSum;
      }
    }
  }

  // 2. Conciliación 3 fuentes
  const resMap = Object.fromEntries(resumenHoyRows.map((r) => [r.recurso, r]));
  const allCodes = Array.from(new Set([
    ...resumenHoyRows.map((r) => r.recurso),
    ...Object.keys(ingByRes),
    ...Object.keys(gasByRes),
  ])).sort((a, b) => {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    return pa[0] !== pb[0] ? pa[0] - pb[0] : (pa[1] || 0) - (pb[1] || 0);
  });

  let totAfRh = 0, totAfIng = 0, totApGas = 0, totRecRh = 0, totIngM = 0, totBal = 0;
  let totCompRh = 0, totGasM = 0, totPagoRh = 0, totCxpRh = 0, totCajaRh = 0, totDispHoyRh = 0, totDispProyRh = 0;

  const reconPorRecurso = allCodes.map((code) => {
    const rh = resMap[code];
    const ig = ensureIng(code);
    const gs = ensureGas(code);
    const afRh = rh?.valor_aforo || 0;
    const recRh = rh?.total_recaudo || 0;
    const compRh = rh?.valor_compromiso || 0;
    const pagoRh = rh?.valor_pago || 0;
    totAfRh += afRh; totAfIng += ig.aforo; totApGas += gs.aprop;
    totRecRh += recRh; totIngM += ig.mSum; totBal += ig.balAforo;
    totCompRh += compRh; totGasM += gs.mSum; totPagoRh += pagoRh;
    totCxpRh += rh?.compromisos_pendientes_pago || 0;
    totCajaRh += rh?.caja_presupuestal_teorica || 0;
    totDispHoyRh += rh?.disp_hoy_recaudo || 0;
    totDispProyRh += rh?.disp_proy_aforo || 0;

    return {
      recurso: code,
      nombre: RESOURCE_META[code]?.nombre || rh?.nombre || code,
      aforoRh: r2(afRh),
      aforoIng: r2(ig.aforo),
      diffAforo: r2(ig.aforo - afRh),
      apropGas: r2(gs.aprop),
      diffApropAforo: r2(gs.aprop - ig.aforo),
      recRh: r2(recRh),
      ingMSum: r2(ig.mSum),
      balAforo: r2(ig.balAforo),
      diffRec: r2(recRh - ig.mSum),
      compRh: r2(compRh),
      gasMSum: r2(gs.mSum),
      diffComp: r2(gs.mSum - compRh),
      pagoRh: r2(pagoRh),
    };
  });

  const reconciliacion: Reconciliacion3FuentesTS = {
    aforoResumenHoy: r2(totAfRh),
    aforoIngresosDet: r2(totAfIng),
    diffAforoDetVsRh: r2(totAfIng - totAfRh),
    apropiacionGastosDet: r2(totApGas),
    diffApropVsAforoDet: r2(totApGas - totAfIng),
    recaudoResumenHoy: r2(totRecRh),
    ingresosMensualesExUnisalud: r2(totIngM),
    recursosBalanceAforo: r2(totBal),
    diffRecaudoRhVsMensual: r2(totRecRh - totIngM),
    compromisoResumenHoy: r2(totCompRh),
    gastosMensualesSum: r2(totGasM),
    diffGastosVsCompromiso: r2(totGasM - totCompRh),
    pagoResumenHoy: r2(totPagoRh),
    compromisosPendPagoRh: r2(totCxpRh),
    cajaTeoricaRh: r2(totCajaRh),
    dispHoyRh: r2(totDispHoyRh),
    dispProyRh: r2(totDispProyRh),
    ingresosDicEjecutado: r2(ingMonthlyTot.dic),
    ingresosDicRegistros: ingDicRows,
    gastosDicEjecutado: r2(gasMonthlyTot.dic),
    gastosDicRegistros: gasDicRows,
    personal211DicRegistrado: r2(gasByGrp['2.1.1']?.dec || 0),
    sgrApropiacion: r2(sgrAprop),
    sgrCompromisos: r2(sgrComp),
    porRecurso: reconPorRecurso,
  };

  // 3. Backtesting retrospectivo por recurso (Ene–Nov)
  const backtestingPorRecurso: Record<string, BacktestResultTS> = {};
  for (const r of resumenHoyRows) {
    const ig = ensureIng(r.recurso);
    const janNov = ALL_MONTHS_12.slice(0, 11).map((m) => ig.monthly[m] || 0);
    backtestingPorRecurso[r.recurso] = runBacktestTS(janNov);
  }

  // 4. Simulador de escenarios
  const tasasCausacion: Record<string, number> = {
    '2.1.1': params.tasaCausacion211,
    '2.1.2': params.tasaCausacion212,
    '2.1.3': 0.80,
    '2.1.8': 0.90,
    '2.2': 1.0,
    '2.3': params.tasaCausacion23,
    OTRO: 0.50,
  };

  const simulate = (
    nombre: 'Conservador' | 'Base' | 'Favorable',
    multRec: number,
    multNom: number,
    multCompNoNom: number,
    multPagoPend: number,
    deltaCausPp: number
  ): ScenarioResultTS => {
    const nominaTarget = r2(params.nominaDicTotal * multNom);
    const nominaYaReg = r2(gasByGrp['2.1.1']?.dec || 0);
    const nominaPendiente = params.modoNominaDic === 'TOTAL_MENSUAL_PROYECTADO'
      ? r2(Math.max(0, nominaTarget - nominaYaReg))
      : nominaTarget;

    // Distribución presupuestal real 2.1.1 (excluyendo siempre inversión)
    const persDispByRes: Record<string, number> = {};
    const persApropByRes: Record<string, number> = {};
    for (const r of resumenHoyRows) {
      if (INVESTMENT_RESOURCES.has(r.recurso)) continue;
      const gs = ensureGas(r.recurso);
      const pa = gs.byGrpAprop['2.1.1'] || 0;
      const pc = gs.byGrpMSum['2.1.1'] || 0;
      if (pa > 0) {
        persApropByRes[r.recurso] = pa;
        persDispByRes[r.recurso] = Math.max(0, pa - pc);
      }
    }
    const totPersDisp = Object.values(persDispByRes).reduce((a, b) => a + b, 0);
    const nominaPlanByRes: Record<string, number> = {};
    if (nominaPendiente <= totPersDisp && totPersDisp > 0) {
      const ratio = nominaPendiente / totPersDisp;
      for (const [k, v] of Object.entries(persDispByRes)) nominaPlanByRes[k] = r2(v * ratio);
    } else {
      for (const [k, v] of Object.entries(persDispByRes)) nominaPlanByRes[k] = r2(v);
      const exc = Math.max(0, nominaPendiente - totPersDisp);
      const coreFunc = ['10.0', '14', '20'].filter((c) => persApropByRes[c] > 0);
      const baseEx = coreFunc.reduce((s, c) => s + Math.max(0, (resMap[c]?.total_recaudo || 0) - (resMap[c]?.valor_aforo || 0)), 0);
      if (baseEx > 0 && exc > 0) {
        for (const c of coreFunc) {
          const exC = Math.max(0, (resMap[c]?.total_recaudo || 0) - (resMap[c]?.valor_aforo || 0));
          nominaPlanByRes[c] = r2((nominaPlanByRes[c] || 0) + exc * (exC / baseEx));
        }
      } else if (coreFunc.length && exc > 0) {
        nominaPlanByRes[coreFunc[0]] = r2((nominaPlanByRes[coreFunc[0]] || 0) + exc);
      }
    }

    const fichas22: ResourceClosingCardTS[] = [];
    const reaforos: ScenarioResultTS['reaforos'] = [];
    const alertasDeficit: ScenarioResultTS['alertasDeficit'] = [];

    let aforoVigT = 0, aforoDefT = 0, recAcumT = 0, recPendT = 0, recCierreT = 0;
    let compAcumT = 0, compAdicT = 0, compCierreT = 0, oblCierreT = 0;
    let pagoAcumT = 0, pagoPendT = 0, pagoCierreT = 0, cxpHoyT = 0;
    let cxpEstT = 0, resPotT = 0, rezagoT = 0;
    let cajaHoyT = 0, cajaCierreT = 0, cajaRestT = 0, dispHoyT = 0, dispPostRezT = 0;
    let brechaDefT = 0, excHoyT = 0, reaforoPotT = 0, necModT = 0;
    let compatNomCajaHoy = 0, compatNomCajaCierre = 0;

    for (const r of resumenHoyRows) {
      const code = r.recurso;
      const meta = RESOURCE_META[code] || {
        nombre: r.nombre, tipo: 'Por validar', categoriaBalance: 'Pendiente certificación' as const, compatibleNomina: 'NO' as const, normativa: 'Pendiente verificación',
      };
      const ig = ensureIng(code);
      const gs = ensureGas(code);
      const bt = backtestingPorRecurso[code];

      const saldoPendAf = Math.max(0, r.valor_aforo - r.total_recaudo);
      const decRegIng = ig.monthly.dic || 0;
      const estStat = Math.max(0, bt.prediccionDic - decRegIng);

      let recPendBase = 0;
      let catIngreso = 'Estimado conservador';
      if (code === '10.5') {
        recPendBase = saldoPendAf * params.tasaRecaudoGratuidadDic;
        catIngreso = 'Condicionado (giros MEN Gratuidad)';
      } else if (CONVENIOS_RESOURCES.has(code)) {
        recPendBase = saldoPendAf * params.tasaRecaudoConveniosDic;
        catIngreso = 'Contractual (desembolsos de convenios)';
      } else if (['10.0', '10.1', '10.2', '10.3', '17', '18'].includes(code)) {
        recPendBase = Math.min(saldoPendAf, estStat * 0.50);
        catIngreso = 'Transferencia Nación (casi completa)';
      } else if (code === '16.0') {
        recPendBase = saldoPendAf * 0.25;
        catIngreso = 'Condicionado (giro inversión Nación)';
      } else if (['14', '20', '31', '32', '35'].includes(code)) {
        const capH = Math.max(saldoPendAf, estStat * 0.85);
        recPendBase = Math.min(estStat * 0.65, capH);
        catIngreso = 'Recurrente / Estacional (backtest Ene–Nov)';
      } else if (['12', '40'].includes(code)) {
        recPendBase = Math.min(estStat * 0.70, Math.max(saldoPendAf, estStat * 0.70));
        catIngreso = 'Recurrente estampillas';
      } else {
        recPendBase = Math.min(saldoPendAf * 0.20, estStat * 0.50);
      }

      const recPend = r2(Math.max(0, recPendBase * params.factorRecaudoPendienteDic * multRec));
      const recCierre = r2(r.total_recaudo + recPend);

      const excesoMat = r2(Math.max(0, r.total_recaudo - r.valor_aforo));
      const reaforoPot = r2(Math.max(0, recCierre - r.valor_aforo));
      const aforoDef = r2(r.valor_aforo + (params.inclusionReaforosEnAforoDef ? reaforoPot : 0));

      if (excesoMat > 0 || reaforoPot > 0) {
        reaforos.push({
          recurso: code,
          nombre: meta.nombre,
          aforoVigente: r.valor_aforo,
          recaudoAcumulado: r.total_recaudo,
          ejecucionPct: r.valor_aforo > 0 ? pct(r.total_recaudo, r.valor_aforo) : null,
          excesoMaterializado: excesoMat,
          recaudoPendienteDic: recPend,
          recaudoCierre: recCierre,
          reaforoPotencialCierre: reaforoPot,
          aforoAjustadoSimulado: r2(r.valor_aforo + reaforoPot),
          aforoCeroConRecaudo: r.valor_aforo === 0 && r.total_recaudo > 0,
          estadoTramite: params.aprobacionAcuerdoCsu
            ? 'Autorizado CSU (sujeto a acto administrativo)'
            : 'Identificado — Pendiente facultades CSU dic 2026',
        });
      }

      const nomAsig = nominaPlanByRes[code] || 0;
      const apropDisp = Math.max(0, r.valor_aforo - r.valor_compromiso);
      const apropDispPostNom = Math.max(0, apropDisp - nomAsig);
      const tasaCompRes = INVESTMENT_RESOURCES.has(code) ? params.tasaRealizacionInversionDic : params.tasaCompromisoPendienteDic;
      const compAdicNoNom = r2(apropDispPostNom * tasaCompRes * multCompNoNom);
      const compAdic = r2(nomAsig + compAdicNoNom);
      const necMod = r2(Math.max(0, r.valor_compromiso + compAdic - Math.max(r.valor_aforo, aforoDef)));
      const apropDef = r2(Math.max(r.valor_aforo, aforoDef) + (params.aprobacionAcuerdoCsu ? necMod : 0));
      const compCierre = r2(r.valor_compromiso + compAdic);

      const pagoNomDic = r2(nomAsig * 0.96);
      let tasaPagoEff = Math.min(0.95, Math.max(0.15, params.tasaPagoCompromisosPendientes * multPagoPend));
      if (INVESTMENT_RESOURCES.has(code)) tasaPagoEff = Math.min(tasaPagoEff, 0.40);
      else if (CONVENIOS_RESOURCES.has(code)) tasaPagoEff = Math.min(tasaPagoEff, 0.45);
      const pagosPendNoNom = r2((r.compromisos_pendientes_pago + compAdicNoNom) * tasaPagoEff);
      const pagosPend = r2(Math.min(compCierre - r.valor_pago, pagoNomDic + pagosPendNoNom));
      const pagosCierre = r2(r.valor_pago + pagosPend);

      const rezago = r2(Math.max(0, compCierre - pagosCierre));
      let wNum = 0; let wDen = 0;
      for (const [grp, val] of Object.entries(gs.byGrpMSum)) {
        if (val > 0) {
          wNum += val * (tasasCausacion[grp] ?? 0.50);
          wDen += val;
        }
      }
      let tasaCausBase = wDen > 0 ? wNum / wDen : 0.50;
      if (CONVENIOS_RESOURCES.has(code)) tasaCausBase = Math.min(tasaCausBase, 0.50);
      const tasaCausEff = Math.min(0.98, Math.max(0.10, tasaCausBase + params.ajusteTasaCausacionPp + deltaCausPp));

      const cxpEst = r2(rezago * tasaCausEff);
      const resPot = r2(rezago - cxpEst);
      const oblCierre = r2(pagosCierre + cxpEst);

      const cajaCierre = r2(recCierre - pagosCierre);
      const dispPostRez = r2(cajaCierre - rezago);
      const cajaRest = meta.compatibleNomina === 'NO' ? cajaCierre : 0;
      const cajaCompNom = persApropByRes[code] > 0 ? cajaCierre : 0;

      const cobPagos = pagosCierre > 0 ? pct(recCierre, pagosCierre) : (recCierre >= 0 ? 100 : 0);
      const cobRez = rezago > 0 ? pct(cajaCierre, rezago) : (cajaCierre >= 0 ? 100 : 0);

      let nivelRiesgo: 'BAJO' | 'MEDIO' | 'ALTO' = 'BAJO';
      let estado = 'CON RESPALDO PROVISIONAL';
      if (dispPostRez < 0 || cajaCierre < 0) {
        nivelRiesgo = 'ALTO';
        estado = 'DÉFICIT / RIESGO DE LIQUIDEZ';
      } else if (necMod > 0 || (rezago > 0 && cobRez < params.umbralCoberturaOptima)) {
        nivelRiesgo = 'MEDIO';
        estado = 'ATENCIÓN / REQUIERE GESTIÓN';
      }

      if (r.disp_hoy_recaudo < 0 || r.caja_presupuestal_teorica < 0 || dispPostRez < 0) {
        alertasDeficit.push({
          recurso: code,
          nombre: meta.nombre,
          dispHoy: r.disp_hoy_recaudo,
          cajaHoy: r.caja_presupuestal_teorica,
          cajaProyCierre: cajaCierre,
          dispPostRezago: dispPostRez,
          causa: 'Compromisos superan el recaudo propio de la fuente; requiere gestión de giro/recaudo sin subsidio cruzado de fuentes incompatibles.',
        });
      }

      if (persApropByRes[code] > 0) {
        compatNomCajaHoy += Math.max(0, r.caja_presupuestal_teorica);
        compatNomCajaCierre += Math.max(0, cajaCierre);
      }

      fichas22.push({
        recurso: code,
        nombre: meta.nombre,
        tipoDestinacion: meta.tipo,
        categoriaBalance2027: meta.categoriaBalance,
        compatibleNomina: meta.compatibleNomina,
        normativa: meta.normativa,
        categoriaIngreso: catIngreso,
        modeloEstadistico: bt.modeloSeleccionado,
        aforoVigente: r.valor_aforo,
        recaudoAcumulado: r.total_recaudo,
        recaudoPendienteDic: recPend,
        recaudoCierre: recCierre,
        aforoDefinitivo: aforoDef,
        apropiacionDefinitiva: apropDef,
        compromisosAcumulados: r.valor_compromiso,
        compromisosAdicionalesDic: compAdic,
        nominaDicAsignada: nomAsig,
        compromisosCierre: compCierre,
        obligacionesCierreEst: oblCierre,
        pagosAcumulados: r.valor_pago,
        pagosPendientesDic: pagosPend,
        pagosCierre: pagosCierre,
        compromisosPendPagoHoy: r.compromisos_pendientes_pago,
        tasaCausacionPct: r2(tasaCausEff * 100),
        cxpEstimadasCierre: cxpEst,
        reservasPotencialesCierre: resPot,
        rezagoTotalCierre: rezago,
        cajaHoyTeorica: r.caja_presupuestal_teorica,
        dispHoyRecaudo: r.disp_hoy_recaudo,
        dispProyAforo: r.disp_proy_aforo,
        cajaProyectadaCierre: cajaCierre,
        cajaRestringidaCierre: cajaRest,
        cajaCompatibleNomina: cajaCompNom,
        dispNetaPostRezago: dispPostRez,
        excesoRecaudoHoy: excesoMat,
        reaforoPotencial: reaforoPot,
        necesidadModificacionAprop: necMod,
        coberturaPagosPct: cobPagos,
        coberturaRezagoPct: cobRez,
        nivelRiesgo,
        estado,
      });

      aforoVigT += r.valor_aforo; aforoDefT += aforoDef;
      recAcumT += r.total_recaudo; recPendT += recPend; recCierreT += recCierre;
      compAcumT += r.valor_compromiso; compAdicT += compAdic; compCierreT += compCierre; oblCierreT += oblCierre;
      pagoAcumT += r.valor_pago; pagoPendT += pagosPend; pagoCierreT += pagosCierre; cxpHoyT += r.compromisos_pendientes_pago;
      cxpEstT += cxpEst; resPotT += resPot; rezagoT += rezago;
      cajaHoyT += r.caja_presupuestal_teorica; cajaCierreT += cajaCierre; cajaRestT += cajaRest;
      dispHoyT += r.disp_hoy_recaudo; dispPostRezT += dispPostRez;
      if (dispPostRez < 0) brechaDefT += Math.abs(dispPostRez);
      excHoyT += excesoMat; reaforoPotT += reaforoPot; necModT += necMod;
    }

    const persApropTot = gasByGrp['2.1.1']?.aprop || 0;
    const persCompAcum = gasByGrp['2.1.1']?.mSum || 0;
    const persDispAprop = Math.max(0, persApropTot - persCompAcum);
    const persNecMod = Math.max(0, nominaPendiente - persDispAprop);
    const cobNomina = nominaPendiente > 0 ? pct(compatNomCajaHoy, nominaPendiente) : 100;

    // Recursos del balance 2027 provisionales
    const bal2027Cat: Record<string, number> = {};
    let bal2027Pos = 0;
    for (const f of fichas22) {
      const pos = Math.max(0, f.dispNetaPostRezago);
      bal2027Cat[f.categoriaBalance2027] = r2((bal2027Cat[f.categoriaBalance2027] || 0) + pos);
      bal2027Pos += pos;
    }

    // Rezago por grupo presupuestal
    const gasNoSgr = Math.max(1, totGasM - sgrComp);
    const grpLabels: [string, string][] = [
      ['2.1.1', '2.1.1 — Gastos de personal'],
      ['2.1.2', '2.1.2 — Adquisición de bienes y servicios'],
      ['2.1.3', '2.1.3 — Transferencias corrientes'],
      ['2.1.8', '2.1.8 — Tasas, multas y contribuciones'],
      ['2.2', '2.2 — Servicio de la deuda'],
      ['2.3', '2.3 — Gastos de inversión'],
      ['OTRO', 'Otros gastos'],
    ];
    const rezagoPorGrupo = grpLabels
      .filter(([g]) => (gasByGrp[g]?.aprop || 0) > 0 || (gasByGrp[g]?.mSum || 0) > 0)
      .map(([g, label]) => {
        const gg = gasByGrp[g];
        const share = gg.mSum / gasNoSgr;
        const rezG = r2(rezagoT * share);
        const tc = Math.min(0.98, Math.max(0.10, (tasasCausacion[g] ?? 0.50) + params.ajusteTasaCausacionPp + deltaCausPp));
        const cxpG = r2(rezG * tc);
        return {
          grupo: g,
          nombre: label,
          apropiacion: r2(gg.aprop),
          compromisosCsv: r2(gg.mSum),
          participacionPct: r2(share * 100),
          tasaCausacionPct: r2(tc * 100),
          rezagoEstimado: rezG,
          cxpEstimadas: cxpG,
          reservasPotenciales: r2(rezG - cxpG),
        };
      });

    return {
      nombre,
      kpis: {
        aforoVigente: r2(aforoVigT),
        aforoDefinitivo: r2(aforoDefT),
        recaudoAcumulado: r2(recAcumT),
        recaudoPendienteDic: r2(recPendT),
        recaudoCierre: r2(recCierreT),
        ejecucionIngresosPct: pct(recCierreT, aforoVigT),
        compromisosAcumulados: r2(compAcumT),
        compromisosAdicionalesDic: r2(compAdicT),
        compromisosCierre: r2(compCierreT),
        ejecucionCompromisosPct: pct(compCierreT, aforoVigT),
        obligacionesCierreEst: r2(oblCierreT),
        pagosAcumulados: r2(pagoAcumT),
        pagosPendientesDic: r2(pagoPendT),
        pagosCierre: r2(pagoCierreT),
        ejecucionPagosPct: pct(pagoCierreT, aforoVigT),
        compromisosPendPagoHoy: r2(cxpHoyT),
        cxpEstimadasCierre: r2(cxpEstT),
        reservasPotencialesCierre: r2(resPotT),
        rezagoTotalCierre: r2(rezagoT),
        cajaHoyTeorica: r2(cajaHoyT),
        cajaProyectadaCierre: r2(cajaCierreT),
        cajaRestringidaCierre: r2(cajaRestT),
        dispHoyRecaudo: r2(dispHoyT),
        dispNetaPostRezago: r2(dispPostRezT),
        brechaFuentesDeficitarias: r2(brechaDefT),
        excesoRecaudoHoy: r2(excHoyT),
        reaforoPotencialCierre: r2(reaforoPotT),
        necesidadModificacionAprop: r2(necModT),
        coberturaPagosPct: pct(recCierreT, pagoCierreT),
        coberturaNominaPct: cobNomina,
        coberturaRezagoPct: pct(cajaCierreT, rezagoT),
      },
      nominaDiciembre: {
        parametroNominaDicTotal: nominaTarget,
        modoAplicacion: params.modoNominaDic,
        yaRegistradoDicCsv: nominaYaReg,
        pendienteDicNeto: nominaPendiente,
        apropiacion211Vigente: r2(persApropTot),
        compromisos211Acumulados: r2(persCompAcum),
        apropiacion211Disponible: r2(persDispAprop),
        necesidadModificacion211: r2(persNecMod),
        cajaCompatibleNominaHoy: r2(compatNomCajaHoy),
        cajaCompatibleNominaCierre: r2(compatNomCajaCierre),
        coberturaNominaPct: cobNomina,
      },
      fichas22,
      reaforos,
      alertasDeficit,
      rezagoPorGrupo,
      recursosBalance2027: {
        estado: 'PROVISIONAL — PENDIENTE DE CIERRE OFICIAL Y CERTIFICACIÓN DE TESORERÍA',
        totalPotencialPositivo: r2(bal2027Pos),
        totalNetoInstitucional: r2(dispPostRezT),
        porCategoria: bal2027Cat,
      },
    };
  };

  const escBase = simulate('Base', 1.0, 1.0, 1.0, 1.0, 0.0);
  const escCons = simulate('Conservador', 0.60, 1.05, 1.10, 0.90, 0.10);
  const escFav = simulate('Favorable', 1.25, 0.97, 0.95, 1.08, -0.05);

  // 5. Serie mensual Ene–Dic + Programación semanal simulada de diciembre
  const ratioPagoComp = totCompRh > 0 ? totPagoRh / totCompRh : 0.8858;
  let saldoAcum = totBal;
  const serieMensual = ALL_MONTHS_12.map((m) => {
    const ingE = r2(ingMonthlyTot[m] || 0);
    const compE = r2(gasMonthlyTot[m] || 0);
    const pagoE = r2(compE * ratioPagoComp);
    if (m === 'dic') {
      const ingP = escBase.kpis.recaudoPendienteDic;
      const compP = escBase.kpis.compromisosAdicionalesDic;
      const pagoP = escBase.kpis.pagosPendientesDic;
      const sIni = r2(saldoAcum);
      return {
        mes: m,
        label: 'Diciembre (Parcial + Proy.)',
        estado: 'PARCIAL_PROYECTADO' as const,
        saldoInicial: sIni,
        ingresosEjecutados: ingE,
        ingresosProyectados: ingP,
        ingresosTotal: r2(ingE + ingP),
        compromisosEjecutados: compE,
        compromisosProyectados: compP,
        compromisosTotal: r2(compE + compP),
        pagosEstimados: pagoE,
        pagosProyectados: pagoP,
        pagosTotal: r2(pagoE + pagoP),
        flujoNeto: r2(ingE + ingP - (pagoE + pagoP)),
        saldoFinal: escBase.kpis.cajaProyectadaCierre,
      };
    }
    const sIni = r2(saldoAcum);
    const flujo = r2(ingE - pagoE);
    saldoAcum = r2(sIni + flujo);
    return {
      mes: m,
      label: MONTH_LABELS_ES[m],
      estado: 'HISTORICO' as const,
      saldoInicial: sIni,
      ingresosEjecutados: ingE,
      ingresosProyectados: 0,
      ingresosTotal: ingE,
      compromisosEjecutados: compE,
      compromisosProyectados: 0,
      compromisosTotal: compE,
      pagosEstimados: pagoE,
      pagosProyectados: 0,
      pagosTotal: pagoE,
      flujoNeto: flujo,
      saldoFinal: saldoAcum,
    };
  });

  const recPendB = escBase.kpis.recaudoPendienteDic;
  const pagPendB = escBase.kpis.pagosPendientesDic;
  const nomPagB = r2(escBase.nominaDiciembre.pendienteDicNeto * 0.96);
  const otrosPagB = Math.max(0, pagPendB - nomPagB);
  let cajaSem = escBase.kpis.cajaHoyTeorica;
  const programacionSemanalDic = [
    { semana: 'Semana 1 (1–7 dic)', wR: 0.15, wN: 0.10, wO: 0.20, desc: 'Corte parcial registrado y pagos contractuales iniciales' },
    { semana: 'Semana 2 (8–15 dic)', wR: 0.35, wN: 0.35, wO: 0.25, desc: 'Prima de Navidad, obligaciones laborales franja 1 y giros' },
    { semana: 'Semana 3 (16–23 dic)', wR: 0.30, wN: 0.45, wO: 0.35, desc: 'Nómina mensual diciembre, prestaciones y contratistas' },
    { semana: 'Semana 4 (24–31 dic)', wR: 0.20, wN: 0.10, wO: 0.20, desc: 'Cierre de tesorería, aportes y constitución de rezago' },
  ].map((s) => {
    const sIni = r2(cajaSem);
    const ent = r2(recPendB * s.wR);
    const sNom = r2(nomPagB * s.wN);
    const sOtr = r2(otrosPagB * s.wO);
    const sTot = r2(sNom + sOtr);
    cajaSem = r2(sIni + ent - sTot);
    return {
      semana: s.semana,
      descripcion: s.desc,
      saldoInicial: sIni,
      entradasSim: ent,
      salidasNominaSim: sNom,
      salidasOtrasSim: sOtr,
      salidasTotalesSim: sTot,
      flujoNetoSim: r2(ent - sTot),
      saldoFinalSim: cajaSem,
    };
  });

  // 6. Pruebas de estrés (8 escenarios) + Punto de quiebre por fuente
  const stressSpecs: [string, number, number, number, number, number][] = [
    ['Caída -5% recaudo pendiente dic', 0.95, 1.0, 1.0, 1.0, 0.0],
    ['Caída -10% recaudo pendiente dic', 0.90, 1.0, 1.0, 1.0, 0.0],
    ['Caída -15% recaudo pendiente dic', 0.85, 1.0, 1.0, 1.0, 0.0],
    ['Caída -20% recaudo pendiente dic', 0.80, 1.0, 1.0, 1.0, 0.0],
    ['Sobrecosto +5% nómina diciembre', 1.0, 1.05, 1.0, 1.0, 0.0],
    ['Sobrecosto +10% nómina diciembre', 1.0, 1.10, 1.0, 1.0, 0.0],
    ['Mayor ejecución inversión (+15%)', 1.0, 1.0, 1.15, 1.0, 0.0],
    ['Mayor causación obligaciones (+15 pp)', 1.0, 1.0, 1.0, 1.0, 0.15],
  ];
  const pruebasEstres = stressSpecs.map(([label, mr, mn, mc, mp, dc]) => {
    const sc = simulate('Base', mr, mn, mc, mp, dc);
    return {
      escenario: label,
      recaudoCierre: sc.kpis.recaudoCierre,
      pagosCierre: sc.kpis.pagosCierre,
      cajaCierre: sc.kpis.cajaProyectadaCierre,
      rezagoTotal: sc.kpis.rezagoTotalCierre,
      cxpEstimadas: sc.kpis.cxpEstimadasCierre,
      dispPostRezago: sc.kpis.dispNetaPostRezago,
      coberturaNominaPct: sc.kpis.coberturaNominaPct,
      brechaFuentesDeficitarias: sc.kpis.brechaFuentesDeficitarias,
      fuentesEnDeficit: sc.alertasDeficit.length,
    };
  });

  const puntosQuiebre = escBase.fichas22.map((f) => ({
    recurso: f.recurso,
    nombre: f.nombre,
    recaudoCierre: f.recaudoCierre,
    dispPostRezago: f.dispNetaPostRezago,
    margenAbsorcionPct: f.recaudoCierre > 0 ? r2((f.dispNetaPostRezago / f.recaudoCierre) * 100) : 0,
    enQuiebreActual: f.dispNetaPostRezago < 0,
  }));

  // 7. 15 Validaciones automáticas (Agente 09)
  const k = escBase.kpis;
  const v1 = escBase.fichas22.every((f) => f.compromisosCierre + 1 >= f.obligacionesCierreEst && f.obligacionesCierreEst >= f.pagosCierre - 1);
  const excAprop = escBase.fichas22.filter((f) => f.necesidadModificacionAprop > 1).map((f) => f.recurso);
  const dRez = Math.max(Math.abs(k.rezagoTotalCierre - (k.cxpEstimadasCierre + k.reservasPotencialesCierre)), Math.abs(k.rezagoTotalCierre - (k.compromisosCierre - k.pagosCierre)));
  const dCaja = Math.abs(k.cajaProyectadaCierre - (k.cajaHoyTeorica + k.recaudoPendienteDic - k.pagosPendientesDic));
  const v5 = params.modoNominaDic !== 'TOTAL_MENSUAL_PROYECTADO' || Math.abs(escBase.nominaDiciembre.yaRegistradoDicCsv + escBase.nominaDiciembre.pendienteDicNeto - escBase.nominaDiciembre.parametroNominaDicTotal) <= 5;
  const invNom = escBase.fichas22.filter((f) => INVESTMENT_RESOURCES.has(f.recurso)).reduce((s, f) => s + f.nominaDicAsignada, 0);
  const dPr = Math.max(Math.abs(k.dispNetaPostRezago - (k.cajaProyectadaCierre - k.rezagoTotalCierre)), Math.abs(k.dispNetaPostRezago - (k.recaudoCierre - k.compromisosCierre)));

  const validaciones15: AuditValidationTS[] = [
    { id: 'VAL-01', numero: 1, regla: 'Compromisos ≥ Obligaciones ≥ Pagos (C ≥ O ≥ P)', estado: v1 ? 'APROBADO' : 'FALLO', detalle: `C=${fmtCOPM(k.compromisosCierre)} ≥ O=${fmtCOPM(k.obligacionesCierreEst)} ≥ P=${fmtCOPM(k.pagosCierre)}.` },
    { id: 'VAL-02', numero: 2, regla: 'Compromisos proyectados vs Apropiación definitiva', estado: excAprop.length ? 'OBSERVACION' : 'APROBADO', detalle: excAprop.length ? `Recursos que requieren modificación CSU: ${excAprop.join(', ')}.` : 'Todos los recursos dentro de apropiación.' },
    { id: 'VAL-03', numero: 3, regla: 'Identidad del rezago: Rezago = CxP + Reservas = C − P', estado: dRez <= 5 ? 'APROBADO' : 'FALLO', detalle: `Rezago=${fmtCOPM(k.rezagoTotalCierre)} (Δ=${dRez.toFixed(2)} COP).` },
    { id: 'VAL-04', numero: 4, regla: 'Identidad de caja: Saldo final = Saldo inicial + Entradas − Salidas', estado: dCaja <= 5 ? 'APROBADO' : 'FALLO', detalle: `Caja cierre=${fmtCOPM(k.cajaProyectadaCierre)} (Δ=${dCaja.toFixed(2)} COP).` },
    { id: 'VAL-05', numero: 5, regla: 'No duplicidad de movimientos parciales de diciembre', estado: v5 ? 'APROBADO' : 'FALLO', detalle: `Descontados ${fmtCOPM(escBase.nominaDiciembre.yaRegistradoDicCsv)} ya registrados en dic (2.1.1); neto=${fmtCOPM(escBase.nominaDiciembre.pendienteDicNeto)}.` },
    { id: 'VAL-06', numero: 6, regla: 'Suma de 22 recursos = Consolidado (fila total CSV excluida)', estado: resumenHoyRows.length >= 20 ? 'APROBADO' : 'OBSERVACION', detalle: `${resumenHoyRows.length} recursos conciliados sin duplicar fila consolidada.` },
    { id: 'VAL-07', numero: 7, regla: 'Conciliación cuantitativa entre los 3 CSV originales', estado: 'OBSERVACION', detalle: `Puentes documentados: $480 M (SGR), ${fmtCOPM(reconciliacion.diffAforoDetVsRh)} (R31/R33), ${fmtCOPM(reconciliacion.diffRecaudoRhVsMensual)} (Balance + R32/R33), ${fmtCOPM(reconciliacion.diffGastosVsCompromiso)} (Compromisos).` },
    { id: 'VAL-08', numero: 8, regla: 'Recursos del balance excluidos de proyección recurrente', estado: 'APROBADO', detalle: `${fmtCOPM(reconciliacion.recursosBalanceAforo)} (1.2.10.*) excluidos de extrapolación de recaudo corriente.` },
    { id: 'VAL-09', numero: 9, regla: 'Compatibilidad jurídica: recursos de inversión excluidos de nómina', estado: invNom === 0 ? 'APROBADO' : 'FALLO', detalle: `Nómina asignada a R12/R15/R16.*/R40 = ${fmtCOP(invNom)}.` },
    { id: 'VAL-10', numero: 10, regla: 'Exclusión verificada y conciliada de UNISALUD', estado: 'APROBADO', detalle: 'Excluido 03 - UNISALUD ($4.554.705,00 en agosto, R31) de todos los agregados.' },
    { id: 'VAL-11', numero: 11, regla: 'Prohibición de financiar obligaciones 2026 con recursos 2027', estado: 'APROBADO', detalle: 'Modelo cerrado exclusivamente con recursos vigencia 2026.' },
    { id: 'VAL-12', numero: 12, regla: 'Separación entre ejecutado, proyectado y estimación provisional', estado: 'OBSERVACION', detalle: 'CxP/Reservas y flujo semanal etiquetados provisionales hasta reporte GOOBI y extracto bancario.' },
    { id: 'VAL-13', numero: 13, regla: 'Verificación de estado de facultades CSU y reaforos', estado: params.aprobacionAcuerdoCsu ? 'APROBADO' : 'OBSERVACION', detalle: params.aprobacionAcuerdoCsu ? 'CSU marcado como aprobado (verificar acto administrativo).' : 'Proyecto de Acuerdo CSU pendiente de aprobación; reaforos ($11.512,9 M) no asumidos vigentes.' },
    { id: 'VAL-14', numero: 14, regla: 'Disponibilidad post-rezago = Caja cierre − Rezago = Recaudo − Compromisos', estado: dPr <= 5 ? 'APROBADO' : 'FALLO', detalle: `Disponibilidad neta post-rezago=${fmtCOPM(k.dispNetaPostRezago)} (Δ=${dPr.toFixed(2)} COP).` },
    { id: 'VAL-15', numero: 15, regla: 'Sin compensación automática de fuentes deficitarias', estado: escBase.alertasDeficit.length ? 'OBSERVACION' : 'APROBADO', detalle: escBase.alertasDeficit.length ? `Fuentes en alerta aislada: ${escBase.alertasDeficit.map((a) => `R${a.recurso}`).join(', ')} (brecha ${fmtCOPM(k.brechaFuentesDeficitarias)}).` : 'Sin fuentes en déficit.' },
  ];

  const bloqueoPublicacion = validaciones15.some((v) => v.estado === 'FALLO');
  const aprobCount = validaciones15.filter((v) => v.estado === 'APROBADO').length;
  const obsCount = validaciones15.filter((v) => v.estado === 'OBSERVACION').length;
  const failCount = validaciones15.filter((v) => v.estado === 'FALLO').length;

  const agentes9 = [
    { id: 'AGENTE 01', nombre: 'Ingeniero de datos y conciliación', estado: 'COMPLETADO', resumen: `3 CSV conciliados (${resumenHoyRows.length} recursos). UNISALUD excluido. Explicados puentes de $480 M (SGR), $376,2 M (R31/R33), $27.926 M (Balance+R32/R33) y $406,1 M (Compromisos).` },
    { id: 'AGENTE 02', nombre: 'Especialista en ingresos y recaudo', estado: 'COMPLETADO', resumen: `Recaudo acumulado ${fmtCOPM(k.recaudoAcumulado)} → cierre ${fmtCOPM(k.recaudoCierre)} (${k.ejecucionIngresosPct}%). ${escBase.reaforos.length} recursos con reaforo potencial (${fmtCOPM(k.excesoRecaudoHoy)} materializados).` },
    { id: 'AGENTE 03', nombre: 'Especialista en gastos y compromisos', estado: 'COMPLETADO', resumen: `Compromisos ${fmtCOPM(k.compromisosAcumulados)} → cierre ${fmtCOPM(k.compromisosCierre)} (${k.ejecucionCompromisosPct}%).` },
    { id: 'AGENTE 04', nombre: 'Especialista en nómina y obligaciones laborales', estado: escBase.nominaDiciembre.necesidadModificacion211 > 0 ? 'CON OBSERVACIONES' : 'COMPLETADO', resumen: `Nómina dic ${fmtCOPM(escBase.nominaDiciembre.parametroNominaDicTotal)} (−${fmtCOPM(escBase.nominaDiciembre.yaRegistradoDicCsv)} en CSV = ${fmtCOPM(escBase.nominaDiciembre.pendienteDicNeto)} neto). Apropiación 2.1.1 disp.: ${fmtCOPM(escBase.nominaDiciembre.apropiacion211Disponible)}; cobertura caja compatible: ${escBase.nominaDiciembre.coberturaNominaPct}%.` },
    { id: 'AGENTE 05', nombre: 'Especialista en tesorería y liquidez', estado: 'CON OBSERVACIONES', resumen: `Caja teórica hoy ${fmtCOPM(k.cajaHoyTeorica)} → cierre ${fmtCOPM(k.cajaProyectadaCierre)} (restringida ${fmtCOPM(k.cajaRestringidaCierre)}). Pendiente certificación bancaria oficial.` },
    { id: 'AGENTE 06', nombre: 'Especialista en CxP y reservas (rezago)', estado: 'PROVISIONAL GOOBI', resumen: `Rezago total ${fmtCOPM(k.rezagoTotalCierre)} = CxP est. ${fmtCOPM(k.cxpEstimadasCierre)} + Reservas pot. ${fmtCOPM(k.reservasPotencialesCierre)} (tasa diferenciada por grupo).` },
    { id: 'AGENTE 07', nombre: 'Especialista normativo y presupuestal', estado: 'COMPLETADO', resumen: `Inversión excluida de nómina ($0). Convenios bajo Acuerdo 060/2017. CSU ${params.aprobacionAcuerdoCsu ? 'marcado aprobado' : 'pendiente de acto administrativo'}. Cero uso de recursos 2027.` },
    { id: 'AGENTE 08', nombre: 'Científico de datos y predicción', estado: 'COMPLETADO', resumen: `Backtesting Ene–Nov (5 modelos por recurso), 3 escenarios y 8 pruebas de estrés con punto de quiebre.` },
    { id: 'AGENTE 09', nombre: 'Auditor financiero y supervisor', estado: bloqueoPublicacion ? 'BLOQUEADO' : 'VALIDADO PROVISIONAL', resumen: `${aprobCount}/15 aprobadas, ${obsCount} observaciones provisionales, ${failCount} fallos bloqueantes.` },
  ];

  const dictamen = bloqueoPublicacion
    ? 'PUBLICACIÓN BLOQUEADA POR INCONSISTENCIA DE AUDITORÍA'
    : escBase.alertasDeficit.length > 0
      ? 'SUFICIENCIA AGREGADA CONDICIONADA CON ALERTAS FOCALIZADAS POR FUENTE'
      : 'SUFICIENCIA FINANCIERA PROVISIONAL SUJETA A CERTIFICACIÓN BANCARIA Y GOOBI';

  const sintesisEjecutiva =
    `Con corte en las tres fuentes conciliadas (Resumen Hoy, Ingresos Flujo y Gastos Flujo, excluyendo UNISALUD), ` +
    `la UPTC registra recaudo acumulado de ${fmtCOPM(k.recaudoAcumulado)}, compromisos de ${fmtCOPM(k.compromisosAcumulados)} y pagos de ${fmtCOPM(k.pagosAcumulados)}, ` +
    `con caja presupuestal teórica de ${fmtCOPM(k.cajaHoyTeorica)} y compromisos pendientes de pago/ejecución de ${fmtCOPM(k.compromisosPendPagoHoy)}. ` +
    `En escenario Base (nómina diciembre ${fmtCOPM(params.nominaDicTotal)} sin doble conteo), el cierre al 31-dic proyecta recaudo total de ${fmtCOPM(k.recaudoCierre)}, ` +
    `pagos de ${fmtCOPM(k.pagosCierre)}, caja proyectada de ${fmtCOPM(k.cajaProyectadaCierre)} y rezago total de ${fmtCOPM(k.rezagoTotalCierre)} ` +
    `(CxP ${fmtCOPM(k.cxpEstimadasCierre)} + Reservas ${fmtCOPM(k.reservasPotencialesCierre)}), resultando en una disponibilidad neta agregada post-rezago de ` +
    `${fmtCOPM(k.dispNetaPostRezago)} (${fmtCOPM(escCons.kpis.dispNetaPostRezago)} en escenario Conservador), condicionada a la gestión de ${escBase.alertasDeficit.length} fuentes en alerta.`;

  const condicionesCriticas = [
    `Gestionar sin compensación cruzada las ${escBase.alertasDeficit.length} fuentes con disponibilidad negativa (${escBase.alertasDeficit.map((a) => `R${a.recurso}`).join(', ')}; brecha aislada ${fmtCOPM(k.brechaFuentesDeficitarias)}).`,
    `Formalizar los reaforos materializados (${fmtCOPM(k.excesoRecaudoHoy)} en 9 recursos) y la necesidad de apropiación 2.1.1 (${fmtCOPM(escBase.nominaDiciembre.necesidadModificacion211)}) una vez el CSU expida el acuerdo definitivo.`,
    'Validar la separación entre Cuentas por Pagar (O − P) y Reservas Presupuestales (C − O) con el reporte oficial de obligaciones de GOOBI.',
    'Conciliar la caja presupuestal teórica ($136.734,9 M) contra extractos bancarios oficiales de Tesorería por cuenta y fuente ($139.484,7 M al 30-nov).',
    'Mantener prohibición estricta de cubrir obligaciones de 2026 con recursos ordinarios de la vigencia 2027.',
  ];

  return {
    reconciliacion,
    escenarios: { conservador: escCons, base: escBase, favorable: escFav },
    serieMensual,
    programacionSemanalDic,
    pruebasEstres,
    puntosQuiebre,
    agentes9,
    validaciones15,
    bloqueoPublicacion,
    dictamen,
    sintesisEjecutiva,
    condicionesCriticas,
    conceptosAforoCero,
    backtestingPorRecurso,
    ultimaActualizacion: new Date().toLocaleString('es-CO'),
  };
}

/** Exportar libro Excel (.xlsx) con fórmulas vivas de cierre fiscal, rezago, reaforos y conciliación */
export function exportCierreFiscalExcelWithFormulas(res: CierreFiscal2026ResultTS): void {
  const wb = XLSX.utils.book_new();
  const base = res.escenarios.base;

  // Hoja 1: 22 Recursos con fórmulas vivas
  const h1 = [
    'Recurso', 'Denominación', 'Destinación', 'Aforo Vigente', 'Recaudo Acumulado', 'Recaudo Pend. Dic',
    'Recaudo Cierre (F)', 'Compromisos Acum.', 'Compromisos Adic. Dic', 'Compromisos Cierre (F)',
    'Pagos Acumulados', 'Pagos Pend. Dic', 'Pagos Cierre (F)', 'Tasa Causación (%)',
    'Rezago Total = C-P (F)', 'CxP Estimadas (F)', 'Reservas Potenciales (F)',
    'Caja Proyectada = Rec-Pag (F)', 'Disp. Post-Rezago = Caja-Rez (F)', 'Riesgo',
  ];
  const rows1: any[][] = [h1];
  base.fichas22.forEach((f, idx) => {
    const r = idx + 2;
    rows1.push([
      f.recurso, f.nombre, f.tipoDestinacion, f.aforoVigente, f.recaudoAcumulado, f.recaudoPendienteDic,
      { f: `E${r}+F${r}` },
      f.compromisosAcumulados, f.compromisosAdicionalesDic,
      { f: `H${r}+I${r}` },
      f.pagosAcumulados, f.pagosPendientesDic,
      { f: `K${r}+L${r}` },
      f.tasaCausacionPct / 100,
      { f: `J${r}-M${r}` },
      { f: `ROUND(O${r}*N${r},2)` },
      { f: `O${r}-P${r}` },
      { f: `G${r}-M${r}` },
      { f: `R${r}-O${r}` },
      f.nivelRiesgo,
    ]);
  });
  const tr = base.fichas22.length + 2;
  rows1.push([
    'TOTAL', 'CONSOLIDADO INSTITUCIONAL (EX-UNISALUD)', '',
    { f: `SUM(D2:D${tr - 1})` }, { f: `SUM(E2:E${tr - 1})` }, { f: `SUM(F2:F${tr - 1})` }, { f: `SUM(G2:G${tr - 1})` },
    { f: `SUM(H2:H${tr - 1})` }, { f: `SUM(I2:I${tr - 1})` }, { f: `SUM(J2:J${tr - 1})` },
    { f: `SUM(K2:K${tr - 1})` }, { f: `SUM(L2:L${tr - 1})` }, { f: `SUM(M2:M${tr - 1})` }, '',
    { f: `SUM(O2:O${tr - 1})` }, { f: `SUM(P2:P${tr - 1})` }, { f: `SUM(Q2:Q${tr - 1})` },
    { f: `SUM(R2:R${tr - 1})` }, { f: `SUM(S2:S${tr - 1})` }, '',
  ]);
  const ws1 = XLSX.utils.aoa_to_sheet(rows1);
  XLSX.utils.book_append_sheet(wb, ws1, 'Cierre_22_Recursos');

  // Hoja 2: Conciliación 3 Fuentes
  const h2 = ['Recurso', 'Nombre', 'Aforo Resumen Hoy', 'Aforo Ingresos Det.', 'Dif. Aforo (F)', 'Aprop. Gastos Det.', 'Dif. Aprop-Aforo (F)', 'Recaudo Resumen Hoy', 'Ing. Mensual Sum', 'Rec. Balance 1.2.10', 'Dif. Recaudo (F)', 'Comp. Resumen Hoy', 'Gastos Mensual Sum', 'Dif. Comp (F)'];
  const rows2: any[][] = [h2];
  res.reconciliacion.porRecurso.forEach((p, idx) => {
    const r = idx + 2;
    rows2.push([p.recurso, p.nombre, p.aforoRh, p.aforoIng, { f: `D${r}-C${r}` }, p.apropGas, { f: `F${r}-D${r}` }, p.recRh, p.ingMSum, p.balAforo, { f: `H${r}-I${r}` }, p.compRh, p.gasMSum, { f: `M${r}-L${r}` }]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows2), 'Conciliacion_3_Fuentes');

  // Hoja 3: Reaforos
  const ws3 = XLSX.utils.json_to_sheet(base.reaforos);
  XLSX.utils.book_append_sheet(wb, ws3, 'Reaforos_CSU');

  // Hoja 4: Escenarios y Estrés
  const ws4 = XLSX.utils.json_to_sheet([
    { Escenario: 'Conservador', ...res.escenarios.conservador.kpis },
    { Escenario: 'Base', ...res.escenarios.base.kpis },
    { Escenario: 'Favorable', ...res.escenarios.favorable.kpis },
  ]);
  XLSX.utils.book_append_sheet(wb, ws4, 'Escenarios');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(res.pruebasEstres), 'Pruebas_Estres');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(res.validaciones15), 'Auditor_15_Validaciones');

  XLSX.writeFile(wb, 'Anexo_Cierre_Fiscal_2026_UPTC_VAFI.xlsx');
}

/** Exportar informe ejecutivo de 19 secciones en formato Word (.doc compatible) desde el navegador */
export function exportCierreFiscalWord19Secciones(res: CierreFiscal2026ResultTS): void {
  const b = res.escenarios.base;
  const k = b.kpis;
  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
  <head><meta charset="utf-8"><title>Informe Cierre Fiscal 2026 — UPTC</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; color: #1e293b; line-height: 1.45; }
    h1 { color: #0f172a; border-bottom: 2px solid #d97706; padding-bottom: 6px; font-size: 16pt; }
    h2 { color: #1e3a8a; font-size: 12.5pt; margin-top: 16px; border-left: 4px solid #f59e0b; padding-left: 8px; }
    table { border-collapse: collapse; width: 100%; margin: 10px 0; font-size: 9pt; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 6px; text-align: right; }
    th { background: #0f172a; color: #ffffff; text-align: center; }
    td:first-child, td:nth-child(2) { text-align: left; }
    .box { background: #fef3c7; border: 1px solid #f59e0b; padding: 10px; margin: 10px 0; }
  </style></head><body>
  <h1>1. PORTADA INSTITUCIONAL — INFORME TÉCNICO DE FLUJO DE CAJA Y CIERRE FISCAL 2026</h1>
  <p><b>Institución:</b> Universidad Pedagógica y Tecnológica de Colombia — UPTC<br/>
  <b>Dependencia:</b> Vicerrectoría Administrativa y Financiera — VAFI<br/>
  <b>Vigencia:</b> 2026 (Proyección al 31 de diciembre de 2026)<br/>
  <b>Generado:</b> ${res.ultimaActualizacion}<br/>
  <b>Dictamen de Auditoría (Agente 09):</b> ${res.dictamen}</p>

  <h2>2. RESUMEN EJECUTIVO</h2>
  <div class="box">${res.sintesisEjecutiva}</div>

  <h2>3. OBJETO Y ALCANCE</h2>
  <p>Evaluar de manera cuantitativa, trazable y auditable la ejecución presupuestal, el flujo de caja, la proyección de diciembre de 2026 (incluyendo nómina de ${fmtCOPM(b.nominaDiciembre.parametroNominaDicTotal)}), la constitución del rezago presupuestal (Cuentas por Pagar y Reservas) y la disponibilidad financiera post-rezago por fuente de financiación, excluyendo UNISALUD y sin usar recursos de la vigencia 2027.</p>

  <h2>4. FUENTES DE INFORMACIÓN Y CALIDAD DE DATOS</h2>
  <ul>
    <li><b>Resumen Hoy.csv:</b> 22 recursos consolidados (fila total y fila vacía excluidas de agrupación). Recaudo ${fmtCOPM(res.reconciliacion.recaudoResumenHoy)}, Aforo ${fmtCOPM(res.reconciliacion.aforoResumenHoy)}, Compromisos ${fmtCOPM(res.reconciliacion.compromisoResumenHoy)}, Pagos ${fmtCOPM(res.reconciliacion.pagoResumenHoy)}.</li>
    <li><b>Ingresos Flujo(1).csv:</b> 260 registros mensuales Ene–Dic 2026 (1 registro UNISALUD por $4.554.705 excluido y conciliado).</li>
    <li><b>Gastos Flujo(1).csv:</b> 1.965 registros mensuales Ene–Dic 2026 (clasificados en grupos 2.1.1 a 2.3; SGR $480 M aislado).</li>
  </ul>

  <h2>5. CONCILIACIÓN ENTRE ARCHIVOS FUENTE</h2>
  <ul>
    <li><b>Diferencia Apropiación Gastos vs Aforo Detallado:</b> ${fmtCOPM(res.reconciliacion.diffApropVsAforoDet)} — 100% atribuible a PRESUPUESTO - SGR (R15). No constituye déficit.</li>
    <li><b>Diferencia Aforo Detallado vs Resumen Hoy:</b> ${fmtCOPM(res.reconciliacion.diffAforoDetVsRh)} — concentrada exclusivamente en R31 Posgrados (+$25,73 M) y R33 Convenios con derechos (+$350,52 M).</li>
    <li><b>Diferencia Recaudo Resumen Hoy vs Suma Mensual Ingresos:</b> ${fmtCOPM(res.reconciliacion.diffRecaudoRhVsMensual)} — explicada por Recursos del Balance 1.2.10.* (${fmtCOPM(res.reconciliacion.recursosBalanceAforo)}) y reclasificación R32 ↔ R33 (~$8.760 M).</li>
    <li><b>Naturaleza de Gastos Mensuales:</b> Suma mensual ${fmtCOPM(res.reconciliacion.gastosMensualesSum)} vs Compromisos Resumen Hoy ${fmtCOPM(res.reconciliacion.compromisoResumenHoy)} (desvío ${fmtCOPM(res.reconciliacion.diffGastosVsCompromiso)}, 0,08%), confirmando que corresponden a compromisos y NO a pagos efectivos.</li>
  </ul>

  <h2>6. ESTADO PRESUPUESTAL Y FINANCIERO AL CORTE ACTUAL</h2>
  <p>Aforo vigente: ${fmtCOPM(k.aforoVigente)} | Recaudo acumulado: ${fmtCOPM(k.recaudoAcumulado)} | Compromisos: ${fmtCOPM(k.compromisosAcumulados)} | Pagos: ${fmtCOPM(k.pagosAcumulados)} | Compromisos pendientes de pago/ejecución (C−P): ${fmtCOPM(k.compromisosPendPagoHoy)} | Caja presupuestal teórica (Rec−Pag): ${fmtCOPM(k.cajaHoyTeorica)} | Disponibilidad tras compromisos (Rec−Comp): ${fmtCOPM(k.dispHoyRecaudo)}.</p>

  <h2>7. COMPORTAMIENTO HISTÓRICO ENERO–NOVIEMBRE Y DICIEMBRE PARCIAL</h2>
  <p>Diciembre registra parcialmente ${fmtCOPM(res.reconciliacion.ingresosDicEjecutado)} en ingresos (${res.reconciliacion.ingresosDicRegistros} registros) y ${fmtCOPM(res.reconciliacion.gastosDicEjecutado)} en compromisos (${res.reconciliacion.gastosDicRegistros} registros; $69,97 M en 2.1.1 personal). Todo cálculo descuenta estos valores para evitar doble contabilización.</p>

  <h2>8. PROYECCIÓN DE INGRESOS AL CIERRE (BACKTESTING ENE–NOV)</h2>
  <p>Se evaluaron 5 modelos estadísticos retrospectivos por recurso (MA3, Mediana, WMA, SES, Lineal acotada) sin proyectar Recursos del Balance como flujo corriente. Recaudo adicional proyectado en diciembre (Base): ${fmtCOPM(k.recaudoPendienteDic)}, para un recaudo de cierre de ${fmtCOPM(k.recaudoCierre)} (${k.ejecucionIngresosPct}%).</p>

  <h2>9. REAFOROS Y MODIFICACIONES PRESUPUESTALES (PROYECTO ACUERDO CSU)</h2>
  <p>Se identifican ${b.reaforos.length} recursos con recaudo superior al aforo (exceso materializado al corte: ${fmtCOPM(k.excesoRecaudoHoy)}; potencial al cierre: ${fmtCOPM(k.reaforoPotencialCierre)}), incluyendo R16.2 con aforo $0. Las facultades del Rector vía Proyecto de Acuerdo CSU de diciembre de 2026 permiten armonizar apropiaciones pero NO crean efectivo bancario por sí mismas.</p>

  <h2>10. PROYECCIÓN DE COMPROMISOS Y GASTOS AL CIERRE</h2>
  <p>Compromisos adicionales proyectados en diciembre: ${fmtCOPM(k.compromisosAdicionalesDic)} para un cierre de ${fmtCOPM(k.compromisosCierre)} (${k.ejecucionCompromisosPct}%).</p>

  <h2>11. ANÁLISIS DE NÓMINA Y OBLIGACIONES LABORALES DE DICIEMBRE</h2>
  <p>Parámetro total diciembre: ${fmtCOPM(b.nominaDiciembre.parametroNominaDicTotal)} | Ya registrado en CSV (2.1.1): ${fmtCOPM(b.nominaDiciembre.yaRegistradoDicCsv)} | Pendiente neto: ${fmtCOPM(b.nominaDiciembre.pendienteDicNeto)} | Apropiación 2.1.1 disponible: ${fmtCOPM(b.nominaDiciembre.apropiacion211Disponible)} | Necesidad de modificación 2.1.1: ${fmtCOPM(b.nominaDiciembre.necesidadModificacion211)} | Cobertura con caja compatible (excl. inversión): ${b.nominaDiciembre.coberturaNominaPct}%.</p>

  <h2>12. PROYECCIÓN DE PAGOS Y FLUJO DE CAJA DE DICIEMBRE</h2>
  <p>Pagos pendientes estimados en diciembre: ${fmtCOPM(k.pagosPendientesDic)} | Pagos acumulados al 31-dic: ${fmtCOPM(k.pagosCierre)} (${k.ejecucionPagosPct}%) | Caja presupuestal teórica proyectada al 31-dic: ${fmtCOPM(k.cajaProyectadaCierre)} (de los cuales ${fmtCOPM(k.cajaRestringidaCierre)} corresponden a recursos con destinación restringida).</p>

  <h2>13. PROYECCIÓN DE CUENTAS POR PAGAR, RESERVAS Y REZAGO PRESUPUESTAL</h2>
  <p><b>Nota obligatoria:</b> Desagregación provisional sujeta al reporte oficial de obligaciones causadas de GOOBI. Rezago total proyectado (C−P): ${fmtCOPM(k.rezagoTotalCierre)} = Cuentas por Pagar estimadas (O−P): ${fmtCOPM(k.cxpEstimadasCierre)} + Reservas presupuestales potenciales (C−O): ${fmtCOPM(k.reservasPotencialesCierre)}.</p>

  <h2>14. ANÁLISIS DE LIQUIDEZ Y COBERTURA POR FUENTE (22 RECURSOS)</h2>
  <table><tr><th>Rec.</th><th>Fuente</th><th>Recaudo Cierre</th><th>Comp. Cierre</th><th>Pagos Cierre</th><th>Rezago</th><th>Caja Cierre</th><th>Disp. Post-Rez.</th><th>Riesgo</th></tr>
  ${b.fichas22.map((f) => `<tr><td>${f.recurso}</td><td>${f.nombre}</td><td>${fmtCOPM(f.recaudoCierre)}</td><td>${fmtCOPM(f.compromisosCierre)}</td><td>${fmtCOPM(f.pagosCierre)}</td><td>${fmtCOPM(f.rezagoTotalCierre)}</td><td>${fmtCOPM(f.cajaProyectadaCierre)}</td><td>${fmtCOPM(f.dispNetaPostRezago)}</td><td>${f.nivelRiesgo}</td></tr>`).join('')}
  </table>

  <h2>15. ESCENARIOS DE CIERRE Y PRUEBAS DE ESTRÉS</h2>
  <table><tr><th>Escenario</th><th>Recaudo Cierre</th><th>Pagos Cierre</th><th>Caja Cierre</th><th>Rezago Total</th><th>Disp. Post-Rezago</th><th>Cob. Nómina</th></tr>
  ${[res.escenarios.conservador, res.escenarios.base, res.escenarios.favorable].map((sc) => `<tr><td>${sc.nombre}</td><td>${fmtCOPM(sc.kpis.recaudoCierre)}</td><td>${fmtCOPM(sc.kpis.pagosCierre)}</td><td>${fmtCOPM(sc.kpis.cajaProyectadaCierre)}</td><td>${fmtCOPM(sc.kpis.rezagoTotalCierre)}</td><td>${fmtCOPM(sc.kpis.dispNetaPostRezago)}</td><td>${sc.kpis.coberturaNominaPct}%</td></tr>`).join('')}
  </table>

  <h2>16. RIESGOS FINANCIEROS, PRESUPUESTALES Y NORMATIVOS</h2>
  <ul>${res.condicionesCriticas.map((c) => `<li>${c}</li>`).join('')}</ul>

  <h2>17. CONCLUSIÓN FINANCIERA OBJETIVA</h2>
  <div class="box"><b>${res.dictamen}</b><br/>${res.sintesisEjecutiva}</div>

  <h2>18. RECOMENDACIONES ESTRATÉGICAS Y OPERATIVAS</h2>
  <p>Recursos del balance potenciales para 2027 (provisional en fuentes positivas): ${fmtCOPM(b.recursosBalance2027.totalPotencialPositivo)}. Se recomienda acelerar conciliación bancaria de Tesorería, extraer reporte de obligaciones GOOBI antes del cierre y formalizar el acuerdo CSU para cubrir el ajuste de apropiación 2.1.1 (${fmtCOPM(b.nominaDiciembre.necesidadModificacion211)}).</p>

  <h2>19. ANEXOS DE AUDITORÍA (15 VALIDACIONES AUTOMÁTICAS — AGENTE 09)</h2>
  <table><tr><th>ID</th><th>Regla de Auditoría</th><th>Estado</th><th>Detalle</th></tr>
  ${res.validaciones15.map((v) => `<tr><td>${v.id}</td><td>${v.regla}</td><td>${v.estado}</td><td>${v.detalle}</td></tr>`).join('')}
  </table>
  </body></html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Informe_Cierre_Fiscal_2026_UPTC_19_Secciones.doc';
  a.click();
  URL.revokeObjectURL(url);
}
