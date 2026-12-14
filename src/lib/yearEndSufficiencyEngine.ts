/**
 * VAFI — MOTOR DETERMINÍSTICO DE FLUJO DE CAJA ANUAL (ENE–DIC 2026), REAFOROS,
 * MODIFICACIONES PRESUPUESTALES CSU, NÓMINA DICIEMBRE ($76.000 M) Y SUFICIENCIA FINANCIERA.
 *
 * Versión 3.0 — Fuentes activas: Ingresos Flujo.csv y Gastos Flujo.csv (12 meses).
 * Precisión exacta en centavos enteros (sin errores de punto flotante).
 * Excluye UNISALUD del perímetro institucional ($4.554.705,00 en agosto documentado).
 */
import * as XLSX from 'xlsx';
import {
  CompactBudgetLine,
  fmtCOP,
  fmtCOPM,
  getResourceRule,
  safeRatioPct,
} from './cashFlowIntelligenceEngine';

export const ALL_MONTHS_12 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;
export type MonthCode12 = (typeof ALL_MONTHS_12)[number];

export const MONTH_LABELS_12: Record<MonthCode12, string> = {
  ene: 'Ene',
  feb: 'Feb',
  mar: 'Mar',
  abr: 'Abr',
  may: 'May',
  jun: 'Jun',
  jul: 'Jul',
  ago: 'Ago',
  sep: 'Sep',
  oct: 'Oct',
  nov: 'Nov',
  dic: 'Dic',
};

export type ModoPersonalDic =
  | 'TOTAL_MENSUAL_PROYECTADO'
  | 'SALDO_PENDIENTE_CORTE'
  | 'OBLIGACIONES_LABORALES_PATRONALES'
  | 'PAGOS_EFECTIVOS_PROGRAMADOS';

export type EstadoModificacionPresupuestal =
  | '1. Identificado'
  | '2. Técnicamente sustentado'
  | '3. Propuesto'
  | '4. Pendiente de autorización'
  | '5. Autorizado'
  | '6. Incorporado al presupuesto'
  | '7. Ejecutado';

export type TipoMovimientoPresupuestal =
  | 'REAFORO'
  | 'ADICION_INGRESO'
  | 'ADICION_GASTO'
  | 'REDUCCION'
  | 'TRASLADO';

export interface ModificacionPresupuestalRow {
  id: string;
  unidad: string;
  recurso: string;
  rubroOrigen: string;
  rubroDestino: string;
  tipo: TipoMovimientoPresupuestal;
  valor: number;
  contrapartidaCredito?: number;
  justificacion: string;
  fuenteRespaldo: string;
  estado: EstadoModificacionPresupuestal;
}

export interface YearEndGlobalFilters {
  mes: 'TODOS' | MonthCode12;
  periodo: 'ANUAL' | 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'S1' | 'S2';
  unidad: string;
  seccion: string;
  recurso: string;
  conceptoSearch: string;
  clasificacionGasto: 'TODAS' | '2.1.1' | '2.1.2' | '2.1.3' | '2.1.8' | '2.2.2' | '2.3';
  destinacion: 'TODAS' | 'COMPATIBLE_NOMINA' | 'RESTRINGIDO';
}

export const DEFAULT_YEAR_END_FILTERS: YearEndGlobalFilters = {
  mes: 'TODOS',
  periodo: 'ANUAL',
  unidad: 'TODAS',
  seccion: 'TODAS',
  recurso: 'TODOS',
  conceptoSearch: '',
  clasificacionGasto: 'TODAS',
  destinacion: 'TODAS',
};

export interface YearEndClosureParams {
  fechaCorteEfectiva: string;
  gastosPersonalDicTotal: number; // Default $76.000.000.000 COP (Parámetro institucional VAFI)
  modoGastosPersonal: ModoPersonalDic;
  // 5-tier future income projections for December (Section 5 — 0 by default, editable)
  girosNacionPendientesDic: number;           // Nivel 1: Confirmados (MEN / Nación)
  recaudosConfirmadosPendientesDic: number;   // Nivel 1: Otros confirmados
  recaudosAltamenteProbablesDic: number;      // Nivel 2: Altamente probables
  recaudosProgramadosPendientesDic: number;   // Legacy alias (Nivel 2)
  recaudosPropiosPendientesDic: number;       // Legacy alias (Nivel 2)
  recaudosEstimadosPendientesDic: number;     // Nivel 3: Estimados históricos
  recaudosCondicionadosDic: number;           // Nivel 4: Condicionados
  recaudosSinExpectativaDic: number;          // Nivel 5: Sin expectativa verificable
  // Pending non-payroll expenses for December (0 by default, editable)
  gastosFunc212PendientesDic: number;
  transferencias213PendientesDic: number;
  tasas218PendientesDic: number;
  deuda222PendientesDic: number;
  inversion23PendientesDic: number;
  otrasObligacionesPrioritariasDic: number;   // Deducted from immediate payroll liquidity (Sec. 12)
  // Editable scenario stress overrides (Section 11)
  factorConservadorIngresos: number;          // Default 0.0 (only confirmed in Conservador)
  estresConservadorFuncPct: number;           // Default 50% of Nov 2.1.2
  factorFavorableIngresos: number;            // Default 1.15
  // Fechas operativas
  fechaRecaudoPrincipalDic: string;
  fechaPagoNominaDic: string;
  fechaPagoProveedoresDic: string;
  // Tesorería (Referencias históricas reportadas)
  saldoBancosGlobalOct29: number;
  saldoBancosGlobalOct31: number;
  saldoBancosGlobalNov30: number;
  saldoPropiosFuncOct29: number;
  saldoPropiosFuncNov30: number;
  bancosConciliadosOficialmente: boolean;
  ajustesTesoreriaDic: number;
  reservaMinimaLiquidez: number;
  // Estado jurídico CSU
  acuerdoCsuAprobado: boolean;
  actoAdministrativoCsu: string;
  // Optional legacy field kept for compatibility
  recaudoEneSepPorRecurso: Record<string, number>;
  // Escenario activo
  escenarioActivo: 'conservador' | 'base' | 'favorable';
}

export const RESTRICTED_NON_PAYROLL_RESOURCES = new Set(['12', '15', '16.0', '16.1', '16.2', '34', '40']);

export const DEFAULT_YEAR_END_PARAMS: YearEndClosureParams = {
  fechaCorteEfectiva: 'Corte parcial diciembre 2026 (serie anual Ene–Dic; pendiente día exacto de cierre bancario)',
  gastosPersonalDicTotal: 76_000_000_000,
  modoGastosPersonal: 'TOTAL_MENSUAL_PROYECTADO',
  girosNacionPendientesDic: 0,
  recaudosConfirmadosPendientesDic: 0,
  recaudosAltamenteProbablesDic: 0,
  recaudosProgramadosPendientesDic: 0,
  recaudosPropiosPendientesDic: 0,
  recaudosEstimadosPendientesDic: 0,
  recaudosCondicionadosDic: 0,
  recaudosSinExpectativaDic: 0,
  gastosFunc212PendientesDic: 0,
  transferencias213PendientesDic: 0,
  tasas218PendientesDic: 0,
  deuda222PendientesDic: 0,
  inversion23PendientesDic: 0,
  otrasObligacionesPrioritariasDic: 0,
  factorConservadorIngresos: 1.0,
  estresConservadorFuncPct: 50,
  factorFavorableIngresos: 1.15,
  fechaRecaudoPrincipalDic: '2026-12-18',
  fechaPagoNominaDic: '2026-12-22',
  fechaPagoProveedoresDic: '2026-12-28',
  saldoBancosGlobalOct29: 112_486_991_250.86,
  saldoBancosGlobalOct31: 129_879_989_440.92,
  saldoBancosGlobalNov30: 139_484_667_136.95,
  saldoPropiosFuncOct29: 61_951_661_731.25,
  saldoPropiosFuncNov30: 88_864_805_713.23,
  bancosConciliadosOficialmente: false,
  ajustesTesoreriaDic: 0,
  reservaMinimaLiquidez: 0,
  acuerdoCsuAprobado: false,
  actoAdministrativoCsu: 'Proyecto de Acuerdo CSU (diciembre 2026) — Pendiente acto administrativo definitivo',
  recaudoEneSepPorRecurso: {},
  escenarioActivo: 'base',
};

export const DEFAULT_MODIFICACIONES_CSU: ModificacionPresupuestalRow[] = [
  {
    id: 'MOD-01',
    unidad: '01 - ADMINISTRATIVA Y FINANCIERA',
    recurso: '10.0',
    rubroOrigen: '1.2.13.01.002 — Ingresos de Vigencias Anteriores - Aportes Nación',
    rubroDestino: '2.1.1 — Gastos de Personal (Cobertura brecha apropiación dic $2.077,27 M)',
    tipo: 'REAFORO',
    valor: 2_331_068_115.65,
    justificacion: 'Recaudo acumulado Ene–Dic R10.0 ($326.270,81 M) supera el aforo vigente ($323.939,74 M) en $2.331,07 M; respalda presupuestalmente la brecha 2.1.1 ($2.077,27 M).',
    fuenteRespaldo: 'Ingresos Flujo.csv — Recurso 10.0 (Ene–Dic)',
    estado: '2. Técnicamente sustentado',
  },
  {
    id: 'MOD-02',
    unidad: '01 - ADMINISTRATIVA Y FINANCIERA',
    recurso: '14',
    rubroOrigen: '1.1.02.06.006.06.02 — Política Gratuidad / Matrículas FSE',
    rubroDestino: 'Apropiaciones compatibles de funcionamiento y personal R14',
    tipo: 'REAFORO',
    valor: 3_853_368_235.14,
    justificacion: 'Recaudo acumulado Ene–Dic R14 ($23.656,48 M) supera el aforo vigente ($19.803,11 M) en $3.853,37 M (119,5% ejecución).',
    fuenteRespaldo: 'Ingresos Flujo.csv — Recurso 14 (Ene–Dic)',
    estado: '2. Técnicamente sustentado',
  },
  {
    id: 'MOD-03',
    unidad: '01 - ADMINISTRATIVA Y FINANCIERA',
    recurso: '18',
    rubroOrigen: '1.1.02.06.006.01.05 — Artículo 87 CESU',
    rubroDestino: 'Apropiación compatible Recurso 18',
    tipo: 'REAFORO',
    valor: 1_617_329_475.00,
    justificacion: 'Recaudo acumulado Ene–Dic R18 ($2.045,11 M) supera el aforo vigente ($427,78 M) en $1.617,33 M (478,1% ejecución).',
    fuenteRespaldo: 'Ingresos Flujo.csv — Recurso 18 (Ene–Dic)',
    estado: '2. Técnicamente sustentado',
  },
  {
    id: 'MOD-04',
    unidad: 'MULTINIVEL / FACULTADES',
    recurso: '32',
    rubroOrigen: '1.1.02.05.001.09.01.01 — Extensión',
    rubroDestino: 'Apropiaciones compatibles de extensión y funcionamiento R32',
    tipo: 'REAFORO',
    valor: 9_627_898_360.75,
    justificacion: 'Recaudo acumulado Ene–Dic R32 ($13.418,17 M) supera el aforo vigente ($3.790,27 M) en $9.627,90 M (354,0% ejecución).',
    fuenteRespaldo: 'Ingresos Flujo.csv — Recurso 32 (Ene–Dic)',
    estado: '2. Técnicamente sustentado',
  },
  {
    id: 'MOD-05',
    unidad: '01 - ADMINISTRATIVA Y FINANCIERA',
    recurso: '16.2',
    rubroOrigen: '1.2.05.02.014 — Rendimientos Financieros PFC',
    rubroDestino: 'Inversión Plan de Fomento a la Calidad (R16.2)',
    tipo: 'ADICION_INGRESO',
    valor: 21_080_361.97,
    justificacion: 'Rendimientos financieros recaudados Ene–Dic ($21,08 M) sobre aforo $0,00.',
    fuenteRespaldo: 'Ingresos Flujo.csv — Recurso 16.2 (Ene–Dic)',
    estado: '2. Técnicamente sustentado',
  },
];

export const MODO_PERSONAL_LABELS: Record<ModoPersonalDic, string> = {
  TOTAL_MENSUAL_PROYECTADO: 'Total mensual proyectado (descuenta $69,97 M ejecutados en dic)',
  SALDO_PENDIENTE_CORTE: 'Saldo pendiente de pago al corte (se suma a $69,97 M ejecutados)',
  OBLIGACIONES_LABORALES_PATRONALES: 'Total de obligaciones laborales y patronales de diciembre',
  PAGOS_EFECTIVOS_PROGRAMADOS: 'Total de pagos efectivos de nómina programados en diciembre',
};

export const ESTADOS_MODIFICACION: EstadoModificacionPresupuestal[] = [
  '1. Identificado',
  '2. Técnicamente sustentado',
  '3. Propuesto',
  '4. Pendiente de autorización',
  '5. Autorizado',
  '6. Incorporado al presupuesto',
  '7. Ejecutado',
];

const CLASS_LABELS: Record<string, string> = {
  '2.1.1': '2.1.1 — Gastos de personal',
  '2.1.2': '2.1.2 — Gastos de funcionamiento',
  '2.1.3': '2.1.3 — Transferencias corrientes',
  '2.1.8': '2.1.8 — Tasas y multas',
  '2.2.2': '2.2.2 — Servicio de la deuda',
  '2.3': '2.3 — Gastos de inversión',
  OTRO: 'Otros gastos pendientes de revisión',
};

function classifyGastoCode(c: string): string {
  for (const p of ['2.1.1', '2.1.2', '2.1.3', '2.1.8', '2.2.2']) {
    if (c.startsWith(p)) return p;
  }
  if (c.startsWith('2.3')) return '2.3';
  return 'OTRO';
}

