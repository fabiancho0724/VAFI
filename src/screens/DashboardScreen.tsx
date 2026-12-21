import { useState, useEffect, useMemo } from 'react';
import Papa from 'papaparse';
import {
  Download,
  Filter,
  Wallet,
  LayoutList,
  CheckCircle,
  AlertTriangle,
  PieChart as PieChartIcon,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Database,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ComposedChart,
  Bar,
  Line,
  LabelList,
} from 'recharts';
import {
  ALL_MONTHS_12,
  MONTH_LABELS_ES,
  RESOURCE_META,
  ResumenHoyRowTS,
  getInitialResumenHoy,
  normalizeResourceCodeTS,
  parseColombianNumberTS,
  parseUploadedResumenHoyCSV,
} from '../lib/cierreFiscal2026Engine';
import { getInitialDataset, CompactBudgetLine } from '../lib/cashFlowIntelligenceEngine';
import presupuestoInicial2026Raw from '../data/presupuestoInicial2026.json';

type MonthKey = (typeof ALL_MONTHS_12)[number];

interface ParsedIngresoLine {
  unidad: string;
  codigo: string;
  recurso: string;
  concepto: string;
  aforo: number;
  recaudoMensual: number;
  recaudoEfectivo: number;
  isBalance: boolean;
  monthly: Record<MonthKey, number>;
}

interface ParsedGastoLine {
  unidad: string;
  seccion: string;
  codigo: string;
  recurso: string;
  concepto: string;
  tipoGasto: string;
  apropiacion: number;
  compromiso: number;
  monthly: Record<MonthKey, number>;
}

const VALID_MACRO_INGRESOS = [
  'Aportes de la Nación',
  'Extensión y Posgrados',
  'Recursos Propios',
  'Estampilla Pro UPTC',
] as const;

const RECURSOS_ORDER: Record<string, string[]> = {
  'Aportes de la Nación': [
    '10.0', '10.1', '10.2', '10.3', '10.5',
    '12', '13', '14', '15',
    '16.0', '16.1', '16.2', '17', '18',
  ],
  'Extensión y Posgrados': ['31', '32', '33', '34', '35'],
  'Recursos Propios': ['20', '21'],
  'Estampilla Pro UPTC': ['40'],
};

const ALL_RESOURCES_ORDER = [
  ...RECURSOS_ORDER['Aportes de la Nación'],
  ...RECURSOS_ORDER['Recursos Propios'],
  ...RECURSOS_ORDER['Extensión y Posgrados'],
  ...RECURSOS_ORDER['Estampilla Pro UPTC'],
];

const MONTH_CSV_COLS: Record<MonthKey, string> = {
  ene: 'Valor ene',
  feb: 'Valor feb',
  mar: 'Valor mar',
  abr: 'Valor abr',
  may: 'Valor may',
  jun: 'Valor jun',
  jul: 'Valor jul',
  ago: 'Valor ago',
  sep: 'Valor sep',
  oct: 'Valor oct',
  nov: 'Valor nov',
  dic: 'Valor dic',
};

const DEFAULT_CUTOFF_LABEL = 'Diciembre 2026 (3 Fuentes)';

function getMacroIngresoGroup(code: string): (typeof VALID_MACRO_INGRESOS)[number] {
  if (code === '40') return 'Estampilla Pro UPTC';
  if (code === '20' || code === '21') return 'Recursos Propios';
  if (['31', '32', '33', '34', '35'].includes(code)) return 'Extensión y Posgrados';
  return 'Aportes de la Nación';
}

function classifyTipoGastoCCP(codigo: string): string {
  const c = (codigo || '').trim();
  if (c.startsWith('2.1.1')) return '2.1.1 Gastos de Personal';
  if (c.startsWith('2.1.2')) return '2.1.2 Gastos de Funcionamiento';
  if (c.startsWith('2.1.3')) return '2.1.3 Transferencias Corrientes';
  if (c.startsWith('2.1.8')) return '2.1.8 Tasas y Multas';
  if (c.startsWith('2.2')) return '2.2 Servicio de la Deuda';
  return '2.3 Gastos de Inversión';
}

function classifyPersonalSubgroup(codigo: string): string {
  const c = (codigo || '').trim();
  if (c.startsWith('2.1.1.01.01')) return 'Planta Permanente — Salarios y Primas';
  if (c.startsWith('2.1.1.01.02')) return 'Planta Permanente — Seguridad Social';
  if (c.startsWith('2.1.1.01.03')) return 'Planta Permanente — No Salariales / Vac.';
  if (c.startsWith('2.1.1.02.01')) return 'Docentes Ocasionales, Cátedra y Supern.';
  if (c.startsWith('2.1.1.02.02')) return 'Personal Temporal — Seguridad Social';
  if (c.startsWith('2.1.1.02.03')) return 'Personal Temporal — No Salariales / Vac.';
  return 'Otros Gastos de Personal';
}

function getResourceDisplayLabel(code: string, fallbackName?: string): string {
  if (fallbackName && fallbackName.trim()) return fallbackName.trim();
  const meta = RESOURCE_META[code];
  return meta ? `${code}-${meta.nombre}` : code;
}

function parseIngresosFlujoCSV(csvText: string): ParsedIngresoLine[] {
  const clean = csvText.replace(/^\ufeff/, '');
  const delim = clean.includes(';') ? ';' : ',';
  const parsed = Papa.parse<Record<string, string>>(clean, {
    header: true,
    delimiter: delim,
    skipEmptyLines: true,
  });

  const rows: ParsedIngresoLine[] = [];
  for (const r of parsed.data) {
    const unidad = String(r['Unidad'] || '').trim();
    const codigo = String(r['Codigo'] || r['Código'] || r['Código concepto'] || '').trim();
    const recRaw = String(r['Recurso'] || '').trim();
    const concepto = String(r['Concepto'] || '').trim();

    // Excluir filas vacías, totales sin recurso/unidad y UNISALUD (perímetro institucional)
    if (!unidad && !recRaw) continue;
    if (!recRaw || !codigo) continue;
    if (unidad.toUpperCase().includes('UNISALUD')) continue;

    const recurso = normalizeResourceCodeTS(recRaw);
    const aforo = parseColombianNumberTS(String(r['Valor aforo'] || '0'));

    const monthly = {} as Record<MonthKey, number>;
    let recaudoMensual = 0;
    for (const m of ALL_MONTHS_12) {
      const val = parseColombianNumberTS(String(r[MONTH_CSV_COLS[m]] || '0'));
      monthly[m] = val;
      recaudoMensual += val;
    }

    const isBalance =
      codigo.startsWith('1.2.10') ||
      concepto.toLowerCase().includes('recursos del balance');
    // Hallazgo BR-03: Recursos del Balance (1.2.10.*) tienen $0 en columnas mensuales Ene–Dic
    // porque corresponden a saldos incorporados incluidos en Resumen Hoy.
    const recaudoEfectivo = isBalance && recaudoMensual === 0 ? aforo : recaudoMensual;

    rows.push({
      unidad,
      codigo,
      recurso,
      concepto,
      aforo,
      recaudoMensual,
      recaudoEfectivo,
      isBalance,
      monthly,
    });
  }
  return rows;
}

function parseGastosFlujoCSV(csvText: string): ParsedGastoLine[] {
  const clean = csvText.replace(/^\ufeff/, '');
  const delim = clean.includes(';') ? ';' : ',';
  const parsed = Papa.parse<Record<string, string>>(clean, {
    header: true,
    delimiter: delim,
    skipEmptyLines: true,
  });

  const rows: ParsedGastoLine[] = [];
  for (const r of parsed.data) {
    const keys = Object.keys(r);
    const codigoKey = keys.find((k) => k.toLowerCase().includes('concepto') && (k.toLowerCase().includes('código') || k.toLowerCase().includes('codigo'))) || 'Código concepto';
    const recKey = keys.find((k) => k.toLowerCase().includes('recurso')) || 'Código recurso';

    const unidad = String(r['Unidad'] || '').trim();
    const seccion = String(r['Seccion'] || r['Sección'] || '').trim();
    const codigo = String(r[codigoKey] || '').trim();
    const recRaw = String(r[recKey] || '').trim();
    const concepto = String(r['Concepto'] || '').trim();

    if (!codigo || !recRaw) continue;
    if (unidad.toUpperCase().includes('UNISALUD')) continue;

    const recurso = normalizeResourceCodeTS(recRaw);
    const apropiacion = parseColombianNumberTS(String(r['Valor apropiacion'] || r['Valor apropiación'] || '0'));

    const monthly = {} as Record<MonthKey, number>;
    let compromiso = 0;
    for (const m of ALL_MONTHS_12) {
      const val = parseColombianNumberTS(String(r[MONTH_CSV_COLS[m]] || '0'));
      monthly[m] = val;
      compromiso += val;
    }

    rows.push({
      unidad,
      seccion,
      codigo,
      recurso,
      concepto,
      tipoGasto: classifyTipoGastoCCP(codigo),
      apropiacion,
      compromiso,
      monthly,
    });
  }
  return rows;
}

