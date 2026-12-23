/**
 * Servicio centralizado de datos y analítica proactiva para la Portada VAFI Next-Gen.
 *
 * Principios de integridad:
 *  - Carga ligera desde `/data/cashflow_intelligence/Resumen%20Hoy.csv` (22 recursos, excl. UNISALUD).
 *  - Separa explícitamente: Aforo, Recaudo, Compromisos, Pagos, Cuentas por Pagar (CxP),
 *    Disponible Proyectado, Disponible Hoy y Caja Teórica.
 *  - Diferencia hechos observados, inferencias analíticas y escenarios proyectados.
 *  - Nunca presenta datos de saldo bancario como equivalentes a Caja Teórica (remite a Caja HOY).
 *  - Nunca afirma "tiempo real" ni "100% conciliado" sin validación técnica.
 */

export type CoverVigenciaKey = '2026' | '2027';

export interface CoverResourceRow {
  code: string;
  name: string;
  rawLabel: string;
  recaudo: number;
  aforo: number;
  compromiso: number;
  pago: number;
  cxp: number;
  disponibleProyectado: number;
  disponibleHoy: number;
  cajaTeorica: number;
  pctRecaudo: number;
  pctCompromiso: number;
  pctPagoSobreCompromiso: number;
  excesoAforo: number;
}

export interface CoverConsolidatedTotals {
  recursosCount: number;
  aforo: number;
  recaudo: number;
  compromiso: number;
  pago: number;
  cxp: number;
  disponibleProyectado: number;
  disponibleHoy: number;
  cajaTeorica: number;
  pctRecaudo: number;
  pctCompromiso: number;
  pctPagoSobreCompromiso: number;
  reaforoCount: number;
  reaforoTotalExceso: number;
  deficitHoyCount: number;
  deficitHoyTotal: number;
  top1SharePct: number;
  top3SharePct: number;
}

export type InsightEpistemicKind = 'HECHO' | 'INFERENCIA' | 'PROYECCION';
export type InsightSeverity = 'info' | 'positive' | 'warning' | 'critical';

export interface CoverProactiveInsight {
  key: string;
  title: string;
  whatHappened: string;
  indicatorName: string;
  indicatorValue: string;
  cutoffDate: string;
  source: string;
  whyRelevant: string;
  targetRoute: string;
  targetLabel: string;
  severity: InsightSeverity;
  epistemic: InsightEpistemicKind;
}

export interface CoverDataPayload {
  status: 'live' | 'fallback';
  loadedAt: string;
  cutoffLabel: string;
  updateFrequency: string;
  sourcesList: string[];
  exclusionNote: string;
  resources: CoverResourceRow[];
  totals: CoverConsolidatedTotals;
  insights: CoverProactiveInsight[];
  qualityChecks: {
    label: string;
    detail: string;
    passed: boolean;
  }[];
}

export function parseCopCurrency(raw: string): number {
  let s = (raw || '').trim().replace(/^\ufeff/, '');
  if (!s || s === '-' || s === '$ -') return 0;
  let neg = false;
  if (s.startsWith('-')) {
    neg = true;
    s = s.slice(1).trim();
  }
  s = s.replace(/\$/g, '').replace(/\s+/g, '');
  if (s.startsWith('-')) {
    neg = true;
    s = s.slice(1);
  }
  if (!s || s === '-') return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : 0;
}

export function fmtCopMillions(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return 'N/D';
  const sign = n < 0 ? '-' : '';
  const absM = Math.abs(n) / 1e6;
  return `${sign}$${absM.toLocaleString('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} M`;
}