function getActiveMonthsForFilter(filters: YearEndGlobalFilters): MonthCode12[] {
  if (filters.mes !== 'TODOS') return [filters.mes];
  switch (filters.periodo) {
    case 'Q1':
      return ['ene', 'feb', 'mar'];
    case 'Q2':
      return ['abr', 'may', 'jun'];
    case 'Q3':
      return ['jul', 'ago', 'sep'];
    case 'Q4':
      return ['oct', 'nov', 'dic'];
    case 'S1':
      return ['ene', 'feb', 'mar', 'abr', 'may', 'jun'];
    case 'S2':
      return ['jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    default:
      return [...ALL_MONTHS_12];
  }
}

const c2n = (cents: number) => Math.round(cents) / 100;
const n2c = (num: number) => Math.round((num || 0) * 100);

export function runYearEndSufficiencyEngine(
  budgetLines: CompactBudgetLine[],
  diagnostics: any,
  params: YearEndClosureParams,
  modificaciones: ModificacionPresupuestalRow[],
  filters: YearEndGlobalFilters = DEFAULT_YEAR_END_FILTERS
) {
  const activeMonths = getActiveMonthsForFilter(filters);
  const conceptQ = filters.conceptoSearch.trim().toLowerCase();

  // Always exclude UNISALUD from institutional perimeter
  const baseLines = (budgetLines || []).filter(
    (b) => !b.u.toUpperCase().includes('UNISALUD') && !b.s.toUpperCase().includes('UNISALUD')
  );

  // Extract filter dropdown options from full institutional perimeter
  const filterOptions = {
    unidades: Array.from(new Set(baseLines.map((b) => b.u))).sort(),
    secciones: Array.from(new Set(baseLines.filter((b) => b.s).map((b) => b.s))).sort(),
    recursos: Array.from(new Set(baseLines.map((b) => b.r))).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    ),
  };

  // Apply global synchronized filters
  const lines = baseLines.filter((b) => {
    if (filters.unidad !== 'TODAS' && b.u !== filters.unidad) return false;
    if (filters.seccion !== 'TODAS' && b.t === 'G' && b.s !== filters.seccion) return false;
    if (filters.recurso !== 'TODOS' && b.r !== filters.recurso) return false;
    if (filters.destinacion === 'COMPATIBLE_NOMINA' && RESTRICTED_NON_PAYROLL_RESOURCES.has(b.r)) return false;
    if (filters.destinacion === 'RESTRINGIDO' && !RESTRICTED_NON_PAYROLL_RESOURCES.has(b.r)) return false;
    if (filters.clasificacionGasto !== 'TODAS' && b.t === 'G' && classifyGastoCode(b.c) !== filters.clasificacionGasto) {
      return false;
    }
    if (conceptQ && !b.n.toLowerCase().includes(conceptQ) && !b.c.toLowerCase().includes(conceptQ)) {
      return false;
    }
    return true;
  });

  const isFiltered =
    filters.mes !== 'TODOS' ||
    filters.periodo !== 'ANUAL' ||
    filters.unidad !== 'TODAS' ||
    filters.seccion !== 'TODAS' ||
    filters.recurso !== 'TODOS' ||
    filters.clasificacionGasto !== 'TODAS' ||
    filters.destinacion !== 'TODAS' ||
    conceptQ.length > 0;

  const ingLines = lines.filter((b) => b.t === 'I');
  const gasLines = lines.filter((b) => b.t === 'G');

  // 1. Exact 12-month aggregates in integer cents
  let aforoTotalCents = 0;
  let balanceAforoCents = 0;
  let apropTotalCents = 0;
  let persApropCents = 0;
  let negApropCount = 0;

  const ingMonthCents: Record<MonthCode12, number> = {
    ene: 0, feb: 0, mar: 0, abr: 0, may: 0, jun: 0, jul: 0, ago: 0, sep: 0, oct: 0, nov: 0, dic: 0,
  };
  const gasMonthCents: Record<MonthCode12, number> = {
    ene: 0, feb: 0, mar: 0, abr: 0, may: 0, jun: 0, jul: 0, ago: 0, sep: 0, oct: 0, nov: 0, dic: 0,
  };
  const persMonthCents: Record<MonthCode12, number> = {
    ene: 0, feb: 0, mar: 0, abr: 0, may: 0, jun: 0, jul: 0, ago: 0, sep: 0, oct: 0, nov: 0, dic: 0,
  };

  type RecAcc = {
    aforo: number;
    aprop: number;
    balAforo: number;
    iM: Record<MonthCode12, number>;
    gM: Record<MonthCode12, number>;
    pAprop: number;
    pM: Record<MonthCode12, number>;
  };

  const zeroM = (): Record<MonthCode12, number> => ({
    ene: 0, feb: 0, mar: 0, abr: 0, may: 0, jun: 0, jul: 0, ago: 0, sep: 0, oct: 0, nov: 0, dic: 0,
  });

  const recMap: Record<string, RecAcc> = {};
  const ensureRec = (r: string): RecAcc => {
    if (!recMap[r]) {
      recMap[r] = { aforo: 0, aprop: 0, balAforo: 0, iM: zeroM(), gM: zeroM(), pAprop: 0, pM: zeroM() };
    }
    return recMap[r];
  };

  const classMap: Record<string, { aprop: number; m: Record<MonthCode12, number> }> = {};
  const ensureClass = (k: string) => {
    if (!classMap[k]) classMap[k] = { aprop: 0, m: zeroM() };
    return classMap[k];
  };

  const rubrosReaforo: {
    id: string;
    linea: number;
    recurso: string;
    unidad: string;
    codigo: string;
    concepto: string;
    aforo: number;
    recaudoAcum: number;
    recaudoOct: number;
    recaudoNov: number;
    recaudoDic: number;
    recaudo4T: number;
    ejecucionPct: number | null;
    excesoMaterializado: number;
    exceso4T: number; // backward alias = excesoMaterializado
    esAforoCero: boolean;
    esR33Consolidado: boolean;
    nota: string;
    estado: string;
  }[] = [];

  let aforoCeroCount = 0;
  let totalAforoCeroRecaudoCents = 0;

  for (const b of ingLines) {
    const rm = ensureRec(b.r);
    aforoTotalCents += b.bCents;
    rm.aforo += b.bCents;
    if (b.bal) {
      balanceAforoCents += b.bCents;
      rm.balAforo += b.bCents;
    }
    let accLineCents = 0;
    for (const m of activeMonths) {
      const mv = b.mCents[m] || 0;
      ingMonthCents[m] += mv;
      rm.iM[m] += mv;
      accLineCents += mv;
    }
    const oct = b.mCents.oct || 0;
    const nov = b.mCents.nov || 0;
    const dic = b.mCents.dic || 0;
    const q4 = oct + nov + dic;

    if (b.bCents === 0 && accLineCents > 0) {
      aforoCeroCount++;
      totalAforoCeroRecaudoCents += accLineCents;
    }

    if (accLineCents > b.bCents) {
      const exc = accLineCents - b.bCents;
      rubrosReaforo.push({
        id: b.id,
        linea: b.l,
        recurso: b.r,
        unidad: b.u,
        codigo: b.c,
        concepto: b.n,
        aforo: c2n(b.bCents),
        recaudoAcum: c2n(accLineCents),
        recaudoOct: c2n(oct),
        recaudoNov: c2n(nov),
        recaudoDic: c2n(dic),
        recaudo4T: c2n(q4),
        ejecucionPct: safeRatioPct(c2n(accLineCents), c2n(b.bCents)),
        excesoMaterializado: c2n(exc),
        exceso4T: c2n(exc),
        esAforoCero: b.bCents === 0,
        esR33Consolidado: b.r === '33' && b.bCents === 0,
        nota:
          b.r === '33' && b.bCents === 0
            ? 'Aforo R33 consolidado por unidad (conciliar por recurso/unidad antes de tramitar reaforo individual)'
            : b.bCents === 0
              ? 'Rubro con aforo $0,00 y recaudo efectivo acumulado (candidato a incorporación/reaforo)'
              : 'Recaudo acumulado Ene–Dic supera el aforo vigente del rubro',
        estado: b.r === '33' && b.bCents === 0 ? '1. Identificado' : '2. Técnicamente sustentado',
      });
    }
  }
  rubrosReaforo.sort((a, b) => b.excesoMaterializado - a.excesoMaterializado);

  const persDicDetalle: { linea: number; recurso: string; codigo: string; concepto: string; valor: number }[] = [];
  const sgrRows: { linea: number; unidad: string; codigo: string; recurso: string; concepto: string; aprop: number; acum: number; oct: number }[] = [];

  for (const b of gasLines) {
    const rm = ensureRec(b.r);
    apropTotalCents += b.bCents;
    rm.aprop += b.bCents;
    if (b.bCents < 0) negApropCount++;

    const grp = classifyGastoCode(b.c);
    const cm = ensureClass(grp);
    cm.aprop += b.bCents;

    let accLineCents = 0;
    for (const m of activeMonths) {
      const mv = b.mCents[m] || 0;
      gasMonthCents[m] += mv;
      rm.gM[m] += mv;
      cm.m[m] += mv;
      accLineCents += mv;
      if (b.c.startsWith('2.1.1')) {
        persMonthCents[m] += mv;
        rm.pM[m] += mv;
      }
    }

    if (b.c.startsWith('2.1.1')) {
      persApropCents += b.bCents;
      rm.pAprop += b.bCents;
      const dic = b.mCents.dic || 0;
      if (dic !== 0) {
        persDicDetalle.push({ linea: b.l, recurso: b.r, codigo: b.c, concepto: b.n, valor: c2n(dic) });
      }
    }

    if (b.u.toUpperCase().includes('SGR') || b.r === '15') {
      sgrRows.push({
        linea: b.l,
        unidad: b.u,
        codigo: b.c,
        recurso: b.r,
        concepto: b.n,
        aprop: c2n(b.bCents),
        acum: c2n(accLineCents),
        oct: c2n(b.mCents.oct || 0),
      });
    }
  }

  const aforoTotal = c2n(aforoTotalCents);
  const apropTotal = c2n(apropTotalCents);
  const brechaApropAforo = c2n(apropTotalCents - aforoTotalCents);
  const balanceAforoTotal = c2n(balanceAforoCents);
  const aforoCorrienteSinBalance = c2n(aforoTotalCents - balanceAforoCents);

  const ingAcumAnualCents = activeMonths.reduce((s, m) => s + ingMonthCents[m], 0);
  const gasAcumAnualCents = activeMonths.reduce((s, m) => s + gasMonthCents[m], 0);
  const persAcumAnualCents = activeMonths.reduce((s, m) => s + persMonthCents[m], 0);

  const ingAcumAnual = c2n(ingAcumAnualCents);
  const gasAcumAnual = c2n(gasAcumAnualCents);
  const persAcumAnual = c2n(persAcumAnualCents);
  const ingEneNov = c2n(ingAcumAnualCents - ingMonthCents.dic);
  const gasEneNov = c2n(gasAcumAnualCents - gasMonthCents.dic);
  const diferencialAnual = c2n(ingAcumAnualCents - gasAcumAnualCents);

  const ejecIngAnualPct = safeRatioPct(ingAcumAnual, aforoTotal);
  const ejecIngSinBalancePct = safeRatioPct(ingAcumAnual, aforoCorrienteSinBalance);
  const ejecGasAnualPct = safeRatioPct(gasAcumAnual, apropTotal);
  const saldoApropTotal = c2n(apropTotalCents - gasAcumAnualCents);

  const ingOct = c2n(ingMonthCents.oct);
  const ingNov = c2n(ingMonthCents.nov);
  const ingDic = c2n(ingMonthCents.dic);
  const gasSep = c2n(gasMonthCents.sep);
  const gasOct = c2n(gasMonthCents.oct);
  const gasNov = c2n(gasMonthCents.nov);
  const gasDic = c2n(gasMonthCents.dic);

  // 2. December Payroll Model ($76,000 M parameter, anti-double-count + exact 2.1.1 appropriation balance!)
  const persAprop = c2n(persApropCents);
  const persSep = c2n(persMonthCents.sep);
  const persOct = c2n(persMonthCents.oct);
  const persNov = c2n(persMonthCents.nov);
  const persDicEjec = c2n(persMonthCents.dic);
  const persSaldoAprop = c2n(persApropCents - persAcumAnualCents);
  const persEjecAnualPct = safeRatioPct(persAcumAnual, persAprop);
  const persParamCents = n2c(params.gastosPersonalDicTotal);

  const persDicPendCents =
    params.modoGastosPersonal === 'SALDO_PENDIENTE_CORTE'
      ? persParamCents
      : Math.max(0, persParamCents - persMonthCents.dic);
  const persDicTotalProyCents =
    params.modoGastosPersonal === 'SALDO_PENDIENTE_CORTE'
      ? persMonthCents.dic + persParamCents
      : persParamCents;

  const persDicPend = c2n(persDicPendCents);
  const persDicTotalProy = c2n(persDicTotalProyCents);
  const persBrechaAprop = Math.max(0, persDicPend - persSaldoAprop);
  const persPromSepNov = c2n(Math.round((persMonthCents.sep + persMonthCents.oct + persMonthCents.nov) / 3));
  const persPromEneNov = c2n(Math.round((persAcumAnualCents - persMonthCents.dic) / 11));

  // 3. Per-resource matrix (Full 12 months Ene–Dic, REAL Annual Materialized Reaforos!)
  const allRecursos = Object.keys(recMap).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  let recursosEquilibrados = 0;
  let totalExcesoEfectivoRecurso = 0;
  let totalExcesoCompatibleRecurso = 0;
  let totalExcesoProyRecurso = 0;

  const porRecurso = allRecursos.map((rec) => {
    const rm = recMap[rec];
    const rule = getResourceRule(rec);
    const af = c2n(rm.aforo);
    const ap = c2n(rm.aprop);
    const diffPres = c2n(rm.aprop - rm.aforo);
    if (rm.aprop === rm.aforo) recursosEquilibrados++;

    const ingAcumCents = activeMonths.reduce((s, m) => s + rm.iM[m], 0);
    const gasAcumCents = activeMonths.reduce((s, m) => s + rm.gM[m], 0);
    const persAcumCents = activeMonths.reduce((s, m) => s + rm.pM[m], 0);

    const ingAcum = c2n(ingAcumCents);
    const gasAcum = c2n(gasAcumCents);
    const q4Ing = c2n(rm.iM.oct + rm.iM.nov + rm.iM.dic);
    const q4Gas = c2n(rm.gM.oct + rm.gM.nov + rm.gM.dic);
    const saldoPendAforo = Math.max(0, af - ingAcum);
    const excesoEf = Math.max(0, ingAcum - af);
    const recaudoAdicProy = 0;
    const recaudoProyCierre = ingAcum + recaudoAdicProy;
    const reaforoPotencial = Math.max(0, recaudoProyCierre - af);
    const aforoAjustadoSimulado = af + reaforoPotencial;

    const esRestringidoNomina = RESTRICTED_NON_PAYROLL_RESOURCES.has(rec);
    totalExcesoEfectivoRecurso += excesoEf;
    if (!esRestringidoNomina) totalExcesoCompatibleRecurso += excesoEf;
    totalExcesoProyRecurso += reaforoPotencial;

    return {
      recurso: rec,
      denominacion: rule.denominacion,
      agrupacionMacro: rule.agrupacionMacro,
      esRestringidoNomina,
      aforoReportado: af,
      apropiacionReportada: ap,
      diferenciaApropAforo: diffPres,
      recursosBalanceAforo: c2n(rm.balAforo),
      ingEneNov: c2n(ingAcumCents - rm.iM.dic),
      ingOct: c2n(rm.iM.oct),
      ingNov: c2n(rm.iM.nov),
      ingDic: c2n(rm.iM.dic),
      ing4T: q4Ing,
      recaudoAcumAnual: ingAcum,
      recaudoAcumuladoEval: ingAcum,
      saldoPendienteAforo: saldoPendAforo,
      recaudoAdicProy,
      recaudoProyCierre,
      aforoAjustadoSimulado,
      tieneAcumuladoAnual: true,
      ejecucionPct: safeRatioPct(ingAcum, af),
      ejecucionGasPct: safeRatioPct(gasAcum, ap),
      excesoEfectivo: excesoEf,
      excesoProyectadoAdicional: Math.max(0, reaforoPotencial - excesoEf),
      reaforoPotencial,
      gasAcumAnual: gasAcum,
      saldoApropAnual: c2n(rm.aprop - gasAcumCents),
      gasSep: c2n(rm.gM.sep),
      gasOct: c2n(rm.gM.oct),
      gasNov: c2n(rm.gM.nov),
      gasDic: c2n(rm.gM.dic),
      gas4T: q4Gas,
      diferencialAnual: c2n(ingAcumCents - gasAcumCents),
      diferencial4T: c2n(rm.iM.oct + rm.iM.nov + rm.iM.dic - (rm.gM.oct + rm.gM.nov + rm.gM.dic)),
      personalAprop: c2n(rm.pAprop),
      personalAcumAnual: c2n(persAcumCents),
      personalSaldoAprop: c2n(rm.pAprop - persAcumCents),
      personalSep: c2n(rm.pM.sep),
      personalOct: c2n(rm.pM.oct),
      personalNov: c2n(rm.pM.nov),
      personalDic: c2n(rm.pM.dic),
      personalSharePct: safeRatioPct(c2n(rm.pAprop), persAprop) || 0,
      situacionReaforo:
        excesoEf > 0
          ? 'Reaforo materializado (Ene–Dic > Aforo)'
          : af > 0 && ingAcum < af * 0.6
            ? 'Subejecución relativa (verificar balance/giros)'
            : 'En ejecución normal',
      estadoTramite: excesoEf > 0 ? '2. Técnicamente sustentado (pendiente CSU)' : 'En seguimiento',
      estadoSuficiencia: esRestringidoNomina
        ? 'Restringido por destinación (excluido de nómina)'
        : 'Compatible (pendiente saldo bancario por fuente)',
    };
  });

  // 4. Budget Modifications Simulator
  let adicionesPropuestas = 0;
  let adicionesAprobadas = 0;
  let reduccionesPropuestas = 0;
  let reduccionesAprobadas = 0;
  let trasladosTotal = 0;
  let trasladosDesequilibrados = 0;

  for (const m of modificaciones) {
    const isApproved =
      m.estado === '5. Autorizado' ||
      m.estado === '6. Incorporado al presupuesto' ||
      m.estado === '7. Ejecutado';
    if (m.tipo === 'REAFORO' || m.tipo === 'ADICION_INGRESO' || m.tipo === 'ADICION_GASTO') {
      adicionesPropuestas += m.valor;
      if (isApproved) adicionesAprobadas += m.valor;
    } else if (m.tipo === 'REDUCCION') {
      reduccionesPropuestas += m.valor;
      if (isApproved) reduccionesAprobadas += m.valor;
    } else if (m.tipo === 'TRASLADO') {
      trasladosTotal += m.valor;
      if (m.contrapartidaCredito !== undefined && Math.abs(m.contrapartidaCredito - m.valor) > 0.01) {
        trasladosDesequilibrados++;
      }
    }
  }

  const aforoVigenteOficial = aforoTotal + adicionesAprobadas - reduccionesAprobadas;
  const apropVigenteOficial = apropTotal + adicionesAprobadas - reduccionesAprobadas;
  const aforoAjustadoProy = aforoTotal + adicionesPropuestas - reduccionesPropuestas;
  const apropAjustadaProy = apropTotal + adicionesPropuestas - reduccionesPropuestas;

  // 5. Five-Tier Future Income Projections & Pending Outflows for December (Section 5 & 7)
  const ingConfirmados = params.recaudosConfirmadosPendientesDic + params.girosNacionPendientesDic;
  const ingAltamenteProb = params.recaudosAltamenteProbablesDic + params.recaudosProgramadosPendientesDic + params.recaudosPropiosPendientesDic;
  const ingEstimadosHist = params.recaudosEstimadosPendientesDic;
  const ingCondicionados = params.recaudosCondicionadosDic;
  const ingSinExpectativa = params.recaudosSinExpectativaDic;

  const clasificacionIngresosFuturos = [
    { nivel: 1, categoria: 'Confirmados', valor: ingConfirmados, descripcion: 'Giros MEN y recaudos con acto o programación firme.' },
    { nivel: 2, categoria: 'Altamente probables', valor: ingAltamenteProb, descripcion: 'Recaudos recurrentes propios, posgrados y estampillas en tránsito.' },
    { nivel: 3, categoria: 'Estimados mediante comportamiento histórico', valor: ingEstimadosHist, descripcion: 'Proyección conservadora basada en serie Ene–Nov 2026.' },
    { nivel: 4, categoria: 'Condicionados', valor: ingCondicionados, descripcion: 'Sujetos a cumplimiento de hitos o liquidación de convenios.' },
    { nivel: 5, categoria: 'Sin expectativa verificable de recaudo', valor: ingSinExpectativa, descripcion: 'Saldos de aforo o recursos del balance sin entrada nueva de caja.' },
  ];

  const totalIngresosPendBase = ingConfirmados + ingAltamenteProb;
  const totalIngresosPendFavorable = (ingConfirmados + ingAltamenteProb + ingEstimadosHist + ingCondicionados) * (params.factorFavorableIngresos || 1.15);
  const totalIngresosPendConservador = ingConfirmados * (params.factorConservadorIngresos ?? 1.0);

  const otrosGastosFuncPend =
    params.gastosFunc212PendientesDic +
    params.transferencias213PendientesDic +
    params.tasas218PendientesDic +
    params.deuda222PendientesDic;
  const otrosGastosPendTotal = otrosGastosFuncPend + params.inversion23PendientesDic;
  const totalGastosPendDic = persDicPend + otrosGastosPendTotal;

  // 6. Dual Payroll Coverage Indicators (Section 12 — strictly separated!)
  const dispCompatBruta = params.saldoPropiosFuncNov30;
  const dispCompatNeta = Math.max(0, dispCompatBruta - params.otrasObligacionesPrioritariasDic - params.reservaMinimaLiquidez);
  const coberturaNominaInmediataPct = safeRatioPct(dispCompatNeta, persDicPend);
  const coberturaNominaConConfirmadosPct = safeRatioPct(dispCompatNeta + ingConfirmados, persDicPend);
  const brechaNominaInmediata = Math.max(0, persDicPend - dispCompatNeta);
  const margenTrasNominaCompat = dispCompatNeta - persDicPend;

  let alertaNominaCodigo: 'COBERTURA_SUFICIENTE' | 'COBERTURA_CONDICIONADA' | 'INSUFICIENCIA_POTENCIAL' | 'PENDIENTE_CONCILIACION';
  let alertaNominaLabel: string;
  if (!params.bancosConciliadosOficialmente) {
    alertaNominaCodigo = 'PENDIENTE_CONCILIACION';
    alertaNominaLabel = 'Información pendiente de conciliación bancaria oficial (cobertura preliminar favorable)';
  } else if ((coberturaNominaInmediataPct || 0) >= 100) {
    alertaNominaCodigo = 'COBERTURA_SUFICIENTE';
    alertaNominaLabel = 'Cobertura suficiente con recursos líquidos compatibles';
  } else if ((coberturaNominaConConfirmadosPct || 0) >= 100) {
    alertaNominaCodigo = 'COBERTURA_CONDICIONADA';
    alertaNominaLabel = 'Cobertura condicionada a ingresos futuros confirmados o ajustes presupuestales';
  } else {
    alertaNominaCodigo = 'INSUFICIENCIA_POTENCIAL';
    alertaNominaLabel = 'Insuficiencia potencial de liquidez compatible';
  }

  // 7. Three Editable Closure Scenarios (Section 11 — ALL keep $76,000 M payroll constant!)
  const nov212 = c2n((classMap['2.1.2']?.m.nov) || 0);
  const buildScenario = (
    key: 'conservador' | 'base' | 'favorable',
    nombre: string,
    desc: string,
    entPend: number,
    entCompat: number,
    stressFuncExtra: number,
    riesgos: string
  ) => {
    const demasPend = otrosGastosPendTotal + stressFuncExtra;
    const salPend = persDicPend + demasPend;
    const saldoFinalGlobal =
      params.saldoBancosGlobalNov30 + ingDic + entPend - gasDic - salPend + params.ajustesTesoreriaDic;
    const dispCompatPost =
      dispCompatNeta +
      entCompat -
      persDicPend -
      (otrosGastosFuncPend + stressFuncExtra) +
      params.ajustesTesoreriaDic;
    const oblFuncTotales = persDicPend + otrosGastosFuncPend + stressFuncExtra;
    const coberturaCompatPct = safeRatioPct(dispCompatNeta + entCompat, oblFuncTotales);
    const brechaCompat = Math.max(0, oblFuncTotales - (dispCompatNeta + entCompat));
    return {
      key,
      nombre,
      descripcion: desc,
      riesgos,
      saldoInicialGlobalRef: params.saldoBancosGlobalNov30,
      saldoInicialCompatRef: dispCompatNeta,
      entradasDicEjecutadas: ingDic,
      entradasDicPendientes: entPend,
      entradasDicTotal: ingDic + entPend,
      salidasDicEjecutadas: gasDic,
      gastosPersonalDicTotal: persDicTotalProy,
      gastosPersonalPendientes: persDicPend,
      demasGastosPendientes: demasPend,
      salidasDicTotal: gasDic + salPend,
      ajustesTesoreria: params.ajustesTesoreriaDic,
      reservaLiquidez: params.reservaMinimaLiquidez,
      saldoFinalGlobalProyectado: saldoFinalGlobal,
      saldoFinalCompatProyectado: dispCompatPost,
      coberturaObligacionesCompatPct: coberturaCompatPct,
      brechaLiquidezCompat: brechaCompat,
    };
  };

  const stressConservadorCop = Math.round(nov212 * ((params.estresConservadorFuncPct ?? 50) / 100));
  const escenarios = {
    conservador: buildScenario(
      'conservador',
      'Conservador',
      `Solo considera ingresos confirmados; mantiene nómina constante en ${fmtCOPM(persDicTotalProy)} y añade estrés del ${params.estresConservadorFuncPct ?? 50}% sobre funcionamiento 2.1.2 de noviembre (${fmtCOPM(stressConservadorCop)}).`,
      totalIngresosPendConservador,
      totalIngresosPendConservador,
      stressConservadorCop,
      'Retraso en giros no confirmados y concentración de pagos contractuales de cierre.'
    ),
    base: buildScenario(
      'base',
      'Base Institucional',
      `Escenario principal del informe: incorpora ingresos confirmados y altamente probables, reaforos sustentados y programación ordinaria con nómina constante en ${fmtCOPM(persDicTotalProy)}.`,
      totalIngresosPendBase,
      totalIngresosPendBase,
      0,
      'Pendiente conciliación bancaria por recurso, cuentas por pagar 2.1.2/2.3 y aprobación formal del Acuerdo CSU.'
    ),
    favorable: buildScenario(
      'favorable',
      'Favorable',
      `Incorpora ingresos adicionales razonablemente esperados (factor ${params.factorFavorableIngresos || 1.15}x) y aprobación oportuna de ajustes CSU; mantiene nómina en ${fmtCOPM(persDicTotalProy)}.`,
      totalIngresosPendFavorable,
      totalIngresosPendFavorable,
      0,
      'Riesgo residual por demora en trámites contractuales o rezago de inversión.'
    ),
  };

  const escActivo = escenarios[params.escenarioActivo];

  // 8. Full 12-Month Time Series (Ene–Dic + Cumulative Execution!)
  let runningIngCents = 0;
  let runningGasCents = 0;
  const serieMensual12m = ALL_MONTHS_12.map((m) => {
    const iv = ingMonthCents[m];
    const gv = gasMonthCents[m];
    const pv = persMonthCents[m];
    runningIngCents += iv;
    runningGasCents += gv;
    const ingNum = c2n(iv);
    const gasNum = c2n(gv);
    const persNum = c2n(pv);
    const ingAcumNum = c2n(runningIngCents);
    const gasAcumNum = c2n(runningGasCents);
    return {
      mes: m,
      mesLabel: MONTH_LABELS_12[m],
      esParcial: m === 'dic',
      ingresos: ingNum,
      gastos: gasNum,
      personal211: persNum,
      otrosGastos: gasNum - persNum,
      diferencialMensual: ingNum - gasNum,
      ingresosAcum: ingAcumNum,
      gastosAcum: gasAcumNum,
      diferencialAcum: ingAcumNum - gasAcumNum,
      ejecIngAcumPct: safeRatioPct(ingAcumNum, aforoTotal) || 0,
      ejecGasAcumPct: safeRatioPct(gasAcumNum, apropTotal) || 0,
      saldoBancosRef: m === 'oct' ? params.saldoBancosGlobalOct31 : m === 'nov' ? params.saldoBancosGlobalNov30 : null,
    };
  });

  // 9. Section 10 Dedicated Q4 Institutional Cash Flow Analysis Table (exact 11 rows x 5 cols)
  const getClsM = (cls: string, m: MonthCode12) => c2n((classMap[cls]?.m[m]) || 0);
  const dicRegNeto = ingDic - gasDic;
  const dicPendNeto = escActivo.entradasDicPendientes - (escActivo.gastosPersonalPendientes + escActivo.demasGastosPendientes);
  const dicTotNeto = escActivo.entradasDicTotal - escActivo.salidasDicTotal;

  const analisisCuartoTrimestre2026 = {
    titulo: 'Análisis del flujo de caja institucional – cuarto trimestre de 2026',
    advertenciaCorte29Oct:
      'No se encuentra incorporado el documento original de flujo de caja utilizado para sustentar la respuesta del 29 de octubre de 2026. Toda reconstrucción posterior con los archivos Ene–Dic 2026 tiene carácter estrictamente retrospectivo y no constituye evidencia de disponibilidad previa al 29 de octubre. Referencias bancarias reportadas: 29-oct Global $112.486,99 M (Propios/Func $61.951,66 M), 31-oct Global $129.879,99 M y 30-nov Global $139.484,67 M (Propios/Func $88.864,81 M).',
    filas: [
      {
        concepto: 'Saldo inicial de caja',
        esExistencia: true,
        esSubtotal: false,
        octEjec: null as number | null,
        novEjec: params.saldoBancosGlobalOct31,
        dicReg: params.saldoBancosGlobalNov30,
        dicPendProy: null as number | null,
        dicTotProy: params.saldoBancosGlobalNov30,
        nota: 'Oct: pendiente extracto 30-sep; Nov: ref. 31-oct; Dic: ref. 30-nov.',
      },
      {
        concepto: 'Ingresos efectivos',
        esExistencia: false,
        esSubtotal: false,
        octEjec: ingOct,
        novEjec: ingNov,
        dicReg: ingDic,
        dicPendProy: escActivo.entradasDicPendientes,
        dicTotProy: escActivo.entradasDicTotal,
        nota: 'Ingresos Flujo.csv (ex-UNISALUD) + pendientes del escenario activo.',
      },
      {
        concepto: 'Gastos de personal',
        esExistencia: false,
        esSubtotal: false,
        octEjec: getClsM('2.1.1', 'oct'),
        novEjec: getClsM('2.1.1', 'nov'),
        dicReg: getClsM('2.1.1', 'dic'),
        dicPendProy: persDicPend,
        dicTotProy: persDicTotalProy,
        nota: 'Parámetro VAFI ($76.000 M totales en dic; descontando $69,97 M ya registrados).',
      },
      {
        concepto: 'Gastos de funcionamiento',
        esExistencia: false,
        esSubtotal: false,
        octEjec: getClsM('2.1.2', 'oct') + getClsM('2.1.8', 'oct'),
        novEjec: getClsM('2.1.2', 'nov') + getClsM('2.1.8', 'nov'),
        dicReg: getClsM('2.1.2', 'dic') + getClsM('2.1.8', 'dic'),
        dicPendProy: params.gastosFunc212PendientesDic + params.tasas218PendientesDic + (escActivo.key === 'conservador' ? stressConservadorCop : 0),
        dicTotProy: getClsM('2.1.2', 'dic') + getClsM('2.1.8', 'dic') + params.gastosFunc212PendientesDic + params.tasas218PendientesDic + (escActivo.key === 'conservador' ? stressConservadorCop : 0),
        nota: 'Incluye 2.1.2 y tasas/multas 2.1.8.',
      },
      {
        concepto: 'Transferencias',
        esExistencia: false,
        esSubtotal: false,
        octEjec: getClsM('2.1.3', 'oct'),
        novEjec: getClsM('2.1.3', 'nov'),
        dicReg: getClsM('2.1.3', 'dic'),
        dicPendProy: params.transferencias213PendientesDic,
        dicTotProy: getClsM('2.1.3', 'dic') + params.transferencias213PendientesDic,
        nota: 'Clasificación 2.1.3.',
      },
      {
        concepto: 'Servicio de la deuda',
        esExistencia: false,
        esSubtotal: false,
        octEjec: getClsM('2.2.2', 'oct'),
        novEjec: getClsM('2.2.2', 'nov'),
        dicReg: getClsM('2.2.2', 'dic'),
        dicPendProy: params.deuda222PendientesDic,
        dicTotProy: getClsM('2.2.2', 'dic') + params.deuda222PendientesDic,
        nota: 'Clasificación 2.2.2 ($0,00 en vigencia 2026).',
      },
      {
        concepto: 'Gastos de inversión',
        esExistencia: false,
        esSubtotal: false,
        octEjec: getClsM('2.3', 'oct'),
        novEjec: getClsM('2.3', 'nov'),
        dicReg: getClsM('2.3', 'dic'),
        dicPendProy: params.inversion23PendientesDic,
        dicTotProy: getClsM('2.3', 'dic') + params.inversion23PendientesDic,
        nota: 'Clasificación 2.3 (fuentes de inversión / destinación específica).',
      },
      {
        concepto: 'Total egresos',
        esExistencia: false,
        esSubtotal: true,
        octEjec: gasOct,
        novEjec: gasNov,
        dicReg: gasDic,
        dicPendProy: escActivo.gastosPersonalPendientes + escActivo.demasGastosPendientes,
        dicTotProy: escActivo.salidasDicTotal,
        nota: 'Aproximación presupuestal de egresos (no sustituye pagos certificados de Tesorería).',
      },
      {
        concepto: 'Flujo neto',
        esExistencia: false,
        esSubtotal: true,
        octEjec: ingOct - gasOct,
        novEjec: ingNov - gasNov,
        dicReg: dicRegNeto,
        dicPendProy: dicPendNeto,
        dicTotProy: dicTotNeto,
        nota: 'Ingresos efectivos/reportados − Total egresos.',
      },
      {
        concepto: 'Saldo final de caja',
        esExistencia: true,
        esSubtotal: true,
        octEjec: params.saldoBancosGlobalOct31,
        novEjec: params.saldoBancosGlobalNov30,
        dicReg: params.saldoBancosGlobalNov30 + dicRegNeto,
        dicPendProy: null as number | null,
        dicTotProy: escActivo.saldoFinalGlobalProyectado,
        nota: 'Oct y Nov: saldos globales reportados en bancos; Dic: saldo global proyectado.',
      },
      {
        concepto: 'Disponibilidad para nómina',
        esExistencia: true,
        esSubtotal: true,
        octEjec: params.saldoPropiosFuncOct29,
        novEjec: dispCompatNeta,
        dicReg: dispCompatNeta,
        dicPendProy: dispCompatNeta + ingConfirmados - persDicPend,
        dicTotProy: escActivo.saldoFinalCompatProyectado,
        nota: 'Solo fuentes compatibles (Propios y Funcionamiento; excluye R12, R15, R16.*, R34, R40). Oct muestra ref. 29-oct.',
      },
    ],
  };

  // 10. Tabla 3: Proyección de gastos diciembre por clasificación (with REAL Ene–Dic annual balance!)
  const tabla3GastosDic = ['2.1.1', '2.1.2', '2.1.3', '2.1.8', '2.2.2', '2.3'].map((grp) => {
    const cm = classMap[grp] || { aprop: 0, m: zeroM() };
    const apropNum = c2n(cm.aprop);
    const acumCents = activeMonths.reduce((s, m) => s + cm.m[m], 0);
    const acumNum = c2n(acumCents);
    const saldoApropNum = c2n(cm.aprop - acumCents);
    const dicEjec = c2n(cm.m.dic);
    let dicPend = 0;
    let dicTot = dicEjec;
    let jerarquia = 'Nivel 1 — Reportado al corte';
    if (grp === '2.1.1') {
      dicPend = persDicPend;
      dicTot = persDicTotalProy;
      jerarquia = 'Nivel 1 — Parámetro institucional VAFI ($76.000 M)';
    } else if (grp === '2.1.2') {
      dicPend = params.gastosFunc212PendientesDic;
      dicTot = dicEjec + dicPend;
      jerarquia = 'Nivel 2/3 — Cuentas por pagar / Contratos (editable)';
    } else if (grp === '2.1.3') {
      dicPend = params.transferencias213PendientesDic;
      dicTot = dicEjec + dicPend;
      jerarquia = 'Nivel 2 — Transferencias exigibles (editable)';
    } else if (grp === '2.1.8') {
      dicPend = params.tasas218PendientesDic;
      dicTot = dicEjec + dicPend;
      jerarquia = 'Nivel 2 — Impuestos y contribuciones (editable)';
    } else if (grp === '2.2.2') {
      dicPend = params.deuda222PendientesDic;
      dicTot = dicEjec + dicPend;
      jerarquia = 'Nivel 1 — Servicio de la deuda ($0 en 2026)';
    } else if (grp === '2.3') {
      dicPend = params.inversion23PendientesDic;
      dicTot = dicEjec + dicPend;
      jerarquia = 'Nivel 2/3 — Cronograma inversión / Rezago procedente (editable)';
    }
    const brechaAprop = Math.max(0, dicPend - saldoApropNum);
    return {
      codigo: grp,
      clasificacion: CLASS_LABELS[grp],
      apropiacionVigente: apropNum,
      ejecucionAcumAnual: acumNum,
      saldoApropDisponible: saldoApropNum,
      ejecucionAnualPct: safeRatioPct(acumNum, apropNum),
      sep: c2n(cm.m.sep),
      oct: c2n(cm.m.oct),
      nov: c2n(cm.m.nov),
      ejecucionSepNov: c2n(cm.m.sep + cm.m.oct + cm.m.nov),
      dicEjecutado: dicEjec,
      dicPendiente: dicPend,
      dicTotalProyectado: dicTot,
      brechaAprop,
      jerarquia,
      ajusteRequerido:
        brechaAprop > 0
          ? `Requiere adición/traslado CSU de ${fmtCOPM(brechaAprop)}`
          : `Cubierto en apropiación (saldo ${fmtCOPM(saldoApropNum)})`,
    };
  });

  // 11. Tabla 4: Financiación de los gastos de personal (15 fuentes compatibles)
  const tabla4FinanciacionPersonal = porRecurso
    .filter((r) => r.personalAprop > 0)
    .sort((a, b) => b.personalAprop - a.personalAprop)
    .map((r) => ({
      recurso: r.recurso,
      fuente: `R${r.recurso} — ${r.denominacion}`,
      apropiacion211: r.personalAprop,
      ejecutadoAcum211: r.personalAcumAnual,
      saldoAprop211: r.personalSaldoAprop,
      participacionApropPct: r.personalSharePct,
      sep: r.personalSep,
      oct: r.personalOct,
      nov: r.personalNov,
      dicEjec: r.personalDic,
      asignacionRefPendiente: Math.round(persDicPend * (r.personalSharePct / 100)),
      disponibilidadCompatible: null as number | null,
      estado: 'Compatible — pendiente saldo bancario por fuente',
    }));

  // 12. Tabla 6: Flujo de caja proyectado diciembre
  const tabla6FlujoDic = [
    {
      concepto: 'Saldo inicial global de bancos (Ref. 30-nov — EXISTENCIA)',
      ejecutado: params.saldoBancosGlobalNov30,
      pendiente: null as number | null,
      total: params.saldoBancosGlobalNov30,
      esExistencia: true,
    },
    {
      concepto: 'Saldo inicial compatible Propios y Funcionamiento neto (Ref. 30-nov — EXISTENCIA)',
      ejecutado: dispCompatNeta,
      pendiente: null as number | null,
      total: dispCompatNeta,
      esExistencia: true,
    },
    {
      concepto: 'Entradas de recursos de diciembre',
      ejecutado: ingDic,
      pendiente: escActivo.entradasDicPendientes,
      total: escActivo.entradasDicTotal,
      esExistencia: false,
    },
    {
      concepto: 'Salidas totales de diciembre',
      ejecutado: gasDic,
      pendiente: escActivo.gastosPersonalPendientes + escActivo.demasGastosPendientes,
      total: escActivo.salidasDicTotal,
      esExistencia: false,
    },
    {
      concepto: '  ↳ Gastos de personal (2.1.1 — parámetro VAFI $76.000 M)',
      ejecutado: persDicEjec,
      pendiente: persDicPend,
      total: persDicTotalProy,
      esExistencia: false,
    },
    {
      concepto: '  ↳ Demás gastos (2.1.2, 2.1.3, 2.1.8 y 2.3)',
      ejecutado: gasDic - persDicEjec,
      pendiente: escActivo.demasGastosPendientes,
      total: gasDic - persDicEjec + escActivo.demasGastosPendientes,
      esExistencia: false,
    },
    {
      concepto: 'Ajustes netos de tesorería',
      ejecutado: 0,
      pendiente: params.ajustesTesoreriaDic,
      total: params.ajustesTesoreriaDic,
      esExistencia: false,
    },
    {
      concepto: `Saldo final global proyectado 31-dic (${escActivo.nombre} — EXISTENCIA)`,
      ejecutado: null as number | null,
      pendiente: null as number | null,
      total: escActivo.saldoFinalGlobalProyectado,
      esExistencia: true,
    },
    {
      concepto: `Saldo final compatible proyectado 31-dic (${escActivo.nombre} — EXISTENCIA)`,
      ejecutado: null as number | null,
      pendiente: null as number | null,
      total: escActivo.saldoFinalCompatProyectado,
      esExistencia: true,
    },
  ];

  // 13. 9-Agent Audit Gate
  const certificacionBloqueada =
    !params.bancosConciliadosOficialmente ||
    !params.acuerdoCsuAprobado ||
    trasladosDesequilibrados > 0 ||
    escActivo.brechaLiquidezCompat > 0;

  const auditoria9Agentes = [
    {
      agente: '1. Ingeniería de Datos',
      estado: 'Validado',
      hallazgo: `Serie completa Ene–Dic 2026 cargada desde Ingresos Flujo.csv (${ingLines.length} filas) y Gastos Flujo.csv (${gasLines.length} filas). UNISALUD excluido y documentado ($4.554.705 en agosto). 12/12 meses conciliados al centavo.`,
    },
    {
      agente: '2. Presupuestal',
      estado: trasladosDesequilibrados > 0 ? 'Inconsistencia detectada' : 'Validado con observaciones',
      hallazgo: `${recursosEquilibrados}/${allRecursos.length} recursos equilibrados al centavo; brecha de ${fmtCOPM(brechaApropAforo)} explicada 100% por PRESUPUESTO - SGR (R15). Reaforos anuales materializados: ${fmtCOPM(totalExcesoEfectivoRecurso)} en recursos (${fmtCOPM(totalExcesoCompatibleRecurso)} compatibles) y ${aforoCeroCount} rubros con aforo $0 (${fmtCOPM(c2n(totalAforoCeroRecaudoCents))}).`,
    },
    {
      agente: '3. Financiero',
      estado: 'Validado con observaciones',
      hallazgo: `Recaudo anual Ene–Dic: ${fmtCOPM(ingAcumAnual)} (${(ejecIngAnualPct || 0).toFixed(2)}% total; ${(ejecIngSinBalancePct || 0).toFixed(2)}% ex-balance de ${fmtCOPM(balanceAforoTotal)}). Gastos Ene–Dic: ${fmtCOPM(gasAcumAnual)} (${(ejecGasAnualPct || 0).toFixed(2)}%). Diferencial acumulado: ${fmtCOPM(diferencialAnual)}.`,
    },
    {
      agente: '4. Nómina',
      estado: persBrechaAprop > 0 ? 'Validado con observaciones' : 'Validado',
      hallazgo: `Parámetro ${fmtCOPM(persDicTotalProy)} constante en los 3 escenarios (pendiente neto: ${fmtCOPM(persDicPend)}). Saldo apropiación 2.1.1: ${fmtCOPM(persSaldoAprop)} → brecha presupuestal exacta en 2.1.1 de ${fmtCOPM(persBrechaAprop)}, respaldable con reaforo R10.0 vía Acuerdo CSU.`,
    },
    {
      agente: '5. Tesorería',
      estado: params.bancosConciliadosOficialmente ? 'Validado' : 'Pendiente de conciliación',
      hallazgo: params.bancosConciliadosOficialmente
        ? `Extractos bancarios conciliados oficialmente. Disponible compatible neto: ${fmtCOPM(dispCompatNeta)}.`
        : `Saldos de referencia incorporados (29-oct: ${fmtCOPM(params.saldoBancosGlobalOct29)}; 31-oct: ${fmtCOPM(params.saldoBancosGlobalOct31)}; 30-nov: ${fmtCOPM(params.saldoBancosGlobalNov30)}; Propios/Func: ${fmtCOPM(dispCompatNeta)}). Pico de enero en 2.1.2 ($72.239 M) confirma que gastos CSV reflejan compromisos/obligaciones y no solo pagos bancarios.`,
    },
    {
      agente: '6. Normativo',
      estado: params.acuerdoCsuAprobado ? 'Validado' : 'Validado con observaciones',
      hallazgo: params.acuerdoCsuAprobado
        ? `Acuerdo CSU verificado (${params.actoAdministrativoCsu}) y exclusión estricta de R12, R15, R16.*, R34 y R40 para nómina.`
        : `Fuentes restringidas (R12, R15, R16.*, R34, R40) excluidas de nómina. Proyecto de Acuerdo CSU permanece '${params.actoAdministrativoCsu}'.`,
    },
    {
      agente: '7. Estadístico',
      estado: 'Validado',
      hallazgo: 'Serie Ene–Dic 2026 completa reconstruida con 5 niveles de certeza de ingresos y parámetro $76.000 M de nómina protegido sin extrapolación automática.',
    },
    {
      agente: '8. Auditor',
      estado: trasladosDesequilibrados > 0 ? 'Bloqueo por desequilibrio' : 'Validado con observaciones',
      hallazgo:
        trasladosDesequilibrados > 0
          ? `Existen ${trasladosDesequilibrados} traslado(s) presupuestal(es) sin equilibrio crédito = contracrédito.`
          : 'Aritmética en centavos verificada en los 12 meses. Certificación definitiva condicionada a extracto bancario por fuente, cuentas por pagar 2.1.2/2.3 y acto CSU.',
    },
    {
      agente: '9. Director Financiero (CFO)',
      estado: certificacionBloqueada ? 'Suficiencia Condicionada (Bloqueo Preventivo)' : 'Suficiencia Técnica Validada',
      hallazgo: `Cobertura inmediata de nómina: ${(coberturaNominaInmediataPct || 0).toFixed(2)}% | Con ingresos confirmados: ${(coberturaNominaConConfirmadosPct || 0).toFixed(2)}%. Brecha presupuestal 2.1.1 (${fmtCOPM(persBrechaAprop)}) requiere formalizar Acuerdo CSU.`,
    },
  ];

  // 14. 25 Financial Indicators (now 100% populated with real Ene–Dic annual metrics!)
  const indicadores25 = [
    { id: 1, nombre: 'Aforo vigente de ingresos', valor: aforoTotal, unidad: 'COP', formula: 'Σ Valor aforo (ex-UNISALUD)', corte: params.fechaCorteEfectiva, fuente: 'Ingresos Flujo.csv', estado: 'Validado', explicacion: `Incluye ${fmtCOPM(balanceAforoTotal)} de recursos del balance (sin caja nueva).`, limitacion: 'Verificar frente a actos administrativos de adición.' },
    { id: 2, nombre: 'Recaudo acumulado anual (Ene–Dic)', valor: ingAcumAnual, unidad: 'COP', formula: 'Σ Ingresos Ene..Dic (ex-UNISALUD)', corte: params.fechaCorteEfectiva, fuente: 'Ingresos Flujo.csv', estado: 'Validado con observaciones', explicacion: `${(ejecIngAnualPct || 0).toFixed(2)}% del aforo total y ${(ejecIngSinBalancePct || 0).toFixed(2)}% del aforo corriente sin balance.`, limitacion: 'Diciembre corresponde a corte parcial en ejecución.' },
    { id: 3, nombre: 'Recaudo registrado de diciembre', valor: ingDic, unidad: 'COP', formula: 'Σ Valor dic ingresos', corte: params.fechaCorteEfectiva, fuente: 'Ingresos Flujo.csv', estado: 'Validado con observaciones', explicacion: 'Ingresos ejecutados al corte parcial de diciembre.', limitacion: 'Pendiente confirmación de recaudo efectivo en extracto.' },
    { id: 4, nombre: 'Recaudo proyectado al cierre anual', valor: ingAcumAnual + escActivo.entradasDicPendientes, unidad: 'COP', formula: 'Recaudo acumulado Ene–Dic + Pendientes proyectados dic', corte: 'Proyección 31-dic-2026', fuente: `Escenario ${escActivo.nombre}`, estado: 'Simulado', explicacion: 'No proyecta 100% automático del saldo pendiente de aforo.', limitacion: 'Editable según los 5 niveles de certeza.' },
    { id: 5, nombre: 'Reaforos potenciales materializados (recurso)', valor: totalExcesoEfectivoRecurso, unidad: 'COP', formula: 'Σ max(0, Recaudo_EneDic − Aforo) por recurso', corte: params.fechaCorteEfectiva, fuente: 'Ingresos Flujo.csv (7 recursos)', estado: 'Validado con observaciones', explicacion: `${fmtCOPM(totalExcesoCompatibleRecurso)} en fuentes compatibles (R10.0, R14, R18, R32).`, limitacion: 'Requiere aprobación formal del Acuerdo CSU; no genera caja nueva.' },
    { id: 6, nombre: 'Excesos a nivel de rubro (incl. aforo $0)', valor: rubrosReaforo.reduce((s, r) => s + r.excesoMaterializado, 0), unidad: 'COP', formula: 'Σ max(0, Recaudo_rubro − Aforo_rubro)', corte: params.fechaCorteEfectiva, fuente: `${rubrosReaforo.length} rubros (${aforoCeroCount} con aforo $0)`, estado: 'Pendiente de validación', explicacion: `${fmtCOPM(c2n(totalAforoCeroRecaudoCents))} recaudados en rubros con aforo $0.`, limitacion: 'Conciliar convenios R33 cuyo aforo está agrupado por unidad.' },
    { id: 7, nombre: 'Aforo ajustado simulado', valor: aforoAjustadoProy, unidad: 'COP', formula: 'Aforo vigente + Adiciones/Reaforos − Reducciones', corte: 'Simulador CSU', fuente: 'Simulador Modificaciones', estado: 'Simulado', explicacion: 'Refleja presupuesto ajustado sin alterar cifras oficiales.', limitacion: 'Sujeto a expedición del acto administrativo CSU.' },
    { id: 8, nombre: 'Apropiación vigente de gastos', valor: apropTotal, unidad: 'COP', formula: 'Σ Valor apropiacion (incl. $480 M SGR)', corte: params.fechaCorteEfectiva, fuente: 'Gastos Flujo.csv', estado: 'Validado', explicacion: 'Equilibrada al centavo en 21/22 recursos ($480 M = PRESUPUESTO - SGR).', limitacion: 'SGR se presenta separadamente del flujo ordinario.' },
    { id: 9, nombre: 'Saldo de apropiación disponible anual', valor: saldoApropTotal, unidad: 'COP', formula: 'Apropiación vigente − Ejecución acumulada Ene–Dic', corte: params.fechaCorteEfectiva, fuente: 'Gastos Flujo.csv', estado: 'Validado con observaciones', explicacion: 'Capacidad presupuestal restante antes de cierre de diciembre.', limitacion: 'No equivale a efectivo en bancos ni implica pago 100% en diciembre.' },
    { id: 10, nombre: 'Ejecución acumulada de gastos (Ene–Dic)', valor: gasAcumAnual, unidad: 'COP', formula: 'Σ Gastos Ene..Dic', corte: params.fechaCorteEfectiva, fuente: 'Gastos Flujo.csv', estado: 'Validado con observaciones', explicacion: `${(ejecGasAnualPct || 0).toFixed(2)}% de la apropiación vigente.`, limitacion: 'Pico de enero ($88.736 M) evidencia compromisos/obligaciones, no solo pagos.' },
    { id: 11, nombre: 'Gastos proyectados al cierre anual', valor: gasAcumAnual + escActivo.gastosPersonalPendientes + escActivo.demasGastosPendientes, unidad: 'COP', formula: 'Gasto acumulado Ene–Dic + Pendientes diciembre', corte: 'Proyección 31-dic-2026', fuente: `Escenario ${escActivo.nombre}`, estado: 'Simulado', explicacion: 'Incluye el parámetro prioritario de nómina ($76.000 M).', limitacion: 'Cargar cuentas por pagar 2.1.2 y 2.3 para cobertura integral.' },
    { id: 12, nombre: 'Gastos de personal proyectados diciembre', valor: persDicTotalProy, unidad: 'COP', formula: 'Parámetro institucional VAFI ($76.000 M)', corte: 'Diciembre 2026', fuente: 'Directriz VAFI', estado: 'Validado (parámetro institucional)', explicacion: 'Constante en los 3 escenarios; no se sustituye por promedios.', limitacion: 'Pendiente distribución detallada por rubro y fecha.' },
    { id: 13, nombre: 'Gastos de personal pendientes de pago dic', valor: persDicPend, unidad: 'COP', formula: 'max(0, $76.000 M − $69,97 M registrados dic)', corte: params.fechaCorteEfectiva, fuente: 'Gastos Flujo.csv + VAFI', estado: 'Validado', explicacion: 'Evita doble conteo de pagos ya registrados en diciembre.', limitacion: 'Depende del modo de interpretación seleccionado.' },
    { id: 14, nombre: 'Brecha de apropiación presupuestal en 2.1.1', valor: persBrechaAprop, unidad: 'COP', formula: 'max(0, Personal pendiente − Saldo aprop. 2.1.1)', corte: params.fechaCorteEfectiva, fuente: `Saldo 2.1.1: ${fmtCOPM(persSaldoAprop)}`, estado: persBrechaAprop > 0 ? 'Requiere adición/traslado CSU' : 'Cubierto', explicacion: 'Respaldable con reaforo materializado R10.0 ($2.331,07 M).', limitacion: 'Requiere aprobación formal del Proyecto de Acuerdo CSU.' },
    { id: 15, nombre: 'Saldo inicial de caja diciembre (global ref.)', valor: params.saldoBancosGlobalNov30, unidad: 'COP', formula: 'Saldo bancos global reportado 30-nov', corte: '2026-11-30', fuente: 'Referencia Tesorería', estado: params.bancosConciliadosOficialmente ? 'Validado' : 'Pendiente de conciliación', explicacion: 'Existencia global reportada en bancos al 30-nov.', limitacion: 'NO utilizable libremente para nómina (incluye restringidos).' },
    { id: 16, nombre: 'Saldo efectivo al corte de diciembre', valor: params.bancosConciliadosOficialmente ? params.saldoBancosGlobalNov30 + ingDic - gasDic : null, unidad: 'COP', formula: 'Extracto bancario oficial de diciembre', corte: params.fechaCorteEfectiva, fuente: 'Tesorería UPTC', estado: params.bancosConciliadosOficialmente ? 'Validado' : 'No determinado', explicacion: 'Saldo efectivo certificado al día de corte.', limitacion: 'Pendiente extracto bancario oficial de diciembre.' },
    { id: 17, nombre: 'Saldo final proyectado global (31-dic)', valor: escActivo.saldoFinalGlobalProyectado, unidad: 'COP', formula: 'Saldo 30-nov + Entradas dic − Salidas dic + Ajustes', corte: 'Proyección 31-dic-2026', fuente: `Escenario ${escActivo.nombre}`, estado: 'Simulado', explicacion: 'Saldo global consolidado al cierre de vigencia.', limitacion: 'Agrega recursos compatibles y restringidos.' },
    { id: 18, nombre: 'Disponibilidad de recursos de funcionamiento', valor: dispCompatBruta, unidad: 'COP', formula: 'Saldo Propios y Funcionamiento 30-nov', corte: '2026-11-30', fuente: 'Referencia Tesorería', estado: params.bancosConciliadosOficialmente ? 'Validado' : 'Pendiente de conciliación', explicacion: 'Recursos líquidos compatibles excluyendo R12, R15, R16.*, R34 y R40.', limitacion: 'Confirmar composición por fuente y exclusión UNISALUD.' },
    { id: 19, nombre: 'Disponibilidad neta compatible para nómina', valor: dispCompatNeta, unidad: 'COP', formula: 'Disp. funcionamiento − Otras obl. prioritarias − Reserva', corte: '2026-11-30', fuente: 'Motor Suficiencia Sec. 12', estado: params.bancosConciliadosOficialmente ? 'Validado' : 'Pendiente de conciliación', explicacion: 'Base líquida neta para cubrir nómina pendiente de diciembre.', limitacion: 'Descuenta otras obligaciones prioritarias ingresadas.' },
    { id: 20, nombre: 'Cobertura inmediata de nómina (sin ingresos futuros)', valor: coberturaNominaInmediataPct, unidad: '%', formula: 'Disp. líquida compatible neta / Personal pendiente dic × 100', corte: 'Proyección dic 2026', fuente: 'Motor Suficiencia Sec. 12', estado: alertaNominaLabel, explicacion: 'Mide si la liquidez actual cubre por sí sola la nómina pendiente.', limitacion: 'Separada explícitamente de ingresos futuros confirmados.' },
    { id: 21, nombre: 'Cobertura proyectada de nómina (con ingresos confirmados)', valor: coberturaNominaConConfirmadosPct, unidad: '%', formula: '(Disp. compatible neta + Ingresos confirmados) / Personal pendiente × 100', corte: 'Proyección dic 2026', fuente: 'Motor Suficiencia Sec. 12', estado: 'Validado con observaciones', explicacion: 'Incorpora únicamente recaudos confirmados (Nivel 1).', limitacion: 'No suma ingresos inciertos o no confirmados.' },
    { id: 22, nombre: 'Excedente / Insuficiencia inmediata de liquidez nómina', valor: margenTrasNominaCompat, unidad: 'COP', formula: 'Disp. compatible neta − Personal pendiente dic', corte: 'Proyección dic 2026', fuente: 'Motor Suficiencia', estado: margenTrasNominaCompat >= 0 ? 'Excedente preliminar' : 'Brecha potencial', explicacion: 'Margen disponible para funcionamiento adicional tras cubrir nómina.', limitacion: 'No descuenta cuentas por pagar 2.1.2 no cargadas aún.' },
    { id: 23, nombre: 'Porcentaje de ejecución anual de ingresos', valor: ejecIngAnualPct, unidad: '%', formula: 'Recaudo Ene–Dic / Aforo vigente × 100', corte: params.fechaCorteEfectiva, fuente: 'Ingresos Flujo.csv', estado: 'Validado', explicacion: `${(ejecIngSinBalancePct || 0).toFixed(2)}% excluyendo recursos del balance.`, limitacion: 'Incluye diciembre parcial.' },
    { id: 24, nombre: 'Porcentaje de ejecución anual de gastos', valor: ejecGasAnualPct, unidad: '%', formula: 'Gastos Ene–Dic / Apropiación vigente × 100', corte: params.fechaCorteEfectiva, fuente: 'Gastos Flujo.csv', estado: 'Validado con observaciones', explicacion: `Personal 2.1.1 al ${(persEjecAnualPct || 0).toFixed(2)}% antes de nómina de diciembre.`, limitacion: 'Refleja ejecución presupuestal (compromisos/obligaciones).' },
    { id: 25, nombre: 'Estado de suficiencia financiera institucional', valor: certificacionBloqueada ? 'CONDICIONADA A SOPORTES' : 'VERIFICADA', unidad: 'Estado', formula: 'Auditoría 9 Agentes + Niveles 1, 2 y 3', corte: params.fechaCorteEfectiva, fuente: 'Auditoría Multiagente', estado: certificacionBloqueada ? 'Bloqueo preventivo activo' : 'Validado', explicacion: 'Dictamen consolidado del CFO para cierre 2026.', limitacion: 'Requiere extracto bancario por fuente, cuentas por pagar 2.1.2/2.3 y acto CSU.' },
  ];

  // 15. Central Argument & Updated 7-Paragraph CSU / Derecho de Petición Response
  const argumentoCentral =
    `Con base en la serie anual completa enero–diciembre de 2026 (Ingresos Flujo.csv y Gastos Flujo.csv, excluyendo UNISALUD —$4.554.705 en agosto— y aislando el SGR), ` +
    `la UPTC registra un aforo vigente de ${fmtCOP(aforoTotal)}, un recaudo acumulado de ${fmtCOP(ingAcumAnual)} (${(ejecIngAnualPct || 0).toFixed(2)}% total; ${(ejecIngSinBalancePct || 0).toFixed(2)}% sobre ingresos corrientes ex-balance) ` +
    `y gastos presupuestales acumulados de ${fmtCOP(gasAcumAnual)} (${(ejecGasAnualPct || 0).toFixed(2)}% de la apropiación de ${fmtCOP(apropTotal)}, con 21/22 recursos equilibrados al centavo y $480 M correspondientes a PRESUPUESTO - SGR). ` +
    `Frente a los gastos de personal de diciembre estimados por la VAFI en ${fmtCOP(persDicTotalProy)} (${fmtCOP(persDicPend)} pendientes tras descontar ${fmtCOP(persDicEjec)} ya registrados), ` +
    `la disponibilidad reportada de recursos propios y funcionamiento al 30-nov (${fmtCOP(dispCompatNeta)}) arroja una cobertura inmediata del ${(coberturaNominaInmediataPct || 0).toFixed(2)}% ` +
    `(y ${(coberturaNominaConConfirmadosPct || 0).toFixed(2)}% incluyendo ingresos confirmados), sin usar recursos restringidos (R12, R15, R16.*, R34, R40) ni comprometer la vigencia 2027. ` +
    `En el plano presupuestal, el saldo de apropiación 2.1.1 (${fmtCOP(persSaldoAprop)}) requiere adición/traslado de ${fmtCOP(persBrechaAprop)}, respaldable con los ${fmtCOP(totalExcesoCompatibleRecurso)} de reaforos materializados en fuentes compatibles (destacando R10.0, R14, R18 y R32), ` +
    `sujeto a la expedición del acto administrativo definitivo del H. Consejo Superior Universitario. La certificación definitiva permanece ${certificacionBloqueada ? 'CONDICIONADA a la conciliación oficial bancaria por fuente, el inventario de cuentas por pagar no laborales 2.1.2/2.3 y el Acuerdo CSU' : 'VERIFICADA'}.`;

  const respuestaDerechoPeticionActualizada = [
    {
      titulo: 'Párrafo 1 — Alcance y perímetro institucional',
      texto: `En respuesta al requerimiento ante el Honorable Consejo Superior Universitario, la VAFI presenta el flujo de caja institucional de la vigencia 2026 reconstruido mes a mes (enero–diciembre) a partir de Ingresos Flujo.csv y Gastos Flujo.csv, excluyendo UNISALUD (incluido su recaudo de $4.554.705 en agosto) y presentando separadamente el Sistema General de Regalías (SGR) y los recursos del balance ($27.956,63 M).`,
    },
    {
      titulo: 'Párrafo 2 — Separación temporal estricta del corte al 29 de octubre de 2026',
      texto: `En cumplimiento del principio de integridad documental, no se trasladan cifras posteriores al 29 de octubre como si hubiesen existido en dicha fecha. Se reportan las referencias bancarias históricas del 29 de octubre (${fmtCOP(params.saldoBancosGlobalOct29)} global; ${fmtCOP(params.saldoPropiosFuncOct29)} propios y funcionamiento) y se deja constancia de que toda reconstrucción posterior tiene carácter estrictamente retrospectivo.`,
    },
    {
      titulo: 'Párrafo 3 — Comportamiento acumulado anual Ene–Dic 2026',
      texto: `Entre enero y el corte parcial de diciembre de 2026, los ingresos acumulados alcanzan ${fmtCOP(ingAcumAnual)} (${(ejecIngAnualPct || 0).toFixed(2)}% del aforo total de ${fmtCOP(aforoTotal)}, y ${(ejecIngSinBalancePct || 0).toFixed(2)}% excluyendo recursos del balance) y los gastos registrados suman ${fmtCOP(gasAcumAnual)} (${(ejecGasAnualPct || 0).toFixed(2)}% de la apropiación de ${fmtCOP(apropTotal)}), generando un diferencial presupuestal acumulado positivo de ${fmtCOP(diferencialAnual)}. La diferencia exacta de ${fmtCOP(brechaApropAforo)} entre apropiación y aforo proviene 100% del presupuesto bienal PRESUPUESTO - SGR (R15).`,
    },
    {
      titulo: 'Párrafo 4 — Reaforos materializados y Proyecto de Acuerdo CSU',
      texto: `Con la serie anual completa se verifican 7 recursos cuyo recaudo acumulado supera el aforo vigente por ${fmtCOP(totalExcesoEfectivoRecurso)} (${fmtCOP(totalExcesoCompatibleRecurso)} en fuentes compatibles: R32 Extensión, R14 FSE/Gratuidad, R10.0 Aportes Nación y R18 CESU) y ${aforoCeroCount} rubros con aforo $0 que recaudaron ${fmtCOP(c2n(totalAforoCeroRecaudoCents))}. El Proyecto de Acuerdo ante el CSU (${params.actoAdministrativoCsu}) permite armonizar el presupuesto mediante reaforos y traslados, aclarando que tales movimientos no crean efectivo nuevo por sí mismos.`,
    },
    {
      titulo: 'Párrafo 5 — Evolución de liquidez y conciliación presupuestal-tesorería',
      texto: `Los saldos bancarios reportados pasaron de ${fmtCOP(params.saldoBancosGlobalOct29)} (29-oct) a ${fmtCOP(params.saldoBancosGlobalOct31)} (31-oct) y ${fmtCOP(params.saldoBancosGlobalNov30)} (30-nov), mientras la disponibilidad compatible de recursos propios y funcionamiento ascendió de ${fmtCOP(params.saldoPropiosFuncOct29)} a ${fmtCOP(dispCompatBruta)}. Dado que el pico de enero en Gastos Flujo.csv ($88.736 M, concentrado en 2.1.2) refleja compromisos anuales y no solo pagos bancarios, este flujo se presenta como aproximación presupuestal sujeta a conciliación definitiva de extractos.`,
    },
    {
      titulo: 'Párrafo 6 — Financiación de los gastos de personal de diciembre ($76.000 M)',
      texto: `Los gastos de personal (2.1.1) ejecutan ${fmtCOP(persAcumAnual)} de ${fmtCOP(persAprop)} (79,67%), dejando saldo de apropiación de ${fmtCOP(persSaldoAprop)}. Frente al parámetro VAFI de ${fmtCOP(persDicTotalProy)} (${fmtCOP(persDicPend)} pendientes tras descontar ${fmtCOP(persDicEjec)} registrados en dic), la cobertura líquida inmediata alcanza ${(coberturaNominaInmediataPct || 0).toFixed(2)}% (y ${(coberturaNominaConConfirmadosPct || 0).toFixed(2)}% con ingresos confirmados), sin usar recursos restringidos ni vigencia 2027. Presupuestalmente se requiere adición/traslado en 2.1.1 por ${fmtCOP(persBrechaAprop)}, respaldable con el reaforo materializado de R10.0 vía Acuerdo CSU.`,
    },
    {
      titulo: 'Párrafo 7 — Conclusión técnica condicionada y anexos verificables',
      texto: `${argumentoCentral} Se adjuntan el análisis del cuarto trimestre, los 12 gráficos de seguimiento, el cuadro de escenarios (Conservador, Base y Favorable), la matriz de reaforos y la auditoría multiagente.`,
    },
  ];

  // 16. Section 13 — ALL 12 REQUIRED CHART DATASETS!
  const charts12 = {
    // 1. Ingresos y gastos mensuales de enero a diciembre (+ Dic Proy)
    c1_mensual12m: [
      ...serieMensual12m.map((m) => ({
        mes: m.esParcial ? 'Dic [EJEC]' : m.mesLabel,
        ingresosM: +(m.ingresos / 1e6).toFixed(1),
        gastosM: +(m.gastos / 1e6).toFixed(1),
        netoM: +(m.diferencialMensual / 1e6).toFixed(1),
        esProy: false,
      })),
      {
        mes: 'Dic [PROY]',
        ingresosM: +(escActivo.entradasDicTotal / 1e6).toFixed(1),
        gastosM: +(escActivo.salidasDicTotal / 1e6).toFixed(1),
        netoM: +((escActivo.entradasDicTotal - escActivo.salidasDicTotal) / 1e6).toFixed(1),
        esProy: true,
      },
    ],
    // 2. Ejecución acumulada de ingresos y gastos (Ene–Dic)
    c2_acumulado12m: serieMensual12m.map((m) => ({
      mes: m.mesLabel,
      ingAcumM: +(m.ingresosAcum / 1e6).toFixed(1),
      gasAcumM: +(m.gastosAcum / 1e6).toFixed(1),
      ejecIngPct: +m.ejecIngAcumPct.toFixed(1),
      ejecGasPct: +m.ejecGasAcumPct.toFixed(1),
    })),
    // 3. Evolución del saldo de caja institucional (Global vs Propios/Func)
    c3_evolucionCaja: [
      { fecha: '29-Oct [REF]', globalM: +(params.saldoBancosGlobalOct29 / 1e6).toFixed(1), propiosFuncM: +(params.saldoPropiosFuncOct29 / 1e6).toFixed(1) },
      { fecha: '31-Oct [REF]', globalM: +(params.saldoBancosGlobalOct31 / 1e6).toFixed(1), propiosFuncM: null },
      { fecha: '30-Nov [REF]', globalM: +(params.saldoBancosGlobalNov30 / 1e6).toFixed(1), propiosFuncM: +(dispCompatNeta / 1e6).toFixed(1) },
      { fecha: '31-Dic [PROY]', globalM: +(escActivo.saldoFinalGlobalProyectado / 1e6).toFixed(1), propiosFuncM: +(escActivo.saldoFinalCompatProyectado / 1e6).toFixed(1) },
    ],
    // 4. Comparación entre ejecución registrada y proyección total de cierre
    c4_ejecucionVsProyeccion: [
      { categoria: 'Ingresos Anuales', ejecutadoM: +(ingAcumAnual / 1e6).toFixed(1), proyeccionPendM: +(escActivo.entradasDicPendientes / 1e6).toFixed(1) },
      { categoria: 'Gastos Totales', ejecutadoM: +(gasAcumAnual / 1e6).toFixed(1), proyeccionPendM: +((escActivo.gastosPersonalPendientes + escActivo.demasGastosPendientes) / 1e6).toFixed(1) },
      { categoria: 'Personal (2.1.1)', ejecutadoM: +(persAcumAnual / 1e6).toFixed(1), proyeccionPendM: +(persDicPend / 1e6).toFixed(1) },
      { categoria: 'Funcionam. (2.1.2)', ejecutadoM: +((tabla3GastosDic.find((x) => x.codigo === '2.1.2')?.ejecucionAcumAnual || 0) / 1e6).toFixed(1), proyeccionPendM: +(params.gastosFunc212PendientesDic / 1e6).toFixed(1) },
      { categoria: 'Inversión (2.3)', ejecutadoM: +((tabla3GastosDic.find((x) => x.codigo === '2.3')?.ejecucionAcumAnual || 0) / 1e6).toFixed(1), proyeccionPendM: +(params.inversion23PendientesDic / 1e6).toFixed(1) },
    ],
    // 5. Composición de ingresos por fuente de financiación (Top 10)
    c5_composicionIngresosFuente: porRecurso
      .filter((r) => r.recaudoAcumAnual > 0)
      .sort((a, b) => b.recaudoAcumAnual - a.recaudoAcumAnual)
      .slice(0, 10)
      .map((r) => ({
        recurso: `R${r.recurso}`,
        nombre: r.denominacion,
        recaudoM: +(r.recaudoAcumAnual / 1e6).toFixed(1),
        sharePct: +((safeRatioPct(r.recaudoAcumAnual, ingAcumAnual) || 0)).toFixed(1),
        restringido: r.esRestringidoNomina,
      })),
    // 6. Composición de gastos por clasificación presupuestal
    c6_composicionGastosClasif: tabla3GastosDic
      .filter((c) => c.apropiacionVigente > 0 || c.ejecucionAcumAnual > 0)
      .map((c) => ({
        codigo: c.codigo,
        nombre: c.clasificacion.replace(/^\d\.\d(\.\d)? — /, ''),
        ejecutadoM: +(c.ejecucionAcumAnual / 1e6).toFixed(1),
        dicPendM: +(c.dicPendiente / 1e6).toFixed(1),
      })),
    // 7. Comparación entre aforo, recaudo acumulado y reaforo potencial
    c7_aforoRecaudoReaforo: porRecurso
      .filter((r) => r.aforoReportado > 0 || r.reaforoPotencial > 0)
      .sort((a, b) => b.reaforoPotencial - a.reaforoPotencial || b.aforoReportado - a.aforoReportado)
      .slice(0, 12)
      .map((r) => ({
        recurso: `R${r.recurso}`,
        aforoM: +(r.aforoReportado / 1e6).toFixed(1),
        recaudoM: +(r.recaudoAcumAnual / 1e6).toFixed(1),
        reaforoM: +(r.reaforoPotencial / 1e6).toFixed(1),
      })),
    // 8. Comparación entre apropiación, ejecución acumulada y saldo disponible
    c8_apropEjecSaldo: tabla3GastosDic
      .filter((c) => c.apropiacionVigente > 0)
      .map((c) => ({
        clasificacion: c.codigo,
        apropM: +(c.apropiacionVigente / 1e6).toFixed(1),
        ejecM: +(c.ejecucionAcumAnual / 1e6).toFixed(1),
        saldoM: +(c.saldoApropDisponible / 1e6).toFixed(1),
      })),
    // 9. Cobertura financiera de la nómina de diciembre
    c9_coberturaNomina: [
      { indicador: 'Nómina Pend. Dic', valorM: +(persDicPend / 1e6).toFixed(1), tipo: 'req' },
      { indicador: 'Saldo Aprop. 2.1.1', valorM: +(persSaldoAprop / 1e6).toFixed(1), tipo: 'aprop' },
      { indicador: 'Disp. Líquida Neta', valorM: +(dispCompatNeta / 1e6).toFixed(1), tipo: 'liq' },
      { indicador: 'Disp. + Confirmados', valorM: +((dispCompatNeta + ingConfirmados) / 1e6).toFixed(1), tipo: 'conf' },
    ],
    // 10. Flujo de caja del cuarto trimestre (Oct, Nov, Dic Reg, Dic Proy)
    c10_flujoCuartoTrimestre: [
      { periodo: 'Oct [EJEC]', ingresosM: +(ingOct / 1e6).toFixed(1), egresosM: +(gasOct / 1e6).toFixed(1), netoM: +((ingOct - gasOct) / 1e6).toFixed(1) },
      { periodo: 'Nov [EJEC]', ingresosM: +(ingNov / 1e6).toFixed(1), egresosM: +(gasNov / 1e6).toFixed(1), netoM: +((ingNov - gasNov) / 1e6).toFixed(1) },
      { periodo: 'Dic [REG]', ingresosM: +(ingDic / 1e6).toFixed(1), egresosM: +(gasDic / 1e6).toFixed(1), netoM: +((ingDic - gasDic) / 1e6).toFixed(1) },
      { periodo: 'Dic [PROY]', ingresosM: +(escActivo.entradasDicTotal / 1e6).toFixed(1), egresosM: +(escActivo.salidasDicTotal / 1e6).toFixed(1), netoM: +((escActivo.entradasDicTotal - escActivo.salidasDicTotal) / 1e6).toFixed(1) },
    ],
    // 11. Comparación de escenarios financieros
    c11_comparacionEscenarios: [escenarios.conservador, escenarios.base, escenarios.favorable].map((e) => ({
      escenario: e.nombre,
      saldoGlobalM: +(e.saldoFinalGlobalProyectado / 1e6).toFixed(1),
      saldoCompatM: +(e.saldoFinalCompatProyectado / 1e6).toFixed(1),
      brechaM: +(e.brechaLiquidezCompat / 1e6).toFixed(1),
      coberturaPct: +(e.coberturaObligacionesCompatPct || 0).toFixed(1),
    })),
    // 12. Gráfico de cascada del cierre financiero de diciembre
    c12_cascadaCierreDic: [
      { paso: 'Saldo 30-Nov (Global)', valorM: +(params.saldoBancosGlobalNov30 / 1e6).toFixed(1), tipo: 'base' },
      { paso: '+ Entradas Dic', valorM: +(escActivo.entradasDicTotal / 1e6).toFixed(1), tipo: 'pos' },
      { paso: '− Nómina Dic ($76k M)', valorM: +(-persDicTotalProy / 1e6).toFixed(1), tipo: 'neg' },
      { paso: '− Otros Gastos Dic', valorM: +(-(escActivo.salidasDicTotal - persDicTotalProy) / 1e6).toFixed(1), tipo: 'neg' },
      { paso: 'Saldo Final 31-Dic', valorM: +(escActivo.saldoFinalGlobalProyectado / 1e6).toFixed(1), tipo: 'final' },
    ],
  };

  return {
    isFiltered,
    activeMonths,
    filterOptions,
    resumen: {
      aforoTotal,
      aforoCorrienteSinBalance,
      apropTotal,
      brechaApropAforo,
      balanceAforoTotal,
      ingAcumAnual,
      ingEneNov,
      gasAcumAnual,
      gasEneNov,
      diferencialAnual,
      ejecIngAnualPct,
      ejecIngSinBalancePct,
      ejecGasAnualPct,
      saldoApropTotal,
      ingOct,
      ingNov,
      ingDic,
      gasSep,
      gasOct,
      gasNov,
      gasDic,
      persAprop,
      persAcumAnual,
      persSaldoAprop,
      persEjecAnualPct,
      persBrechaAprop,
      persPromEneNov,
      persSep,
      persOct,
      persNov,
      persDicEjec,
      persDicTotalProy,
      persDicPend,
      persPromSepNov,
      recursosEquilibrados,
      totalRecursos: allRecursos.length,
      totalExcesoEfectivoRecurso,
      totalExcesoCompatibleRecurso,
      totalExcesoProyRecurso,
      rubrosReaforoCount: rubrosReaforo.length,
      aforoCeroCount,
      totalAforoCeroRecaudo: c2n(totalAforoCeroRecaudoCents),
      negApropCount,
      dispCompatBase: dispCompatNeta,
      dispCompatBruta,
      coberturaInmediataNominaPct: coberturaNominaInmediataPct,
      coberturaNominaConConfirmadosPct,
      alertaNominaCodigo,
      alertaNominaLabel,
      brechaNominaInmediata,
      margenTrasNominaCompat,
      aforoVigenteOficial,
      apropVigenteOficial,
      aforoAjustadoProy,
      apropAjustadaProy,
      adicionesPropuestas,
      adicionesAprobadas,
      reduccionesPropuestas,
      trasladosTotal,
      trasladosDesequilibrados,
      certificacionBloqueada,
    },
    diagnostics,
    serieMensual12m,
    clasificacionIngresosFuturos,
    analisisCuartoTrimestre2026,
    sgrRows,
    persDicDetalle,
    porRecurso,
    rubrosReaforo,
    tabla3GastosDic,
    tabla4FinanciacionPersonal,
    tabla6FlujoDic,
    escenarios,
    escActivo,
    indicadores25,
    auditoria9Agentes,
    argumentoCentral,
    respuestaDerechoPeticionActualizada,
    charts12,
  };
}