function buildFallbackFromDataset(): {
  resumenHoy: ResumenHoyRowTS[];
  ingresosLines: ParsedIngresoLine[];
  gastosLines: ParsedGastoLine[];
} {
  const resumenHoy = getInitialResumenHoy();
  const initial = getInitialDataset();
  const lines = (initial.budgetLines || []) as CompactBudgetLine[];

  const ingresosLines: ParsedIngresoLine[] = [];
  const gastosLines: ParsedGastoLine[] = [];

  for (const bl of lines) {
    if ((bl.u || '').toUpperCase().includes('UNISALUD')) continue;
    const recurso = normalizeResourceCodeTS(bl.r || '');
    const monthly = {} as Record<MonthKey, number>;
    let sumMes = 0;
    for (const m of ALL_MONTHS_12) {
      const val = ((bl.mCents && bl.mCents[m]) || 0) / 100;
      monthly[m] = val;
      sumMes += val;
    }

    if (bl.t === 'I') {
      const aforo = (bl.bCents || 0) / 100;
      const isBalance =
        Boolean(bl.bal) ||
        (bl.c || '').startsWith('1.2.10') ||
        (bl.n || '').toLowerCase().includes('recursos del balance');
      ingresosLines.push({
        unidad: bl.u || '',
        codigo: bl.c || '',
        recurso,
        concepto: bl.n || '',
        aforo,
        recaudoMensual: sumMes,
        recaudoEfectivo: isBalance && sumMes === 0 ? aforo : sumMes,
        isBalance,
        monthly,
      });
    } else if (bl.t === 'G') {
      gastosLines.push({
        unidad: bl.u || '',
        seccion: bl.s || '',
        codigo: bl.c || '',
        recurso,
        concepto: bl.n || '',
        tipoGasto: classifyTipoGastoCCP(bl.c || ''),
        apropiacion: (bl.bCents || 0) / 100,
        compromiso: sumMes,
        monthly,
      });
    }
  }

  return { resumenHoy, ingresosLines, gastosLines };
}

