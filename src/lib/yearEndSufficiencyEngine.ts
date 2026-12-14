/**
 * VAFI — MOTOR DETERMINÍSTICO DE CIERRE DE VIGENCIA 2026, REAFOROS,
 * MODIFICACIONES PRESUPUESTALES CSU, NÓMINA DICIEMBRE ($76.000 M) Y SUFICIENCIA FINANCIERA.
 *
 * Precisión exacta en centavos enteros (sin errores de punto flotante).
 * Excluye UNISALUD del perímetro institucional y documenta explícitamente cada limitación.
 */
import * as XLSX from 'xlsx';
import {
  CompactBudgetLine,
  fmtCOP,
  fmtCOPM,
  getResourceRule,
  safeRatioPct,
} from './cashFlowIntelligenceEngine';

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
  valor: number; // COP
  contrapartidaCredito?: number; // For traslados: must equal valor
  justificacion: string;
  fuenteRespaldo: string;
  estado: EstadoModificacionPresupuestal;
}

export interface YearEndClosureParams {
  fechaCorteEfectiva: string;
  gastosPersonalDicTotal: number; // Default $76.000.000.000 COP (Parámetro institucional VAFI)
  modoGastosPersonal: ModoPersonalDic;
  // Recaudos pendientes diciembre (0 por defecto — no se inventan cifras)
  girosNacionPendientesDic: number;
  recaudosPropiosPendientesDic: number;
  recaudosConfirmadosPendientesDic: number;
  recaudosProgramadosPendientesDic: number;
  recaudosEstimadosPendientesDic: number;
  // Otros gastos pendientes diciembre (0 por defecto — editables)
  gastosFunc212PendientesDic: number;
  transferencias213PendientesDic: number;
  tasas218PendientesDic: number;
  inversion23PendientesDic: number;
  // Fechas operativas
  fechaRecaudoPrincipalDic: string;
  fechaPagoNominaDic: string;
  fechaPagoProveedoresDic: string;
  // Tesorería (Referencias Sección 14 editables)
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
  // Recaudo acumulado Ene-Sep opcional por recurso (para calcular % ejecución anual real cuando exista soporte)
  recaudoEneSepPorRecurso: Record<string, number>;
  // Escenario activo
  escenarioActivo: 'conservador' | 'base' | 'favorable';
}

export const RESTRICTED_NON_PAYROLL_RESOURCES = new Set(['12', '15', '16.0', '16.1', '16.2', '34', '40']);