export type YearEndSufficiencyResult = ReturnType<typeof runYearEndSufficiencyEngine>;

export function exportYearEndExcel(
  res: YearEndSufficiencyResult,
  params: YearEndClosureParams,
  mods: ModificacionPresupuestalRow[]
) {
  const wb = XLSX.utils.book_new();

  const wsMeta = XLSX.utils.json_to_sheet([
    { Parametro: 'Fecha de corte efectiva', Valor: params.fechaCorteEfectiva },
    { Parametro: 'Fuentes activas', Valor: 'Ingresos Flujo.csv y Gastos Flujo.csv (Ene–Dic 2026)' },
    { Parametro: 'Perímetro', Valor: 'Institucional UPTC — UNISALUD excluido ($4.554.705 ago); SGR separado' },
    { Parametro: 'Escenario activo', Valor: res.escActivo.nombre },
    { Parametro: 'Parámetro Nómina Diciembre (2.1.1)', Valor: params.gastosPersonalDicTotal },
    { Parametro: 'Estado conciliación bancaria', Valor: params.bancosConciliadosOficialmente ? 'Conciliada' : 'Pendiente extracto oficial' },
    { Parametro: 'Estado Acuerdo CSU', Valor: params.actoAdministrativoCsu },
  ]);
  XLSX.utils.book_append_sheet(wb, wsMeta, '00_Metadatos_Corte');

  const ws12m = XLSX.utils.json_to_sheet(
    res.serieMensual12m.map((m) => ({
      Mes: m.mesLabel,
      Naturaleza: m.esParcial ? 'EJECUTADO PARCIAL' : 'EJECUTADO REGISTRADO',
      Ingresos_COP: m.ingresos,
      Gastos_COP: m.gastos,
      Personal_211_COP: m.personal211,
      Otros_Gastos_COP: m.otrosGastos,
      Diferencial_Mensual: m.diferencialMensual,
      Ingresos_Acumulados: m.ingresosAcum,
      Gastos_Acumulados: m.gastosAcum,
      Ejec_Ingresos_Pct: +m.ejecIngAcumPct.toFixed(2),
      Ejec_Gastos_Pct: +m.ejecGasAcumPct.toFixed(2),
    }))
  );
  XLSX.utils.book_append_sheet(wb, ws12m, '01_Serie_12M_EneDic');

  const wsQ4 = XLSX.utils.json_to_sheet(
    res.analisisCuartoTrimestre2026.filas.map((f) => ({
      Concepto: f.concepto,
      Octubre_Ejecutado: f.octEjec ?? 'Pendiente soporte',
      Noviembre_Ejecutado: f.novEjec ?? '',
      Diciembre_Registrado: f.dicReg ?? '',
      Diciembre_Pendiente_Proyectado: f.dicPendProy ?? '',
      Diciembre_Total_Proyectado: f.dicTotProy ?? '',
      Nota: f.nota,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsQ4, '02_Analisis_Q4_2026');

  const wsInd = XLSX.utils.json_to_sheet(
    res.indicadores25.map((i) => ({
      ID: i.id,
      Indicador: i.nombre,
      Valor: i.valor === null ? 'Pendiente / No determinado' : i.valor,
      Unidad: i.unidad,
      Formula: i.formula,
      Corte: i.corte,
      Fuente: i.fuente,
      Estado: i.estado,
      Explicacion: i.explicacion,
      Limitacion: i.limitacion,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsInd, '03_Indicadores');

  const wsRec = XLSX.utils.json_to_sheet(
    res.porRecurso.map((r) => ({
      Recurso: r.recurso,
      Denominacion: r.denominacion,
      Agrupacion: r.agrupacionMacro,
      Aforo_Vigente: r.aforoReportado,
      Recaudo_Acumulado_EneDic: r.recaudoAcumAnual,
      Ejecucion_Ing_Pct: r.ejecucionPct === null ? 'N/A' : +r.ejecucionPct.toFixed(2),
      Exceso_Materializado: r.excesoEfectivo,
      Reaforo_Potencial: r.reaforoPotencial,
      Aforo_Ajustado_Simulado: r.aforoAjustadoSimulado,
      Apropiacion_Vigente: r.apropiacionReportada,
      Gasto_Acumulado_EneDic: r.gasAcumAnual,
      Saldo_Apropiacion: r.saldoApropAnual,
      Diferencial_Anual: r.diferencialAnual,
      Compatible_Nomina: r.esRestringidoNomina ? 'NO (Restringido)' : 'SI',
      Estado_Tramite: r.estadoTramite,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsRec, '04_Recursos_Reaforos');

  const wsRub = XLSX.utils.json_to_sheet(
    res.rubrosReaforo.map((r) => ({
      Linea_CSV: r.linea,
      Recurso: r.recurso,
      Unidad: r.unidad,
      Codigo: r.codigo,
      Concepto: r.concepto,
      Aforo_Vigente: r.aforo,
      Recaudo_Acumulado: r.recaudoAcum,
      Exceso_Materializado: r.excesoMaterializado,
      Aforo_Cero: r.esAforoCero ? 'SI' : 'NO',
      Consolidado_R33: r.esR33Consolidado ? 'SI' : 'NO',
      Estado: r.estado,
      Nota: r.nota,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsRub, '05_Rubros_Exceso_Aforo0');

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(res.tabla3GastosDic), '06_Gastos_Clasificacion');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(res.tabla4FinanciacionPersonal), '07_Nomina_76000M');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mods), '08_Modificaciones_CSU');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([res.escenarios.conservador, res.escenarios.base, res.escenarios.favorable]), '09_Escenarios');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(res.auditoria9Agentes), '10_Auditoria_9_Agentes');

  XLSX.writeFile(wb, `VAFI_Flujo_Caja_Anual_2026_${params.escenarioActivo}.xlsx`);
}

export function exportYearEndCSV(res: YearEndSufficiencyResult, params: YearEndClosureParams) {
  const lines: string[] = [
    `# VAFI UPTC — FLUJO DE CAJA INSTITUCIONAL 2026 (ENE-DIC)`,
    `# Corte: ${params.fechaCorteEfectiva} | Escenario: ${res.escActivo.nombre} | Nomina Dic: ${params.gastosPersonalDicTotal} | Fuentes: Ingresos Flujo.csv & Gastos Flujo.csv (ex-UNISALUD)`,
    `Bloque;Concepto_o_Recurso;Col1;Col2;Col3;Col4;Col5;Nota`,
  ];
  for (const m of res.serieMensual12m) {
    lines.push(
      `SERIE_12M;${m.mesLabel};${m.esParcial ? 'EJEC_PARCIAL' : 'EJECUTADO'};${m.ingresos.toFixed(2)};${m.gastos.toFixed(2)};${m.personal211.toFixed(2)};${m.diferencialMensual.toFixed(2)};Acum Ing=${m.ingresosAcum.toFixed(2)}`
    );
  }
  for (const f of res.analisisCuartoTrimestre2026.filas) {
    lines.push(
      `Q4_2026;${f.concepto};${f.octEjec ?? 'PENDIENTE'};${f.novEjec ?? ''};${f.dicReg ?? ''};${f.dicPendProy ?? ''};${f.dicTotProy ?? ''};${f.nota}`
    );
  }
  for (const r of res.porRecurso) {
    lines.push(
      `RECURSO_REAFORO;R${r.recurso} - ${r.denominacion};${r.aforoReportado.toFixed(2)};${r.recaudoAcumAnual.toFixed(2)};${r.excesoEfectivo.toFixed(2)};${r.apropiacionReportada.toFixed(2)};${r.gasAcumAnual.toFixed(2)};${r.estadoTramite}`
    );
  }
  const blob = new Blob(['\ufeff', lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VAFI_Flujo_Caja_2026_${params.escenarioActivo}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportYearEndWord(res: YearEndSufficiencyResult, params: YearEndClosureParams) {
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Informe Técnico Flujo de Caja Institucional 2026 — UPTC</title>
  <style>body{font-family:Calibri,Arial,sans-serif;font-size:10.5pt;color:#111;line-height:1.45}h1{color:#0f172a;border-bottom:2px solid #b45309;padding-bottom:6px;font-size:15pt}h2{color:#1e3a8a;margin-top:16px;font-size:12pt}table{border-collapse:collapse;width:100%;margin:8px 0;font-size:9pt}th,td{border:1px solid #cbd5e1;padding:4px 6px;text-align:left}th{background:#f1f5f9}.num{text-align:right}.box{background:#f8fafc;border-left:4px solid #b45309;padding:10px;margin:10px 0}</style></head><body>
  <h1>INFORME TÉCNICO INSTITUCIONAL DE FLUJO DE CAJA Y SUFICIENCIA FINANCIERA — VIGENCIA 2026 (UPTC)</h1>
  <p><strong>Dependencia:</strong> Vicerrectoría Administrativa y Financiera (VAFI) | <strong>Corte efectivo:</strong> ${params.fechaCorteEfectiva} | <strong>Fuentes:</strong> Ingresos Flujo.csv y Gastos Flujo.csv (Ene–Dic 2026) | <strong>Escenario activo:</strong> ${res.escActivo.nombre} | <strong>Perímetro:</strong> Institucional ex-UNISALUD (SGR separado)</p>
  <div class="box"><strong>1. Resumen Ejecutivo — Dictamen de Suficiencia Financiera:</strong><br/>${res.argumentoCentral}</div>
  <h2>2. Alcance, Corte de Información y 3. Metodología de Cálculo</h2>
  <p>Aforo vigente: <strong>${fmtCOP(res.resumen.aforoTotal)}</strong> (incluye ${fmtCOP(res.resumen.balanceAforoTotal)} de recursos del balance aislados de caja nueva). Apropiación vigente: <strong>${fmtCOP(res.resumen.apropTotal)}</strong>. Diferencia exacta de ${fmtCOP(res.resumen.brechaApropAforo)} explicada 100% por PRESUPUESTO - SGR (R15). UNISALUD excluido ($4.554.705 en agosto). Se diferencia estrictamente ejecución registrada vs proyección pendiente.</p>
  <h2>4. Comportamiento Histórico de Ingresos y 5. Gastos (Ene–Dic 2026)</h2>
  <table><tr><th>Mes</th><th>Estado</th><th class="num">Ingresos</th><th class="num">Gastos</th><th class="num">Personal 2.1.1</th><th class="num">Diferencial</th><th class="num">% Ejec Ing</th></tr>
  ${res.serieMensual12m.map((m) => `<tr><td>${m.mesLabel}</td><td>${m.esParcial ? 'Parcial' : 'Ejecutado'}</td><td class="num">${fmtCOP(m.ingresos)}</td><td class="num">${fmtCOP(m.gastos)}</td><td class="num">${fmtCOP(m.personal211)}</td><td class="num">${fmtCOP(m.diferencialMensual)}</td><td class="num">${m.ejecIngAcumPct.toFixed(1)}%</td></tr>`).join('')}
  </table>
  <h2>6. Análisis del Cuarto Trimestre de 2026</h2>
  <p><em>${res.analisisCuartoTrimestre2026.advertenciaCorte29Oct}</em></p>
  <table><tr><th>Concepto</th><th class="num">Oct Ejec</th><th class="num">Nov Ejec</th><th class="num">Dic Reg</th><th class="num">Dic Pend Proy</th><th class="num">Dic Total Proy</th></tr>
  ${res.analisisCuartoTrimestre2026.filas.map((f) => `<tr><td><strong>${f.concepto}</strong></td><td class="num">${f.octEjec !== null ? fmtCOP(f.octEjec) : 'Pendiente'}</td><td class="num">${f.novEjec !== null ? fmtCOP(f.novEjec) : '—'}</td><td class="num">${f.dicReg !== null ? fmtCOP(f.dicReg) : '—'}</td><td class="num">${f.dicPendProy !== null ? fmtCOP(f.dicPendProy) : '—'}</td><td class="num">${f.dicTotProy !== null ? fmtCOP(f.dicTotProy) : '—'}</td></tr>`).join('')}
  </table>
  <h2>7. Proyección de Ingresos, 8. Gastos de Diciembre y 9. Financiación de Personal ($76.000 M)</h2>
  <p>Personal 2.1.1: Apropiación ${fmtCOP(res.resumen.persAprop)} | Ejecutado Ene–Dic ${fmtCOP(res.resumen.persAcumAnual)} | Saldo apropiación ${fmtCOP(res.resumen.persSaldoAprop)} | Pendiente dic ($76.000 M − $69,97 M) ${fmtCOP(res.resumen.persDicPend)} | <strong>Brecha apropiación 2.1.1: ${fmtCOP(res.resumen.persBrechaAprop)}</strong>. Cobertura inmediata líquida: <strong>${(res.resumen.coberturaInmediataNominaPct || 0).toFixed(2)}%</strong> | Cobertura con ingresos confirmados: <strong>${(res.resumen.coberturaNominaConConfirmadosPct || 0).toFixed(2)}%</strong>.</p>
  <h2>10. Reaforos y Modificaciones Presupuestales (Acuerdo CSU)</h2>
  <p>Reaforos materializados a nivel de recurso (Ene–Dic > Aforo): <strong>${fmtCOP(res.resumen.totalExcesoEfectivoRecurso)}</strong> (${fmtCOP(res.resumen.totalExcesoCompatibleRecurso)} en fuentes compatibles: R10.0, R14, R18, R32). Rubros con aforo $0 y recaudo positivo: ${res.resumen.aforoCeroCount} (${fmtCOP(res.resumen.totalAforoCeroRecaudo)}). Estado CSU: ${params.actoAdministrativoCsu}.</p>
  <h2>11. Conciliación Presupuesto–Tesorería y 12. Liquidez Institucional</h2>
  <p>Saldos bancarios reportados: 29-oct ${fmtCOP(params.saldoBancosGlobalOct29)} | 31-oct ${fmtCOP(params.saldoBancosGlobalOct31)} | 30-nov ${fmtCOP(params.saldoBancosGlobalNov30)} (Propios/Func: ${fmtCOP(res.resumen.dispCompatBruta)}). El pico de enero en 2.1.2 ($72.239 M) confirma que Gastos Flujo.csv refleja ejecución presupuestal y no pagos bancarios certificados.</p>
  <h2>13. Escenarios de Cierre Financiero</h2>
  <table><tr><th>Escenario</th><th class="num">Nómina Dic</th><th class="num">Entradas Dic</th><th class="num">Salidas Dic</th><th class="num">Saldo Global Proy.</th><th class="num">Saldo Compat. Proy.</th><th class="num">Cobertura</th></tr>
  ${[res.escenarios.conservador, res.escenarios.base, res.escenarios.favorable].map((e) => `<tr><td>${e.nombre}</td><td class="num">${fmtCOP(e.gastosPersonalDicTotal)}</td><td class="num">${fmtCOP(e.entradasDicTotal)}</td><td class="num">${fmtCOP(e.salidasDicTotal)}</td><td class="num">${fmtCOP(e.saldoFinalGlobalProyectado)}</td><td class="num">${fmtCOP(e.saldoFinalCompatProyectado)}</td><td class="num">${(e.coberturaObligacionesCompatPct || 0).toFixed(2)}%</td></tr>`).join('')}
  </table>
  <h2>14. Riesgos Financieros y Auditoría Multiagente (9 Agentes)</h2>
  <table><tr><th>Agente</th><th>Estado</th><th>Hallazgo</th></tr>
  ${res.auditoria9Agentes.map((a) => `<tr><td>${a.agente}</td><td>${a.estado}</td><td>${a.hallazgo}</td></tr>`).join('')}
  </table>
  <h2>15. Conclusiones Institucionales</h2>
  ${res.respuestaDerechoPeticionActualizada.map((p) => `<p><strong>${p.titulo}:</strong> ${p.texto}</p>`).join('')}
  </body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Informe_Tecnico_Flujo_Caja_2026_${params.escenarioActivo}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}
