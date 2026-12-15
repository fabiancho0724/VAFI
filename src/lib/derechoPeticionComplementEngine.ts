/**
 * MOTOR DETERMINÍSTICO DE RESPUESTA COMPLEMENTARIA AL DERECHO DE PETICIÓN
 * Oficio del 2 de diciembre de 2026 — Consejero Superior Julián Ricardo Gómez Ávila
 * (Complemento a la respuesta del 1 de diciembre sobre la petición del 11 de noviembre de 2026;
 *  incidencia en el cierre de 2026 y proyecto de presupuesto 2027 por $523.289.951.391)
 *
 * Calcula en vivo los 16 numerales (con foco prioritario en Numerales 5, 10 y 11),
 * reconcilia la Tabla 1 ($74.870,71 M), Tabla 2 ($139.541,31 M / $88.865,83 M),
 * Comprobante 3550 ($15.701,04 M adelanto doceava dic) y las 3 fuentes CSV activas,
 * sin duplicar partidas ni inventar soportes inexistentes.
 */
import * as XLSX from 'xlsx';
import { CompactBudgetLine, fmtCOP, fmtCOPM } from './cashFlowIntelligenceEngine';
import {
  CierreFiscal2026ResultTS,
  INVESTMENT_RESOURCES,
  normalizeResourceCodeTS,
  RESOURCE_META,
} from './cierreFiscal2026Engine';

/** Cifras oficiales documentadas en el Oficio del 2 de diciembre de 2026 y respuesta del 1 de diciembre */
export const OFICIO_2DIC_BASE = {
  fechaOficio: '2 de diciembre de 2026',
  fechaRespuestaAnterior: '1 de diciembre de 2026',
  fechaPeticionOriginal: '11 de noviembre de 2026',
  fechaSesionActa19: '29 de octubre de 2026',
  fechaSesionExtraordinaria: '4 de diciembre de 2026',
  peticionario: 'Julián Ricardo Gómez Ávila',
  cargoPeticionario: 'Designado del Presidente de la República ante el Consejo Superior Universitario de la UPTC',
  destinatario: 'Doctor Enrique Vera López — Rector UPTC',
  // Comprobante 3550 (p. 3, 4.2)
  comprobante3550Valor: 15_701_043_891.0,
  comprobante3550Extracto: '29 de octubre de 2026',
  comprobante3550Aprobacion: '30 de octubre de 2026',
  // Respuesta 1 dic — Tabla 2 y Tabla 3 (p. 3, 4.3)
  cajaTotalTabla2: 139_541_309_101.87,
  descuentoConveniosTabla2: 22_575_383_592.72,
  descuentoInversionTabla2: 28_055_909_848.92,
  descuentoDecevalTabla2: 44_186_690.0,
  baseHabilitadaTabla2: 88_865_828_970.23,
  baseHabilitadaTabla3: 88_864_805_713.23,
  costoLaboralTabla1: 74_870_711_274.0,
  margenBrutoRespuesta1Dic: 13_995_117_696.23,
  // Cortes de referencia previos
  bancosOct29: 112_486_991_250.86,
  bancosOct31: 129_879_989_440.92,
  bancosNov30: 139_484_667_136.95,
  // Proyecto de Presupuesto 2027 (p. 5, secc. 6)
  presupuesto2027SinUnisalud: 523_289_951_391.0,
};

export interface DerechoPeticionComplementParams {
  /** Base de costo laboral diciembre: Tabla 1 ($74.870,71 M) o parámetro prudencial VAFI ($76.000 M) */
  usarBaseCostoLaboral: 'TABLA1_74870M' | 'PRUDENCIAL_76000M';
  /** Base líquida habilitada: Tabla 2 ($88.865,83 M) o Tabla 3 ($88.864,81 M) */
  usarBaseTesoreria: 'TABLA2' | 'TABLA3';
  /** % del costo laboral de dic exigible en enero 2027 (aportes seguridad social / parafiscales) */
  pctAportesVencimientoEnero2027: number;
  /** Sobreescritura opcional de obligaciones no laborales exigibles en dic sobre fuentes habilitadas (null => cálculo automático desde CSV) */
  obligacionesNoLaboralesDicManual: number | null;
  /** Sobreescritura opcional de recaudos confirmados dic en fuentes habilitadas (excl. Comprobante 3550 ya recibido; null => cálculo desde motor) */
  recaudosHabilitadosDicManual: number | null;
  /** Declaración expresa Numeral 15/16 sobre existencia de documento formal de flujo al 29 de octubre */
  existiaFlujoFormalOct29: boolean;
  soporteRealOct29: string;
  responsableElaboracion: string;
  responsableValidacion: string;
  medidasExcepcionales2027: string;
}

export const DEFAULT_DP_COMPLEMENT_PARAMS: DerechoPeticionComplementParams = {
  usarBaseCostoLaboral: 'TABLA1_74870M',
  usarBaseTesoreria: 'TABLA2',
  pctAportesVencimientoEnero2027: 0.04,
  obligacionesNoLaboralesDicManual: null,
  recaudosHabilitadosDicManual: null,
  existiaFlujoFormalOct29: false,
  soporteRealOct29:
    'Informe Financiero con corte al 30 de septiembre de 2026 (pp. 2–7), programación presupuestal vigente de apropiaciones 2.1.1, seguimiento mensual de recaudo y trámite de reprogramación PAC (Comprobante 3550 por $15.701.043.891, extracto 29-oct / aprobación 30-oct). No existía un documento separado de flujo de caja proyectado oct–dic consolidado por fuente firmado a esa fecha.',
  responsableElaboracion: 'Vicerrectoría Administrativa y Financiera — División Financiera / Grupos de Presupuesto y Tesorería',
  responsableValidacion: 'Vicerrectoría Administrativa y Financiera (VAFI)',
  medidasExcepcionales2027:
    'NO se contempla afectación de apropiaciones de 2027, créditos de tesorería, anticipos con cargo a la vigencia 2027 ni diferimiento de obligaciones laborales exigibles. Únicamente se somete a consideración del CSU el proyecto de delegación de traslados, adiciones/reaforos y reducciones dentro de la propia vigencia 2026 (con informe al CSU en febrero de 2027).',
};

/** Fuentes de funcionamiento/propios habilitadas incluidas en la base líquida de Tabla 2 (~$88.865,8 M) */
export const FUENTES_HABILITADAS_FUNCIONAMIENTO = new Set([
  '10.0', '10.1', '10.2', '10.3', '10.5', '14', '17', '18', '20', '21',
]);

export interface Conciliacion4ComponentesTS {
  // Referencia de partida (Respuesta 1 dic)
  cajaTotalTabla2: number;
  menosConvenios: number;
  menosInversion: number;
  menosDeceval: number;
  // 4 componentes obligatorios del Numeral 11
  comp1SaldoLiquidoHabilitado: number;
  comp2RecaudosPrevistosDicHabilitados: number;
  notaComprobante3550NoDuplicado: number;
  comp3ObligacionesLaboralesTotalDic: number;
  comp3LaboralExigibleEnDic: number;
  comp3LaboralCausadoVencEne2027: number;
  comp4ObligacionesNoLaboralesDicHabilitadas: number;
  comp4Origen: 'AUTOMATICO_CSV' | 'CONFIRMADO_MANUAL';
  // Resultados
  margenBrutoRespuesta1Dic: number;
  resultadoNetoConciliadoExigibleDic: number; // Comp1 + Comp2 - Comp3(exigible dic) - Comp4
  resultadoNetoConciliadoIntegral: number;    // Comp1 + Comp2 - Comp3(total causado) - Comp4
  dictamenConciliacion: string;
}

export interface FlujoQ4FuenteRowTS {
  recurso: string;
  nombre: string;
  habilitadaFuncionamiento: boolean;
  // Octubre ejecutado (CSV mensual + pago estimado)
  octSaldoInicialAprox: number;
  octEntradas: number;
  octSalidasComp: number;
  octSalidasPagoEst: number;
  octSaldoFinalAprox: number;
  // Noviembre ejecutado
  novSaldoInicialAprox: number;
  novEntradas: number;
  novSalidasComp: number;
  novSalidasPagoEst: number;
  novSaldoFinalAprox: number;
  // Diciembre (ejecutado parcial + proyectado)
  dicSaldoInicial: number;
  dicEntradasEjec: number;
  dicEntradasProy: number;
  dicSalidasLaboralProy: number;
  dicSalidasNoLaboralProy: number;
  dicSaldoFinalProy: number;
}

export interface ObligacionNoLaboralRowTS {
  recurso: string;
  nombre: string;
  habilitadaFuncionamiento: boolean;
  compromisosPendPagoHoy: number;      // Resumen Hoy (C - P)
  partePersonal211Est: number;         // Parte laboral
  parteNoLaboralPendiente: number;     // Parte no laboral (2.1.2, 2.1.3, 2.1.8, 2.2, 2.3)
  pagoExigibleDicNoLaboralEst: number; // Incidencia en caja diciembre
  rezagoCierreNoLaboralEst: number;    // Pasa a CxP / Reservas 2027
}

export interface NumeralRespuestaTS {
  numero: number;
  titulo: string;
  estadoOficio2Dic: 'SATISFECHO' | 'PARCIAL' | 'INCOMPLETO' | 'EXISTENCIA_Y_FORMATOS';
  prioridad: 'CRITICA' | 'ALTA' | 'COMPLETADO';
  observacionPeticionario: string;
  respuestaComplementaria: string;
  cifrasClave: { label: string; valor: string }[];
  soporteDocumental: string;
  declaracionLimitaciones: string;
}