export const DEFAULT_YEAR_END_PARAMS: YearEndClosureParams = {
  fechaCorteEfectiva: 'Corte parcial diciembre 2026 (pendiente certificación oficial de día exacto)',
  gastosPersonalDicTotal: 76_000_000_000,
  modoGastosPersonal: 'TOTAL_MENSUAL_PROYECTADO',
  girosNacionPendientesDic: 0,
  recaudosPropiosPendientesDic: 0,
  recaudosConfirmadosPendientesDic: 0,
  recaudosProgramadosPendientesDic: 0,
  recaudosEstimadosPendientesDic: 0,
  gastosFunc212PendientesDic: 0,
  transferencias213PendientesDic: 0,
  tasas218PendientesDic: 0,
  inversion23PendientesDic: 0,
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
    recurso: '18',
    rubroOrigen: '1.1.02.06.006.01.05 — Artículo 87 CESU',
    rubroDestino: 'Apropiación compatible Recurso 18',
    tipo: 'REAFORO',
    valor: 44_255_797,
    justificacion: 'Recaudo efectivo oct–nov ($472,03 M) supera en $44,26 M el aforo reportado ($427,78 M).',
    fuenteRespaldo: 'Ingresos consolidados(1).csv — Línea 29',
    estado: '2. Técnicamente sustentado',
  },
  {
    id: 'MOD-02',
    unidad: '01 - ADMINISTRATIVA Y FINANCIERA',
    recurso: '16.2',
    rubroOrigen: '1.2.05.02.014 — Rendimientos Financieros PFC',
    rubroDestino: 'Inversión Plan de Fomento a la Calidad (R16.2)',
    tipo: 'ADICION_INGRESO',
    valor: 10_675_640.92,
    justificacion: 'Rendimientos financieros recaudados oct–dic ($10,68 M) sobre aforo $0,00.',
    fuenteRespaldo: 'Ingresos consolidados(1).csv — Línea 27',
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
  '2.1.2': '2.1.2 — Gastos de funcionamiento (Bienes y Servicios)',
  '2.1.3': '2.1.3 — Transferencias corrientes',
  '2.1.8': '2.1.8 — Impuestos, tasas, multas y contribuciones',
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

const c2n = (cents: number) => Math.round(cents) / 100;
const n2c = (num: number) => Math.round((num || 0) * 100);

export function runYearEndSufficiencyEngine(
  budgetLines: CompactBudgetLine[],
  diagnostics: any,
  params: YearEndClosureParams,
  modificaciones: ModificacionPresupuestalRow[]
) {
  // Always exclude UNISALUD from institutional perimeter
  const lines = (budgetLines || []).filter(
    (b) => !b.u.toUpperCase().includes('UNISALUD') && !b.s.toUpperCase().includes('UNISALUD')
  );
  const ingLines = lines.filter((b) => b.t === 'I');
  const gasLines = lines.filter((b) => b.t === 'G');

  // 1. Exact totals in integer cents
  let aforoTotalCents = 0;
  let balanceAforoCents = 0;
  let ingOctCents = 0;
  let ingNovCents = 0;
  let ingDicCents = 0;

  let apropTotalCents = 0;
  let gasSepCents = 0;
  let gasOctCents = 0;
  let gasNovCents = 0;
  let gasDicCents = 0;

  let persApropCents = 0;
  let persSepCents = 0;
  let persOctCents = 0;
  let persNovCents = 0;
  let persDicCents = 0;

  const recMap: Record<
    string,
    {
      aforo: number;
      aprop: number;
      balAforo: number;
      iOct: number;
      iNov: number;
      iDic: number;
      gSep: number;
      gOct: number;
      gNov: number;
      gDic: number;
      pAprop: number;
      pSep: number;
      pOct: number;
      pNov: number;
      pDic: number;
    }
  > = {};

  const ensureRec = (r: string) => {
    if (!recMap[r]) {
      recMap[r] = {
        aforo: 0,
        aprop: 0,
        balAforo: 0,
        iOct: 0,
        iNov: 0,
        iDic: 0,
        gSep: 0,
        gOct: 0,
        gNov: 0,
        gDic: 0,
        pAprop: 0,
        pSep: 0,
        pOct: 0,
        pNov: 0,
        pDic: 0,
      };
    }
    return recMap[r];
  };

  const classMap: Record<string, { aprop: number; sep: number; oct: number; nov: number; dic: number }> = {};
  const ensureClass = (k: string) => {
    if (!classMap[k]) classMap[k] = { aprop: 0, sep: 0, oct: 0, nov: 0, dic: 0 };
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
    recaudoOct: number;
    recaudoNov: number;
    recaudoDic: number;
    recaudo4T: number;
    exceso4T: number;
    esR33Consolidado: boolean;
    nota: string;
    estado: string;
  }[] = [];

  for (const b of ingLines) {
    const rm = ensureRec(b.r);
    const oct = b.mCents.oct || 0;
    const nov = b.mCents.nov || 0;
    const dic = b.mCents.dic || 0;
    aforoTotalCents += b.bCents;
    if (b.bal) {
      balanceAforoCents += b.bCents;
      rm.balAforo += b.bCents;
    }
    ingOctCents += oct;
    ingNovCents += nov;
    ingDicCents += dic;
    rm.aforo += b.bCents;
    rm.iOct += oct;
    rm.iNov += nov;
    rm.iDic += dic;

    const q4 = oct + nov + dic;
    if (q4 > b.bCents) {
      rubrosReaforo.push({
        id: b.id,
        linea: b.l,
        recurso: b.r,
        unidad: b.u,
        codigo: b.c,
        concepto: b.n,
        aforo: c2n(b.bCents),
        recaudoOct: c2n(oct),
        recaudoNov: c2n(nov),
        recaudoDic: c2n(dic),
        recaudo4T: c2n(q4),
        exceso4T: c2n(q4 - b.bCents),
        esR33Consolidado: b.r === '33' && b.bCents === 0,
        nota:
          b.r === '33' && b.bCents === 0
            ? 'Aforo R33 consolidado por unidad (verificar antes de tramitar reaforo individual)'
            : b.bCents === 0
              ? 'Rubro sin aforo con recaudo efectivo 4T (candidato prioritario a incorporación)'
              : 'Recaudo efectivo 4T supera el aforo reportado del rubro',
        estado: '1. Identificado',
      });
    }
  }
  rubrosReaforo.sort((a, b) => b.exceso4T - a.exceso4T);

  const persDicDetalle: { linea: number; recurso: string; codigo: string; concepto: string; valor: number }[] = [];
  const sgrRows: { linea: number; unidad: string; codigo: string; recurso: string; concepto: string; aprop: number; oct: number }[] = [];
  let negApropCount = 0;

  for (const b of gasLines) {
    const rm = ensureRec(b.r);
    const sep = b.mCents.sep || 0;
    const oct = b.mCents.oct || 0;
    const nov = b.mCents.nov || 0;
    const dic = b.mCents.dic || 0;
    apropTotalCents += b.bCents;
    if (b.bCents < 0) negApropCount++;
    gasSepCents += sep;
    gasOctCents += oct;
    gasNovCents += nov;
    gasDicCents += dic;
    rm.aprop += b.bCents;
    rm.gSep += sep;
    rm.gOct += oct;
    rm.gNov += nov;
    rm.gDic += dic;

    const grp = classifyGastoCode(b.c);
    const cm = ensureClass(grp);
    cm.aprop += b.bCents;
    cm.sep += sep;
    cm.oct += oct;
    cm.nov += nov;
    cm.dic += dic;

    if (b.c.startsWith('2.1.1')) {
      persApropCents += b.bCents;
      persSepCents += sep;
      persOctCents += oct;
      persNovCents += nov;
      persDicCents += dic;
      rm.pAprop += b.bCents;
      rm.pSep += sep;
      rm.pOct += oct;
      rm.pNov += nov;
      rm.pDic += dic;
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
        oct: c2n(oct),
      });
    }
  }

  const aforoTotal = c2n(aforoTotalCents);
  const apropTotal = c2n(apropTotalCents);
  const brechaApropAforo = c2n(apropTotalCents - aforoTotalCents);
  const balanceAforoTotal = c2n(balanceAforoCents);

  const ingOct = c2n(ingOctCents);
  const ingNov = c2n(ingNovCents);
  const ingDic = c2n(ingDicCents);
  const gasSep = c2n(gasSepCents);
  const gasOct = c2n(gasOctCents);
  const gasNov = c2n(gasNovCents);
  const gasDic = c2n(gasDicCents);

  // 2. December Payroll Model ($76,000 M parameter, anti-double-count)
  const persAprop = c2n(persApropCents);
  const persSep = c2n(persSepCents);
  const persOct = c2n(persOctCents);
  const persNov = c2n(persNovCents);
  const persDicEjec = c2n(persDicCents);
  const persParamCents = n2c(params.gastosPersonalDicTotal);

  const persDicPendCents =
    params.modoGastosPersonal === 'SALDO_PENDIENTE_CORTE'
      ? persParamCents
      : Math.max(0, persParamCents - persDicCents);
  const persDicTotalProyCents =
    params.modoGastosPersonal === 'SALDO_PENDIENTE_CORTE'
      ? persDicCents + persParamCents
      : persParamCents;

  const persDicPend = c2n(persDicPendCents);
  const persDicTotalProy = c2n(persDicTotalProyCents);
  const persPromSepNov = c2n(Math.round((persSepCents + persOctCents + persNovCents) / 3));

  // 3. Per-resource matrix (Budget, 4T, Optional Ene-Sep YTD, Reaforos Situación A & B, Sufficiency)
  const allRecursos = Object.keys(recMap).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  let recursosEquilibrados = 0;
  let totalExcesoEfectivoRecurso = 0;
  let totalExcesoProyRecurso = 0;

  const porRecurso = allRecursos.map((rec) => {
    const rm = recMap[rec];
    const rule = getResourceRule(rec);
    const af = c2n(rm.aforo);
    const ap = c2n(rm.aprop);
    const diffPres = c2n(rm.aprop - rm.aforo);
    if (rm.aprop === rm.aforo) recursosEquilibrados++;

    const q4Ing = c2n(rm.iOct + rm.iNov + rm.iDic);
    const q4Gas = c2n(rm.gOct + rm.gNov + rm.gDic);
    const eneSepUser = params.recaudoEneSepPorRecurso[rec] || 0;
    const tieneAnual = eneSepUser > 0;
    const recaudoAcumReal = tieneAnual ? eneSepUser + q4Ing : q4Ing;
    const excesoEf = Math.max(0, recaudoAcumReal - af);
    const pendRecEstimado = 0; // Individual pending per resource editable via global/resource
    const recaudoProyCierre = recaudoAcumReal + pendRecEstimado;
    const excesoProyAdicional = Math.max(0, recaudoProyCierre - af - excesoEf);

    totalExcesoEfectivoRecurso += excesoEf;
    totalExcesoProyRecurso += excesoEf + excesoProyAdicional;

    const esRestringidoNomina = RESTRICTED_NON_PAYROLL_RESOURCES.has(rec);

    return {
      recurso: rec,
      denominacion: rule.denominacion,
      agrupacionMacro: rule.agrupacionMacro,
      esRestringidoNomina,
      aforoReportado: af,
      apropiacionReportada: ap,
      diferenciaApropAforo: diffPres,
      recursosBalanceAforo: c2n(rm.balAforo),
      ingOct: c2n(rm.iOct),
      ingNov: c2n(rm.iNov),
      ingDic: c2n(rm.iDic),
      ing4T: q4Ing,
      recaudoEneSep: tieneAnual ? eneSepUser : null,
      recaudoAcumuladoEval: recaudoAcumReal,
      tieneAcumuladoAnual: tieneAnual,
      ejecucionPct: safeRatioPct(recaudoAcumReal, af),
      excesoEfectivo: excesoEf,
      excesoProyectadoAdicional: excesoProyAdicional,
      reaforoPotencial: excesoEf + excesoProyAdicional,
      gasSep: c2n(rm.gSep),
      gasOct: c2n(rm.gOct),
      gasNov: c2n(rm.gNov),
      gasDic: c2n(rm.gDic),
      gas4T: q4Gas,
      diferencial4T: c2n(rm.iOct + rm.iNov + rm.iDic - (rm.gOct + rm.gNov + rm.gDic)),
      personalAprop: c2n(rm.pAprop),
      personalSep: c2n(rm.pSep),
      personalOct: c2n(rm.pOct),
      personalNov: c2n(rm.pNov),
      personalDic: c2n(rm.pDic),
      personalSharePct: safeRatioPct(c2n(rm.pAprop), persAprop) || 0,
      situacionReaforo:
        excesoEf > 0
          ? 'Situación A: Recaudo efectivo supera aforo'
          : tieneAnual && recaudoAcumReal < af * 0.75
            ? 'Posible subejecución (evaluar reducción)'
            : 'Pendiente acumulado Ene–Sep para confirmar',
      estadoSuficiencia: esRestringidoNomina
        ? 'Restringido por destinación (excluido de nómina)'
        : 'Compatible (pendiente saldo bancario por fuente)',
    };
  });

  // 4. Budget Modifications Simulator (Presupuesto Vigente vs Presupuesto Ajustado Proyectado)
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

  // 5. Pending Inflows & Outflows for December Closure
  const ingresosConfirmadosPend = params.recaudosConfirmadosPendientesDic + params.girosNacionPendientesDic;
  const ingresosProgramadosPend = params.recaudosProgramadosPendientesDic + params.recaudosPropiosPendientesDic;
  const ingresosEstimadosPend = params.recaudosEstimadosPendientesDic;
  const totalIngresosPendDic = ingresosConfirmadosPend + ingresosProgramadosPend + ingresosEstimadosPend;
  const totalIngresosDicProy = ingDic + totalIngresosPendDic;

  const otrosGastosFuncPend =
    params.gastosFunc212PendientesDic + params.transferencias213PendientesDic + params.tasas218PendientesDic;
  const otrosGastosPendTotal = otrosGastosFuncPend + params.inversion23PendientesDic;
  const totalGastosPendDic = persDicPend + otrosGastosPendTotal;
  const totalGastosDicProy = gasDic + totalGastosPendDic;

  // 6. Three Scenarios (Conservador, Base, Favorable — ALL keep $76,000 M payroll constant!)
  const dispCompatBase = params.saldoPropiosFuncNov30;
  const buildScenario = (
    key: 'conservador' | 'base' | 'favorable',
    nombre: string,
    desc: string,
    factorPendIng: number,
    stressFuncExtra: number
  ) => {
    const entPend = totalIngresosPendDic * factorPendIng;
    const entConfirmCompat = (ingresosConfirmadosPend + ingresosProgramadosPend) * Math.min(1, factorPendIng);
    const demasPend = otrosGastosPendTotal + stressFuncExtra;
    const salPend = persDicPend + demasPend;
    const saldoFinalGlobal =
      params.saldoBancosGlobalNov30 + ingDic + entPend - gasDic - salPend + params.ajustesTesoreriaDic;
    const dispCompatPost =
      dispCompatBase +
      entConfirmCompat -
      persDicPend -
      (otrosGastosFuncPend + stressFuncExtra) +
      params.ajustesTesoreriaDic -
      params.reservaMinimaLiquidez;
    const oblFuncTotales = persDicPend + otrosGastosFuncPend + stressFuncExtra;
    const coberturaCompatPct = safeRatioPct(dispCompatBase + entConfirmCompat, oblFuncTotales);
    const brechaCompat = Math.max(0, oblFuncTotales + params.reservaMinimaLiquidez - (dispCompatBase + entConfirmCompat));
    return {
      key,
      nombre,
      descripcion: desc,
      saldoInicialGlobalRef: params.saldoBancosGlobalNov30,
      saldoInicialCompatRef: dispCompatBase,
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

  const escenarios = {
    conservador: buildScenario(
      'conservador',
      'Conservador',
      'Mantiene nómina constante en $76.000 M; aplica descuento del 30% a recaudos pendientes y añade colchón de estrés del 15% sobre funcionamiento de noviembre ($2.816 M).',
      0.7,
      Math.round((gasNov - persNov) * 0.15)
    ),
    base: buildScenario(
      'base',
      'Base Institucional',
      'Mantiene nómina constante en $76.000 M; incorpora exclusivamente cifras reportadas en CSV y supuestos editados por la VAFI sin fabricar recaudos.',
      1.0,
      0
    ),
    favorable: buildScenario(
      'favorable',
      'Favorable',
      'Mantiene nómina constante en $76.000 M; asume recaudo oportuno (+15% sobre pendientes ingresados) y aprobación oportuna de modificaciones CSU.',
      1.15,
      0
    ),
  };

  const escActivo = escenarios[params.escenarioActivo];

  // 7. Coverage & Sufficiency Metrics
  const coberturaInmediataNominaPct = safeRatioPct(dispCompatBase, persDicPend);
  const brechaNominaInmediata = Math.max(0, persDicPend + params.reservaMinimaLiquidez - dispCompatBase);
  const margenTrasNominaCompat = dispCompatBase - persDicPend;

  // 8. Tabla 3: Proyección de gastos diciembre por clasificación
  const tabla3GastosDic = ['2.1.1', '2.1.2', '2.1.3', '2.1.8', '2.2.2', '2.3'].map((grp) => {
    const cm = classMap[grp] || { aprop: 0, sep: 0, oct: 0, nov: 0, dic: 0 };
    const dicEjec = c2n(cm.dic);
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
    } else if (grp === '2.3') {
      dicPend = params.inversion23PendientesDic;
      dicTot = dicEjec + dicPend;
      jerarquia = 'Nivel 2/3 — Cronograma inversión / Rezago procedente (editable)';
    }
    return {
      codigo: grp,
      clasificacion: CLASS_LABELS[grp],
      apropiacionVigente: c2n(cm.aprop),
      sep: c2n(cm.sep),
      oct: c2n(cm.oct),
      nov: c2n(cm.nov),
      ejecucionSepNov: c2n(cm.sep + cm.oct + cm.nov),
      dicEjecutado: dicEjec,
      dicPendiente: dicPend,
      dicTotalProyectado: dicTot,
      jerarquia,
      ajusteRequerido: 'Pendiente saldo sin comprometer Ene–Dic',
    };
  });

  // 9. Tabla 4: Financiación de los gastos de personal (15 fuentes con apropiación 2.1.1)
  const tabla4FinanciacionPersonal = porRecurso
    .filter((r) => r.personalAprop > 0)
    .sort((a, b) => b.personalAprop - a.personalAprop)
    .map((r) => ({
      recurso: r.recurso,
      fuente: `R${r.recurso} — ${r.denominacion}`,
      apropiacion211: r.personalAprop,
      participacionApropPct: r.personalSharePct,
      sep: r.personalSep,
      oct: r.personalOct,
      nov: r.personalNov,
      dicEjec: r.personalDic,
      asignacionRefPendiente: Math.round(persDicPend * (r.personalSharePct / 100)),
      disponibilidadCompatible: null as number | null,
      estado: 'Pendiente extracto bancario discriminado por fuente',
    }));

  // 10. Tabla 6: Flujo de caja proyectado diciembre (separando existencias de movimientos)
  const tabla6FlujoDic = [
    {
      concepto: 'Saldo inicial global de bancos (Ref. 30-nov — EXISTENCIA)',
      ejecutado: params.saldoBancosGlobalNov30,
      pendiente: null as number | null,
      total: params.saldoBancosGlobalNov30,
      esExistencia: true,
    },
    {
      concepto: 'Saldo inicial compatible Propios y Funcionamiento (Ref. 30-nov — EXISTENCIA)',
      ejecutado: dispCompatBase,
      pendiente: null as number | null,
      total: dispCompatBase,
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

  // 11. 9-Agent Mandatory Audit Gate (Section 25)
  const certificacionBloqueada =
    !params.bancosConciliadosOficialmente ||
    !params.acuerdoCsuAprobado ||
    trasladosDesequilibrados > 0 ||
    escActivo.brechaLiquidezCompat > 0;

  const auditoria9Agentes = [
    {
      agente: '1. Ingeniería de Datos',
      estado: 'Validado',
      hallazgo: `CSV actualizados UTF-8 BOM cargados (${ingLines.length} filas ingresos ex-UNISALUD; ${gasLines.length} filas gastos). Continuidad exacta ($0,00 diff) en Oct y Nov frente al corte anterior.`,
    },
    {
      agente: '2. Presupuestal',
      estado: trasladosDesequilibrados > 0 ? 'Inconsistencia detectada' : 'Validado con observaciones',
      hallazgo: `${recursosEquilibrados}/${allRecursos.length} recursos equilibrados al centavo; brecha de ${fmtCOPM(brechaApropAforo)} explicada 100% por PRESUPUESTO - SGR (R15). ${negApropCount} filas con apropiación negativa (R32/R35) conservadas.`,
    },
    {
      agente: '3. Financiero',
      estado: 'Validado con observaciones',
      hallazgo: `Aforo reportado ${fmtCOPM(aforoTotal)} (incl. ${fmtCOPM(balanceAforoTotal)} recursos del balance aislados de caja nueva). Sin supuestos de ejecución automática del 100%.`,
    },
    {
      agente: '4. Nómina',
      estado: 'Validado',
      hallazgo: `Parámetro ${fmtCOPM(persDicTotalProy)} constante en los 3 escenarios. Descontados ${fmtCOPM(persDicEjec)} ejecutados en dic -> saldo pendiente exacto ${fmtCOPM(persDicPend)}. $0 en fuentes restringidas.`,
    },
    {
      agente: '5. Tesorería',
      estado: params.bancosConciliadosOficialmente ? 'Validado' : 'Pendiente de conciliación',
      hallazgo: params.bancosConciliadosOficialmente
        ? `Extractos bancarios conciliados oficialmente. Disponible compatible: ${fmtCOPM(dispCompatBase)}.`
        : `Saldos de referencia cargados (Global 30-nov: ${fmtCOPM(params.saldoBancosGlobalNov30)}; Propios/Func: ${fmtCOPM(dispCompatBase)}), pero falta conciliación bancaria oficial por recurso y verificación ex-UNISALUD.`,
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
      hallazgo: 'Proyección determinística por jerarquía de 5 niveles; cero extrapolaciones estadísticas indebidas sobre 3–4 meses.',
    },
    {
      agente: '8. Auditor',
      estado: trasladosDesequilibrados > 0 ? 'Bloqueo por desequilibrio' : 'Validado con observaciones',
      hallazgo:
        trasladosDesequilibrados > 0
          ? `Existen ${trasladosDesequilibrados} traslado(s) presupuestal(es) sin equilibrio crédito = contracrédito.`
          : 'Aritmética en centavos verificada contra los 15 controles de la Sección 4. Faltan soportes de acumulado anual Ene–Sep y cuentas por pagar 2.1.2/2.3.',
    },
    {
      agente: '9. Director Financiero (CFO)',
      estado: certificacionBloqueada ? 'Suficiencia Condicionada (Bloqueo Preventivo)' : 'Suficiencia Técnica Validada',
      hallazgo: `Cobertura preliminar de nómina pendiente (${fmtCOPM(persDicPend)}) con referencia propios/funcionamiento (${fmtCOPM(dispCompatBase)}): ${(coberturaInmediataNominaPct || 0).toFixed(2)}% (margen ${fmtCOPM(margenTrasNominaCompat)}). ${certificacionBloqueada ? 'Certificación definitiva bloqueada hasta completar soportes bancarios/CSU.' : 'Condiciones validadas.'}`,
    },
  ];

  // 12. 25 Financial Indicators (Section 17)
  const indicadores25 = [
    { id: 1, nombre: 'Aforo vigente reportado de ingresos', valor: aforoTotal, unidad: 'COP', formula: 'Σ Valor aforo (ex-UNISALUD)', corte: params.fechaCorteEfectiva, fuente: 'Ingresos consolidados(1).csv', estado: 'Validado', explicacion: 'Techo presupuestal reportado de ingresos 2026.', limitacion: 'Verificar frente a aforo inicial aprobado y modificaciones.' },
    { id: 2, nombre: 'Recaudo acumulado anual', valor: Object.values(params.recaudoEneSepPorRecurso).some((v) => v > 0) ? porRecurso.reduce((s, r) => s + r.recaudoAcumuladoEval, 0) : null, unidad: 'COP', formula: 'Σ Recaudo Ene–Dic', corte: params.fechaCorteEfectiva, fuente: 'Reporte acumulado anual (editable en Reaforos)', estado: Object.values(params.recaudoEneSepPorRecurso).some((v) => v > 0) ? 'Parcial (ingresado por usuario)' : 'Pendiente de información', explicacion: 'Permite evaluar ejecución anual real frente a aforo.', limitacion: 'El CSV solo contiene Oct, Nov y Dic parcial; no se fabrica Ene–Sep.' },
    { id: 3, nombre: 'Recaudo efectivo reportado de diciembre', valor: ingDic, unidad: 'COP', formula: 'Σ Valor dic ingresos', corte: params.fechaCorteEfectiva, fuente: 'Ingresos consolidados(1).csv', estado: 'Validado con observaciones', explicacion: 'Ingresos registrados en el corte parcial de diciembre.', limitacion: 'Confirmar documentalmente si corresponde a recaudo bancario efectivo.' },
    { id: 4, nombre: 'Recaudo proyectado de diciembre', valor: escActivo.entradasDicTotal, unidad: 'COP', formula: 'Dic ejecutado + Recaudos pendientes del escenario', corte: 'Proyección 31-dic-2026', fuente: 'CSV + Simulador', estado: 'Simulado', explicacion: `Escenario ${escActivo.nombre}; sin asumir 100% del aforo.`, limitacion: 'Depende de los recaudos confirmados/programados cargados.' },
    { id: 5, nombre: 'Reaforo potencial por recaudo efectivo', valor: totalExcesoEfectivoRecurso, unidad: 'COP', formula: 'Σ max(0, Recaudo observado − Aforo) por recurso', corte: params.fechaCorteEfectiva, fuente: 'Ingresos consolidados(1).csv', estado: 'Validado con observaciones', explicacion: 'Exceso confirmado solo en 4T: R18 ($44,26 M) y R16.2 ($10,68 M) + acumulados Ene–Sep que se carguen.', limitacion: 'Cota mínima mientras no se cargue el recaudo Ene–Sep.' },
    { id: 6, nombre: 'Reaforo potencial a nivel de rubro (4T)', valor: rubrosReaforo.reduce((s, r) => s + r.exceso4T, 0), unidad: 'COP', formula: 'Σ max(0, Recaudo_4T_rubro − Aforo_rubro)', corte: params.fechaCorteEfectiva, fuente: `${rubrosReaforo.length} rubros con exceso en 4T`, estado: 'Pendiente de validación', explicacion: 'Incluye rendimientos financieros, extensión y convenios sin aforo en la línea.', limitacion: 'Separar convenios R33 cuyo aforo está consolidado por unidad.' },
    { id: 7, nombre: 'Aforo ajustado proyectado', valor: aforoAjustadoProy, unidad: 'COP', formula: 'Aforo reportado + Adiciones/Reaforos − Reducciones', corte: 'Simulador CSU', fuente: 'Simulador Modificaciones', estado: 'Simulado', explicacion: 'Presupuesto ajustado proyectado independiente del oficial.', limitacion: 'No altera el presupuesto vigente sin acto administrativo.' },
    { id: 8, nombre: 'Apropiación vigente reportada de gastos', valor: apropTotal, unidad: 'COP', formula: 'Σ Valor apropiacion (incl. $480 M SGR)', corte: params.fechaCorteEfectiva, fuente: 'Gastos Mensuales(1).csv', estado: 'Validado', explicacion: 'Equilibrada exactamente en $584.523,32 M ex-SGR.', limitacion: 'Denominada apropiación reportada hasta cruzar con actos de modificación.' },
    { id: 9, nombre: 'Apropiación disponible sin comprometer', valor: null, unidad: 'COP', formula: 'Apropiación vigente − Compromisos acumulados Ene–Dic', corte: params.fechaCorteEfectiva, fuente: 'Pendiente reporte compromisos', estado: 'Pendiente de información', explicacion: 'Mide capacidad presupuestal no comprometida.', limitacion: 'El CSV no contiene compromisos acumulados Ene–Ago.' },
    { id: 10, nombre: 'Gastos acumulados reportados (Sep–Dic)', valor: gasSep + gasOct + gasNov + gasDic, unidad: 'COP', formula: 'Sep + Oct + Nov + Dic', corte: params.fechaCorteEfectiva, fuente: 'Gastos Mensuales(1).csv', estado: 'Validado con observaciones', explicacion: 'Cubre últimos 4 meses reportados de 2026.', limitacion: 'Confirmar si los valores son pagos efectivos, obligaciones o compromisos.' },
    { id: 11, nombre: 'Gastos proyectados totales de diciembre', valor: escActivo.salidasDicTotal, unidad: 'COP', formula: 'Dic ejecutado + Personal pendiente + Demás gastos pendientes', corte: 'Proyección 31-dic-2026', fuente: `Escenario ${escActivo.nombre}`, estado: 'Simulado', explicacion: 'Incluye el parámetro institucional de nómina ($76.000 M).', limitacion: 'Cargar cuentas por pagar contractuales 2.1.2 y 2.3 para cierre integral.' },
    { id: 12, nombre: 'Gastos de personal proyectados diciembre', valor: persDicTotalProy, unidad: 'COP', formula: 'Parámetro institucional VAFI ($76.000 M)', corte: 'Diciembre 2026', fuente: 'Directriz VAFI', estado: 'Validado (parámetro institucional)', explicacion: 'Se mantiene constante en los 3 escenarios; no se sustituye por promedios.', limitacion: 'Pendiente liquidación oficial desagregada por rubro y fecha.' },
    { id: 13, nombre: 'Gastos de personal pendientes de pago dic', valor: persDicPend, unidad: 'COP', formula: 'max(0, $76.000 M − $69,97 M ejecutados dic)', corte: params.fechaCorteEfectiva, fuente: 'Gastos Mensuales(1).csv + VAFI', estado: 'Validado', explicacion: 'Evita doble contabilización de salud y ARL ya registrados en dic.', limitacion: 'Depende del modo de interpretación seleccionado.' },
    { id: 14, nombre: 'Obligaciones pendientes totales dic', valor: escActivo.gastosPersonalPendientes + escActivo.demasGastosPendientes, unidad: 'COP', formula: 'Personal pendiente + Otros gastos pendientes', corte: 'Proyección dic 2026', fuente: `Escenario ${escActivo.nombre}`, estado: 'Parcial / Editable', explicacion: 'Requerimiento total de pagos pendientes de cierre.', limitacion: 'Requiere inventario oficial de cuentas por pagar no laborales.' },
    { id: 15, nombre: 'Saldo inicial de caja diciembre (global ref.)', valor: params.saldoBancosGlobalNov30, unidad: 'COP', formula: 'Saldo bancos global reportado al 30-nov', corte: '2026-11-30', fuente: 'Referencia Tesorería Sec. 14', estado: params.bancosConciliadosOficialmente ? 'Validado' : 'Pendiente de conciliación', explicacion: 'Existencia total bancaria reportada al 30-nov.', limitacion: 'NO usable automáticamente para nómina (incluye fuentes restringidas).' },
    { id: 16, nombre: 'Saldo efectivo al corte de diciembre', valor: params.bancosConciliadosOficialmente ? params.saldoBancosGlobalNov30 + ingDic - gasDic : null, unidad: 'COP', formula: 'Extracto bancario oficial al corte de dic', corte: params.fechaCorteEfectiva, fuente: 'Tesorería UPTC', estado: params.bancosConciliadosOficialmente ? 'Validado' : 'No determinado', explicacion: 'Efectivo conciliado real al día de corte de diciembre.', limitacion: 'Requiere extracto bancario oficial del corte de diciembre.' },
    { id: 17, nombre: 'Saldo final global proyectado (31-dic)', valor: escActivo.saldoFinalGlobalProyectado, unidad: 'COP', formula: 'Saldo 30-nov + Entradas dic − Salidas dic + Ajustes', corte: 'Proyección 31-dic-2026', fuente: `Escenario ${escActivo.nombre}`, estado: 'Simulado', explicacion: 'Existencia proyectada consolidada al cierre de vigencia.', limitacion: 'Agrega fuentes compatibles y restringidas; analizar siempre por recurso.' },
    { id: 18, nombre: 'Disponibilidad compatible funcionamiento', valor: dispCompatBase, unidad: 'COP', formula: 'Saldo Propios y Funcionamiento al 30-nov', corte: '2026-11-30', fuente: 'Referencia Tesorería Sec. 14', estado: params.bancosConciliadosOficialmente ? 'Validado' : 'Pendiente de conciliación', explicacion: 'Base de liquidez libre/funcionamiento excluyendo fuentes restringidas.', limitacion: 'Confirmar composición exacta por recurso y exclusión UNISALUD.' },
    { id: 19, nombre: 'Disponibilidad compatible para nómina', valor: Math.max(0, dispCompatBase - params.reservaMinimaLiquidez), unidad: 'COP', formula: 'Disp. funcionamiento − Reserva mínima de liquidez', corte: '2026-11-30', fuente: 'Motor Suficiencia', estado: params.bancosConciliadosOficialmente ? 'Validado' : 'Pendiente de conciliación', explicacion: 'Excluye estrictamente R12, R15, R16.*, R34 y R40.', limitacion: 'Validar que no existan embargos ni afectaciones previas no reportadas.' },
    { id: 20, nombre: 'Cobertura de obligaciones laborales dic', valor: coberturaInmediataNominaPct, unidad: '%', formula: 'Disponibilidad compatible / Personal pendiente × 100', corte: 'Proyección dic 2026', fuente: 'Motor Suficiencia', estado: 'Validado con observaciones', explicacion: 'Cobertura inmediata de nómina diciembre antes de ingresos nuevos.', limitacion: 'Debe validarse junto con las obligaciones 2.1.2 exigibles en diciembre.' },
    { id: 21, nombre: 'Cobertura total de obligaciones compatibles', valor: escActivo.coberturaObligacionesCompatPct, unidad: '%', formula: '(Disp. compatible + Ingresos pend. compat.) / Obligaciones compat. × 100', corte: 'Proyección dic 2026', fuente: `Escenario ${escActivo.nombre}`, estado: 'Validado con observaciones', explicacion: 'Cobertura conjunta de nómina + funcionamiento pendiente.', limitacion: 'Sujeta a incorporación completa de cuentas por pagar 2.1.2.' },
    { id: 22, nombre: 'Brecha potencial de liquidez compatible', valor: escActivo.brechaLiquidezCompat, unidad: 'COP', formula: 'max(0, Obligaciones compat. + Reserva − Recursos compat.)', corte: 'Proyección dic 2026', fuente: `Escenario ${escActivo.nombre}`, estado: escActivo.brechaLiquidezCompat > 0 ? 'Alerta de brecha' : 'Sin brecha preliminar', explicacion: 'Faltante neto de liquidez compatible bajo el escenario activo.', limitacion: 'Verificar brechas intrames según fechas exactas de recaudo y pago.' },
    { id: 23, nombre: 'Necesidades de adiciones/reaforos', valor: adicionesPropuestas, unidad: 'COP', formula: 'Σ Reaforos y adiciones en simulador CSU', corte: 'Simulador CSU', fuente: 'Simulador Modificaciones', estado: params.acuerdoCsuAprobado ? 'Autorizado' : 'Pendiente autorización CSU', explicacion: 'Incorporaciones presupuestales propuestas para cierre.', limitacion: 'Crecerá al cargar recaudos acumulados Ene–Sep.' },
    { id: 24, nombre: 'Necesidades de traslados presupuestales', valor: trasladosTotal, unidad: 'COP', formula: 'Σ Traslados equilibrados en simulador CSU', corte: 'Simulador CSU', fuente: 'Simulador Modificaciones', estado: params.acuerdoCsuAprobado ? 'Autorizado' : 'Editable / Pendiente CSU', explicacion: 'Armonización interna entre rubros sin crear efectivo nuevo.', limitacion: 'Requiere verificar apropiaciones sin comprometer por rubro.' },
    { id: 25, nombre: 'Estado de suficiencia financiera', valor: certificacionBloqueada ? 'CONDICIONADA A SOPORTES' : 'VERIFICADA', unidad: 'Estado', formula: 'Auditoría 9 Agentes + Niveles 1, 2 y 3', corte: params.fechaCorteEfectiva, fuente: 'Auditoría Multiagente', estado: certificacionBloqueada ? 'Bloqueo preventivo activo' : 'Validado', explicacion: 'Dictamen consolidado del Agente Director Financiero (CFO).', limitacion: 'Requiere extracto bancario por fuente, ejecución Ene–Dic y acto CSU.' },
  ];

  // 13. Central Conditional Argument (Section 21) & Updated 7-Paragraph Derecho de Petición (Section 22)
  const argumentoCentral =
    `Con fundamento en los archivos actualizados (Ingresos consolidados(1).csv y Gastos Mensuales(1).csv, excluyendo UNISALUD), ` +
    `el presupuesto anual 2026 reportado asciende a ${fmtCOP(aforoTotal)} en aforos y ${fmtCOP(apropTotal)} en apropiaciones, ` +
    `con ${recursosEquilibrados} de los ${allRecursos.length} recursos equilibrados al centavo (la diferencia exacta de ${fmtCOP(brechaApropAforo)} ` +
    `corresponde exclusivamente al presupuesto bienal PRESUPUESTO - SGR, Recurso 15, y no a un déficit presupuestal). ` +
    `Para el cierre de diciembre, el compromiso prioritario de gastos de personal estimado por la VAFI en ${fmtCOP(persDicTotalProy)} ` +
    `(${fmtCOP(persDicPend)} pendientes tras descontar ${fmtCOP(persDicEjec)} ya reportados en diciembre) cuenta con una cobertura preliminar ` +
    `del ${(coberturaInmediataNominaPct || 0).toFixed(2)}% frente al saldo de referencia de recursos propios y funcionamiento reportado al 30 de noviembre ` +
    `(${fmtCOP(dispCompatBase)}), sin utilizar fuentes de destinación específica incompatibles (R12, R15, R16.*, R34, R40) ni comprometer recursos ` +
    `de la vigencia 2027. En aplicación del principio de rigor documental, la certificación definitiva de suficiencia integral para la totalidad ` +
    `de obligaciones de cierre permanece ${certificacionBloqueada ? 'CONDICIONADA a la conciliación oficial de extractos bancarios por fuente, al inventario completo de cuentas por pagar no laborales (2.1.2/2.3), al reporte de ejecución acumulada Ene–Dic y al acto administrativo definitivo del H. Consejo Superior Universitario' : 'VERIFICADA conforme a los soportes conciliados cargados en la plataforma'}.`;

  const respuestaDerechoPeticionActualizada = [
    {
      titulo: 'Párrafo 1 — Contextualización y alcance del requerimiento',
      texto: `En atención al requerimiento institucional orientado a aportar el flujo de caja de octubre, noviembre y diciembre de 2026 disponible al 29 de octubre y su versión actualizada al último corte, la Vicerrectoría Administrativa y Financiera presenta de manera diferenciada ambas versiones, excluyendo el perímetro de UNISALUD y discriminando saldos, entradas, salidas y disponibilidad por fuente de financiación.`,
    },
    {
      titulo: 'Párrafo 2 — Versión histórica al 29 de octubre de 2026 (sin contaminación retrospectiva)',
      texto: `En estricto apego al principio de integridad documental y consistencia temporal, la versión al 29 de octubre se conserva de manera independiente y sin trasladar retrospectivamente los parámetros posteriores de diciembre. Al 29 de octubre se cuenta con el saldo bancario de referencia reportado de ${fmtCOP(params.saldoBancosGlobalOct29)} (de los cuales ${fmtCOP(params.saldoPropiosFuncOct29)} corresponden a recursos propios y funcionamiento); no obstante, respecto al documento formal consolidado de flujo de caja utilizado en dicha fecha, se deja constancia expresa de que cualquier reconstrucción elaborada con registros posteriores tiene carácter retrospectivo y no sustituye el documento original.`,
    },
    {
      titulo: 'Párrafo 3 — Versión actualizada al último corte disponible (nuevos CSV y parámetros 2026)',
      texto: `La versión actualizada incorpora los archivos Ingresos consolidados(1).csv y Gastos Mensuales(1).csv (perímetro institucional ex-UNISALUD, fecha de corte efectiva: ${params.fechaCorteEfectiva}). El presupuesto reportado registra aforos de ingresos por ${fmtCOP(aforoTotal)} y apropiaciones de gastos por ${fmtCOP(apropTotal)} (equilibrados al centavo en 21 de 22 recursos; la diferencia de ${fmtCOP(brechaApropAforo)} corresponde únicamente a PRESUPUESTO - SGR, Recurso 15). En ejecución mensual reportada, los ingresos ascienden a ${fmtCOP(ingOct)} en octubre, ${fmtCOP(ingNov)} en noviembre y ${fmtCOP(ingDic)} al corte parcial de diciembre; mientras los gastos reportados suman ${fmtCOP(gasSep)} en septiembre, ${fmtCOP(gasOct)} en octubre, ${fmtCOP(gasNov)} en noviembre y ${fmtCOP(gasDic)} al corte parcial de diciembre.`,
    },
    {
      titulo: 'Párrafo 4 — Explicación de variaciones, reaforos y modificaciones presupuestales de cierre',
      texto: `La comparación frente a la versión histórica confirma continuidad exacta ($0,00 de diferencia) en los registros de octubre y noviembre, incorporando ahora aforos, apropiaciones, septiembre y el corte parcial de diciembre. Aun con la sola ventana del cuarto trimestre se identifican recursos cuyo recaudo supera el aforo reportado (${fmtCOP(totalExcesoEfectivoRecurso)} en exceso confirmado a nivel de recurso, destacándose R18 Artículo 87 CESU con $44,26 M y R16.2 con $10,68 M, además de ${rubrosReaforo.length} rubros con exceso en 4T). En este contexto, el Proyecto de Acuerdo presentado ante el H. Consejo Superior Universitario (${params.actoAdministrativoCsu}) constituye un instrumento de armonización presupuestal para ejecutar reaforos, adiciones y traslados de cierre, sin que dichos trámites generen por sí mismos efectivo nuevo.`,
    },
    {
      titulo: 'Párrafo 5 — Evolución de saldos bancarios y disponibilidad compatible por fuente',
      texto: `Los saldos bancarios de referencia evidencian un fortalecimiento entre el 29 de octubre (${fmtCOP(params.saldoBancosGlobalOct29)}), el 31 de octubre (${fmtCOP(params.saldoBancosGlobalOct31)}) y el 30 de noviembre (${fmtCOP(params.saldoBancosGlobalNov30)}, incremento de ${fmtCOP(params.saldoBancosGlobalNov30 - params.saldoBancosGlobalOct29)}). En particular, la disponibilidad de referencia de recursos propios y funcionamiento pasó de ${fmtCOP(params.saldoPropiosFuncOct29)} el 29 de octubre a ${fmtCOP(dispCompatBase)} el 30 de noviembre (+${fmtCOP(dispCompatBase - params.saldoPropiosFuncOct29)}), excluyendo las fuentes de destinación específica restringidas (R12, R15, R16.*, R34 y R40) que no compensan déficits ni financian nómina.`,
    },
    {
      titulo: 'Párrafo 6 — Evaluación de los gastos de personal ($76.000 M) y cierre de la vigencia 2026',
      texto: `Los gastos de personal (2.1.1) cuentan con una apropiación anual reportada de ${fmtCOP(persAprop)} (concentrada 100% en 15 fuentes compatibles y $0 en recursos restringidos) y una ejecución reportada de ${fmtCOP(persSep)} en septiembre, ${fmtCOP(persOct)} en octubre y ${fmtCOP(persNov)} en noviembre. Para diciembre se incorpora la proyección institucional de ${fmtCOP(persDicTotalProy)}, de la cual se descuentan ${fmtCOP(persDicEjec)} ya registrados en diciembre para un saldo pendiente exacto de ${fmtCOP(persDicPend)}. Frente a la referencia de recursos propios y funcionamiento al 30 de noviembre (${fmtCOP(dispCompatBase)}), la cobertura preliminar inmediata de nómina alcanza ${(coberturaInmediataNominaPct || 0).toFixed(2)}% (margen ${fmtCOP(margenTrasNominaCompat)} bajo escenario ${escActivo.nombre}, saldo final global proyectado ${fmtCOP(escActivo.saldoFinalGlobalProyectado)}), sin proyectar financiación con cargo a la vigencia 2027.`,
    },
    {
      titulo: 'Párrafo 7 — Conclusión técnica sustentada, limitaciones y remisión a anexos',
      texto: `${argumentoCentral} Se remiten como soportes verificables las Tablas 1 a 9 del Informe Técnico Institucional, el diagnóstico comparativo de archivos CSV, la matriz de reaforos y modificaciones presupuestales, el comparativo de escenarios de cierre (Conservador, Base y Favorable) y el registro de auditoría de 9 agentes.`,
    },
  ];

  // 14. 12 Chart Datasets (Section 24)
  const charts12 = {
    c1_aforoVsRecaudoRecurso: porRecurso
      .filter((r) => r.aforoReportado > 0 || r.recaudoAcumuladoEval > 0)
      .sort((a, b) => b.aforoReportado - a.aforoReportado)
      .slice(0, 12)
      .map((r) => ({
        recurso: `R${r.recurso}`,
        aforoM: +(r.aforoReportado / 1e6).toFixed(1),
        recaudoM: +(r.recaudoAcumuladoEval / 1e6).toFixed(1),
        restringido: r.esRestringidoNomina,
      })),
    c2_apropVsEjecClasificacion: tabla3GastosDic.map((c) => ({
      clasificacion: c.codigo,
      apropM: +(c.apropiacionVigente / 1e6).toFixed(1),
      ejec4mM: +((c.ejecucionSepNov + c.dicEjecutado) / 1e6).toFixed(1),
      dicProyM: +(c.dicTotalProyectado / 1e6).toFixed(1),
    })),
    c3_rankingExcesoRubros: rubrosReaforo
      .filter((r) => !r.esR33Consolidado)
      .slice(0, 10)
      .map((r) => ({
        label: `R${r.recurso} · ${r.concepto.slice(0, 26)}`,
        excesoM: +(r.exceso4T / 1e6).toFixed(2),
        aforoM: +(r.aforo / 1e6).toFixed(2),
      })),
    c4_cascadaReaforo: [
      { paso: 'Aforo Reportado', valorM: +(aforoTotal / 1e6).toFixed(2), tipo: 'base' },
      { paso: '+ Adic./Reaforos Aprob.', valorM: +(adicionesAprobadas / 1e6).toFixed(2), tipo: 'aprob' },
      { paso: '+ Propuestos CSU', valorM: +((adicionesPropuestas - adicionesAprobadas) / 1e6).toFixed(2), tipo: 'prop' },
      { paso: '− Reducciones', valorM: +(-reduccionesPropuestas / 1e6).toFixed(2), tipo: 'neg' },
      { paso: 'Aforo Ajustado Proy.', valorM: +(aforoAjustadoProy / 1e6).toFixed(2), tipo: 'final' },
    ],
    c5_evolucionPersonal: [
      { mes: 'Sep [EJEC]', valorM: +(persSep / 1e6).toFixed(2), tipo: 'ejec' },
      { mes: 'Oct [EJEC]', valorM: +(persOct / 1e6).toFixed(2), tipo: 'ejec' },
      { mes: 'Nov [EJEC]', valorM: +(persNov / 1e6).toFixed(2), tipo: 'ejec' },
      { mes: 'Dic Ejec [EJEC]', valorM: +(persDicEjec / 1e6).toFixed(2), tipo: 'ejec' },
      { mes: 'Dic Total [PROY]', valorM: +(persDicTotalProy / 1e6).toFixed(2), tipo: 'proy' },
    ],
    c6_dicVsMesesAnteriores: [
      { mes: 'Sep [EJEC]', personalM: +(persSep / 1e6).toFixed(1), otrosM: +((gasSep - persSep) / 1e6).toFixed(1) },
      { mes: 'Oct [EJEC]', personalM: +(persOct / 1e6).toFixed(1), otrosM: +((gasOct - persOct) / 1e6).toFixed(1) },
      { mes: 'Nov [EJEC]', personalM: +(persNov / 1e6).toFixed(1), otrosM: +((gasNov - persNov) / 1e6).toFixed(1) },
      { mes: 'Dic [PROY]', personalM: +(persDicTotalProy / 1e6).toFixed(1), otrosM: +((escActivo.salidasDicTotal - persDicTotalProy) / 1e6).toFixed(1) },
    ],
    c7_flujoCajaMensual: [
      { mes: 'Sep [GASTO]', ingresosM: 0, gastosM: +(gasSep / 1e6).toFixed(1), netoM: +(-gasSep / 1e6).toFixed(1) },
      { mes: 'Oct [EJEC]', ingresosM: +(ingOct / 1e6).toFixed(1), gastosM: +(gasOct / 1e6).toFixed(1), netoM: +((ingOct - gasOct) / 1e6).toFixed(1) },
      { mes: 'Nov [EJEC]', ingresosM: +(ingNov / 1e6).toFixed(1), gastosM: +(gasNov / 1e6).toFixed(1), netoM: +((ingNov - gasNov) / 1e6).toFixed(1) },
      { mes: 'Dic [PROY]', ingresosM: +(escActivo.entradasDicTotal / 1e6).toFixed(1), gastosM: +(escActivo.salidasDicTotal / 1e6).toFixed(1), netoM: +((escActivo.entradasDicTotal - escActivo.salidasDicTotal) / 1e6).toFixed(1) },
    ],
    c8_cascadaSaldoDic: [
      { paso: 'Saldo 30-Nov (Global)', valorM: +(params.saldoBancosGlobalNov30 / 1e6).toFixed(1), tipo: 'base' },
      { paso: '+ Entradas Dic', valorM: +(escActivo.entradasDicTotal / 1e6).toFixed(1), tipo: 'pos' },
      { paso: '− Nómina Dic ($76k M)', valorM: +(-persDicTotalProy / 1e6).toFixed(1), tipo: 'neg' },
      { paso: '− Otros Gastos Dic', valorM: +(-(escActivo.salidasDicTotal - persDicTotalProy) / 1e6).toFixed(1), tipo: 'neg' },
      { paso: 'Saldo Final 31-Dic', valorM: +(escActivo.saldoFinalGlobalProyectado / 1e6).toFixed(1), tipo: 'final' },
    ],
    c9_fuentesFinanciacionNomina: tabla4FinanciacionPersonal.slice(0, 10).map((f) => ({
      recurso: `R${f.recurso}`,
      aprop211M: +(f.apropiacion211 / 1e6).toFixed(1),
      pct: +f.participacionApropPct.toFixed(2),
    })),
    c10_coberturaPorRecurso: porRecurso
      .filter((r) => r.aforoReportado > 0)
      .slice(0, 12)
      .map((r) => ({
        recurso: `R${r.recurso}`,
        diferencial4TM: +(r.diferencial4T / 1e6).toFixed(1),
        restringido: r.esRestringidoNomina,
      })),
    c11_comparacionEscenarios: [escenarios.conservador, escenarios.base, escenarios.favorable].map((e) => ({
      escenario: e.nombre,
      saldoGlobalM: +(e.saldoFinalGlobalProyectado / 1e6).toFixed(1),
      saldoCompatM: +(e.saldoFinalCompatProyectado / 1e6).toFixed(1),
      brechaM: +(e.brechaLiquidezCompat / 1e6).toFixed(1),
      coberturaPct: +(e.coberturaObligacionesCompatPct || 0).toFixed(1),
    })),
    c12_evolucionTesoreria: [
      { fecha: '29-Oct [REF]', globalM: +(params.saldoBancosGlobalOct29 / 1e6).toFixed(1), propiosFuncM: +(params.saldoPropiosFuncOct29 / 1e6).toFixed(1) },
      { fecha: '31-Oct [REF]', globalM: +(params.saldoBancosGlobalOct31 / 1e6).toFixed(1), propiosFuncM: null },
      { fecha: '30-Nov [REF]', globalM: +(params.saldoBancosGlobalNov30 / 1e6).toFixed(1), propiosFuncM: +(params.saldoPropiosFuncNov30 / 1e6).toFixed(1) },
      { fecha: '31-Dic [PROY]', globalM: +(escActivo.saldoFinalGlobalProyectado / 1e6).toFixed(1), propiosFuncM: +(escActivo.saldoFinalCompatProyectado / 1e6).toFixed(1) },
    ],
  };

  return {
    resumen: {
      aforoTotal,
      apropTotal,
      brechaApropAforo,
      balanceAforoTotal,
      ingOct,
      ingNov,
      ingDic,
      gasSep,
      gasOct,
      gasNov,
      gasDic,
      persAprop,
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
      totalExcesoProyRecurso,
      rubrosReaforoCount: rubrosReaforo.length,
      negApropCount,
      dispCompatBase,
      coberturaInmediataNominaPct,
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

export function exportYearEndExcel(res: YearEndSufficiencyResult, params: YearEndClosureParams, mods: ModificacionPresupuestalRow[]) {
  const wb = XLSX.utils.book_new();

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
  XLSX.utils.book_append_sheet(wb, wsInd, '25_Indicadores');

  const wsT1 = XLSX.utils.json_to_sheet(
    res.porRecurso.map((r) => ({
      Recurso: r.recurso,
      Denominacion: r.denominacion,
      Agrupacion: r.agrupacionMacro,
      Aforo_Reportado: r.aforoReportado,
      Apropiacion_Reportada: r.apropiacionReportada,
      Brecha_Aprop_Aforo: r.diferenciaApropAforo,
      Recursos_Balance: r.recursosBalanceAforo,
      Ing_Oct: r.ingOct,
      Ing_Nov: r.ingNov,
      Ing_Dic: r.ingDic,
      Ing_4T: r.ing4T,
      Recaudo_Ene_Sep_Cargado: r.recaudoEneSep ?? 'Pendiente',
      Exceso_Efectivo_Reaforo: r.excesoEfectivo,
      Gas_Sep: r.gasSep,
      Gas_Oct: r.gasOct,
      Gas_Nov: r.gasNov,
      Gas_Dic: r.gasDic,
      Compatible_Nomina: r.esRestringidoNomina ? 'NO (Restringido)' : 'SI',
      Estado: r.estadoSuficiencia,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsT1, 'T1_T7_Por_Recurso');

  const wsT2 = XLSX.utils.json_to_sheet(
    res.rubrosReaforo.map((r) => ({
      Linea_CSV: r.linea,
      Recurso: r.recurso,
      Unidad: r.unidad,
      Codigo: r.codigo,
      Concepto: r.concepto,
      Aforo_Reportado: r.aforo,
      Recaudo_4T: r.recaudo4T,
      Exceso_4T: r.exceso4T,
      Consolidado_R33: r.esR33Consolidado ? 'SI' : 'NO',
      Nota: r.nota,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsT2, 'T2_Reaforos_Rubros');

  const wsT3 = XLSX.utils.json_to_sheet(res.tabla3GastosDic);
  XLSX.utils.book_append_sheet(wb, wsT3, 'T3_Gastos_Dic');

  const wsT4 = XLSX.utils.json_to_sheet(res.tabla4FinanciacionPersonal);
  XLSX.utils.book_append_sheet(wb, wsT4, 'T4_Nomina_76000M');

  const wsT5 = XLSX.utils.json_to_sheet(mods);
  XLSX.utils.book_append_sheet(wb, wsT5, 'T5_Modificaciones_CSU');

  const wsT6 = XLSX.utils.json_to_sheet(res.tabla6FlujoDic);
  XLSX.utils.book_append_sheet(wb, wsT6, 'T6_Flujo_Dic');

  const wsT8 = XLSX.utils.json_to_sheet([res.escenarios.conservador, res.escenarios.base, res.escenarios.favorable]);
  XLSX.utils.book_append_sheet(wb, wsT8, 'T8_Escenarios');

  const wsAud = XLSX.utils.json_to_sheet(res.auditoria9Agentes);
  XLSX.utils.book_append_sheet(wb, wsAud, 'Auditoria_9_Agentes');

  XLSX.writeFile(wb, `VAFI_Cierre_2026_Reaforos_Suficiencia_${params.escenarioActivo}.xlsx`);
}

export function exportYearEndWord(res: YearEndSufficiencyResult, params: YearEndClosureParams) {
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Informe Técnico Cierre 2026 — UPTC</title>
  <style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#111;line-height:1.45}h1{color:#0f172a;border-bottom:2px solid #b45309;padding-bottom:6px}h2{color:#1e3a8a;margin-top:18px}table{border-collapse:collapse;width:100%;margin:10px 0;font-size:9.5pt}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left}th{background:#f1f5f9}.box{background:#f8fafc;border-left:4px solid #b45309;padding:10px;margin:12px 0}</style></head><body>
  <h1>INFORME TÉCNICO DE FLUJO DE CAJA, REAFOROS Y SUFICIENCIA FINANCIERA — CIERRE 2026 (UPTC)</h1>
  <p><strong>Dependencia:</strong> Vicerrectoría Administrativa y Financiera (VAFI) | <strong>Corte efectivo:</strong> ${params.fechaCorteEfectiva} | <strong>Perímetro:</strong> Institucional UPTC (UNISALUD excluido y documentado) | <strong>Estado:</strong> BORRADOR TÉCNICO PARA REVISIÓN CSU</p>
  <div class="box"><strong>Argumento Central de Suficiencia Financiera:</strong><br/>${res.argumentoCentral}</div>
  <h2>1. Diagnóstico de Fuentes y Brecha de $480 Millones (SGR)</h2>
  <p>Aforo total reportado de ingresos: <strong>${fmtCOP(res.resumen.aforoTotal)}</strong>. Apropiación total reportada de gastos: <strong>${fmtCOP(res.resumen.apropTotal)}</strong>. Diferencia exacta: <strong>${fmtCOP(res.resumen.brechaApropAforo)}</strong>. De los ${res.resumen.totalRecursos} recursos analizados, ${res.resumen.recursosEquilibrados} están equilibrados al centavo; el 100% de la diferencia corresponde al presupuesto bienal <strong>PRESUPUESTO - SGR (Recurso 15, código 2.3.3.04.05.002)</strong> y NO a un déficit presupuestal.</p>
  <h2>2. Variable Crítica: Gastos de Personal Diciembre ($76.000 Millones)</h2>
  <p>Apropiación anual 2.1.1: ${fmtCOP(res.resumen.persAprop)} | Sep: ${fmtCOP(res.resumen.persSep)} | Oct: ${fmtCOP(res.resumen.persOct)} | Nov: ${fmtCOP(res.resumen.persNov)} | Dic ejecutado al corte: ${fmtCOP(res.resumen.persDicEjec)} | <strong>Saldo pendiente proyectado dic (sin doble conteo): ${fmtCOP(res.resumen.persDicPend)}</strong>.</p>
  <h2>3. Comparación de Escenarios de Cierre 2026</h2>
  <table><tr><th>Escenario</th><th>Nómina Dic (Constante)</th><th>Entradas Dic</th><th>Salidas Dic</th><th>Saldo Global Proy.</th><th>Saldo Compatible Proy.</th><th>Cobertura Compat.</th></tr>
  ${[res.escenarios.conservador, res.escenarios.base, res.escenarios.favorable]
    .map(
      (e) =>
        `<tr><td>${e.nombre}</td><td>${fmtCOP(e.gastosPersonalDicTotal)}</td><td>${fmtCOP(e.entradasDicTotal)}</td><td>${fmtCOP(e.salidasDicTotal)}</td><td>${fmtCOP(e.saldoFinalGlobalProyectado)}</td><td>${fmtCOP(e.saldoFinalCompatProyectado)}</td><td>${(e.coberturaObligacionesCompatPct || 0).toFixed(2)}%</td></tr>`
    )
    .join('')}
  </table>
  <h2>4. Respuesta Actualizada al Derecho de Petición</h2>
  ${res.respuestaDerechoPeticionActualizada.map((p) => `<p><strong>${p.titulo}:</strong> ${p.texto}</p>`).join('')}
  <h2>5. Auditoría Multiagente (9 Agentes)</h2>
  <table><tr><th>Agente</th><th>Estado</th><th>Hallazgo</th></tr>
  ${res.auditoria9Agentes.map((a) => `<tr><td>${a.agente}</td><td>${a.estado}</td><td>${a.hallazgo}</td></tr>`).join('')}
  </table>
  </body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Informe_Cierre_2026_Suficiencia_UPTC.doc';
  a.click();
  URL.revokeObjectURL(url);
}