export function DashboardScreen({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [dataStage, setDataStage] = useState<'loading' | 'ready'>('loading');
  const [dataOrigin, setDataOrigin] = useState<'csv_live' | 'dataset_snapshot'>('csv_live');

  const [resumenHoy, setResumenHoy] = useState<ResumenHoyRowTS[]>([]);
  const [ingresosLines, setIngresosLines] = useState<ParsedIngresoLine[]>([]);
  const [gastosLines, setGastosLines] = useState<ParsedGastoLine[]>([]);

  const [filtroGeneralRecurso, setFiltroGeneralRecurso] = useState<string>('Todos');
  const [recursoFiltro, setRecursoFiltro] = useState<'Todos' | 'Recursos UPTC' | 'Recursos del Balance'>('Todos');
  const [expandedIngresoGroup, setExpandedIngresoGroup] = useState<string | null>(null);
  const [expandedRecursoItem, setExpandedRecursoItem] = useState<string | null>(null);
  const [expandedPieGroup, setExpandedPieGroup] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);
  const [expandedGastoCardGroup, setExpandedGastoCardGroup] = useState<string | null>(null);
  const [filtroReferencia, setFiltroReferencia] = useState<string>('Todas');
  const [filtroOperacionesLimit, setFiltroOperacionesLimit] = useState<string>('Top 5');
  const [personalMesesFiltro, setPersonalMesesFiltro] = useState<string[]>(['Todos']);

  // Índice de Presupuesto Inicial 2026 ($489.266,9 M) por recurso y concepto
  const { inicialByRecurso, inicialByRecConcept } = useMemo(() => {
    const byRec: Record<string, number> = {};
    const byRecConc: Record<string, number> = {};
    const items = presupuestoInicial2026Raw as Array<{ u?: string; c?: string; n?: string; r?: string; v?: number }>;
    for (const row of items) {
      const code = normalizeResourceCodeTS(row.r || '');
      const val = Number(row.v || 0);
      byRec[code] = (byRec[code] || 0) + val;
      const key = `${code}||${String(row.n || '').trim().toLowerCase()}`;
      byRecConc[key] = (byRecConc[key] || 0) + val;
    }
    return { inicialByRecurso: byRec, inicialByRecConcept: byRecConc };
  }, []);

  // Carga directa desde las 3 fuentes oficiales más recientes (Diciembre 2026, excl. UNISALUD)
  useEffect(() => {
    let cancelled = false;

    async function loadLatestSources() {
      try {
        const [rhRes, ingRes, gasRes] = await Promise.all([
          fetch('/data/cashflow_intelligence/Resumen%20Hoy.csv'),
          fetch('/data/cashflow_intelligence/Ingresos%20Flujo(1).csv'),
          fetch('/data/cashflow_intelligence/Gastos%20Flujo(1).csv'),
        ]);

        if (!rhRes.ok || !ingRes.ok || !gasRes.ok) {
          throw new Error('CSV fetch returned non-OK status');
        }

        const [rhText, ingText, gasText] = await Promise.all([
          rhRes.text(),
          ingRes.text(),
          gasRes.text(),
        ]);

        const parsedRh = parseUploadedResumenHoyCSV(rhText);
        if (parsedRh.error || parsedRh.rows.length === 0) {
          throw new Error(parsedRh.error || 'Resumen Hoy vacío');
        }

        const parsedIng = parseIngresosFlujoCSV(ingText);
        const parsedGas = parseGastosFlujoCSV(gasText);

        if (!cancelled) {
          setResumenHoy(parsedRh.rows);
          setIngresosLines(parsedIng);
          setGastosLines(parsedGas);
          setDataOrigin('csv_live');
          setDataStage('ready');
        }
      } catch (err) {
        console.warn('Fallo carga CSV en vivo, usando snapshot conciliado Diciembre 2026:', err);
        const fallback = buildFallbackFromDataset();
        if (!cancelled) {
          setResumenHoy(fallback.resumenHoy);
          setIngresosLines(fallback.ingresosLines);
          setGastosLines(fallback.gastosLines);
          setDataOrigin('dataset_snapshot');
          setDataStage('ready');
        }
      }

      // Sincronizar fecha de corte si en localStorage quedó una fecha obsoleta de agosto/octubre
      try {
        const currentSaved = localStorage.getItem('vafi_fechaCorte') || '';
        if (
          !currentSaved ||
          currentSaved.toLowerCase().includes('agosto') ||
          currentSaved.toLowerCase().includes('octubre')
        ) {
          localStorage.setItem('vafi_fechaCorte', DEFAULT_CUTOFF_LABEL);
          window.dispatchEvent(new Event('storage'));
        }
      } catch {
        // ignore storage errors
      }
    }

    loadLatestSources();
    return () => {
      cancelled = true;
    };
  }, []);

  // Lista ordenada de los 22 recursos oficiales para el selector del encabezado
  const resourceDropdownOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of resumenHoy) {
      map.set(r.recurso, getResourceDisplayLabel(r.recurso, r.nombre));
    }
    return Array.from(map.entries())
      .map(([codigo, nombre]) => ({ codigo, nombre }))
      .sort((a, b) => {
        const ia = ALL_RESOURCES_ORDER.indexOf(a.codigo);
        const ib = ALL_RESOURCES_ORDER.indexOf(b.codigo);
        return (ia >= 0 ? ia : 999) - (ib >= 0 ? ib : 999);
      });
  }, [resumenHoy]);

  // Subconjuntos filtrados por recurso global
  const filteredResumen = useMemo(() => {
    if (filtroGeneralRecurso === 'Todos') return resumenHoy;
    return resumenHoy.filter((r) => r.recurso === filtroGeneralRecurso);
  }, [resumenHoy, filtroGeneralRecurso]);

  const filteredIngresosLines = useMemo(() => {
    if (filtroGeneralRecurso === 'Todos') return ingresosLines;
    return ingresosLines.filter((r) => r.recurso === filtroGeneralRecurso);
  }, [ingresosLines, filtroGeneralRecurso]);

  const filteredGastosLines = useMemo(() => {
    if (filtroGeneralRecurso === 'Todos') return gastosLines;
    return gastosLines.filter((r) => r.recurso === filtroGeneralRecurso);
  }, [gastosLines, filtroGeneralRecurso]);

  // KPIs consolidados autoritativos desde Resumen Hoy.csv + Apropiación de Gastos Flujo(1).csv
  const kpis = useMemo(() => {
    const aforo = filteredResumen.reduce((s, r) => s + r.valor_aforo, 0);
    const recaudo = filteredResumen.reduce((s, r) => s + r.total_recaudo, 0);
    const compromiso = filteredResumen.reduce((s, r) => s + r.valor_compromiso, 0);
    const pago = filteredResumen.reduce((s, r) => s + r.valor_pago, 0);
    const cxp = filteredResumen.reduce((s, r) => s + r.compromisos_pendientes_pago, 0);
    const dispHoy = filteredResumen.reduce((s, r) => s + r.disp_hoy_recaudo, 0);
    const dispProy = filteredResumen.reduce((s, r) => s + r.disp_proy_aforo, 0);
    const cajaHoy = filteredResumen.reduce((s, r) => s + r.caja_presupuestal_teorica, 0);
    const apropiacionGastos = filteredGastosLines.reduce((s, g) => s + g.apropiacion, 0);
    const compromisoFlujo = filteredGastosLines.reduce((s, g) => s + g.compromiso, 0);

    return {
      aforoM: aforo / 1e6,
      recaudoM: recaudo / 1e6,
      compromisoM: compromiso / 1e6,
      pagoM: pago / 1e6,
      cxpM: cxp / 1e6,
      dispHoyM: dispHoy / 1e6,
      dispProyM: dispProy / 1e6,
      cajaHoyM: cajaHoy / 1e6,
      apropiacionM: apropiacionGastos / 1e6,
      compromisoFlujoM: compromisoFlujo / 1e6,
      recaudoPct: aforo > 0 ? (recaudo / aforo) * 100 : 0,
      compVsRecaudoPct: recaudo > 0 ? (compromiso / recaudo) * 100 : 0,
      pagoVsCompPct: compromiso > 0 ? (pago / compromiso) * 100 : 0,
      compVsApropPct: apropiacionGastos > 0 ? (compromisoFlujo / apropiacionGastos) * 100 : 0,
    };
  }, [filteredResumen, filteredGastosLines]);

  // Agrupación de Ingresos (4 Macro-Categorías -> Recursos -> Conceptos)
  const ingresosTiposGroups = useMemo(() => {
    const rhMap = new Map<string, ResumenHoyRowTS>();
    for (const r of filteredResumen) rhMap.set(r.recurso, r);

    const linesBySubFilter =
      recursoFiltro === 'Todos'
        ? filteredIngresosLines
        : recursoFiltro === 'Recursos del Balance'
          ? filteredIngresosLines.filter((l) => l.isBalance)
          : filteredIngresosLines.filter((l) => !l.isBalance);

    const groupNames = VALID_MACRO_INGRESOS.filter((gName) => {
      if (recursoFiltro === 'Todos') {
        return filteredResumen.some((r) => getMacroIngresoGroup(r.recurso) === gName);
      }
      return linesBySubFilter.some((l) => getMacroIngresoGroup(l.recurso) === gName);
    });

    return groupNames
      .map((groupName) => {
        const expectedOrder = RECURSOS_ORDER[groupName] || [];
        const recCodesSet = new Set<string>();

        if (recursoFiltro === 'Todos') {
          filteredResumen
            .filter((r) => getMacroIngresoGroup(r.recurso) === groupName)
            .forEach((r) => recCodesSet.add(r.recurso));
        } else {
          linesBySubFilter
            .filter((l) => getMacroIngresoGroup(l.recurso) === groupName)
            .forEach((l) => recCodesSet.add(l.recurso));
        }

        const recursosList = Array.from(recCodesSet)
          .map((recCode) => {
            const rhRow = rhMap.get(recCode);
            const recLines = linesBySubFilter.filter((l) => l.recurso === recCode);

            // Agrupar conceptos homónimos dentro del recurso (múltiples facultades/unidades)
            const conceptAgg = new Map<
              string,
              { name: string; inicial: number; aforo: number; recaudo: number; isBalance: boolean }
            >();

            for (const l of recLines) {
              const cName = l.concepto || l.codigo || 'Sin Concepto';
              const existing = conceptAgg.get(cName) || {
                name: cName,
                inicial: 0,
                aforo: 0,
                recaudo: 0,
                isBalance: l.isBalance,
              };
              existing.aforo += l.aforo;
              existing.recaudo += l.recaudoEfectivo;
              conceptAgg.set(cName, existing);
            }

            // Asignar Presupuesto Inicial 2026 por concepto (cuando no es Recursos del Balance)
            const conceptosList = Array.from(conceptAgg.values())
              .map((c) => {
                const initVal = c.isBalance
                  ? 0
                  : inicialByRecConcept[`${recCode}||${c.name.trim().toLowerCase()}`] || 0;
                const cAforoM = c.aforo / 1e6;
                const cRecaudoM = c.recaudo / 1e6;
                const cEjec = cAforoM > 0 ? (cRecaudoM / cAforoM) * 100 : cRecaudoM > 0 ? 100 : 0;
                return {
                  name: c.name,
                  inicial: initVal / 1e6,
                  aforo: cAforoM,
                  recaudo: cRecaudoM,
                  ejecucionPct: parseFloat(cEjec.toFixed(1)),
                };
              })
              .filter((c) => Math.abs(c.aforo) > 0.0001 || Math.abs(c.recaudo) > 0.0001 || Math.abs(c.inicial) > 0.0001)
              .sort((a, b) => b.recaudo - a.recaudo);

            // En modo 'Todos', los totales del recurso provienen exactamente de Resumen Hoy.csv
            const rInicial = recursoFiltro === 'Recursos del Balance' ? 0 : (inicialByRecurso[recCode] || 0) / 1e6;
            const rAforo =
              recursoFiltro === 'Todos' && rhRow
                ? rhRow.valor_aforo / 1e6
                : recLines.reduce((s, l) => s + l.aforo, 0) / 1e6;
            const rRecaudo =
              recursoFiltro === 'Todos' && rhRow
                ? rhRow.total_recaudo / 1e6
                : recLines.reduce((s, l) => s + l.recaudoEfectivo, 0) / 1e6;
            const rEjec = rAforo > 0 ? (rRecaudo / rAforo) * 100 : rRecaudo > 0 ? 100 : 0;

            return {
              code: recCode,
              name: getResourceDisplayLabel(recCode, rhRow?.nombre),
              inicial: rInicial,
              aforo: rAforo,
              recaudo: rRecaudo,
              ejecucionPct: parseFloat(rEjec.toFixed(1)),
              conceptos: conceptosList,
            };
          })
          .sort((a, b) => {
            const ia = expectedOrder.indexOf(a.code);
            const ib = expectedOrder.indexOf(b.code);
            return (ia >= 0 ? ia : 999) - (ib >= 0 ? ib : 999);
          });

        const tInicial = recursosList.reduce((s, r) => s + r.inicial, 0);
        const tAforo = recursosList.reduce((s, r) => s + r.aforo, 0);
        const tRecaudo = recursosList.reduce((s, r) => s + r.recaudo, 0);
        const ejecucionPct = tAforo > 0 ? parseFloat(((tRecaudo / tAforo) * 100).toFixed(1)) : 0;

        return {
          name: groupName,
          inicial: tInicial,
          aforo: tAforo,
          recaudo: tRecaudo,
          ejecucionPct,
          recursos: recursosList,
        };
      })
      .filter((g) => Math.abs(g.aforo) > 0.001 || Math.abs(g.recaudo) > 0.001 || Math.abs(g.inicial) > 0.001);
  }, [filteredResumen, filteredIngresosLines, recursoFiltro, inicialByRecurso, inicialByRecConcept]);

  // Agrupación de Gastos por Macro-Categoría CCP (Gastos Flujo(1).csv conciliado con pagos Resumen Hoy)
  const gastosTiposGroups = useMemo(() => {
    const rhMap = new Map<string, ResumenHoyRowTS>();
    for (const r of resumenHoy) rhMap.set(r.recurso, r);

    // Total de compromisos del archivo de flujo por recurso (para distribuir pagos exactos de Resumen Hoy)
    const flujoCompByRec = new Map<string, number>();
    for (const g of gastosLines) {
      flujoCompByRec.set(g.recurso, (flujoCompByRec.get(g.recurso) || 0) + g.compromiso);
    }

    const tipoMap = new Map<
      string,
      {
        name: string;
        apropiacion: number;
        compromiso: number;
        pagoEst: number;
        recursos: Map<string, { code: string; name: string; apropiacion: number; compromiso: number; pagoEst: number }>;
      }
    >();

    for (const g of filteredGastosLines) {
      const tipo = g.tipoGasto;
      if (!tipoMap.has(tipo)) {
        tipoMap.set(tipo, {
          name: tipo,
          apropiacion: 0,
          compromiso: 0,
          pagoEst: 0,
          recursos: new Map(),
        });
      }
      const bucket = tipoMap.get(tipo)!;
      const rhRow = rhMap.get(g.recurso);
      const flujoTotRec = flujoCompByRec.get(g.recurso) || 0;
      const pagoLine = rhRow && flujoTotRec > 0 ? (g.compromiso / flujoTotRec) * rhRow.valor_pago : 0;

      bucket.apropiacion += g.apropiacion;
      bucket.compromiso += g.compromiso;
      bucket.pagoEst += pagoLine;

      if (!bucket.recursos.has(g.recurso)) {
        bucket.recursos.set(g.recurso, {
          code: g.recurso,
          name: getResourceDisplayLabel(g.recurso, rhRow?.nombre),
          apropiacion: 0,
          compromiso: 0,
          pagoEst: 0,
        });
      }
      const rb = bucket.recursos.get(g.recurso)!;
      rb.apropiacion += g.apropiacion;
      rb.compromiso += g.compromiso;
      rb.pagoEst += pagoLine;
    }

    return Array.from(tipoMap.values())
      .map((t) => ({
        name: t.name,
        apropiacion: t.apropiacion / 1e6,
        compromiso: t.compromiso / 1e6,
        pago: t.pagoEst / 1e6,
        recursos: Array.from(t.recursos.values())
          .map((r) => ({
            name: r.name,
            apropiacion: r.apropiacion / 1e6,
            compromiso: r.compromiso / 1e6,
            pago: r.pagoEst / 1e6,
          }))
          .filter((r) => Math.abs(r.apropiacion) > 0.001 || Math.abs(r.compromiso) > 0.001)
          .sort((a, b) => b.compromiso - a.compromiso),
      }))
      .filter((t) => Math.abs(t.apropiacion) > 0.001 || Math.abs(t.compromiso) > 0.001)
      .sort((a, b) => b.compromiso - a.compromiso);
  }, [filteredGastosLines, gastosLines, resumenHoy]);

  // Ejecución de Operaciones / Principales Conceptos de Gasto (antes vacía — ahora en vivo desde Gastos Flujo(1).csv)
  const { opReferences, operacionesData, totalOpApropiacion, totalOpCompromiso } = useMemo(() => {
    const refs = Array.from(new Set(filteredGastosLines.map((g) => g.tipoGasto))).sort();

    const opMap = new Map<string, { name: string; apropiacion: number; compromiso: number }>();
    let tAprop = 0;
    let tComp = 0;

    for (const g of filteredGastosLines) {
      if (filtroReferencia !== 'Todas' && g.tipoGasto !== filtroReferencia) continue;
      const conceptName = g.concepto || g.codigo || 'Sin Concepto';
      const entry = opMap.get(conceptName) || { name: conceptName, apropiacion: 0, compromiso: 0 };
      entry.apropiacion += g.apropiacion / 1e6;
      entry.compromiso += g.compromiso / 1e6;
      opMap.set(conceptName, entry);
      tAprop += g.apropiacion / 1e6;
      tComp += g.compromiso / 1e6;
    }

    let data = Array.from(opMap.values())
      .filter((d) => d.apropiacion > 0.05 || d.compromiso > 0.05)
      .sort((a, b) => b.compromiso - a.compromiso)
      .map((item) => ({
        ...item,
        ejecucionPct: item.apropiacion > 0 ? Math.round((item.compromiso / item.apropiacion) * 100) : 0,
      }));

    if (filtroOperacionesLimit === 'Top 5') {
      data = data.slice(0, 5);
    } else if (filtroOperacionesLimit === 'Top 10') {
      data = data.slice(0, 10);
    }

    return {
      opReferences: refs,
      operacionesData: data,
      totalOpApropiacion: tAprop,
      totalOpCompromiso: tComp,
    };
  }, [filteredGastosLines, filtroReferencia, filtroOperacionesLimit]);

  // Gastos de Personal (2.1.1 — Ene a Dic 2026 desde Gastos Flujo(1).csv)
  const { personalGroups, personalTotalApropiacion } = useMemo(() => {
    const p211 = filteredGastosLines.filter((g) => g.codigo.startsWith('2.1.1'));
    const activeMonths: MonthKey[] = personalMesesFiltro.includes('Todos')
      ? [...ALL_MONTHS_12]
      : ALL_MONTHS_12.filter((m) => personalMesesFiltro.includes(MONTH_LABELS_ES[m]));

    const subMap = new Map<string, number>();
    let totalAprop = 0;

    for (const row of p211) {
      totalAprop += row.apropiacion;
      const label = classifyPersonalSubgroup(row.codigo);
      const val = activeMonths.reduce((s, m) => s + (row.monthly[m] || 0), 0);
      subMap.set(label, (subMap.get(label) || 0) + val);
    }

    const groups = Array.from(subMap.entries())
      .map(([name, value]) => ({ name, value }))
      .filter((g) => Math.abs(g.value) > 0)
      .sort((a, b) => b.value - a.value);

    return { personalGroups: groups, personalTotalApropiacion: totalAprop };
  }, [filteredGastosLines, personalMesesFiltro]);

  if (dataStage === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <div className="w-12 h-12 border-4 border-primary-container border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-on-surface-variant font-mono animate-pulse">
          Conciliando fuentes oficiales de Ingresos y Gastos (Diciembre 2026)...
        </p>
      </div>
    );
  }

  const fechaCorteHeader = (() => {
    const saved = localStorage.getItem('vafi_fechaCorte') || DEFAULT_CUTOFF_LABEL;
    if (saved.toLowerCase().includes('agosto') || saved.toLowerCase().includes('octubre')) {
      return DEFAULT_CUTOFF_LABEL;
    }
    return saved;
  })();

  const hasActiveFilters =
    filtroGeneralRecurso !== 'Todos' ||
    recursoFiltro !== 'Todos' ||
    filtroReferencia !== 'Todas' ||
    !personalMesesFiltro.includes('Todos');

  const handleResetFilters = () => {
    setFiltroGeneralRecurso('Todos');
    setRecursoFiltro('Todos');
    setFiltroReferencia('Todas');
    setPersonalMesesFiltro(['Todos']);
    setExpandedPieGroup(null);
  };

  return (
    <div className="flex flex-col mb-20 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <p className="text-primary-container text-xs uppercase tracking-widest font-bold">UPTC - VAFI</p>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <Database size={11} />
              {dataOrigin === 'csv_live'
                ? '3 Fuentes Oficiales: Resumen Hoy · Ingresos Flujo(1) · Gastos Flujo(1) · Excl. UNISALUD'
                : 'Snapshot Conciliado 3 Fuentes (Diciembre 2026 · Excl. UNISALUD)'}
            </span>
          </div>
          <h2 className="text-[32px] md:text-4xl font-bold font-display text-white">
            Consolidado Financiero - Corte {fechaCorteHeader}
          </h2>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center bg-white/5 rounded-xl border border-white/10 px-3 py-2 hover:bg-white/10 transition-colors">
            <Filter size={16} className="text-on-surface-variant mr-2" />
            <select
              aria-label="Filtrar tablero por recurso presupuestal"
              className="bg-transparent text-sm text-white outline-none font-mono cursor-pointer max-w-[230px]"
              value={filtroGeneralRecurso}
              onChange={(e) => setFiltroGeneralRecurso(e.target.value)}
            >
              <option value="Todos" className="bg-[#0f172a]">
                Todos los Recursos ({resourceDropdownOptions.length})
              </option>
              {resourceDropdownOptions.map((r) => (
                <option key={r.codigo} value={r.codigo} className="bg-[#0f172a]">
                  {r.nombre.length > 34 ? r.nombre.substring(0, 34) + '...' : r.nombre}
                </option>
              ))}
            </select>
          </div>
          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="bg-white/10 text-white border border-white/15 px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 hover:bg-white/15 transition-all cursor-pointer"
              title="Restablecer todos los filtros"
            >
              <RotateCcw size={14} />
              Limpiar
            </button>
          )}
          <button
            onClick={() => onNavigate('inteligencia-caja')}
            className="bg-surface-container-high/70 text-sky-300 border border-sky-400/25 px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 hover:bg-sky-500/15 transition-all cursor-pointer"
          >
            <Activity size={16} />
            Cierre 2026
          </button>
          <button
            onClick={() => onNavigate('reports')}
            className="bg-primary-container text-on-primary-container px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:brightness-110 shadow-[0_4px_15px_rgba(255,204,41,0.2)] transition-all active:scale-95 cursor-pointer"
          >
            <Download size={18} />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Equilibrio Presupuestal */}
      <div className="mb-10 glass-card rounded-[32px] p-8 border border-white/10 glow-primary relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary-container via-secondary to-[#4ade80]"></div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
          <div>
            <h3 className="text-2xl font-display font-bold text-white flex items-center gap-2">
              <PieChartIcon className="text-primary-container" size={24} />
              Equilibrio Presupuestal
            </h3>
            <p className="text-on-surface-variant text-sm mt-1">
              Relación conciliada entre recaudo efectivo, compromisos y pagos efectivos (Resumen Hoy · 22 recursos)
            </p>
          </div>

          <div className="bg-white/5 rounded-2xl p-6 border border-white/10 text-center min-w-[260px] shadow-lg">
            <span className="text-xs text-on-surface-variant uppercase tracking-widest font-bold block mb-2">
              Recaudo Total Acumulado
            </span>
            <span className="text-4xl font-display font-bold text-white">
              ${kpis.recaudoM.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
              <span className="text-base font-sans text-on-surface-variant font-normal">mill</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Relación con Compromisos */}
          <div className="bg-surface/50 rounded-2xl p-6 border border-white/5 flex flex-col justify-between">
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-xs text-secondary uppercase tracking-widest font-bold flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-secondary"></span>
                  Frente al Compromiso
                </span>
                <span className="text-2xl font-bold text-white">
                  ${kpis.compromisoM.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                  <span className="text-xs font-normal">mill</span>
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-on-surface-variant block mb-1">Compromiso / Recaudo</span>
                <span className="text-xl font-mono font-bold text-white">{kpis.compVsRecaudoPct.toFixed(1)}%</span>
              </div>
            </div>

            <div className="w-full h-3 bg-white/10 rounded-full mb-6 overflow-hidden flex">
              <div
                className="h-full bg-secondary rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, kpis.compVsRecaudoPct))}%` }}
              ></div>
            </div>

            <div className="pt-4 flex justify-between items-center text-sm border-t border-white/5">
              <span className="text-on-surface-variant">Disponible Hoy (Recaudo − Compromiso)</span>
              <span
                className={`font-bold px-3 py-1 rounded-lg ${
                  kpis.dispHoyM >= 0 ? 'text-[#4ade80] bg-[#4ade80]/10' : 'text-[#ff5b5b] bg-[#ff5b5b]/10'
                }`}
              >
                ${kpis.dispHoyM.toLocaleString('es-CO', { maximumFractionDigits: 1 })} mill
              </span>
            </div>
          </div>

          {/* Relación con Pagos */}
          <div className="bg-surface/50 rounded-2xl p-6 border border-white/5 flex flex-col justify-between">
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-xs text-[#ffcc29] uppercase tracking-widest font-bold flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#ffcc29]"></span>
                  Frente al Pago Efectivo
                </span>
                <span className="text-2xl font-bold text-white">
                  ${kpis.pagoM.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                  <span className="text-xs font-normal">mill</span>
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-on-surface-variant block mb-1">Pago / Compromiso</span>
                <span className="text-xl font-mono font-bold text-white">{kpis.pagoVsCompPct.toFixed(1)}%</span>
              </div>
            </div>

            <div className="w-full h-3 bg-white/10 rounded-full mb-6 overflow-hidden flex">
              <div
                className="h-full bg-[#ffcc29] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, kpis.pagoVsCompPct))}%` }}
              ></div>
            </div>

            <div className="pt-4 flex justify-between items-center text-sm border-t border-white/5">
              <span className="text-on-surface-variant">Caja Presupuestal Teórica (Recaudo − Pago)</span>
              <span
                className={`font-bold px-3 py-1 rounded-lg ${
                  kpis.cajaHoyM >= 0 ? 'text-[#4ade80] bg-[#4ade80]/10' : 'text-[#ff5b5b] bg-[#ff5b5b]/10'
                }`}
              >
                ${kpis.cajaHoyM.toLocaleString('es-CO', { maximumFractionDigits: 1 })} mill
              </span>
            </div>
          </div>
        </div>

        {/* Barra compacta de conciliación de las 3 fuentes */}
        <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 flex justify-between items-center">
            <span className="text-on-surface-variant">Apropiación Vigente (Gastos):</span>
            <span className="text-white font-bold">
              ${kpis.apropiacionM.toLocaleString('es-CO', { maximumFractionDigits: 1 })} M
            </span>
          </div>
          <div className="bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 flex justify-between items-center">
            <span className="text-on-surface-variant">Compromisos Pendientes (C − P):</span>
            <span className="text-amber-300 font-bold">
              ${kpis.cxpM.toLocaleString('es-CO', { maximumFractionDigits: 1 })} M
            </span>
          </div>
          <div className="bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 flex justify-between items-center">
            <span className="text-on-surface-variant">Disponible Proyectado (Aforo − C):</span>
            <span className="text-sky-300 font-bold">
              ${kpis.dispProyM.toLocaleString('es-CO', { maximumFractionDigits: 1 })} M
            </span>
          </div>
        </div>
      </div>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-10">
        <div className="glass-card rounded-[32px] p-8 flex flex-col sm:flex-row items-center gap-8 glow-primary">
          <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90">
              <circle cx="80" cy="80" r="70" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
              <circle
                className="progress-ring-circle"
                cx="80"
                cy="80"
                r="70"
                fill="transparent"
                stroke="#ffcc29"
                strokeWidth="12"
                strokeDasharray="440"
                strokeDashoffset={440 - (440 * Math.min(100, Math.max(0, kpis.recaudoPct))) / 100}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-white">{kpis.recaudoPct.toFixed(1)}%</span>
              <span className="text-xs text-on-surface-variant font-medium">Recaudo/Aforo</span>
            </div>
          </div>
          <div className="flex-1 w-full">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-primary-container"></span>
              <span className="text-xs text-primary-container uppercase font-bold tracking-widest">Ingresos (Resumen Hoy)</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-8 mt-4">
              <div>
                <span className="text-xs text-on-surface-variant uppercase tracking-widest block mb-1">Valor Aforado</span>
                <span className="text-3xl font-display font-bold text-white">
                  ${kpis.aforoM.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                  <span className="text-sm font-sans text-on-surface-variant font-normal">mill</span>
                </span>
              </div>
              <div className="pl-0 sm:pl-8 sm:border-l border-white/10">
                <span className="text-xs text-on-surface-variant uppercase tracking-widest block mb-1">Recaudado</span>
                <span className="text-3xl font-display font-bold text-primary-container">
                  ${kpis.recaudoM.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                  <span className="text-sm font-sans text-on-surface-variant font-normal">mill</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-[32px] p-8 flex flex-col sm:flex-row items-center gap-8">
          <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90">
              <circle cx="80" cy="80" r="70" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
              <circle
                className="progress-ring-circle"
                cx="80"
                cy="80"
                r="70"
                fill="transparent"
                stroke="#7bd0ff"
                strokeWidth="12"
                strokeDasharray="440"
                strokeDashoffset={440 - (440 * Math.min(100, Math.max(0, kpis.pagoVsCompPct))) / 100}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-white">{kpis.pagoVsCompPct.toFixed(1)}%</span>
              <span className="text-xs text-on-surface-variant font-medium">Pago/Comp.</span>
            </div>
          </div>
          <div className="flex-1 w-full">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-secondary"></span>
              <span className="text-xs text-secondary uppercase font-bold tracking-widest">Total Gasto (Resumen Hoy)</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-8 mt-4">
              <div>
                <span className="text-xs text-on-surface-variant uppercase tracking-widest block mb-1">Comprometido</span>
                <span className="text-3xl font-display font-bold text-white">
                  ${kpis.compromisoM.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                  <span className="text-sm font-sans text-on-surface-variant font-normal">mill</span>
                </span>
              </div>
              <div className="pl-0 sm:pl-8 sm:border-l border-white/10">
                <span className="text-xs text-on-surface-variant uppercase tracking-widest block mb-1">Pago Efectivo</span>
                <span className="text-3xl font-display font-bold text-secondary">
                  ${kpis.pagoM.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                  <span className="text-sm font-sans text-on-surface-variant font-normal">mill</span>
                </span>
              </div>
            </div>
            <p className="text-[11px] font-mono text-on-surface-variant mt-3">
              Ejecución presupuestal (Compromiso / Apropiación ${kpis.apropiacionM.toLocaleString('es-CO', { maximumFractionDigits: 1 })} M):{' '}
              <span className="text-white font-bold">{kpis.compVsApropPct.toFixed(1)}%</span>
            </p>
          </div>
        </div>
      </div>

      {/* Rubros Section Header */}
      <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-display text-white flex items-center gap-2 font-medium">
            <Wallet className="text-primary-container" size={24} />
            Análisis de Ingresos
          </h3>
          <p className="text-xs font-mono text-on-surface-variant mt-1">
            {recursoFiltro === 'Todos'
              ? 'Totales por macro-grupo y recurso conciliados al peso con Resumen Hoy.csv; detalle por concepto desde Ingresos Flujo(1).csv'
              : recursoFiltro === 'Recursos del Balance'
                ? 'Rubros 1.2.10.* (Recursos del Balance incorporados en 2026 desde Ingresos Flujo(1).csv)'
                : 'Ingresos corrientes y de capital sin Recursos del Balance (Ingresos Flujo(1).csv Ene–Dic)'}
          </p>
        </div>
        <div className="flex bg-white/5 rounded-lg p-1 border border-white/10">
          {(['Todos', 'Recursos UPTC', 'Recursos del Balance'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setRecursoFiltro(tab)}
              className={`px-3 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                recursoFiltro === tab
                  ? 'bg-primary-container text-on-primary-container font-bold'
                  : 'text-on-surface-variant hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Ingresos Analysis (Macro-Categorías -> Recursos -> Conceptos) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-10">
        {ingresosTiposGroups.map((g, idx) => {
          const id = `R-${(idx + 1) * 10}`;
          const isExpanded = expandedIngresoGroup === id;
          const color =
            idx % 4 === 0
              ? 'from-[#ffcc29] to-[#ffcc29]/70'
              : idx % 4 === 1
                ? 'from-[#7bd0ff] to-[#7bd0ff]/70'
                : idx % 4 === 2
                  ? 'from-secondary to-secondary/70'
                  : 'from-[#ff5b5b] to-[#ff5b5b]/70';
          const baseColor =
            idx % 4 === 0 ? '#ffcc29' : idx % 4 === 1 ? '#7bd0ff' : idx % 4 === 2 ? '#d0bcff' : '#ff5b5b';
          const clampedPct = Math.min(100, Math.max(0, g.ejecucionPct));
          const topSubItems = [...g.recursos]
            .sort((a, b) => b.recaudo - a.recaudo)
            .slice(0, 2)
            .map((r) => ({
              label: r.name,
              value: r.recaudo.toLocaleString('es-CO', { maximumFractionDigits: 1 }),
            }));

          return (
            <div
              key={id}
              className="glass-card rounded-[24px] p-6 flex flex-col relative overflow-hidden transition-all duration-300"
            >
              <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${color}`}></div>

              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="text-xl font-display font-bold text-white">{g.name}</h4>
                    </div>
                    <p className="text-[10px] text-on-surface-variant font-mono tracking-widest uppercase mb-4 truncate">
                      {g.recursos.length} {g.recursos.length === 1 ? 'recurso oficial' : 'recursos oficiales'} · Corte Diciembre 2026
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-white/5 p-3 rounded-xl border border-white/10">
                    <div>
                      <span className="text-[10px] text-on-surface-variant block mb-0.5">Inicial 2026</span>
                      <span className="text-sm font-bold font-mono text-white">
                        ${g.inicial.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-[10px] text-on-surface-variant">M</span>
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-on-surface-variant block mb-0.5">Aforo Vigente</span>
                      <span className="text-sm font-bold font-mono text-sky-300">
                        ${g.aforo.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-[10px] text-on-surface-variant">M</span>
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-on-surface-variant block mb-0.5">Recaudo</span>
                      <span className="text-sm font-bold font-mono text-primary-container">
                        ${g.recaudo.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-[10px] text-on-surface-variant">M</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full md:w-56 flex flex-col items-center justify-center shrink-0 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
                  <div className="relative w-24 h-24 flex items-center justify-center mb-2">
                    <svg className="w-full h-full -rotate-90">
                      <circle cx="48" cy="48" r="40" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
                      <circle
                        className="progress-ring-circle"
                        cx="48"
                        cy="48"
                        r="40"
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="10"
                        strokeDasharray="251"
                        strokeDashoffset={251 - (251 * clampedPct) / 100}
                        style={{ color: baseColor }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-lg font-bold text-white">{g.ejecucionPct.toFixed(1)}%</span>
                      <span className="text-[9px] text-on-surface-variant font-mono">Ejecución</span>
                    </div>
                  </div>

                  <div className="w-full space-y-1.5">
                    {topSubItems.map((item, sIdx) => (
                      <div key={sIdx} className="bg-white/5 px-2.5 py-1.5 rounded-lg flex justify-between items-center w-full">
                        <span className="text-[10px] text-on-surface-variant uppercase truncate mr-2" title={item.label}>
                          {item.label}
                        </span>
                        <span className="text-xs font-bold text-white whitespace-nowrap">${item.value}M</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Level 2: Recursos & Level 3: Conceptos */}
              {g.recursos.length > 0 && (
                <div className="mt-4 pt-4 border-t border-white/10 w-full">
                  <button
                    onClick={() => setExpandedIngresoGroup(isExpanded ? null : id)}
                    className="w-full flex items-center justify-center gap-2 text-xs font-mono text-on-surface-variant hover:text-white transition-colors bg-white/5 hover:bg-white/10 py-2 rounded-lg cursor-pointer"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp size={16} /> Ocultar Recursos de la Clasificación
                      </>
                    ) : (
                      <>
                        <ChevronDown size={16} /> Ver Recursos que la Componen ({g.recursos.length})
                      </>
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-4 space-y-3 max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                      {g.recursos.map((recItem, rIdx) => {
                        const recId = `${id}-REC-${rIdx}`;
                        const isRecExpanded = expandedRecursoItem === recId;
                        return (
                          <div key={recItem.code} className="bg-black/30 border border-white/10 rounded-xl p-3 space-y-2">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                              <div className="flex-1">
                                <span className="text-xs font-bold text-white block">{recItem.name}</span>
                                <span className="text-[10px] font-mono text-on-surface-variant/70">
                                  Inicial: ${recItem.inicial.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M | Aforo: $
                                  {recItem.aforo.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M | Recaudo: $
                                  {recItem.recaudo.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M
                                </span>
                              </div>
                              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                                <span
                                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                                    recItem.ejecucionPct >= 80
                                      ? 'bg-[#4ade80]/20 text-[#4ade80]'
                                      : recItem.ejecucionPct >= 50
                                        ? 'bg-[#ffcc29]/20 text-[#ffcc29]'
                                        : 'bg-[#ff5b5b]/20 text-[#ff5b5b]'
                                  }`}
                                >
                                  {recItem.ejecucionPct.toFixed(1)}%
                                </span>
                                <button
                                  onClick={() => setExpandedRecursoItem(isRecExpanded ? null : recId)}
                                  className="text-[10px] font-mono px-2.5 py-1 rounded bg-white/5 hover:bg-white/15 text-primary-container hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                                >
                                  {isRecExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                  {isRecExpanded ? 'Ocultar Conceptos' : `Ver Conceptos (${recItem.conceptos.length})`}
                                </button>
                              </div>
                            </div>

                            {isRecExpanded && recItem.conceptos.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-white/5 space-y-1.5 pl-2">
                                <div className="grid grid-cols-12 text-[9px] font-mono text-on-surface-variant/70 uppercase px-2 py-1 bg-white/5 rounded">
                                  <span className="col-span-6 font-bold">Concepto (Ingresos Flujo)</span>
                                  <span className="col-span-2 text-right">Inicial</span>
                                  <span className="col-span-2 text-right">Aforo</span>
                                  <span className="col-span-2 text-right">Recaudo</span>
                                </div>
                                {recItem.conceptos.map((cItem, cIdx) => (
                                  <div
                                    key={cIdx}
                                    className="grid grid-cols-12 text-xs font-mono items-center px-2 py-1.5 bg-white/[0.02] hover:bg-white/10 rounded transition-colors"
                                  >
                                    <span className="col-span-6 text-white font-medium truncate" title={cItem.name}>
                                      {cItem.name}
                                    </span>
                                    <span className="col-span-2 text-on-surface-variant text-right">
                                      ${cItem.inicial.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M
                                    </span>
                                    <span className="col-span-2 text-sky-300 text-right">
                                      ${cItem.aforo.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M
                                    </span>
                                    <span className="col-span-2 text-primary-container font-bold text-right">
                                      ${cItem.recaudo.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Peso de Ingresos por Recurso (Pie Chart) */}
      <div className="w-full mb-12">
        <div className="w-full min-h-[500px] glass-card rounded-[32px] p-8 md:p-12 border border-white/10 glow-secondary bg-[#1a1a1a] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-container via-secondary to-[#4ade80]"></div>
          <h3 className="text-3xl font-display font-medium text-white mb-2 text-center uppercase tracking-wider">
            Peso de Ingresos por Recurso
          </h3>
          <p className="text-sm font-mono text-on-surface-variant text-center mb-10 mt-4">
            Selecciona un segmento para ver los recursos que lo componen
          </p>

          {(() => {
            const pieData = ingresosTiposGroups.map((g, idx) => ({
              name: g.name,
              value: g.recaudo,
              pct: g.aforo > 0 ? (g.recaudo / g.aforo) * 100 : 0,
              recursos: g.recursos,
              fill: idx % 4 === 0 ? '#4ade80' : idx % 4 === 1 ? '#8b5cf6' : idx % 4 === 2 ? '#f43f5e' : '#ffcc29',
            }));

            const activeItem = expandedPieGroup ? pieData.find((d) => d.name === expandedPieGroup) : null;
            const totalRecaudo = pieData.reduce((acc, curr) => acc + curr.value, 0);

            return (
              <div
                className={`grid grid-cols-1 ${expandedPieGroup && activeItem ? 'lg:grid-cols-2' : ''} gap-12 transition-all duration-500 items-center`}
              >
                <div className="h-[400px] w-full cursor-pointer relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={0}
                        outerRadius={expandedPieGroup && activeItem ? 140 : 180}
                        paddingAngle={2}
                        dataKey="value"
                        stroke="none"
                        onClick={(data) => setExpandedPieGroup(data.name === expandedPieGroup ? null : data.name)}
                        onMouseEnter={(_, index) => setActiveIndex(index)}
                        onMouseLeave={() => setActiveIndex(undefined)}
                      >
                        {pieData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.fill}
                            className="transition-all duration-300 hover:brightness-110"
                            style={{
                              filter:
                                activeIndex === index || expandedPieGroup === entry.name
                                  ? `drop-shadow(0px 10px 20px ${entry.fill}80)`
                                  : 'drop-shadow(0px 4px 8px rgba(0,0,0,0.5))',
                              opacity: expandedPieGroup && expandedPieGroup !== entry.name ? 0.3 : 1,
                              transform: activeIndex === index ? 'scale(1.05)' : 'scale(1)',
                              transformOrigin: 'center',
                            }}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: any, name: any) => {
                          const num = Number(value) || 0;
                          return [
                            `$${num.toLocaleString('es-CO', { maximumFractionDigits: 1 })} mill (${
                              totalRecaudo > 0 ? ((num / totalRecaudo) * 100).toFixed(1) : '0.0'
                            }%)`,
                            String(name || ''),
                          ];
                        }}
                        contentStyle={{
                          backgroundColor: 'rgba(20,20,20,0.95)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '12px',
                          color: '#fff',
                          backdropFilter: 'blur(10px)',
                        }}
                        itemStyle={{ color: '#fff', fontSize: '13px', fontFamily: 'Inter', fontWeight: 'bold' }}
                        wrapperStyle={{ zIndex: 100 }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        iconType="circle"
                        wrapperStyle={{ fontSize: '14px', fontFamily: 'JetBrains Mono', color: '#cac4d0', paddingTop: '30px' }}
                        onClick={(e) => setExpandedPieGroup(e.value === expandedPieGroup ? null : String(e.value))}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {expandedPieGroup && activeItem && (
                  <div className="h-full flex flex-col justify-center animate-in slide-in-from-right-8 fade-in duration-500">
                    <div className="border-l-4 pl-6 py-2 mb-6" style={{ borderColor: activeItem.fill }}>
                      <h4 className="text-4xl font-display font-bold text-white mb-2">{activeItem.name}</h4>
                      <p className="text-2xl font-mono" style={{ color: activeItem.fill }}>
                        ${activeItem.value.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-base font-sans text-white/70">millones</span>
                      </p>
                      <p className="text-sm text-on-surface-variant mt-3 mb-6 bg-white/5 py-1.5 px-4 rounded-full inline-block font-medium">
                        Representa el{' '}
                        <strong className="text-white">
                          {totalRecaudo > 0 ? ((activeItem.value / totalRecaudo) * 100).toFixed(1) : '0.0'}%
                        </strong>{' '}
                        del ingreso total
                      </p>
                    </div>

                    <div className="bg-white/5 rounded-3xl p-8 border border-white/5 max-h-[300px] overflow-y-auto custom-scrollbar shadow-inner">
                      <h5 className="text-sm font-mono text-on-surface-variant uppercase tracking-widest mb-6">
                        Desglose de Recursos
                      </h5>
                      <div className="space-y-4">
                        {[...activeItem.recursos]
                          .sort((a, b) => b.recaudo - a.recaudo)
                          .map((rec, idx) => {
                            const pct = activeItem.value > 0 ? (rec.recaudo / activeItem.value) * 100 : 0;
                            return (
                              <div key={idx} className="flex flex-col gap-2 group">
                                <div className="flex justify-between items-end text-sm">
                                  <span className="text-white/90 font-medium truncate flex-1 pr-4 text-base" title={rec.name}>
                                    {rec.name}
                                  </span>
                                  <div className="text-right">
                                    <span className="font-bold text-white whitespace-nowrap block">
                                      ${rec.recaudo.toLocaleString('es-CO', { maximumFractionDigits: 1 })} M
                                    </span>
                                    <span className="text-[10px] text-on-surface-variant font-mono">{pct.toFixed(1)}%</span>
                                  </div>
                                </div>
                                <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-1000 ease-out"
                                    style={{ width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: activeItem.fill }}
                                  ></div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Gastos Analysis Section */}
      <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-display text-white flex items-center gap-2 font-medium">
            <Wallet className="text-secondary" size={24} />
            Análisis de Gastos (Clasificación CCP)
          </h3>
          <p className="text-xs font-mono text-on-surface-variant mt-1">
            Apropiación y Compromisos desde Gastos Flujo(1).csv (1.965 líneas) · Pago Efectivo conciliado por razón P/C de Resumen Hoy ($
            {kpis.pagoM.toLocaleString('es-CO', { maximumFractionDigits: 1 })} M)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-10">
        {gastosTiposGroups.map((gasto, idx) => {
          const isExpanded = expandedGastoCardGroup === gasto.name;
          const pctNum = gasto.compromiso > 0 ? (gasto.pago / gasto.compromiso) * 100 : 0;
          const pctLabel = `${pctNum.toFixed(1)}%`;
          const colorClass =
            idx % 4 === 0
              ? 'from-secondary to-secondary/70'
              : idx % 4 === 1
                ? 'from-[#ffcc29] to-[#ffcc29]/70'
                : idx % 4 === 2
                  ? 'from-[#7bd0ff] to-[#7bd0ff]/70'
                  : 'from-[#ff5b5b] to-[#ff5b5b]/70';
          const baseColor =
            idx % 4 === 0 ? '#d0bcff' : idx % 4 === 1 ? '#ffcc29' : idx % 4 === 2 ? '#7bd0ff' : '#ff5b5b';

          return (
            <div
              key={gasto.name}
              className="glass-card rounded-[24px] p-6 flex flex-col relative overflow-hidden transition-all duration-300 border border-white/5 shadow-lg"
            >
              <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${colorClass}`}></div>

              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xl font-display font-bold text-white mb-1">{gasto.name}</h4>
                    <p className="text-[10px] text-on-surface-variant font-mono tracking-widest uppercase mb-5 truncate">
                      Apropiación: ${gasto.apropiacion.toLocaleString('es-CO', { maximumFractionDigits: 1 })} M
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <span className="text-xs text-on-surface-variant block mb-0.5">Compromiso Acumulado</span>
                      <span className="text-2xl font-bold font-mono text-white">
                        ${gasto.compromiso.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-xs font-sans text-on-surface-variant font-normal">mill.</span>
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-on-surface-variant block mb-0.5">Pago Efectivo (Conciliado P/C)</span>
                      <span className="text-3xl font-display font-bold text-secondary">
                        ${gasto.pago.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                        <span className="text-xs font-sans text-on-surface-variant font-normal">mill.</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="w-full md:w-56 flex flex-col items-center justify-center shrink-0 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
                  <div className="relative w-28 h-28 flex items-center justify-center mb-4">
                    <svg className="w-full h-full -rotate-90">
                      <circle cx="56" cy="56" r="48" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
                      <circle
                        className="progress-ring-circle"
                        cx="56"
                        cy="56"
                        r="48"
                        fill="transparent"
                        stroke="currentColor"
                        strokeWidth="12"
                        strokeDasharray="301"
                        strokeDashoffset={301 - (301 * Math.min(100, Math.max(0, pctNum))) / 100}
                        style={{ color: baseColor }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold text-white">{pctLabel}</span>
                      <span className="text-[9px] text-on-surface-variant font-mono">Pago/Comp</span>
                    </div>
                  </div>

                  <div className="w-full space-y-2">
                    {gasto.recursos.slice(0, 2).map((item, rIdx) => (
                      <div key={rIdx} className="bg-white/5 px-3 py-2 rounded-lg flex justify-between items-center w-full">
                        <span className="text-[10px] text-on-surface-variant uppercase truncate mr-2" title={item.name}>
                          {item.name}
                        </span>
                        <span className="text-xs font-bold text-white whitespace-nowrap">
                          ${item.compromiso.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {gasto.recursos.length > 0 && (
                <div className="mt-4 pt-4 border-t border-white/10 w-full">
                  <button
                    onClick={() => setExpandedGastoCardGroup(isExpanded ? null : gasto.name)}
                    className="w-full flex items-center justify-center gap-2 text-xs font-mono text-on-surface-variant hover:text-white transition-colors bg-white/5 hover:bg-white/10 py-2 rounded-lg cursor-pointer"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp size={16} /> Ocultar Recursos
                      </>
                    ) : (
                      <>
                        <ChevronDown size={16} /> Ver Todos los Recursos ({gasto.recursos.length})
                      </>
                    )}
                  </button>

                  {isExpanded && (
                    <div className="mt-4 space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      <div className="flex justify-between items-center px-4 py-2 text-[10px] font-mono text-on-surface-variant/70 uppercase">
                        <span className="flex-1">Nombre del Recurso</span>
                        <span className="w-24 text-right">Apropiación</span>
                        <span className="w-24 text-right">Compromiso</span>
                        <span className="w-24 text-right">Pago Est.</span>
                      </div>
                      {gasto.recursos.map((rec, recIdx) => (
                        <div
                          key={recIdx}
                          className="flex justify-between items-center bg-white/5 hover:bg-white/10 transition-colors px-4 py-3 rounded-lg w-full"
                        >
                          <span className="text-xs text-white truncate flex-1 mr-4" title={rec.name}>
                            {rec.name}
                          </span>
                          <span className="text-xs font-mono text-sky-300 w-24 text-right">
                            ${rec.apropiacion.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M
                          </span>
                          <span className="text-xs font-mono text-on-surface-variant w-24 text-right">
                            ${rec.compromiso.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M
                          </span>
                          <span className="text-xs font-bold text-secondary w-24 text-right">
                            ${rec.pago.toLocaleString('es-CO', { maximumFractionDigits: 1 })}M
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Chart - Ejecución de Principales Conceptos de Gasto */}
      <div className="glass-card rounded-[24px] p-8 mb-10 border border-white/5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary-container via-secondary to-[#4ade80]"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#ffcc29]/5 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row justify-between items-start mb-8 gap-6 z-10 relative">
          <div className="flex-1">
            <h3 className="text-2xl font-display font-medium text-white flex items-center gap-3">
              <CheckCircle className="text-[#4ade80] w-6 h-6" />
              Ejecución de Operaciones y Conceptos de Gasto
            </h3>
            <p className="text-xs text-on-surface-variant mt-2 mb-6 max-w-2xl leading-relaxed">
              Monitoreo de apropiación vigente frente a compromiso acumulado por concepto del Catálogo Presupuestal (Gastos Flujo(1).csv · Ene–Dic 2026).
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <div className="bg-[#1e293b]/70 border border-white/10 rounded-xl p-3 px-6 flex flex-col min-w-[180px]">
                <span className="text-[10px] uppercase font-mono tracking-widest text-[#94a3b8] mb-1">Apropiación Vigente</span>
                <span className="text-2xl font-mono font-bold text-white">
                  ${totalOpApropiacion.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                  <span className="text-xs font-sans text-on-surface-variant font-normal">mill.</span>
                </span>
              </div>
              <div className="bg-[#ffcc29]/10 border border-[#ffcc29]/30 rounded-xl p-3 px-6 flex flex-col min-w-[180px]">
                <span className="text-[10px] uppercase font-mono tracking-widest text-[#ffcc29] mb-1">Compromiso Acumulado</span>
                <span className="text-2xl font-display font-bold text-[#ffcc29]">
                  ${totalOpCompromiso.toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                  <span className="text-xs font-sans text-on-surface-variant font-normal">mill.</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 w-full lg:w-auto">
            <div className="flex items-center gap-2 bg-[#0f172a]/80 border border-white/10 rounded-lg px-4 py-2.5 w-full">
              <LayoutList className="w-4 h-4 text-secondary shrink-0" />
              <select
                aria-label="Cantidad de conceptos visibles"
                value={filtroOperacionesLimit}
                onChange={(e) => setFiltroOperacionesLimit(e.target.value)}
                className="bg-transparent text-white text-xs font-medium focus:outline-none cursor-pointer w-full"
              >
                <option value="Top 5" className="bg-black">
                  Top 5 Conceptos (Mayor Compromiso)
                </option>
                <option value="Top 10" className="bg-black">
                  Top 10 Conceptos
                </option>
                <option value="Todas" className="bg-black">
                  Visualizar Todos
                </option>
              </select>
            </div>
            <div className="flex items-center gap-2 bg-[#0f172a]/80 border border-white/10 rounded-lg px-4 py-2.5 w-full">
              <Filter className="w-4 h-4 text-secondary shrink-0" />
              <select
                aria-label="Filtrar conceptos por tipo de gasto"
                value={filtroReferencia}
                onChange={(e) => setFiltroReferencia(e.target.value)}
                className="bg-transparent text-white text-xs font-medium focus:outline-none cursor-pointer w-full truncate max-w-[260px]"
              >
                <option value="Todas" className="bg-black">
                  Todos los Tipos de Gasto (CCP)
                </option>
                {opReferences.map((ref) => (
                  <option key={ref} value={ref} className="bg-black">
                    {ref}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="w-full h-[500px]">
          {operacionesData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={operacionesData} margin={{ top: 30, right: 20, left: 20, bottom: 90 }}>
                <defs>
                  <linearGradient id="barGrad-0" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="50%" stopColor="#f97316" />
                    <stop offset="50%" stopColor="#c2410c" />
                  </linearGradient>
                  <linearGradient id="barGrad-1" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="50%" stopColor="#4ade80" />
                    <stop offset="50%" stopColor="#16a34a" />
                  </linearGradient>
                  <linearGradient id="barGrad-2" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="50%" stopColor="#f43f5e" />
                    <stop offset="50%" stopColor="#be123c" />
                  </linearGradient>
                  <linearGradient id="barGrad-3" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="50%" stopColor="#22d3ee" />
                    <stop offset="50%" stopColor="#0e7490" />
                  </linearGradient>
                  <linearGradient id="barGrad-4" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="50%" stopColor="#c084fc" />
                    <stop offset="50%" stopColor="#7e22ce" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />

                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-28}
                  textAnchor="end"
                  height={95}
                  tickFormatter={(val: string) => (val.length > 30 ? val.substring(0, 30) + '...' : val)}
                />

                <YAxis
                  yAxisId="left"
                  stroke="none"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickFormatter={(val: number) => `$${val.toLocaleString('es-CO')}`}
                />
                <YAxis yAxisId="right" orientation="right" stroke="none" hide domain={[0, 'dataMax + 20']} />

                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      return (
                        <div className="bg-[#0f172a] border border-white/10 rounded-xl p-4 shadow-2xl max-w-[300px]">
                          <p className="font-bold text-white text-[13px] mb-3 leading-tight whitespace-normal">{label}</p>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center text-sm gap-4">
                              <span className="text-[#94a3b8] font-mono uppercase tracking-wider text-[10px]">Apropiación:</span>
                              <span className="font-bold text-[#e2e8f0]">
                                ${item.apropiacion.toLocaleString('es-CO', { maximumFractionDigits: 1 })} mill.
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-sm gap-4">
                              <span className="text-[#94a3b8] font-mono uppercase tracking-wider text-[10px]">Compromiso:</span>
                              <span className="font-bold text-[#ffcc29]">
                                ${item.compromiso.toLocaleString('es-CO', { maximumFractionDigits: 1 })} mill.
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-sm mt-3 pt-3 border-t border-white/10 gap-4">
                              <span className="text-[#94a3b8] font-mono uppercase tracking-wider text-[10px]">Ejecución:</span>
                              <span className="font-bold text-[#22d3ee]">{item.ejecucionPct}%</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />

                <Legend wrapperStyle={{ fontSize: '12px', opacity: 0.8 }} verticalAlign="top" height={40} />

                <Bar
                  yAxisId="left"
                  dataKey="apropiacion"
                  name="Apropiación Vigente ($ M)"
                  fill="#1e293b"
                  barSize={48}
                  stroke="#334155"
                  strokeWidth={1}
                />

                <Bar yAxisId="left" dataKey="compromiso" name="Compromiso Acumulado ($ M)" barSize={48}>
                  {operacionesData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={`url(#barGrad-${index % 5})`} />
                  ))}
                  <LabelList
                    dataKey="ejecucionPct"
                    position="top"
                    offset={14}
                    formatter={(val: any) => `${val ?? 0}%`}
                    style={{
                      fill: '#fff',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      fontFamily: 'monospace',
                      textShadow: '0px 2px 4px rgba(0,0,0,0.8)',
                    }}
                  />
                </Bar>

                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="ejecucionPct"
                  name="Ejecución (%)"
                  stroke="#22d3ee"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#0f172a', stroke: '#22d3ee', strokeWidth: 2 }}
                  activeDot={{ r: 8, fill: '#fff' }}
                  isAnimationActive={true}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex items-center justify-center border-t border-white/5">
              <p className="text-white/40 text-sm font-mono tracking-widest uppercase flex items-center gap-2">
                <AlertTriangle size={16} /> No hay conceptos de gasto para el filtro seleccionado.
              </p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 items-center justify-center border-t border-white/5 pt-4">
          {operacionesData.slice(0, 5).map((entry, idx) => (
            <div key={idx} className="flex items-center gap-2 text-[10px] text-white/70">
              <div
                className="w-3 h-3 rounded-sm"
                style={{
                  background: `linear-gradient(to right, ${
                    ['#f97316, #c2410c', '#4ade80, #16a34a', '#f43f5e, #be123c', '#22d3ee, #0e7490', '#c084fc, #7e22ce'][
                      idx % 5
                    ]
                  })`,
                }}
              ></div>
              <span className="truncate max-w-[160px]" title={entry.name}>
                {entry.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Gastos de Personal (2.1.1 — Ene a Dic 2026 desde Gastos Flujo(1).csv) */}
      <div className="flex flex-col gap-8 mb-8">
        <div className="glass-card rounded-[32px] p-8 md:p-12 border border-white/5 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary-container via-secondary to-[#4ade80]"></div>
          <div className="absolute top-0 left-0 w-96 h-96 bg-[#ffcc29]/5 blur-[120px] rounded-full pointer-events-none"></div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-6 mb-10 z-10 relative gap-4">
            <div className="text-left">
              <h3 className="text-3xl font-display font-medium text-white mb-2">Gastos de Personal (Grupo 2.1.1)</h3>
              <p className="text-on-surface-variant font-mono text-xs">
                Compromisos mensuales Enero–Diciembre 2026 desde Gastos Flujo(1).csv (en millones de COP)
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-xs text-on-surface-variant font-mono uppercase tracking-widest mr-1">Período:</span>
              {(['Todos', ...ALL_MONTHS_12.map((m) => MONTH_LABELS_ES[m])] as string[]).map((mes) => {
                const isActive =
                  personalMesesFiltro.includes(mes) ||
                  (mes !== 'Todos' && personalMesesFiltro.includes('Todos'));
                return (
                  <button
                    key={mes}
                    onClick={() => {
                      if (mes === 'Todos') {
                        setPersonalMesesFiltro(['Todos']);
                      } else {
                        let next = personalMesesFiltro.filter((m) => m !== 'Todos');
                        if (next.includes(mes)) {
                          next = next.filter((m) => m !== mes);
                        } else {
                          next.push(mes);
                        }
                        if (next.length === 0 || next.length === ALL_MONTHS_12.length) {
                          setPersonalMesesFiltro(['Todos']);
                        } else {
                          setPersonalMesesFiltro(next);
                        }
                      }
                    }}
                    className={`px-2.5 py-1.5 text-xs font-mono rounded-xl transition-all cursor-pointer ${
                      isActive
                        ? 'bg-primary-container text-black font-bold shadow-[0_0_10px_rgba(255,204,41,0.3)]'
                        : 'bg-white/5 text-on-surface-variant hover:bg-white/10 border border-white/5'
                    }`}
                  >
                    {mes === 'Todos' ? 'Todos' : mes.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-6 max-w-4xl mx-auto z-10 relative">
            {personalGroups.length > 0 ? (
              personalGroups.map((item, i) => {
                const valMill = item.value / 1e6;
                const maxValue = Math.max(...personalGroups.map((g) => g.value)) / 1e6 || 1;
                return (
                  <div key={i} className="flex flex-col md:flex-row items-start md:items-center gap-3 md:gap-6">
                    <span
                      className="md:w-72 text-left md:text-right text-xs font-bold text-white uppercase shrink-0 tracking-wide"
                      title={item.name}
                    >
                      {item.name}
                    </span>
                    <div className="flex-1 w-full flex items-center h-10 md:h-12 md:border-l border-white/10 md:pl-2 group pr-28">
                      <div
                        className="h-full bg-gradient-to-r from-[#cc9a00] to-[#ffcc29] flex items-center relative transition-all duration-500 ease-out group-hover:brightness-125 shadow-[0_0_15px_rgba(255,204,41,0.2)] rounded-r-md"
                        style={{ width: `${Math.max(2, (valMill / maxValue) * 100)}%`, minWidth: '6px' }}
                      >
                        <span className="absolute left-full ml-3 font-bold text-white text-sm md:text-base whitespace-nowrap drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                          ${valMill.toLocaleString('es-CO', { maximumFractionDigits: 1 })} mill.
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10 text-on-surface-variant font-mono">
                <p>No hay compromisos de Gastos de Personal (2.1.1) para los filtros seleccionados.</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-14 pt-8 border-t border-white/10 z-10 relative max-w-4xl mx-auto">
            <div className="bg-white/5 backdrop-blur-md rounded-[24px] p-6 border border-white/10 text-center border-b-4 border-b-primary-container">
              <p className="text-3xl font-display font-bold text-white mb-2">
                ${(personalGroups.reduce((acc, g) => acc + g.value, 0) / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                <span className="text-sm font-sans font-normal text-on-surface-variant">mill.</span>
              </p>
              <p className="text-xs font-mono uppercase tracking-widest italic text-primary-container">
                Total Comprometido 2.1.1 ({personalMesesFiltro.includes('Todos') ? 'Ene–Dic' : personalMesesFiltro.join(', ')})
              </p>
            </div>
            <div className="bg-white/5 backdrop-blur-md rounded-[24px] p-6 border border-white/10 text-center border-b-4 border-b-secondary">
              <p className="text-3xl font-display font-bold text-white mb-2">
                ${(personalTotalApropiacion / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })}{' '}
                <span className="text-sm font-sans font-normal text-on-surface-variant">mill.</span>
              </p>
              <p className="text-xs font-mono uppercase tracking-widest italic text-secondary">
                Apropiación Vigente Total 2.1.1 (2026)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