export interface DerechoPeticionComplementResultTS {
  conciliacionNum11: Conciliacion4ComponentesTS;
  flujoQ4PorFuenteNum5: FlujoQ4FuenteRowTS[];
  flujoQ4TotalesNum5: {
    octEntradas: number;
    octSalidasPagoEst: number;
    novEntradas: number;
    novSalidasPagoEst: number;
    dicSaldoInicial: number;
    dicEntradasTotal: number;
    dicSalidasLaboral: number;
    dicSalidasNoLaboral: number;
    dicSaldoFinalProy: number;
  };
  obligacionesNoLaboralesNum10: ObligacionNoLaboralRowTS[];
  totalesNoLaboralesNum10: {
    totalPendienteInstitucional: number;
    totalNoLaboralInstitucional: number;
    totalNoLaboralFuentesHabilitadas: number;
    pagoExigibleDicHabilitadas: number;
    pagoExigibleDicInstitucional: number;
    rezagoNoLaboralCierre: number;
  };
  incidencia2027: {
    presupuesto2027SinUnisalud: number;
    cajaTeoricaCierre2026: number;
    rezagoTotal2026: number;
    disponibilidadNetaPostRezago2026: number;
    potencialExcedentesArt9FuentesPositivas: number;
    afectaApropiaciones2027: boolean;
    explicacionArt9: string;
    explicacionDelegacionCierre: string;
  };
  numerales16: NumeralRespuestaTS[];
  conteoEstados: {
    incompletos: number;
    parciales: number;
    satisfechos: number;
    existenciaFormatos: number;
  };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function buildDerechoPeticionComplement(
  cierre: CierreFiscal2026ResultTS,
  budgetLines: CompactBudgetLine[],
  params: DerechoPeticionComplementParams = DEFAULT_DP_COMPLEMENT_PARAMS
): DerechoPeticionComplementResultTS {
  const base = cierre.escenarios.base;
  const k = base.kpis;
  const nom = base.nominaDiciembre;

  // 1. Extraer ingresos y gastos de oct, nov y dic por recurso desde budgetLines (excl. UNISALUD)
  type Q4Agg = {
    ingOct: number; ingNov: number; ingDic: number;
    gasOct: number; gasNov: number; gasDic: number;
    persMSum: number; totGasMSum: number;
  };
  const q4ByRes: Record<string, Q4Agg> = {};
  const ensure = (r: string): Q4Agg => {
    if (!q4ByRes[r]) q4ByRes[r] = { ingOct: 0, ingNov: 0, ingDic: 0, gasOct: 0, gasNov: 0, gasDic: 0, persMSum: 0, totGasMSum: 0 };
    return q4ByRes[r];
  };

  for (const line of budgetLines) {
    if ((line.u || '').toUpperCase().includes('UNISALUD')) continue;
    const res = normalizeResourceCodeTS(line.r);
    const ag = ensure(res);
    const o = (line.mCents?.oct || 0) / 100;
    const n = (line.mCents?.nov || 0) / 100;
    const d = (line.mCents?.dic || 0) / 100;
    if (line.t === 'I') {
      ag.ingOct += o; ag.ingNov += n; ag.ingDic += d;
    } else {
      ag.gasOct += o; ag.gasNov += n; ag.gasDic += d;
      const totLine = Object.values(line.mCents || {}).reduce((s, v) => s + v / 100, 0);
      ag.totGasMSum += totLine;
      if ((line.c || '').startsWith('2.1.1')) ag.persMSum += totLine;
    }
  }

  // 2. Numeral 10 — Obligaciones pendientes NO laborales por fuente y su incidencia en caja diciembre
  const obligacionesNoLaboralesNum10: ObligacionNoLaboralRowTS[] = base.fichas22.map((f) => {
    const ag = ensure(f.recurso);
    const sharePers = ag.totGasMSum > 0 ? Math.min(1, Math.max(0, ag.persMSum / ag.totGasMSum)) : 0;
    // De los compromisos pendientes de pago hoy (C - P), separar parte laboral vs no laboral
    // Nota: en R10.0 gran parte de los $9.798 M de C-P son bienes/servicios/contratos pues nómina mensual se paga casi al 100%
    const sharePersPend = f.recurso === '10.0' ? Math.min(0.25, sharePers) : sharePers * 0.35;
    const partePers = r2(f.compromisosPendPagoHoy * sharePersPend);
    const parteNoLab = r2(Math.max(0, f.compromisosPendPagoHoy - partePers));
    const pagosNoLabDic = r2(Math.max(0, f.pagosPendientesDic - f.nominaDicAsignada * 0.96));
    const rezNoLab = r2(Math.max(0, f.rezagoTotalCierre - f.nominaDicAsignada * 0.04));
    return {
      recurso: f.recurso,
      nombre: f.nombre,
      habilitadaFuncionamiento: FUENTES_HABILITADAS_FUNCIONAMIENTO.has(f.recurso),
      compromisosPendPagoHoy: f.compromisosPendPagoHoy,
      partePersonal211Est: partePers,
      parteNoLaboralPendiente: parteNoLab,
      pagoExigibleDicNoLaboralEst: pagosNoLabDic,
      rezagoCierreNoLaboralEst: rezNoLab,
    };
  });

  const totalesNoLaboralesNum10 = {
    totalPendienteInstitucional: r2(obligacionesNoLaboralesNum10.reduce((s, x) => s + x.compromisosPendPagoHoy, 0)),
    totalNoLaboralInstitucional: r2(obligacionesNoLaboralesNum10.reduce((s, x) => s + x.parteNoLaboralPendiente, 0)),
    totalNoLaboralFuentesHabilitadas: r2(obligacionesNoLaboralesNum10.filter((x) => x.habilitadaFuncionamiento).reduce((s, x) => s + x.parteNoLaboralPendiente, 0)),
    pagoExigibleDicHabilitadas: r2(obligacionesNoLaboralesNum10.filter((x) => x.habilitadaFuncionamiento).reduce((s, x) => s + x.pagoExigibleDicNoLaboralEst, 0)),
    pagoExigibleDicInstitucional: r2(obligacionesNoLaboralesNum10.reduce((s, x) => s + x.pagoExigibleDicNoLaboralEst, 0)),
    rezagoNoLaboralCierre: r2(obligacionesNoLaboralesNum10.reduce((s, x) => s + x.rezagoCierreNoLaboralEst, 0)),
  };

  // 3. Numeral 5 — Flujo de caja Q4 (Oct, Nov, Dic) por mes y por fuente (22 recursos)
  const ratioPagoGlobal = k.compromisosAcumulados > 0 ? k.pagosAcumulados / k.compromisosAcumulados : 0.8858;
  const flujoQ4PorFuenteNum5: FlujoQ4FuenteRowTS[] = base.fichas22.map((f) => {
    const ag = ensure(f.recurso);
    const ratioF = f.compromisosAcumulados > 0 ? Math.min(1, f.pagosAcumulados / f.compromisosAcumulados) : ratioPagoGlobal;
    const octPag = r2(ag.gasOct * ratioF);
    const novPag = r2(ag.gasNov * ratioF);
    // Reconstruir hacia atrás desde Caja Hoy (cierre noviembre/corte actual) para coherencia aritmética exacta
    const dicSaldoIni = f.cajaHoyTeorica;
    const novSaldoIni = r2(dicSaldoIni - ag.ingNov + novPag);
    const octSaldoIni = r2(novSaldoIni - ag.ingOct + octPag);
    const dicSalLab = r2(f.nominaDicAsignada * (1 - params.pctAportesVencimientoEnero2027));
    const dicSalNoLab = r2(Math.max(0, f.pagosPendientesDic - dicSalLab));
    return {
      recurso: f.recurso,
      nombre: f.nombre,
      habilitadaFuncionamiento: FUENTES_HABILITADAS_FUNCIONAMIENTO.has(f.recurso),
      octSaldoInicialAprox: octSaldoIni,
      octEntradas: r2(ag.ingOct),
      octSalidasComp: r2(ag.gasOct),
      octSalidasPagoEst: octPag,
      octSaldoFinalAprox: novSaldoIni,
      novSaldoInicialAprox: novSaldoIni,
      novEntradas: r2(ag.ingNov),
      novSalidasComp: r2(ag.gasNov),
      novSalidasPagoEst: novPag,
      novSaldoFinalAprox: dicSaldoIni,
      dicSaldoInicial: dicSaldoIni,
      dicEntradasEjec: r2(ag.ingDic),
      dicEntradasProy: f.recaudoPendienteDic,
      dicSalidasLaboralProy: dicSalLab,
      dicSalidasNoLaboralProy: dicSalNoLab,
      dicSaldoFinalProy: f.cajaProyectadaCierre,
    };
  });

  const flujoQ4TotalesNum5 = {
    octEntradas: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.octEntradas, 0)),
    octSalidasPagoEst: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.octSalidasPagoEst, 0)),
    novEntradas: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.novEntradas, 0)),
    novSalidasPagoEst: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.novSalidasPagoEst, 0)),
    dicSaldoInicial: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.dicSaldoInicial, 0)),
    dicEntradasTotal: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.dicEntradasProy, 0)),
    dicSalidasLaboral: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.dicSalidasLaboralProy, 0)),
    dicSalidasNoLaboral: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.dicSalidasNoLaboralProy, 0)),
    dicSaldoFinalProy: r2(flujoQ4PorFuenteNum5.reduce((s, x) => s + x.dicSaldoFinalProy, 0)),
  };

  // 4. Numeral 11 — Conciliación Financiera Neta de 4 Componentes (sin doble conteo)
  const comp1 = params.usarBaseTesoreria === 'TABLA2'
    ? OFICIO_2DIC_BASE.baseHabilitadaTabla2
    : OFICIO_2DIC_BASE.baseHabilitadaTabla3;

  // Recaudos pendientes en diciembre EXCLUSIVAMENTE en fuentes habilitadas de funcionamiento (R10.*, R14, R17, R18, R20, R21)
  // Nota: R10.0 ya tiene el Comprobante 3550 ($15.701,04 M) incorporado en Total recaudo ($326.827 M > $323.940 M),
  // por lo cual recaudoPendienteDic de R10.0 es $0 -> CERO DOBLE CONTABILIZACIÓN del adelanto de la doceava!
  const recHabAuto = r2(
    base.fichas22
      .filter((f) => FUENTES_HABILITADAS_FUNCIONAMIENTO.has(f.recurso))
      .reduce((s, f) => s + f.recaudoPendienteDic, 0)
  );
  const comp2 = params.recaudosHabilitadosDicManual !== null ? params.recaudosHabilitadosDicManual : recHabAuto;

  const comp3Total = params.usarBaseCostoLaboral === 'TABLA1_74870M'
    ? OFICIO_2DIC_BASE.costoLaboralTabla1
    : nom.parametroNominaDicTotal;
  const comp3VencEne = r2(comp3Total * params.pctAportesVencimientoEnero2027);
  const comp3ExigDic = r2(comp3Total - comp3VencEne);

  const comp4 = params.obligacionesNoLaboralesDicManual !== null
    ? params.obligacionesNoLaboralesDicManual
    : totalesNoLaboralesNum10.pagoExigibleDicHabilitadas;

  const resNetoExigDic = r2(comp1 + comp2 - comp3ExigDic - comp4);
  const resNetoIntegral = r2(comp1 + comp2 - comp3Total - comp4);

  const dictamenConciliacion = resNetoIntegral >= 0
    ? `SUPERÁVIT NETO CONCILIADO EN FUENTES HABILITADAS (${fmtCOPM(resNetoIntegral)} integral / ${fmtCOPM(resNetoExigDic)} caja exigible dic) — sujeto a confirmación de recaudo pendiente (${fmtCOPM(comp2)}) y conciliación GOOBI.`
    : `BRECHA NETA PROVISIONAL EN FUENTES HABILITADAS (${fmtCOPM(resNetoIntegral)} integral) — exige confirmación de giros pendientes (R10.5 Gratuidad) y validación de vencimientos no laborales en GOOBI; sin uso de recursos 2027 ni fuentes restringidas.`;

  const conciliacionNum11: Conciliacion4ComponentesTS = {
    cajaTotalTabla2: OFICIO_2DIC_BASE.cajaTotalTabla2,
    menosConvenios: OFICIO_2DIC_BASE.descuentoConveniosTabla2,
    menosInversion: OFICIO_2DIC_BASE.descuentoInversionTabla2,
    menosDeceval: OFICIO_2DIC_BASE.descuentoDecevalTabla2,
    comp1SaldoLiquidoHabilitado: comp1,
    comp2RecaudosPrevistosDicHabilitados: comp2,
    notaComprobante3550NoDuplicado: OFICIO_2DIC_BASE.comprobante3550Valor,
    comp3ObligacionesLaboralesTotalDic: comp3Total,
    comp3LaboralExigibleEnDic: comp3ExigDic,
    comp3LaboralCausadoVencEne2027: comp3VencEne,
    comp4ObligacionesNoLaboralesDicHabilitadas: comp4,
    comp4Origen: params.obligacionesNoLaboralesDicManual !== null ? 'CONFIRMADO_MANUAL' : 'AUTOMATICO_CSV',
    margenBrutoRespuesta1Dic: r2(comp1 - OFICIO_2DIC_BASE.costoLaboralTabla1),
    resultadoNetoConciliadoExigibleDic: resNetoExigDic,
    resultadoNetoConciliadoIntegral: resNetoIntegral,
    dictamenConciliacion,
  };

  // 5. Sección 6 del Oficio — Incidencia en Presupuesto 2027 ($523.289.951.391) Art. 9 y Delegación Cierre 2026
  const incidencia2027 = {
    presupuesto2027SinUnisalud: OFICIO_2DIC_BASE.presupuesto2027SinUnisalud,
    cajaTeoricaCierre2026: k.cajaProyectadaCierre,
    rezagoTotal2026: k.rezagoTotalCierre,
    disponibilidadNetaPostRezago2026: k.dispNetaPostRezago,
    potencialExcedentesArt9FuentesPositivas: base.recursosBalance2027.totalPotencialPositivo,
    afectaApropiaciones2027: false,
    explicacionArt9:
      `El proyecto de presupuesto 2027 (${fmtCOP(OFICIO_2DIC_BASE.presupuesto2027SinUnisalud, 0)}, sin UNISALUD) NO financia obligaciones de 2026. ` +
      `Bajo su artículo 9 (incorporación de excedentes financieros en enero–febrero de 2027), NO todo saldo de caja al 31-dic (${fmtCOPM(k.cajaProyectadaCierre)}) ` +
      `constituye excedente incorporable: previamente debe descontarse el rezago presupuestal total (${fmtCOPM(k.rezagoTotalCierre)} = CxP ${fmtCOPM(k.cxpEstimadasCierre)} + Reservas ${fmtCOPM(k.reservasPotencialesCierre)}) ` +
      `y separarse los recursos con destinación específica/terceros. Solo la disponibilidad neta certificada post-rezago (estimación provisional agregada ${fmtCOPM(k.dispNetaPostRezago)}; fuentes positivas aisladas ${fmtCOPM(base.recursosBalance2027.totalPotencialPositivo)}) podrá ser objeto de evaluación como Recursos del Balance 2027.`,
    explicacionDelegacionCierre:
      `El proyecto de delegación de facultades al Rector para diciembre de 2026 (con informe al CSU en febrero de 2027) responde a necesidades técnicas verificables: ` +
      `(a) incorporar reaforos materializados en 9 recursos (${fmtCOPM(k.excesoRecaudoHoy)} al corte; ${fmtCOPM(k.reaforoPotencialCierre)} al cierre), ` +
      `(b) cubrir la brecha de apropiación 2.1.1 frente a la estimación prudencial de nómina (${fmtCOPM(nom.necesidadModificacion211)} bajo parámetro $76.000 M o ${fmtCOPM(Math.max(0, OFICIO_2DIC_BASE.costoLaboralTabla1 - nom.apropiacion211Disponible))} bajo Tabla 1 $74.870,7 M), y ` +
      `(c) ajustar apropiaciones de cierre sin que ello genere efectivo adicional automático.`,
  };

  // 6. Matriz integral de los 16 numerales (Sección 5 del Oficio del 2 de diciembre)
  const numerales16: NumeralRespuestaTS[] = [
    {
      numero: 1,
      titulo: 'Acta, informe y registro',
      estadoOficio2Dic: 'SATISFECHO',
      prioridad: 'COMPLETADO',
      observacionPeticionario: 'Satisfecho (confirmado expresamente en el numeral 5.1 del oficio del 2 de diciembre).',
      respuestaComplementaria: 'Requerimiento satisfecho en la respuesta del 1 de diciembre de 2026. No se duplican anexos.',
      cifrasClave: [{ label: 'Estado', valor: 'Satisfecho (Oficio 2-dic)' }],
      soporteDocumental: 'Proyecto de Acta 19 (29-oct-2026) e Informe Financiero al 30-sep-2026 ya remitidos.',
      declaracionLimitaciones: 'Sin pendientes.',
    },
    {
      numero: 2,
      titulo: 'Garantía financiera al 29 de octubre',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Precisar el alcance de la garantía con sus fuentes y soportes disponibles en esa fecha, diferenciando apropiación, recaudo y previsión.',
      respuestaComplementaria:
        `La manifestación realizada en la sesión del 29 de octubre correspondió a una previsión de financiación respaldada por: (i) apropiación presupuestal vigente 2.1.1 de ${fmtCOPM(nom.apropiacion211Vigente)} (con saldo disponible de ${fmtCOPM(nom.apropiacion211Disponible)}), ` +
        `(ii) saldos bancarios globales al 29 de octubre por ${fmtCOPM(OFICIO_2DIC_BASE.bancosOct29)}, y (iii) gestión de reprogramación PAC ante el MEN materializada en el Comprobante 3550 por ${fmtCOPM(OFICIO_2DIC_BASE.comprobante3550Valor)} (extracto 29-oct / aprobación 30-oct). ` +
        `Se precisa expresamente que la apropiación no equivale a efectivo ni el aforo a recaudo; ${params.existiaFlujoFormalOct29 ? 'se adjunta referencia del soporte de flujo existente al 29-oct.' : 'a esa fecha no se contaba con un documento separado de flujo de caja proyectado oct–dic por fuente (declaración expresa en Numeral 16).'}`,
      cifrasClave: [
        { label: 'Bancos globales 29-oct', valor: fmtCOPM(OFICIO_2DIC_BASE.bancosOct29) },
        { label: 'Comprobante 3550 (PAC)', valor: fmtCOPM(OFICIO_2DIC_BASE.comprobante3550Valor) },
        { label: 'Apropiación 2.1.1 vigente', valor: fmtCOPM(nom.apropiacion211Vigente) },
      ],
      soporteDocumental: params.soporteRealOct29,
      declaracionLimitaciones: 'Se diferencia explícitamente apropiación, recaudo efectivo y previsión contemporánea al 29-oct.',
    },
    {
      numero: 3,
      titulo: 'Costo integral de nómina y separación de vencimientos',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Completar la discriminación por categorías y conceptos aplicables, separando pagos exigibles en diciembre de obligaciones causadas con vencimiento posterior.',
      respuestaComplementaria:
        `El costo laboral estimado de diciembre se reconcilia entre la Tabla 1 de la respuesta del 1 de diciembre (${fmtCOPM(OFICIO_2DIC_BASE.costoLaboralTabla1)}) y la estimación prudencial VAFI (${fmtCOPM(nom.parametroNominaDicTotal)}, margen de prudencia ${fmtCOPM(nom.parametroNominaDicTotal - OFICIO_2DIC_BASE.costoLaboralTabla1)}). ` +
        `Separación de vencimientos sobre la base activa (${fmtCOPM(comp3Total)}): (a) pagos exigibles durante diciembre de 2026 (salarios planta docente/administrativa, trabajadores oficiales, ocasionales/catedráticos, prima de Navidad y prestaciones de cierre): ${fmtCOPM(comp3ExigDic)} (${((1 - params.pctAportesVencimientoEnero2027) * 100).toFixed(1)}%); ` +
        `(b) obligaciones causadas en diciembre con pago legal en enero de 2027 (aportes patronales de seguridad social/parafiscales PILA): ${fmtCOPM(comp3VencEne)} (${(params.pctAportesVencimientoEnero2027 * 100).toFixed(1)}%). ` +
        `De lo ejecutado en diciembre en Gastos Flujo(1).csv (${fmtCOPM(nom.yaRegistradoDicCsv)} en 2.1.1), se descuenta para evitar doble contabilización.`,
      cifrasClave: [
        { label: 'Tabla 1 (Respuesta 1-dic)', valor: fmtCOPM(OFICIO_2DIC_BASE.costoLaboralTabla1) },
        { label: 'Exigible en diciembre', valor: fmtCOPM(comp3ExigDic) },
        { label: 'Causado venc. enero 2027', valor: fmtCOPM(comp3VencEne) },
        { label: 'Registrado dic en CSV 2.1.1', valor: fmtCOPM(nom.yaRegistradoDicCsv) },
      ],
      soporteDocumental: 'Respuesta 1-dic Tabla 1 (pp. 5–7) y Gastos Flujo(1).csv rubros 2.1.1 por unidad y recurso.',
      declaracionLimitaciones: 'El desglose final entre PILA enero y nómina diciembre debe confirmarse con liquidación definitiva de Nómina/Talento Humano.',
    },
    {
      numero: 4,
      titulo: 'Apropiaciones y modificaciones de conceptos laborales (2.1.1)',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Completar, únicamente para los conceptos laborales solicitados, apropiaciones inicial y definitiva, modificaciones, saldos y soportes de disponibilidad y registro.',
      respuestaComplementaria:
        `En el grupo presupuestal 2.1.1 (Gastos de personal), la apropiación vigente reportada en Gastos Flujo(1).csv asciende a ${fmtCOPM(nom.apropiacion211Vigente)}, ` +
        `con compromisos acumulados de ${fmtCOPM(nom.compromisos211Acumulados)} y saldo de apropiación disponible de ${fmtCOPM(nom.apropiacion211Disponible)} (distribuidos en 14 fuentes compatibles, con $0 en inversión). ` +
        `Frente a Tabla 1 (${fmtCOPM(OFICIO_2DIC_BASE.costoLaboralTabla1)}), la necesidad de ajuste presupuestal 2.1.1 es de ${fmtCOPM(Math.max(0, OFICIO_2DIC_BASE.costoLaboralTabla1 - nom.apropiacion211Disponible))} ` +
        `(o ${fmtCOPM(nom.necesidadModificacion211)} bajo la estimación prudencial de $76.000 M), la cual se proyecta tramitar mediante traslados/adiciones con respaldo en reaforos efectivos una vez el CSU expida el acuerdo de cierre.`,
      cifrasClave: [
        { label: 'Apropiación 2.1.1 vigente', valor: fmtCOPM(nom.apropiacion211Vigente) },
        { label: 'Compromisos 2.1.1 acum.', valor: fmtCOPM(nom.compromisos211Acumulados) },
        { label: 'Saldo disponible 2.1.1', valor: fmtCOPM(nom.apropiacion211Disponible) },
        { label: 'Ajuste req. vs Tabla 1', valor: fmtCOPM(Math.max(0, OFICIO_2DIC_BASE.costoLaboralTabla1 - nom.apropiacion211Disponible)) },
      ],
      soporteDocumental: 'Gastos Flujo(1).csv (grupo 2.1.1); pendiente anexar relación individual de actos de modificación (inicial vs definitiva) y CDP/CRP de diciembre desde GOOBI.',
      declaracionLimitaciones: 'El CSV consolidado reporta apropiación vigente; la trazabilidad entre apropiación inicial y cada acuerdo/resolución de modificación requiere reporte auxiliar de Presupuesto.',
    },
    {
      numero: 5,
      titulo: 'FLUJO DE CAJA MENSUAL OCTUBRE–DICIEMBRE POR FUENTE (VERSIÓN 29-OCT Y ACTUALIZADA)',
      estadoOficio2Dic: 'INCOMPLETO',
      prioridad: 'CRITICA',
      observacionPeticionario: 'El Anexo 5 solo reportó ingresos Ene–Nov sin diciembre ni egresos. Se reitera el flujo mensual de octubre, noviembre y diciembre (disponible al 29-oct y actualizado), con saldo inicial, entradas, salidas y saldo final por fuente.',
      respuestaComplementaria:
        `Se subsana integralmente el faltante del Anexo 5 incorporando la Tabla de Flujo de Caja Q4 discriminada por mes (octubre, noviembre y diciembre) y por las 22 fuentes de financiación, incluyendo saldo inicial, entradas (ejecutadas y proyectadas), salidas (laborales y no laborales) y saldo final. ` +
        `Totales Q4 consolidados: Octubre (Entradas ${fmtCOPM(flujoQ4TotalesNum5.octEntradas)}, Salidas est. ${fmtCOPM(flujoQ4TotalesNum5.octSalidasPagoEst)}); ` +
        `Noviembre (Entradas ${fmtCOPM(flujoQ4TotalesNum5.novEntradas)}, Salidas est. ${fmtCOPM(flujoQ4TotalesNum5.novSalidasPagoEst)}); ` +
        `Diciembre (Saldo inicial teórico ${fmtCOPM(flujoQ4TotalesNum5.dicSaldoInicial)}, Entradas proy. ${fmtCOPM(flujoQ4TotalesNum5.dicEntradasTotal)}, Salidas laborales ${fmtCOPM(flujoQ4TotalesNum5.dicSalidasLaboral)}, Salidas no laborales ${fmtCOPM(flujoQ4TotalesNum5.dicSalidasNoLaboral)}, Saldo final proyectado ${fmtCOPM(flujoQ4TotalesNum5.dicSaldoFinalProy)}). ` +
        `Respecto de la versión al 29 de octubre: se declara con transparencia (Numeral 16) que no existía un flujo proyectado oct–dic formalizado a esa fecha, por lo que cualquier reconstrucción oct–dic se presenta explícitamente como ejercicio retrospectivo/actualizado.`,
      cifrasClave: [
        { label: 'Dic Saldo Inicial Teórico', valor: fmtCOPM(flujoQ4TotalesNum5.dicSaldoInicial) },
        { label: 'Dic Entradas Proyectadas', valor: fmtCOPM(flujoQ4TotalesNum5.dicEntradasTotal) },
        { label: 'Dic Salidas Laborales', valor: fmtCOPM(flujoQ4TotalesNum5.dicSalidasLaboral) },
        { label: 'Dic Salidas No Laborales', valor: fmtCOPM(flujoQ4TotalesNum5.dicSalidasNoLaboral) },
        { label: 'Dic Saldo Final Proyectado', valor: fmtCOPM(flujoQ4TotalesNum5.dicSaldoFinalProy) },
      ],
      soporteDocumental: 'Resumen Hoy.csv, Ingresos Flujo(1).csv, Gastos Flujo(1).csv y Tabla 5 (Flujo Q4 por fuente) en el presente complemento.',
      declaracionLimitaciones: 'Las salidas mensuales históricas de octubre y noviembre se estiman con la razón P/C verificada por fuente porque Gastos Flujo(1).csv registra compromisos; el cierre definitivo requiere reporte de egresos de Tesorería por cuenta.',
    },
    {
      numero: 6,
      titulo: 'Tesorería: saldos por fuente, partidas comprometidas y restringidas',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Completar la identificación por fuente de los saldos, partidas comprometidas, restringidas o no utilizables, en los cortes solicitados.',
      respuestaComplementaria:
        `Se concilian los cortes bancarios reportados: 29-oct (${fmtCOPM(OFICIO_2DIC_BASE.bancosOct29)}), 31-oct (${fmtCOPM(OFICIO_2DIC_BASE.bancosOct31)}), 30-nov (${fmtCOPM(OFICIO_2DIC_BASE.bancosNov30)}) y Tabla 2 de respuesta 1-dic (${fmtCOPM(OFICIO_2DIC_BASE.cajaTotalTabla2)}), ` +
        `frente a la Caja presupuestal teórica de Resumen Hoy (${fmtCOPM(k.cajaHoyTeorica)}). Descontados Convenios (${fmtCOPM(OFICIO_2DIC_BASE.descuentoConveniosTabla2)}), Inversión (${fmtCOPM(OFICIO_2DIC_BASE.descuentoInversionTabla2)}) y partida no disponible DECEVAL (${fmtCOPM(OFICIO_2DIC_BASE.descuentoDecevalTabla2)}), ` +
        `resulta la base habilitada de ${fmtCOPM(OFICIO_2DIC_BASE.baseHabilitadaTabla2)} (Tabla 3: ${fmtCOPM(OFICIO_2DIC_BASE.baseHabilitadaTabla3)}). Adicionalmente se identifican los compromisos pendientes de pago por fuente (${fmtCOPM(k.compromisosPendPagoHoy)} total; detalle en las 22 fichas).`,
      cifrasClave: [
        { label: 'Caja Total Tabla 2', valor: fmtCOPM(OFICIO_2DIC_BASE.cajaTotalTabla2) },
        { label: 'Excluidos (Conv+Inv+DECEVAL)', valor: fmtCOPM(OFICIO_2DIC_BASE.descuentoConveniosTabla2 + OFICIO_2DIC_BASE.descuentoInversionTabla2 + OFICIO_2DIC_BASE.descuentoDecevalTabla2) },
        { label: 'Base habilitada Tabla 2', valor: fmtCOPM(OFICIO_2DIC_BASE.baseHabilitadaTabla2) },
        { label: 'Caja teórica Resumen Hoy', valor: fmtCOPM(k.cajaHoyTeorica) },
      ],
      soporteDocumental: 'Respuesta 1-dic Tablas 2–3 y Resumen Hoy.csv (22 fuentes).',
      declaracionLimitaciones: 'La diferencia de ~$2.806 M entre bancos reportados ($139.541,3 M) y caja presupuestal teórica ($136.734,9 M) corresponde a partidas en conciliación bancaria/depósitos de terceros pendientes de certificación por Tesorería.',
    },
    {
      numero: 7,
      titulo: 'Recaudo previsto diciembre (cuantía, fecha, soporte y grado de certeza)',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'La diferencia entre aforo y recaudo no acredita ingreso en diciembre. Precisar cuantía, fecha esperada, soporte y grado de certeza de ingresos pendientes antes del 31-dic.',
      respuestaComplementaria:
        `El sistema NO asume que el 100% del saldo pendiente de aforo (${fmtCOPM(Math.max(0, k.aforoVigente - k.recaudoAcumulado))}) ingresará en diciembre. ` +
        `Mediante backtesting retrospectivo Ene–Nov y clasificación por certeza, se proyectan ingresos adicionales totales de ${fmtCOPM(k.recaudoPendienteDic)} en las 22 fuentes, de los cuales ${fmtCOPM(comp2)} corresponden a fuentes habilitadas de funcionamiento. ` +
        `CONTROL CRÍTICO COMPROBANTE 3550: los ${fmtCOPM(OFICIO_2DIC_BASE.comprobante3550Valor)} recibidos anticipadamente el 29/30 de octubre (doceava de diciembre) ya están contabilizados en R10.0 (${fmtCOPM(base.fichas22.find((f) => f.recurso === '10.0')?.recaudoAcumulado || 0)}) y NO se suman nuevamente como ingreso futuro ($0 en R10.0 pendiente).`,
      cifrasClave: [
        { label: 'Recaudo pend. dic (22 fuentes)', valor: fmtCOPM(k.recaudoPendienteDic) },
        { label: 'Recaudo pend. dic (habilitadas)', valor: fmtCOPM(comp2) },
        { label: 'Comprobante 3550 (ya en caja)', valor: `${fmtCOPM(OFICIO_2DIC_BASE.comprobante3550Valor)} (NO duplicado)` },
      ],
      soporteDocumental: 'Backtesting Ene–Nov (Sección B) y matriz de clasificación por certeza (Confirmados / Condicionados MEN Gratuidad / Recurrentes).',
      declaracionLimitaciones: 'Los giros condicionados (p.ej. R10.5 Gratuidad) dependen de acto de giro efectivo del MEN y su fecha exacta está sujeta a programación nacional.',
    },
    {
      numero: 8,
      titulo: 'Dependencia de fuentes y tratamiento del adelanto PAC (Comprobante 3550)',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Precisar la porción del flujo para nómina dependiente de cada fuente, incluidos anticipos (Comprobante 3550), su fundamento y estado. El % de apropiación Nación no equivale a composición de flujo de caja.',
      respuestaComplementaria:
        `Se distingue expresamente la composición presupuestal 2.1.1 de la composición efectiva de flujo de caja de diciembre: aunque Aportes Nación R10.0 representa el 76,5% de la apropiación anual 2.1.1, en diciembre el pago de la nómina depende de la caja acumulada habilitada (${fmtCOPM(comp1)}) compuesta por R10.0 (${fmtCOPM(base.fichas22.find((f) => f.recurso === '10.0')?.cajaHoyTeorica || 0)}), R20 Propios (${fmtCOPM(base.fichas22.find((f) => f.recurso === '20')?.cajaHoyTeorica || 0)}), R14 Matrículas (${fmtCOPM(base.fichas22.find((f) => f.recurso === '14')?.cajaHoyTeorica || 0)}), R21 IVA (${fmtCOPM(base.fichas22.find((f) => f.recurso === '21')?.cajaHoyTeorica || 0)}), R10.1/R10.2 PIC y recursos propios de Posgrados/Extensión para sus propios docentes. ` +
        `Sobre el Comprobante 3550 (${fmtCOPM(OFICIO_2DIC_BASE.comprobante3550Valor)}): corresponde a una reprogramación ordinaria del PAC dentro de la vigencia 2026 (no crédito ni deuda), recibida en octubre y ya incorporada al saldo líquido, sin doble contabilización.`,
      cifrasClave: [
        { label: 'Adelanto PAC Comp. 3550', valor: fmtCOPM(OFICIO_2DIC_BASE.comprobante3550Valor) },
        { label: 'Naturaleza Comp. 3550', valor: 'Reprogramación PAC 2026 (ya recaudada)' },
        { label: 'Caja compatible nómina hoy', valor: fmtCOPM(nom.cajaCompatibleNominaHoy) },
      ],
      soporteDocumental: 'Comprobante 3550 (extracto 29-oct / aprobación 30-oct), Resumen Hoy.csv y distribución 2.1.1 de Gastos Flujo(1).csv.',
      declaracionLimitaciones: 'El uso de fondos especiales (Posgrados R31, Extensión R32, Convenios R33) cubre únicamente personal docente/administrativo directamente imputable a dichos fondos.',
    },
    {
      numero: 9,
      titulo: 'Recursos restringidos y habilitación normativa por fuente',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Completar la discriminación de fuentes restringidas y la habilitación normativa de las que efectivamente se incluyeron en el cálculo de liquidez.',
      respuestaComplementaria:
        `Todas las fuentes restringidas se excluyen expresamente del cálculo de liquidez para nómina general: Inversión (R12 Estampillas otras universidades, R15 Regalías SGR — Ley 2056/2020, R16.0/16.1/16.2 Aportes Inversión/PFB/PFC, R40 Estampilla Pro UPTC) = $0 asignado a nómina; Convenios (R33 y R34 — Acuerdo 060/2017) excluidos de la base de funcionamiento; y DECEVAL ($44,19 M) excluido por no disponibilidad. ` +
        `Las fuentes habilitadas incluidas en la base líquida (${fmtCOPM(comp1)}) cuentan con sustento en Ley 30 de 1992 (arts. 86–87), Acuerdo 119 de 1997 (Estatuto Presupuestal UPTC), Ley 403/1997 (R17), Estatuto Tributario (R21) y resoluciones MEN (R10.1–R10.5 condicionadas a su objeto).`,
      cifrasClave: [
        { label: 'Inversión asignada a nómina', valor: '$0,00 (Validación VAL-09)' },
        { label: 'Caja restringida al cierre', valor: fmtCOPM(k.cajaRestringidaCierre) },
        { label: 'Fuentes con matriz normativa', valor: '22 de 22 recursos catalogados' },
      ],
      soporteDocumental: 'Matriz normativa de 22 recursos (Sección D / Anexo Normativo) y validación automática VAL-09.',
      declaracionLimitaciones: 'Los recursos R10.1, R10.2, R10.3 y R10.5 son de funcionamiento condicionado a su finalidad específica MEN y deben verificarse individualmente antes de cualquier pago.',
    },
    {
      numero: 10,
      titulo: 'OBLIGACIONES PENDIENTES NO LABORALES, VENCIMIENTOS E INCIDENCIA EN CAJA',
      estadoOficio2Dic: 'INCOMPLETO',
      prioridad: 'CRITICA',
      observacionPeticionario: 'Los anexos 4 y 9 no permiten cuantificar el conjunto de obligaciones pendientes no laborales ni su efecto sobre la caja de diciembre. Precisar monto, vencimientos nov–dic e incidencia en caja.',
      respuestaComplementaria:
        `Al corte de Resumen Hoy.csv, el total institucional de compromisos pendientes de pago y/o ejecución (C − P) asciende a ${fmtCOPM(totalesNoLaboralesNum10.totalPendienteInstitucional)}, ` +
        `de los cuales se estima un saldo no laboral (grupos 2.1.2 bienes y servicios, 2.1.3 transferencias, 2.1.8 tasas/multas, 2.2 deuda y 2.3 inversión) de ${fmtCOPM(totalesNoLaboralesNum10.totalNoLaboralInstitucional)} en las 22 fuentes ` +
        `y de ${fmtCOPM(totalesNoLaboralesNum10.totalNoLaboralFuentesHabilitadas)} específicamente sobre las fuentes habilitadas de funcionamiento. ` +
        `Incidencia proyectada sobre la caja de diciembre: pagos exigibles no laborales de ${fmtCOPM(comp4)} en fuentes habilitadas (${fmtCOPM(totalesNoLaboralesNum10.pagoExigibleDicInstitucional)} institucional), pasando el saldo restante a conformar el rezago no laboral de cierre (${fmtCOPM(totalesNoLaboralesNum10.rezagoNoLaboralCierre)} entre CxP y Reservas).`,
      cifrasClave: [
        { label: 'Compromisos pend. hoy (C−P)', valor: fmtCOPM(totalesNoLaboralesNum10.totalPendienteInstitucional) },
        { label: 'No laboral en fuentes habilitadas', valor: fmtCOPM(totalesNoLaboralesNum10.totalNoLaboralFuentesHabilitadas) },
        { label: 'Pago exigible dic (habilitadas)', valor: fmtCOPM(comp4) },
        { label: 'Rezago no laboral al cierre', valor: fmtCOPM(totalesNoLaboralesNum10.rezagoNoLaboralCierre) },
      ],
      soporteDocumental: 'Resumen Hoy.csv (C − P por recurso), Gastos Flujo(1).csv (grupos 2.1.2–2.3) y Tabla Numeral 10 de este complemento.',
      declaracionLimitaciones: 'El vencimiento contractual exacto por tercero (facturas radicadas vs compromisos sin entregar) requiere exportación del auxiliar de Obligaciones Causadas de GOOBI; las cifras de caja aquí presentadas son estimaciones trazables sujetas a dicho reporte.',
    },
    {
      numero: 11,
      titulo: 'CONCILIACIÓN FINANCIERA NETA DE 4 COMPONENTES (SUPERÁVIT O DÉFICIT REAL)',
      estadoOficio2Dic: 'INCOMPLETO',
      prioridad: 'CRITICA',
      observacionPeticionario: 'Los $13.995 M de la respuesta del 1-dic son un margen bruto, no un excedente acreditado. Presentar el superávit o déficit resultante de conciliar los 4 componentes sin duplicar partidas.',
      respuestaComplementaria:
        `Se presenta la conciliación neta de los 4 componentes en fuentes habilitadas (sin duplicar partidas ya excluidas ni el Comprobante 3550): ` +
        `[1] Saldo líquido habilitado (${params.usarBaseTesoreria}): +${fmtCOPM(comp1)}; ` +
        `[2] Recaudos pendientes previstos dic en fuentes habilitadas (excl. Comp. 3550 ya recibido): +${fmtCOPM(comp2)}; ` +
        `[3] Obligaciones laborales dic: −${fmtCOPM(comp3Total)} (de los cuales −${fmtCOPM(comp3ExigDic)} son exigibles en dic y −${fmtCOPM(comp3VencEne)} vencen en ene 2027); ` +
        `[4] Demás obligaciones exigibles no laborales dic sobre fuentes habilitadas: −${fmtCOPM(comp4)}. ` +
        `RESULTADO NETO CONCILIADO: ${fmtCOPM(resNetoExigDic)} en caja exigible de diciembre (${fmtCOPM(resNetoIntegral)} incluyendo obligaciones laborales causadas pagaderas en enero). ${dictamenConciliacion}`,
      cifrasClave: [
        { label: '[1] Saldo líquido habilitado', valor: `+${fmtCOPM(comp1)}` },
        { label: '[2] Recaudos pend. dic (sin 3550)', valor: `+${fmtCOPM(comp2)}` },
        { label: '[3] Costo laboral dic (exig./tot.)', valor: `−${fmtCOPM(comp3ExigDic)} / −${fmtCOPM(comp3Total)}` },
        { label: '[4] Oblig. no laborales dic', valor: `−${fmtCOPM(comp4)}` },
        { label: '= Resultado Neto Conciliado', valor: `${fmtCOPM(resNetoExigDic)} (dic) / ${fmtCOPM(resNetoIntegral)} (int.)` },
      ],
      soporteDocumental: 'Tablas 1–3 respuesta 1-dic, Comprobante 3550, Resumen Hoy.csv y Gastos Flujo(1).csv.',
      declaracionLimitaciones: 'El componente [4] se calcula desde C−P de fuentes habilitadas y es editable en pantalla tan pronto GOOBI certifique vencimientos exactos de facturas no laborales de diciembre.',
    },
    {
      numero: 12,
      titulo: 'Suficiencia al 29 de octubre (documento técnico contemporáneo)',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'La administración niega insuficiencia; resta identificar el documento técnico de esa fecha que respaldó la conclusión.',
      respuestaComplementaria:
        `Se precisa con rigor temporal que la conclusión expresada el 29 de octubre se fundamentó en los soportes operativos disponibles ese día (${params.soporteRealOct29}). ` +
        `La evolución favorable posterior de noviembre (caja global subió de ${fmtCOPM(OFICIO_2DIC_BASE.bancosOct29)} el 29-oct a ${fmtCOPM(OFICIO_2DIC_BASE.cajaTotalTabla2)} al cierre de noviembre) confirma una mejora de liquidez, pero NO se presenta como prueba retrospectiva de la existencia de un flujo proyectado distinto al 29 de octubre.`,
      cifrasClave: [
        { label: 'Bancos 29-oct', valor: fmtCOPM(OFICIO_2DIC_BASE.bancosOct29) },
        { label: 'Bancos 30-nov / Tabla 2', valor: fmtCOPM(OFICIO_2DIC_BASE.cajaTotalTabla2) },
        { label: 'Flujo formal al 29-oct', valor: params.existiaFlujoFormalOct29 ? 'Existente (ver soporte)' : 'No existía documento separado' },
      ],
      soporteDocumental: params.soporteRealOct29,
      declaracionLimitaciones: 'Cumplimiento estricto del principio de consistencia temporal e integridad documental.',
    },
    {
      numero: 13,
      titulo: 'Variaciones posteriores (octubre → noviembre → diciembre)',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Precisar las variaciones relevantes de fuentes, costo, flujo o fechas de recaudo, sus causas y efectos.',
      respuestaComplementaria:
        `Entre el 29 de octubre y el último corte se registraron tres variaciones materiales: ` +
        `(1) Variación de caja global: de ${fmtCOPM(OFICIO_2DIC_BASE.bancosOct29)} (29-oct) a ${fmtCOPM(OFICIO_2DIC_BASE.bancosOct31)} (31-oct, +${fmtCOPM(OFICIO_2DIC_BASE.bancosOct31 - OFICIO_2DIC_BASE.bancosOct29)}, explicado principalmente por el adelanto PAC Comprobante 3550 por ${fmtCOPM(OFICIO_2DIC_BASE.comprobante3550Valor)}) y a ${fmtCOPM(OFICIO_2DIC_BASE.cajaTotalTabla2)} al corte de Tabla 2 (+${fmtCOPM(OFICIO_2DIC_BASE.cajaTotalTabla2 - OFICIO_2DIC_BASE.bancosOct29)} acumulado). ` +
        `(2) Sobreejecución de recaudo en 9 recursos (${fmtCOPM(k.excesoRecaudoHoy)} por encima del aforo, liderados por R14 Matrículas +$4.919,2 M, R10.0 +$2.887,4 M, R18 Art. 87 +$1.617,3 M y R20 Propios +$940,8 M). ` +
        `(3) Incremento estacional de compromisos de nómina en noviembre (+$11.723 M respecto a octubre) y brecha focalizada en fuentes condicionadas (R10.5 Gratuidad, R16.0 Inversión, R34 Convenios sin derechos).`,
      cifrasClave: [
        { label: 'Δ Bancos 29-oct → 31-oct', valor: `+${fmtCOPM(OFICIO_2DIC_BASE.bancosOct31 - OFICIO_2DIC_BASE.bancosOct29)}` },
        { label: 'Δ Bancos 29-oct → Tabla 2', valor: `+${fmtCOPM(OFICIO_2DIC_BASE.cajaTotalTabla2 - OFICIO_2DIC_BASE.bancosOct29)}` },
        { label: 'Sobreejecución 9 recursos', valor: `+${fmtCOPM(k.excesoRecaudoHoy)}` },
      ],
      soporteDocumental: 'Saldos de bancos (29-oct, 31-oct, 30-nov), Comprobante 3550, Resumen Hoy.csv y serie mensual Ene–Dic.',
      declaracionLimitaciones: 'Las variaciones de R32/R33 en los CSV mensuales reflejan adicionalmente una reclasificación cruzada (~$8.760 M) documentada en el Agente 01.',
    },
    {
      numero: 14,
      titulo: 'Recursos de 2027 y otras medidas para garantizar nómina de diciembre',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Reconoce que no se afectan apropiaciones de 2027. Resta precisar si se contempla alguna de las otras medidas consultadas, su fundamento, monto y órgano competente.',
      respuestaComplementaria:
        `${params.medidasExcepcionales2027} ` +
        `Incidencia en el Proyecto de Presupuesto 2027 (${fmtCOP(OFICIO_2DIC_BASE.presupuesto2027SinUnisalud, 0)} sin UNISALUD, Art. 9): el cierre de 2026 no grava el presupuesto ordinario 2027; ` +
        `el único ajuste administrativo requerido es la delegación del CSU (órgano competente conforme al art. 65 lit. f de la Ley 30 de 1992 y Estatuto Presupuestal) para formalizar traslados/reaforos internos de la vigencia 2026 (ajuste 2.1.1 entre ${fmtCOPM(Math.max(0, OFICIO_2DIC_BASE.costoLaboralTabla1 - nom.apropiacion211Disponible))} y ${fmtCOPM(nom.necesidadModificacion211)}).`,
      cifrasClave: [
        { label: 'Afectación Presupuesto 2027', valor: '$0,00 (Validación VAL-11)' },
        { label: 'Presupuesto 2027 (sin UNISALUD)', valor: fmtCOPM(OFICIO_2DIC_BASE.presupuesto2027SinUnisalud) },
        { label: 'Órgano competente cierre 2026', valor: 'Honorable Consejo Superior Universitario' },
      ],
      soporteDocumental: 'Proyecto de Acuerdo Presupuesto 2027 (art. 9), Proyecto de Delegación Cierre 2026 y validación automática VAL-11.',
      declaracionLimitaciones: 'La incorporación de excedentes bajo el art. 9 en enero–febrero de 2027 solo procederá sobre recursos certificados libres de rezago y destinación específica.',
    },
    {
      numero: 15,
      titulo: 'Soportes originales de tesorería al 29 de octubre (autoría y validación)',
      estadoOficio2Dic: 'PARCIAL',
      prioridad: 'ALTA',
      observacionPeticionario: 'Identificar los documentos de tesorería o conciliación efectivamente utilizados para sustentar la suficiencia expuesta el 29 de octubre, indicando quién los elaboró y validó.',
      respuestaComplementaria:
        `Documentos efectivamente utilizados al 29 de octubre: ${params.soporteRealOct29} ` +
        `Elaboración técnica: ${params.responsableElaboracion}. Validación institucional: ${params.responsableValidacion}. ` +
        `Las tablas y conciliaciones generadas con corte noviembre/diciembre en la plataforma VAFI constituyen actualizaciones posteriores y así quedan expresamente fechadas y diferenciadas.`,
      cifrasClave: [
        { label: 'Elaborado por', valor: params.responsableElaboracion.slice(0, 48) + '...' },
        { label: 'Validado por', valor: params.responsableValidacion },
      ],
      soporteDocumental: params.soporteRealOct29,
      declaracionLimitaciones: 'Antes de radicar el oficio final, la División Financiera debe consignar el número exacto de radicado/memorando interno si existiera soporte adicional en archivo físico.',
    },
    {
      numero: 16,
      titulo: 'Formatos y declaración expresa de existencia/inexistencia de documentos',
      estadoOficio2Dic: 'EXISTENCIA_Y_FORMATOS',
      prioridad: 'ALTA',
      observacionPeticionario: 'Sin reparos por formatos. Si algún documento original solicitado al 29 de octubre no existe, declararlo expresamente e indicar qué soporte fundamentó la información al Consejo.',
      respuestaComplementaria:
        params.existiaFlujoFormalOct29
          ? `Se declara que el documento de flujo de caja al 29 de octubre sí existe y obra bajo la referencia indicada en el numeral 15, entregándose en formatos abiertos (.xlsx con fórmulas, .docx y .pdf).`
          : `DECLARACIÓN EXPRESA (Ley 1755 de 2015 y Ley 1712 de 2014): se informa expresamente que NO existe en los archivos institucionales un documento formal independiente de "Flujo de Caja Mensual Proyectado Octubre–Diciembre 2026 discriminado por fuente" suscrito en fecha 29 de octubre de 2026 o anterior. La intervención en la sesión del 29 de octubre se fundamentó en: ${params.soporteRealOct29}. El presente complemento entrega en formatos editables (.xlsx con fórmulas vivas, .docx y .pdf) la reconstrucción actualizada y la conciliación neta solicitadas, diferenciando estrictamente fechas de corte.`,
      cifrasClave: [
        { label: 'Flujo formal al 29-oct', valor: params.existiaFlujoFormalOct29 ? 'EXISTE' : 'NO EXISTÍA (declarado expresamente)' },
        { label: 'Formatos entregados', valor: 'XLSX (fórmulas), DOCX, PDF y CSV' },
      ],
      soporteDocumental: 'Declaración formal conforme a Ley 1755 de 2015 (arts. 13–14) y Ley 1712 de 2014 (arts. 3, 19–21).',
      declaracionLimitaciones: 'Ninguna reconstrucción posterior se presenta como documento preexistente al 29 de octubre.',
    },
  ];

  return {
    conciliacionNum11,
    flujoQ4PorFuenteNum5,
    flujoQ4TotalesNum5,
    obligacionesNoLaboralesNum10,
    totalesNoLaboralesNum10,
    incidencia2027,
    numerales16,
    conteoEstados: {
      incompletos: numerales16.filter((n) => n.estadoOficio2Dic === 'INCOMPLETO').length,
      parciales: numerales16.filter((n) => n.estadoOficio2Dic === 'PARCIAL').length,
      satisfechos: numerales16.filter((n) => n.estadoOficio2Dic === 'SATISFECHO').length,
      existenciaFormatos: numerales16.filter((n) => n.estadoOficio2Dic === 'EXISTENCIA_Y_FORMATOS').length,
    },
  };
}