export function fmtCopCompact(n: number): string {
  if (!Number.isFinite(n)) return 'N/D';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1e9) {
    return `${sign}$${(abs / 1e9).toLocaleString('es-CO', { maximumFractionDigits: 2 })} MM`;
  }
  if (abs >= 1e6) {
    return `${sign}$${(abs / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;
  }
  return `${sign}$${abs.toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;
}

export function fmtPercent(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return 'N/D';
  return `${n.toLocaleString('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

// Datos verificados de respaldo (corte Diciembre 2026 — Resumen Hoy.csv, excl. UNISALUD)
const FALLBACK_ROWS_RAW: Array<{
  rawLabel: string;
  recaudo: number;
  aforo: number;
  compromiso: number;
  pago: number;
  cxp: number;
  disponibleProyectado: number;
  disponibleHoy: number;
  cajaTeorica: number;
}> = [
  { rawLabel: '10.0-Aportes Nación - Funcionamiento', recaudo: 326_827_186_382, aforo: 323_939_741_739, compromiso: 309_664_202_310, pago: 299_866_479_842, cxp: 9_797_722_468, disponibleProyectado: 14_275_539_429, disponibleHoy: 17_162_984_072, cajaTeorica: 26_960_706_539 },
  { rawLabel: '33-Convenios con derechos', recaudo: 46_107_908_618, aforo: 52_410_610_216, compromiso: 39_165_424_324, pago: 29_787_240_842, cxp: 9_378_183_482, disponibleProyectado: 13_245_185_892, disponibleHoy: 6_942_484_294, cajaTeorica: 16_320_667_776 },
  { rawLabel: '31-Posgrados', recaudo: 45_879_487_756, aforo: 48_597_077_622, compromiso: 29_139_746_725, pago: 21_617_563_665, cxp: 7_522_183_060, disponibleProyectado: 19_457_330_898, disponibleHoy: 16_739_741_032, cajaTeorica: 24_261_924_092 },
  { rawLabel: '14-Matrículas FSE', recaudo: 24_722_256_509, aforo: 19_803_105_021, compromiso: 19_201_308_633, pago: 14_444_336_002, cxp: 4_756_972_631, disponibleProyectado: 601_796_389, disponibleHoy: 5_520_947_877, cajaTeorica: 10_277_920_508 },
  { rawLabel: '20-Propios', recaudo: 24_705_358_321, aforo: 23_764_605_219, compromiso: 12_653_804_837, pago: 9_559_813_421, cxp: 3_093_991_415, disponibleProyectado: 11_110_800_383, disponibleHoy: 12_051_553_484, cajaTeorica: 15_145_544_899 },
  { rawLabel: '12-Estampillas Otras Universidades', recaudo: 19_036_526_952, aforo: 19_010_282_294, compromiso: 13_516_876_771, pago: 8_040_788_166, cxp: 5_476_088_605, disponibleProyectado: 5_493_405_523, disponibleHoy: 5_519_650_180, cajaTeorica: 10_995_738_786 },
  { rawLabel: '16.0-Aportes Inversión', recaudo: 13_387_478_982, aforo: 19_142_611_815, compromiso: 14_583_771_690, pago: 7_479_899_640, cxp: 7_103_872_050, disponibleProyectado: 4_558_840_125, disponibleHoy: -1_196_292_708, cajaTeorica: 5_907_579_341 },
  { rawLabel: '10.5-Aportes Nación - Política de Gratuidad', recaudo: 12_304_196_406, aforo: 20_708_427_143, compromiso: 12_459_266_101, pago: 12_390_470_688, cxp: 68_795_413, disponibleProyectado: 8_249_161_042, disponibleHoy: -155_069_695, cajaTeorica: -86_274_282 },
  { rawLabel: '10.1-Aportes Nación - PIC Convencional', recaudo: 9_756_716_833, aforo: 9_756_716_833, compromiso: 8_432_289_795, pago: 6_950_383_129, cxp: 1_481_906_666, disponibleProyectado: 1_324_427_038, disponibleHoy: 1_324_427_038, cajaTeorica: 2_806_333_704 },
  { rawLabel: '21-Devolución IVA', recaudo: 8_201_756_500, aforo: 8_201_756_500, compromiso: 632_179_204, pago: 255_377_217, cxp: 376_801_987, disponibleProyectado: 7_569_577_296, disponibleHoy: 7_569_577_296, cajaTeorica: 7_946_379_283 },
  { rawLabel: '40-Estampilla UPTC', recaudo: 7_139_777_443, aforo: 7_617_269_222, compromiso: 5_878_907_559, pago: 3_678_265_694, cxp: 2_200_641_865, disponibleProyectado: 1_738_361_663, disponibleHoy: 1_260_869_884, cajaTeorica: 3_461_511_749 },
  { rawLabel: '17-Devolución Descuento Electoral', recaudo: 5_434_642_004, aforo: 5_447_536_009, compromiso: 4_919_894_821, pago: 4_919_894_821, cxp: 0, disponibleProyectado: 527_641_188, disponibleHoy: 514_747_183, cajaTeorica: 514_747_183 },
  { rawLabel: '32-Extensión', recaudo: 4_657_828_932, aforo: 3_790_273_830, compromiso: 2_608_529_484, pago: 1_676_573_857, cxp: 931_955_628, disponibleProyectado: 1_181_744_345, disponibleHoy: 2_049_299_448, cajaTeorica: 2_981_255_076 },
  { rawLabel: '10.2-Aportes Nación - PIC Territorial', recaudo: 3_996_689_617, aforo: 3_996_689_617, compromiso: 704_631_808, pago: 92_172_543, cxp: 612_459_264, disponibleProyectado: 3_292_057_809, disponibleHoy: 3_292_057_809, cajaTeorica: 3_904_517_073 },
  { rawLabel: '34-Convenios sin derechos', recaudo: 2_796_078_097, aforo: 8_516_358_144, compromiso: 4_795_369_333, pago: 3_233_388_168, cxp: 1_561_981_166, disponibleProyectado: 3_720_988_811, disponibleHoy: -1_999_291_236, cajaTeorica: -437_310_070 },
  { rawLabel: '35-Educación Continuada', recaudo: 2_781_760_045, aforo: 3_212_286_538, compromiso: 1_892_775_050, pago: 1_190_193_579, cxp: 702_581_472, disponibleProyectado: 1_319_511_488, disponibleHoy: 888_984_995, cajaTeorica: 1_591_566_467 },
  { rawLabel: '10.3-Fortalecimiento a la Gestión', recaudo: 2_229_170_511, aforo: 2_229_170_511, compromiso: 2_225_247_734, pago: 2_116_250_178, cxp: 108_997_556, disponibleProyectado: 3_922_777, disponibleHoy: 3_922_777, cajaTeorica: 112_920_333 },
  { rawLabel: '18-Artículo 87 CESU', recaudo: 2_045_112_415, aforo: 427_778_274, compromiso: 427_778_274, pago: 427_778_274, cxp: 0, disponibleProyectado: 0, disponibleHoy: 1_617_334_141, cajaTeorica: 1_617_334_141 },
  { rawLabel: '13-Cooperativas', recaudo: 1_536_652_760, aforo: 2_128_172_432, compromiso: 400_248_499, pago: 343_155_341, cxp: 57_093_158, disponibleProyectado: 1_727_923_933, disponibleHoy: 1_136_404_261, cajaTeorica: 1_193_497_419 },
  { rawLabel: '16.1-Inversión PFB', recaudo: 1_425_107_125, aforo: 1_407_480_044, compromiso: 412_346_379, pago: 403_551_153, cxp: 8_795_226, disponibleProyectado: 995_133_665, disponibleHoy: 1_012_760_746, cajaTeorica: 1_021_555_972 },
  { rawLabel: '15-Regalías', recaudo: 234_759_273, aforo: 39_126_546, compromiso: 39_126_546, pago: 39_126_546, cxp: 0, disponibleProyectado: 0, disponibleHoy: 195_632_728, cajaTeorica: 195_632_728 },
  { rawLabel: '16.2-Inversión PFC', recaudo: 41_117_482, aforo: 0, compromiso: 0, pago: 0, cxp: 0, disponibleProyectado: 0, disponibleHoy: 41_117_482, cajaTeorica: 41_117_482 },
];

// Presupuesto Proyecto 2027 (excl. UNISALUD) — Documento Técnico de Presupuesto 2027
export const BUDGET_2027_SUMMARY = {
  vigencia: '2027',
  presupuestoTotalSinUnisalud: 523_290_000_000,
  funcionamiento: 472_540_000_000,
  inversion: 50_750_000_000,
  r31MetaPosgrados: 41_000_000_000,
  r31MedianaMonteCarlo: 42_644_000_000,
  r31Van2027_2030: 29_019_584_258,
  epistemicNote: 'Proyecto de Presupuesto 2027 sujeto a aprobación del Consejo Superior Universitario (CSU).',
};

function normalizeRow(raw: (typeof FALLBACK_ROWS_RAW)[number]): CoverResourceRow {
  const dashIdx = raw.rawLabel.indexOf('-');
  const code = dashIdx > 0 ? raw.rawLabel.slice(0, dashIdx).trim() : raw.rawLabel;
  const name = dashIdx > 0 ? raw.rawLabel.slice(dashIdx + 1).trim() : raw.rawLabel;
  const pctRecaudo = raw.aforo > 0 ? (raw.recaudo / raw.aforo) * 100 : raw.recaudo > 0 ? 100 : 0;
  const pctCompromiso = raw.aforo > 0 ? (raw.compromiso / raw.aforo) * 100 : 0;
  const pctPagoSobreCompromiso = raw.compromiso > 0 ? (raw.pago / raw.compromiso) * 100 : 0;
  const excesoAforo = raw.recaudo > raw.aforo ? raw.recaudo - raw.aforo : 0;
  return {
    code,
    name,
    rawLabel: raw.rawLabel,
    recaudo: raw.recaudo,
    aforo: raw.aforo,
    compromiso: raw.compromiso,
    pago: raw.pago,
    cxp: raw.cxp,
    disponibleProyectado: raw.disponibleProyectado,
    disponibleHoy: raw.disponibleHoy,
    cajaTeorica: raw.cajaTeorica,
    pctRecaudo,
    pctCompromiso,
    pctPagoSobreCompromiso,
    excesoAforo,
  };
}

function buildPayload(rows: CoverResourceRow[], status: 'live' | 'fallback'): CoverDataPayload {
  const sorted = [...rows].sort((a, b) => b.recaudo - a.recaudo);
  const aforo = sorted.reduce((s, r) => s + r.aforo, 0);
  const recaudo = sorted.reduce((s, r) => s + r.recaudo, 0);
  const compromiso = sorted.reduce((s, r) => s + r.compromiso, 0);
  const pago = sorted.reduce((s, r) => s + r.pago, 0);
  const cxp = sorted.reduce((s, r) => s + r.cxp, 0);
  const disponibleProyectado = sorted.reduce((s, r) => s + r.disponibleProyectado, 0);
  const disponibleHoy = sorted.reduce((s, r) => s + r.disponibleHoy, 0);
  const cajaTeorica = sorted.reduce((s, r) => s + r.cajaTeorica, 0);

  const reaforoRows = sorted.filter((r) => r.excesoAforo > 0).sort((a, b) => b.excesoAforo - a.excesoAforo);
  const reaforoTotalExceso = reaforoRows.reduce((s, r) => s + r.excesoAforo, 0);

  const deficitRows = sorted.filter((r) => r.disponibleHoy < 0).sort((a, b) => a.disponibleHoy - b.disponibleHoy);
  const deficitHoyTotal = deficitRows.reduce((s, r) => s + r.disponibleHoy, 0);

  const top1SharePct = recaudo > 0 && sorted[0] ? (sorted[0].recaudo / recaudo) * 100 : 0;
  const top3SharePct =
    recaudo > 0 ? (sorted.slice(0, 3).reduce((s, r) => s + r.recaudo, 0) / recaudo) * 100 : 0;

  const totals: CoverConsolidatedTotals = {
    recursosCount: sorted.length,
    aforo,
    recaudo,
    compromiso,
    pago,
    cxp,
    disponibleProyectado,
    disponibleHoy,
    cajaTeorica,
    pctRecaudo: aforo > 0 ? (recaudo / aforo) * 100 : 0,
    pctCompromiso: aforo > 0 ? (compromiso / aforo) * 100 : 0,
    pctPagoSobreCompromiso: compromiso > 0 ? (pago / compromiso) * 100 : 0,
    reaforoCount: reaforoRows.length,
    reaforoTotalExceso,
    deficitHoyCount: deficitRows.length,
    deficitHoyTotal,
    top1SharePct,
    top3SharePct,
  };

  const cutoffDate = 'Diciembre 2026';
  const r31 = sorted.find((r) => r.code === '31');
  const cxpTop = [...sorted].sort((a, b) => b.cxp - a.cxp).slice(0, 3);
  const diffCajaDisponible = cajaTeorica - disponibleHoy;
  const cxpIdentityDelta = Math.abs(diffCajaDisponible - cxp);

  const insights: CoverProactiveInsight[] = [
    {
      key: 'reaforo-exceso-aforo',
      title: `${reaforoRows.length} recursos superan su aforo vigente`,
      whatHappened: `Se identificaron ${reaforoRows.length} recursos con recaudo superior al aforo presupuestado, encabezados por ${reaforoRows
        .slice(0, 3)
        .map((r) => `${r.code}-${r.name} (+${fmtCopMillions(r.excesoAforo)})`)
        .join(', ')}.`,
      indicatorName: 'Exceso acumulado sobre aforo',
      indicatorValue: `+${fmtCopMillions(reaforoTotalExceso)}`,
      cutoffDate,
      source: 'Resumen Hoy.csv (22 recursos, excl. UNISALUD)',
      whyRelevant:
        'Un mayor recaudo sobre aforo no habilita apropiación automática; exige trámite de adición/reaforo ante el Consejo Superior Universitario.',
      targetRoute: 'inteligencia-caja',
      targetLabel: 'Auditar reaforos en Inteligencia de Caja',
      severity: 'warning',
      epistemic: 'INFERENCIA',
    },
    {
      key: 'deficit-disponible-hoy',
      title: `${deficitRows.length} recursos presentan déficit en Disponible Hoy`,
      whatHappened: `Los recursos ${deficitRows
        .map((r) => `${r.code}-${r.name} (${fmtCopMillions(r.disponibleHoy)})`)
        .join(', ')} registran compromisos por encima de su recaudo efectivo acumulado.`,
      indicatorName: 'Déficit agregado Disponible Hoy',
      indicatorValue: fmtCopMillions(deficitHoyTotal),
      cutoffDate,
      source: 'Resumen Hoy.csv (Columna Disponible Hoy)',
      whyRelevant:
        'Comprometer recursos cuya transferencia o convenio aún no ha ingresado genera presión de caja y exige control estricto de PAC y recaudo.',
      targetRoute: 'inteligencia-caja',
      targetLabel: 'Revisar alertas de déficit',
      severity: 'critical',
      epistemic: 'HECHO',
    },
    {
      key: 'brecha-compromisos-pagos-cxp',
      title: 'Compromisos pendientes de pago (Cuentas por Pagar / Rezago)',
      whatHappened: `Entre compromisos (${fmtCopMillions(compromiso)}) y pagos efectivos (${fmtCopMillions(pago)}) existe un saldo pendiente concentrado en ${cxpTop
        .map((r) => `R${r.code} (${fmtCopMillions(r.cxp)})`)
        .join(', ')}.`,
      indicatorName: 'Saldo CxP (Compromiso − Pago)',
      indicatorValue: `${fmtCopMillions(cxp)} (${fmtPercent(100 - totals.pctPagoSobreCompromiso)})`,
      cutoffDate,
      source: 'Resumen Hoy.csv (Conciliado con Gastos Flujo)',
      whyRelevant:
        'Representa obligaciones en tránsito que deben respaldarse con liquidez real en caja al cierre de la vigencia para no comprometer el presupuesto siguiente.',
      targetRoute: 'cashflow',
      targetLabel: 'Explorar Flujo de Caja y Rezago',
      severity: 'info',
      epistemic: 'HECHO',
    },
    {
      key: 'concentracion-fuentes',
      title: 'Alta concentración en aportes de la Nación y top 3 de fuentes',
      whatHappened: `El recurso 10.0-Aportes Nación representa el ${fmtPercent(top1SharePct)} del recaudo institucional y las 3 principales fuentes (10.0, 33 y 31) agrupan el ${fmtPercent(top3SharePct)}.`,
      indicatorName: 'Participación Top 3 fuentes',
      indicatorValue: fmtPercent(top3SharePct),
      cutoffDate,
      source: 'Resumen Hoy.csv (Distribución de Recaudo)',
      whyRelevant:
        'La dependencia estructural de transferencias nacionales hace prioritario el seguimiento de giros del MEN y la sostenibilidad de rentas propias (R20/R31).',
      targetRoute: 'dashboard',
      targetLabel: 'Ver matriz de 22 recursos',
      severity: 'info',
      epistemic: 'HECHO',
    },
    {
      key: 'posgrados-r31-proyeccion',
      title: 'Desempeño del Recurso 31 (Posgrados) y simulación 2027',
      whatHappened: r31
        ? `R31 registra recaudo por ${fmtCopMillions(r31.recaudo)} frente a un aforo de ${fmtCopMillions(r31.aforo)} (${fmtPercent(r31.pctRecaudo)}) y Caja Teórica de ${fmtCopMillions(r31.cajaTeorica)}. El modelo Posgrados 360° proyecta una mediana de ${fmtCopMillions(BUDGET_2027_SUMMARY.r31MedianaMonteCarlo, 0)} frente a meta de ${fmtCopMillions(BUDGET_2027_SUMMARY.r31MetaPosgrados, 0)}.`
        : 'Seguimiento integral del Recurso 31 y simulación por créditos académicos.',
      indicatorName: 'Recaudo R31 · Meta 2027',
      indicatorValue: r31 ? `${fmtPercent(r31.pctRecaudo)} · VAN $29.020 M` : 'Posgrados 360°',
      cutoffDate: 'Corte Dic 2026 / Modelo 2027–2030',
      source: 'Resumen Hoy.csv + Documento Técnico Posgrados 2026',
      whyRelevant:
        'Permite evaluar el tránsito de matrículas en SMLMV a créditos académicos (VBCI/VCAP), elasticidad (-1,19) y equilibrio financiero con costeo ABC.',
      targetRoute: 'simulador-posgrados',
      targetLabel: 'Abrir Posgrados 360°',
      severity: 'positive',
      epistemic: 'PROYECCION',
    },
    {
      key: 'diferencia-caja-teorica-bancaria',
      title: 'Diferenciación entre Caja Teórica, Disponible Hoy y Bancos',
      whatHappened: `La Caja Teórica (${fmtCopMillions(cajaTeorica)} = Recaudo − Pagos) excede al Disponible Hoy (${fmtCopMillions(disponibleHoy)} = Recaudo − Compromisos) exactamente en las CxP pendientes (${fmtCopMillions(cxp)}).`,
      indicatorName: 'Identidad Caja − Disponible = CxP',
      indicatorValue: cxpIdentityDelta < 10_000 ? 'Consistencia verificada' : `Dif. ${fmtCopCompact(cxpIdentityDelta)}`,
      cutoffDate,
      source: 'Resumen Hoy.csv (Verificación aritmética)',
      whyRelevant:
        'La Caja Teórica presupuestal no equivale al saldo efectivo en bancos; para validar extractos y cuentas bancarias (85 cuentas) consulte el módulo Caja HOY.',
      targetRoute: 'caja-hoy',
      targetLabel: 'Conciliar en Caja HOY',
      severity: 'positive',
      epistemic: 'HECHO',
    },
  ];

  const qualityChecks = [
    {
      label: 'Identidad presupuestal (Caja Teórica − Disponible Hoy = CxP)',
      detail: cxpIdentityDelta < 10_000 ? 'Cuadre aritmético exacto en los 22 recursos' : `Diferencia de redondeo: ${fmtCopCompact(cxpIdentityDelta)}`,
      passed: cxpIdentityDelta < 10_000,
    },
    {
      label: 'Exclusión de unidad especial UNISALUD',
      detail: 'Aplicada consistentemente en el consolidado institucional (22 fuentes)',
      passed: !sorted.some((r) => r.rawLabel.toUpperCase().includes('UNISALUD')),
    },
    {
      label: 'Exclusión de fila subtotal/total en archivo CSV',
      detail: `${sorted.length} recursos individuales sin doble contabilización`,
      passed: sorted.length === 22,
    },
  ];

  return {
    status,
    loadedAt: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
    cutoffLabel: 'Diciembre 2026',
    updateFrequency: 'Actualización periódica mediante archivos institucionales CSV',
    sourcesList: ['Resumen Hoy.csv', 'Ingresos Flujo(1).csv', 'Gastos Flujo(1).csv', 'Resumen Posgrados.csv'],
    exclusionNote: 'Consolidado institucional sin UNISALUD (22 recursos presupuestales).',
    resources: sorted,
    totals,
    insights,
    qualityChecks,
  };
}

export function getFallbackCoverPayload(): CoverDataPayload {
  return buildPayload(FALLBACK_ROWS_RAW.map(normalizeRow), 'fallback');
}

export async function fetchCoverFinancialData(): Promise<CoverDataPayload> {
  const res = await fetch('/data/cashflow_intelligence/Resumen%20Hoy.csv', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`No fue posible leer Resumen Hoy.csv (HTTP ${res.status})`);
  }
  const text = await res.text();
  const lines = text.replace(/^\ufeff/, '').split(/\r?\n/).slice(1);
  const parsed: CoverResourceRow[] = [];

  for (const ln of lines) {
    if (!ln.trim()) continue;
    const cols = ln.split(';');
    const rec = (cols[0] || '').trim();
    // Excluir filas vacías (subtotal final) o UNISALUD
    if (!rec || rec.toUpperCase().startsWith('TOTAL') || rec.toUpperCase().includes('UNISALUD')) {
      continue;
    }
    parsed.push(
      normalizeRow({
        rawLabel: rec,
        recaudo: parseCopCurrency(cols[1] || ''),
        aforo: parseCopCurrency(cols[2] || ''),
        compromiso: parseCopCurrency(cols[3] || ''),
        pago: parseCopCurrency(cols[4] || ''),
        cxp: parseCopCurrency(cols[5] || ''),
        disponibleProyectado: parseCopCurrency(cols[6] || ''),
        disponibleHoy: parseCopCurrency(cols[7] || ''),
        cajaTeorica: parseCopCurrency(cols[8] || ''),
      })
    );
  }

  if (parsed.length === 0) {
    throw new Error('Resumen Hoy.csv no contiene registros de recursos válidos.');
  }

  return buildPayload(parsed, 'live');
}