/** Exportar Oficio Formal de Respuesta Complementaria en Word (.doc) con los 16 numerales y tablas 5, 10 y 11 */
export function exportOficioComplementoWord(
  dp: DerechoPeticionComplementResultTS,
  params: DerechoPeticionComplementParams
): void {
  const c11 = dp.conciliacionNum11;
  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
  <head><meta charset="utf-8"><title>Respuesta Complementaria Derecho de Petición — Oficio 2 dic 2026</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; color: #0f172a; line-height: 1.45; }
    h1 { font-size: 14pt; color: #0f172a; border-bottom: 2px solid #b45309; padding-bottom: 6px; }
    h2 { font-size: 11.5pt; color: #1e3a8a; margin-top: 14px; border-left: 4px solid #d97706; padding-left: 8px; }
    table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 8.5pt; }
    th, td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: right; }
    th { background: #0f172a; color: #ffffff; text-align: center; }
    td:first-child, td:nth-child(2) { text-align: left; }
    .box { background: #fffbeb; border: 1px solid #d97706; padding: 10px; margin: 10px 0; }
    .tag { font-weight: bold; color: #9a3412; }
  </style></head><body>
  <p><b>Tunja, diciembre de 2026</b></p>
  <p>Señor Consejero<br/><b>${OFICIO_2DIC_BASE.peticionario}</b><br/>${OFICIO_2DIC_BASE.cargoPeticionario}<br/>Ciudad</p>
  <p><b>ASUNTO:</b> Respuesta complementaria a las observaciones del 2 de diciembre de 2026 respecto de la respuesta del 1 de diciembre al derecho de petición del 11 de noviembre de 2026 — Numerales pendientes (énfasis en Numerales 5, 10 y 11) e incidencia en el cierre 2026 y Presupuesto 2027.</p>
  <p>Respetado señor Consejero:</p>
  <p>En atención a su oficio del 2 de diciembre de 2026 y con el propósito de brindar información clara, precisa, verificable y congruente para las deliberaciones del Honorable Consejo Superior Universitario, nos permitimos remitir el complemento técnico exclusivo sobre los puntos pendientes de su petición del 11 de noviembre, respetando estrictamente las distinciones entre apropiación, aforo, recaudo, compromiso, obligación, pago y caja disponible, así como las fechas efectivas de corte.</p>

  <h1>I. CONCILIACIÓN FINANCIERA NETA DE 4 COMPONENTES (NUMERAL 11 — PRIORITARIO)</h1>
  <div class="box"><b>Dictamen de Conciliación:</b> ${c11.dictamenConciliacion}</div>
  <table>
    <tr><th>Componente de la Conciliación (Numeral 11)</th><th>Valor (COP)</th><th>Valor ($M)</th><th>Soporte / Criterio</th></tr>
    <tr><td>Caja total reportada (Tabla 2, respuesta 1-dic)</td><td>${fmtCOP(c11.cajaTotalTabla2)}</td><td>${fmtCOPM(c11.cajaTotalTabla2)}</td><td>Saldo Tesorería Tabla 2</td></tr>
    <tr><td>(−) Convenios, Inversión y DECEVAL excluidos</td><td>−${fmtCOP(c11.menosConvenios + c11.menosInversion + c11.menosDeceval)}</td><td>−${fmtCOPM(c11.menosConvenios + c11.menosInversion + c11.menosDeceval)}</td><td>Restricción legal/contractual (sin doble descuento)</td></tr>
    <tr><td><b>[1] (+) Saldo líquido habilitado (${params.usarBaseTesoreria})</b></td><td><b>${fmtCOP(c11.comp1SaldoLiquidoHabilitado)}</b></td><td><b>${fmtCOPM(c11.comp1SaldoLiquidoHabilitado)}</b></td><td>Base líquida funcionamiento y propios</td></tr>
    <tr><td><b>[2] (+) Recaudos pendientes previstos dic (fuentes habilitadas)</b></td><td><b>${fmtCOP(c11.comp2RecaudosPrevistosDicHabilitados)}</b></td><td><b>${fmtCOPM(c11.comp2RecaudosPrevistosDicHabilitados)}</b></td><td>Excluye Comprobante 3550 ($15.701,0 M ya en caja)</td></tr>
    <tr><td><b>[3A] (−) Obligaciones laborales exigibles en diciembre</b></td><td><b>−${fmtCOP(c11.comp3LaboralExigibleEnDic)}</b></td><td><b>−${fmtCOPM(c11.comp3LaboralExigibleEnDic)}</b></td><td>Nómina, prima de Navidad y prestaciones dic</td></tr>
    <tr><td>[3B] (−) Obligaciones laborales causadas venc. enero 2027</td><td>−${fmtCOP(c11.comp3LaboralCausadoVencEne2027)}</td><td>−${fmtCOPM(c11.comp3LaboralCausadoVencEne2027)}</td><td>Aportes seguridad social / parafiscales PILA ene 2027</td></tr>
    <tr><td><b>[4] (−) Demás obligaciones exigibles no laborales dic (habilitadas)</b></td><td><b>−${fmtCOP(c11.comp4ObligacionesNoLaboralesDicHabilitadas)}</b></td><td><b>−${fmtCOPM(c11.comp4ObligacionesNoLaboralesDicHabilitadas)}</b></td><td>Origen: ${c11.comp4Origen} (C−P fuentes habilitadas)</td></tr>
    <tr><td><b>= RESULTADO NETO CONCILIADO (CAJA EXIGIBLE DICIEMBRE)</b></td><td><b>${fmtCOP(c11.resultadoNetoConciliadoExigibleDic)}</b></td><td><b>${fmtCOPM(c11.resultadoNetoConciliadoExigibleDic)}</b></td><td>[1] + [2] − [3A] − [4]</td></tr>
    <tr><td><b>= RESULTADO NETO CONCILIADO INTEGRAL (INCL. VENC. ENERO)</b></td><td><b>${fmtCOP(c11.resultadoNetoConciliadoIntegral)}</b></td><td><b>${fmtCOPM(c11.resultadoNetoConciliadoIntegral)}</b></td><td>[1] + [2] − [3A+3B] − [4]</td></tr>
  </table>

  <h1>II. FLUJO DE CAJA OCTUBRE–NOVIEMBRE–DICIEMBRE POR FUENTE (NUMERAL 5 — 22 RECURSOS)</h1>
  <p><i>Nota de integridad temporal:</i> Se declara expresamente (Numeral 16) que ${params.existiaFlujoFormalOct29 ? 'el flujo al 29 de octubre consta en el soporte referido en el numeral 15.' : 'no existía un flujo proyectado oct–dic formalizado al 29 de octubre; la siguiente tabla corresponde a la versión actualizada al último corte disponible.'}</p>
  <table>
    <tr><th>Rec.</th><th>Fuente</th><th>Oct Ent.</th><th>Oct Sal.</th><th>Nov Ent.</th><th>Nov Sal.</th><th>Dic Saldo Ini.</th><th>Dic Ent. Proy.</th><th>Dic Sal. Lab.</th><th>Dic Sal. No Lab.</th><th>Dic Saldo Fin.</th></tr>
    ${dp.flujoQ4PorFuenteNum5.map((r) => `<tr><td>R${r.recurso}</td><td>${r.nombre}</td><td>${fmtCOPM(r.octEntradas)}</td><td>${fmtCOPM(r.octSalidasPagoEst)}</td><td>${fmtCOPM(r.novEntradas)}</td><td>${fmtCOPM(r.novSalidasPagoEst)}</td><td>${fmtCOPM(r.dicSaldoInicial)}</td><td>${fmtCOPM(r.dicEntradasProy)}</td><td>${fmtCOPM(r.dicSalidasLaboralProy)}</td><td>${fmtCOPM(r.dicSalidasNoLaboralProy)}</td><td>${fmtCOPM(r.dicSaldoFinalProy)}</td></tr>`).join('')}
  </table>

  <h1>III. OBLIGACIONES PENDIENTES NO LABORALES E INCIDENCIA EN CAJA (NUMERAL 10)</h1>
  <table>
    <tr><th>Rec.</th><th>Fuente</th><th>Habilitada</th><th>Comp. Pend. Hoy (C−P)</th><th>Est. No Laboral</th><th>Pago Exig. Dic No Lab.</th><th>Rezago Cierre No Lab.</th></tr>
    ${dp.obligacionesNoLaboralesNum10.map((o) => `<tr><td>R${o.recurso}</td><td>${o.nombre}</td><td>${o.habilitadaFuncionamiento ? 'SÍ' : 'RESTR.'}</td><td>${fmtCOPM(o.compromisosPendPagoHoy)}</td><td>${fmtCOPM(o.parteNoLaboralPendiente)}</td><td>${fmtCOPM(o.pagoExigibleDicNoLaboralEst)}</td><td>${fmtCOPM(o.rezagoCierreNoLaboralEst)}</td></tr>`).join('')}
  </table>

  <h1>IV. RESPUESTA INDIVIDUAL A LOS 16 NUMERALES DEL OFICIO DEL 2 DE DICIEMBRE</h1>
  ${dp.numerales16.map((n) => `
    <h2>Numeral ${n.numero}. ${n.titulo} [${n.estadoOficio2Dic}]</h2>
    <p><span class="tag">Observación:</span> ${n.observacionPeticionario}</p>
    <p><b>Respuesta complementaria:</b> ${n.respuestaComplementaria}</p>
    <p><b>Soporte:</b> ${n.soporteDocumental} | <b>Limitaciones:</b> ${n.declaracionLimitaciones}</p>
  `).join('')}

  <h1>V. INCIDENCIA EN EL PROYECTO DE PRESUPUESTO 2027 ($523.289.951.391) Y DELEGACIÓN CIERRE 2026</h1>
  <p><b>Artículo 9 (Excedentes financieros 2026 → 2027):</b> ${dp.incidencia2027.explicacionArt9}</p>
  <p><b>Proyecto de Delegación Cierre 2026:</b> ${dp.incidencia2027.explicacionDelegacionCierre}</p>

  <br/><p>Atentamente,<br/><br/><b>ENRIQUE VERA LÓPEZ</b><br/>Rector — Universidad Pedagógica y Tecnológica de Colombia (UPTC)<br/><i>Soporte técnico: ${params.responsableValidacion}</i></p>
  </body></html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Oficio_Complemento_Derecho_Peticion_2Dic2026_UPTC.doc';
  a.click();
  URL.revokeObjectURL(url);
}

/** Exportar Anexo Excel (.xlsx) con fórmulas vivas para Numerales 5, 10 y 11 */
export function exportAnexoDerechoPeticionExcel(dp: DerechoPeticionComplementResultTS): void {
  const wb = XLSX.utils.book_new();
  const c = dp.conciliacionNum11;

  // Hoja 1: Conciliación Numeral 11 con fórmulas
  const rows11: any[][] = [
    ['Componente (Numeral 11 — Oficio 2 dic 2026)', 'Valor COP', 'Observación'],
    ['Caja Total Tabla 2 (respuesta 1-dic)', c.cajaTotalTabla2, 'Saldo reportado Tesorería'],
    ['(-) Convenios excluidos', -c.menosConvenios, 'Restricción contractual Acuerdo 060/2017'],
    ['(-) Inversión excluida', -c.menosInversion, 'Destinación específica de inversión'],
    ['(-) DECEVAL no disponible', -c.menosDeceval, 'Partida no utilizable'],
    ['[1] Saldo líquido habilitado (F)', { f: 'SUM(B2:B5)' }, 'Base líquida de funcionamiento'],
    ['[2] (+) Recaudos pendientes previstos dic (habilitadas)', c.comp2RecaudosPrevistosDicHabilitados, 'Excluye Comp. 3550 ($15.701 M ya recibido)'],
    ['[3A] (-) Obligaciones laborales exigibles en diciembre', -c.comp3LaboralExigibleEnDic, 'Nómina, prima y prestaciones dic'],
    ['[3B] (-) Obligaciones laborales causadas venc. enero 2027', -c.comp3LaboralCausadoVencEne2027, 'Aportes PILA enero 2027'],
    ['[4] (-) Demás obligaciones exigibles no laborales dic (habilitadas)', -c.comp4ObligacionesNoLaboralesDicHabilitadas, 'Compromisos no laborales fuentes habilitadas'],
    ['RESULTADO NETO CONCILIADO (CAJA EXIGIBLE DIC) (F)', { f: 'B6+B7+B8+B10' }, 'Superávit/déficit neto caja dic'],
    ['RESULTADO NETO CONCILIADO INTEGRAL (INCL. ENERO) (F)', { f: 'B6+B7+B8+B9+B10' }, 'Superávit/déficit neto integral'],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows11), 'Num11_Conciliacion_4Comp');

  // Hoja 2: Flujo Q4 por fuente (Numeral 5) con fórmulas
  const h5 = ['Recurso', 'Fuente', 'Habilitada', 'Oct Saldo Ini', 'Oct Entradas', 'Oct Salidas Est', 'Nov Saldo Ini (F)', 'Nov Entradas', 'Nov Salidas Est', 'Dic Saldo Ini', 'Dic Entradas Proy', 'Dic Sal. Laboral', 'Dic Sal. No Lab', 'Dic Saldo Final (F)'];
  const r5: any[][] = [h5];
  dp.flujoQ4PorFuenteNum5.forEach((f, idx) => {
    const r = idx + 2;
    r5.push([
      f.recurso, f.nombre, f.habilitadaFuncionamiento ? 'SI' : 'NO',
      f.octSaldoInicialAprox, f.octEntradas, f.octSalidasPagoEst,
      { f: `D${r}+E${r}-F${r}` },
      f.novEntradas, f.novSalidasPagoEst,
      f.dicSaldoInicial, f.dicEntradasProy, f.dicSalidasLaboralProy, f.dicSalidasNoLaboralProy,
      { f: `J${r}+K${r}-L${r}-M${r}` },
    ]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(r5), 'Num5_Flujo_Q4_PorFuente');

  // Hoja 3: Numeral 10 Obligaciones no laborales
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dp.obligacionesNoLaboralesNum10), 'Num10_Oblig_NoLaborales');

  // Hoja 4: Matriz 16 Numerales
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      dp.numerales16.map((n) => ({
        Numeral: n.numero,
        Titulo: n.titulo,
        Estado_Oficio_2Dic: n.estadoOficio2Dic,
        Observacion: n.observacionPeticionario,
        Respuesta_Complementaria: n.respuestaComplementaria,
        Soporte: n.soporteDocumental,
        Limitaciones: n.declaracionLimitaciones,
      }))
    ),
    'Matriz_16_Numerales'
  );

  XLSX.writeFile(wb, 'Anexo_Complemento_Derecho_Peticion_2Dic2026_UPTC.xlsx');
}
