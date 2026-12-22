import { useState, useEffect, useMemo } from 'react';
import Papa from 'papaparse';
import {
  Download,
  Filter,
  Wallet,
  LayoutList,
  CheckCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Database,
  Activity,
  ChevronRight,
  ShieldAlert,
  TrendingUp,
  Layers,
  Calendar,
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
  BarChart,
  Bar,
  Line,
  LabelList,
  ReferenceLine,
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
import { getVafiFinancialTruth } from '../lib/vafiFinancialTruthEngine';
import presupuestoInicial2026Raw from '../data/presupuestoInicial2026.json';
import gastosInicial2026Raw from '../data/gastosInicial2026.json';
import { KpiCard, ChartContainer, DataTable, DataTableColumn, StateView } from '../components/ui';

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

const fmtM = (val: number) => `$${val.toLocaleString('es-CO', { maximumFractionDigits: 1 })}`;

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
    const codigoKey =
      keys.find(
        (k) =>
          k.toLowerCase().includes('concepto') &&
          (k.toLowerCase().includes('código') || k.toLowerCase().includes('codigo'))
      ) || 'Código concepto';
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

  // Cross-filtering global state
  const [filtroGeneralRecurso, setFiltroGeneralRecurso] = useState<string>('Todos');
  const [filtroMacroCategoria, setFiltroMacroCategoria] = useState<string>('Todas');
  const [filtroUnidad, setFiltroUnidad] = useState<string>('Todas');
  const [recursoFiltro, setRecursoFiltro] = useState<'Todos' | 'Recursos UPTC' | 'Recursos del Balance'>('Todos');
  const [selectedMonth, setSelectedMonth] = useState<MonthKey | 'Todos'>('Todos');

  // Series toggles for monthly evolution chart
  const [visibleSeries, setVisibleSeries] = useState({
    ingresos: true,
    compromisos: true,
    brecha: true,
  });

  // Drill-down & interactive UI states
  const [expandedIngresoGroup, setExpandedIngresoGroup] = useState<string | null>(null);
  const [expandedRecursoItem, setExpandedRecursoItem] = useState<string | null>(null);
  const [expandedPieGroup, setExpandedPieGroup] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);
  const [expandedGastoCardGroup, setExpandedGastoCardGroup] = useState<string | null>(null);
  const [filtroReferencia, setFiltroReferencia] = useState<string>('Todas');
  const [filtroOperacionesLimit, setFiltroOperacionesLimit] = useState<string>('Top 5');
  const [personalMesesFiltro, setPersonalMesesFiltro] = useState<string[]>(['Todos']);

  // Fuente única de verdad (Cierre proyectado + Alertas proactivas)
  const financialTruth = useMemo(() => getVafiFinancialTruth(), []);

  // Índices completos de Valores Iniciales 2026 (Ingresos $489.266,9 M y Gastos $488.993,0 M, excl. UNISALUD)
  const {
    inicialIngRows,
    inicialByRecurso,
    inicialByUnidadRecurso,
    inicialByRecCode,
    inicialByUnidadRecCode,
    inicialByRecConcept,
    inicialByUnidadRecConcept,
  } = useMemo(() => {
    const byRec: Record<string, number> = {};
    const byUnitRec: Record<string, number> = {};
    const byRecCode: Record<string, number> = {};
    const byUnitRecCode: Record<string, number> = {};
    const byRecConc: Record<string, number> = {};
    const byUnitRecConc: Record<string, number> = {};
    const items = (
      presupuestoInicial2026Raw as Array<{ u?: string; c?: string; n?: string; r?: string; v?: number }>
    ).filter((row) => !String(row.u || '').toUpperCase().includes('UNISALUD'));

    const normalizedRows: Array<{ unidad: string; codigo: string; concepto: string; recurso: string; valor: number }> = [];
    for (const row of items) {
      const unidad = String(row.u || '').trim();
      const codigo = String(row.c || '').trim();
      const concepto = String(row.n || '').trim().toLowerCase();
      const code = normalizeResourceCodeTS(row.r || '');
      const val = Number(row.v || 0);
      if (val === 0) continue;

      normalizedRows.push({ unidad, codigo, concepto, recurso: code, valor: val });
      byRec[code] = (byRec[code] || 0) + val;
      byUnitRec[`${unidad}||${code}`] = (byUnitRec[`${unidad}||${code}`] || 0) + val;
      if (codigo) {
        byRecCode[`${code}||${codigo}`] = (byRecCode[`${code}||${codigo}`] || 0) + val;
        byUnitRecCode[`${unidad}||${code}||${codigo}`] = (byUnitRecCode[`${unidad}||${code}||${codigo}`] || 0) + val;
      }
      byRecConc[`${code}||${concepto}`] = (byRecConc[`${code}||${concepto}`] || 0) + val;
      byUnitRecConc[`${unidad}||${code}||${concepto}`] = (byUnitRecConc[`${unidad}||${code}||${concepto}`] || 0) + val;
    }
    return {
      inicialIngRows: normalizedRows,
      inicialByRecurso: byRec,
      inicialByUnidadRecurso: byUnitRec,
      inicialByRecCode: byRecCode,
      inicialByUnidadRecCode: byUnitRecCode,
      inicialByRecConcept: byRecConc,
      inicialByUnidadRecConcept: byUnitRecConc,
    };
  }, []);

  const inicialGasRows = useMemo(() => {
    const items = gastosInicial2026Raw as Array<{ u?: string; r?: string; c?: string; v?: number }>;
    return items
      .filter((row) => !String(row.u || '').toUpperCase().includes('UNISALUD'))
      .map((row) => {
        const codigo = String(row.c || '').trim();
        return {
          unidad: String(row.u || '').trim(),
          recurso: normalizeResourceCodeTS(row.r || ''),
          codigo,
          tipoGasto: classifyTipoGastoCCP(codigo),
          valor: Number(row.v || 0),
        };
      });
  }, []);

  // Carga en vivo desde las 3 fuentes oficiales (Diciembre 2026, excl. UNISALUD)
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

  const unidadesOptions = useMemo(() => {
    const set = new Set<string>();
    ingresosLines.forEach((l) => l.unidad && set.add(l.unidad));
    gastosLines.forEach((g) => g.unidad && set.add(g.unidad));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [ingresosLines, gastosLines]);

  // Subconjuntos sincronizados (Cross-filtering global)
  const filteredResumen = useMemo(() => {
    return resumenHoy.filter((r) => {
      if (filtroGeneralRecurso !== 'Todos' && r.recurso !== filtroGeneralRecurso) return false;
      if (filtroMacroCategoria !== 'Todas' && getMacroIngresoGroup(r.recurso) !== filtroMacroCategoria) return false;
      return true;
    });
  }, [resumenHoy, filtroGeneralRecurso, filtroMacroCategoria]);

  const filteredIngresosLines = useMemo(() => {
    return ingresosLines.filter((l) => {
      if (filtroGeneralRecurso !== 'Todos' && l.recurso !== filtroGeneralRecurso) return false;
      if (filtroMacroCategoria !== 'Todas' && getMacroIngresoGroup(l.recurso) !== filtroMacroCategoria) return false;
      if (filtroUnidad !== 'Todas' && l.unidad !== filtroUnidad) return false;
      return true;
    });
  }, [ingresosLines, filtroGeneralRecurso, filtroMacroCategoria, filtroUnidad]);

  const filteredGastosLines = useMemo(() => {
    return gastosLines.filter((g) => {
      if (filtroGeneralRecurso !== 'Todos' && g.recurso !== filtroGeneralRecurso) return false;
      if (filtroMacroCategoria !== 'Todas' && getMacroIngresoGroup(g.recurso) !== filtroMacroCategoria) return false;
      if (filtroUnidad !== 'Todas' && g.unidad !== filtroUnidad) return false;
      return true;
    });
  }, [gastosLines, filtroGeneralRecurso, filtroMacroCategoria, filtroUnidad]);

  // KPIs consolidados autoritativos
  const kpis = useMemo(() => {
    const useUnitDetail = filtroUnidad !== 'Todas' || selectedMonth !== 'Todos';

    const aforoRh = filteredResumen.reduce((s, r) => s + r.valor_aforo, 0);
    const recaudoRh = filteredResumen.reduce((s, r) => s + r.total_recaudo, 0);
    const compromisoRh = filteredResumen.reduce((s, r) => s + r.valor_compromiso, 0);
    const pagoRh = filteredResumen.reduce((s, r) => s + r.valor_pago, 0);
    const cxpRh = filteredResumen.reduce((s, r) => s + r.compromisos_pendientes_pago, 0);
    const dispHoyRh = filteredResumen.reduce((s, r) => s + r.disp_hoy_recaudo, 0);
    const dispProyRh = filteredResumen.reduce((s, r) => s + r.disp_proy_aforo, 0);
    const cajaHoyRh = filteredResumen.reduce((s, r) => s + r.caja_presupuestal_teorica, 0);

    const aforoDet = filteredIngresosLines.reduce((s, l) => s + l.aforo, 0);
    const recaudoDet =
      selectedMonth === 'Todos'
        ? filteredIngresosLines.reduce((s, l) => s + l.recaudoEfectivo, 0)
        : filteredIngresosLines.reduce((s, l) => s + (l.monthly[selectedMonth] || 0), 0);
    const apropiacionGastos = filteredGastosLines.reduce((s, g) => s + g.apropiacion, 0);
    const compromisoFlujo =
      selectedMonth === 'Todos'
        ? filteredGastosLines.reduce((s, g) => s + g.compromiso, 0)
        : filteredGastosLines.reduce((s, g) => s + (g.monthly[selectedMonth] || 0), 0);
    const recursosBalance = filteredIngresosLines
      .filter((l) => l.isBalance)
      .reduce((s, l) => s + l.aforo, 0);

    // Valores Iniciales 2026 filtrados consistentemente por Macro-Categoría, Recurso y Unidad
    const inicialIngresos =
      recursoFiltro === 'Recursos del Balance'
        ? 0
        : inicialIngRows
            .filter((row) => {
              if (filtroGeneralRecurso !== 'Todos' && row.recurso !== filtroGeneralRecurso) return false;
              if (filtroMacroCategoria !== 'Todas' && getMacroIngresoGroup(row.recurso) !== filtroMacroCategoria) return false;
              if (filtroUnidad !== 'Todas' && row.unidad !== filtroUnidad) return false;
              return true;
            })
            .reduce((s, r) => s + r.valor, 0);

    const inicialGastos = inicialGasRows
      .filter((row) => {
        if (filtroGeneralRecurso !== 'Todos' && row.recurso !== filtroGeneralRecurso) return false;
        if (filtroMacroCategoria !== 'Todas' && getMacroIngresoGroup(row.recurso) !== filtroMacroCategoria) return false;
        if (filtroUnidad !== 'Todas' && row.unidad !== filtroUnidad) return false;
        return true;
      })
      .reduce((s, r) => s + r.valor, 0);

    const aforo = useUnitDetail ? aforoDet : aforoRh;
    const recaudo = useUnitDetail ? recaudoDet : recaudoRh;
    const compromiso = useUnitDetail ? compromisoFlujo : compromisoRh;
    const ratioGlobalPago = compromisoRh > 0 ? pagoRh / compromisoRh : 0;
    const pago = useUnitDetail ? compromiso * ratioGlobalPago : pagoRh;
    const cxp = useUnitDetail ? compromiso - pago : cxpRh;
    const dispHoy = useUnitDetail ? recaudo - compromiso : dispHoyRh;
    const dispProy = useUnitDetail ? aforo - compromiso : dispProyRh;
    const cajaHoy = useUnitDetail ? recaudo - pago : cajaHoyRh;

    const modificacionesIngresos = aforo - inicialIngresos;
    const modificacionesGastos = apropiacionGastos - inicialGastos;

    return {
      isUnitOrMonthScoped: useUnitDetail,
      inicialIngresosM: inicialIngresos / 1e6,
      modificacionesIngresosM: modificacionesIngresos / 1e6,
      modificacionesIngresosPct: inicialIngresos > 0 ? (modificacionesIngresos / inicialIngresos) * 100 : 0,
      inicialGastosM: inicialGastos / 1e6,
      modificacionesGastosM: modificacionesGastos / 1e6,
      modificacionesGastosPct: inicialGastos > 0 ? (modificacionesGastos / inicialGastos) * 100 : 0,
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
      recursosBalanceM: recursosBalance / 1e6,
      recaudoPct: aforo > 0 ? (recaudo / aforo) * 100 : 0,
      compVsRecaudoPct: recaudo > 0 ? (compromiso / recaudo) * 100 : 0,
      pagoVsCompPct: compromiso > 0 ? (pago / compromiso) * 100 : 0,
      compVsApropPct: apropiacionGastos > 0 ? (compromisoFlujo / apropiacionGastos) * 100 : 0,
    };
  }, [
    filteredResumen,
    filteredIngresosLines,
    filteredGastosLines,
    filtroGeneralRecurso,
    filtroMacroCategoria,
    filtroUnidad,
    recursoFiltro,
    selectedMonth,
    inicialIngRows,
    inicialGasRows,
  ]);

  // Serie mensual Ene–Dic 2026 para gráfico evolutivo + Mapa de calor
  const monthlySeries = useMemo(() => {
    let acumIng = 0;
    let acumComp = 0;
    return ALL_MONTHS_12.map((m) => {
      const ing = filteredIngresosLines.reduce((s, l) => s + (l.monthly[m] || 0), 0) / 1e6;
      const comp = filteredGastosLines.reduce((s, g) => s + (g.monthly[m] || 0), 0) / 1e6;
      acumIng += ing;
      acumComp += comp;
      return {
        key: m,
        mes: MONTH_LABELS_ES[m].slice(0, 3),
        mesCompleto: MONTH_LABELS_ES[m],
        ingresos: Math.round(ing * 10) / 10,
        compromisos: Math.round(comp * 10) / 10,
        brecha: Math.round((ing - comp) * 10) / 10,
        acumIngresos: Math.round(acumIng * 10) / 10,
        acumCompromisos: Math.round(acumComp * 10) / 10,
      };
    });
  }, [filteredIngresosLines, filteredGastosLines]);

  const avgMonthlyIng = useMemo(() => {
    const active = monthlySeries.slice(0, 11); // Ene-Nov meses cerrados
    return active.length ? Math.round((active.reduce((s, x) => s + x.ingresos, 0) / active.length) * 10) / 10 : 0;
  }, [monthlySeries]);

  // Datos de Cascada Presupuestal (Waterfall puente Inicial 2026 -> Modificaciones -> Aforo -> Recaudo -> Disponible -> Caja)
  const waterfallData = useMemo(() => {
    const modDelta = kpis.aforoM - kpis.inicialIngresosM;
    return [
      {
        etapa: 'Inicial 2026',
        base: 0,
        delta: Math.round(kpis.inicialIngresosM * 10) / 10,
        valor: Math.round(kpis.inicialIngresosM * 10) / 10,
        fill: '#94a3b8',
      },
      {
        etapa: modDelta >= 0 ? 'Adic. / Modif.' : 'Reducciones',
        base: Math.round(Math.min(kpis.inicialIngresosM, kpis.aforoM) * 10) / 10,
        delta: Math.round(Math.abs(modDelta) * 10) / 10,
        valor: Math.round(modDelta * 10) / 10,
        fill: modDelta >= 0 ? '#4ade80' : '#fb7185',
      },
      {
        etapa: 'Aforo Vigente',
        base: 0,
        delta: Math.round(kpis.aforoM * 10) / 10,
        valor: Math.round(kpis.aforoM * 10) / 10,
        fill: '#38bdf8',
      },
      {
        etapa: 'Recaudo Real',
        base: 0,
        delta: Math.round(kpis.recaudoM * 10) / 10,
        valor: Math.round(kpis.recaudoM * 10) / 10,
        fill: '#ffcc29',
      },
      {
        etapa: 'Compromisos',
        base: Math.round(Math.max(0, kpis.dispHoyM) * 10) / 10,
        delta: Math.round(kpis.compromisoM * 10) / 10,
        valor: Math.round(-kpis.compromisoM * 10) / 10,
        fill: '#fb7185',
      },
      {
        etapa: 'Disponible Hoy',
        base: 0,
        delta: Math.round(Math.max(0, kpis.dispHoyM) * 10) / 10,
        valor: Math.round(kpis.dispHoyM * 10) / 10,
        fill: kpis.dispHoyM >= 0 ? '#4ade80' : '#fb7185',
      },
      {
        etapa: 'Caja Teórica',
        base: 0,
        delta: Math.round(Math.max(0, kpis.cajaHoyM) * 10) / 10,
        valor: Math.round(kpis.cajaHoyM * 10) / 10,
        fill: '#22d3ee',
      },
    ];
  }, [kpis]);

  // Agrupación jerárquica de Ingresos (4 Macro -> Recursos -> Conceptos)
  const ingresosTiposGroups = useMemo(() => {
    const rhMap = new Map<string, ResumenHoyRowTS>();
    for (const r of filteredResumen) rhMap.set(r.recurso, r);

    const linesBySubFilter =
      recursoFiltro === 'Todos'
        ? filteredIngresosLines
        : recursoFiltro === 'Recursos del Balance'
          ? filteredIngresosLines.filter((l) => l.isBalance)
          : filteredIngresosLines.filter((l) => !l.isBalance);

    const useAuthoritativeResumen =
      recursoFiltro === 'Todos' && filtroUnidad === 'Todas' && selectedMonth === 'Todos';

    const groupNames = VALID_MACRO_INGRESOS.filter((gName) => {
      if (useAuthoritativeResumen) {
        return filteredResumen.some((r) => getMacroIngresoGroup(r.recurso) === gName);
      }
      return linesBySubFilter.some((l) => getMacroIngresoGroup(l.recurso) === gName);
    });

    return groupNames
      .map((groupName) => {
        const expectedOrder = RECURSOS_ORDER[groupName] || [];
        const recCodesSet = new Set<string>();

        if (useAuthoritativeResumen) {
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

            const conceptAgg = new Map<
              string,
              { name: string; codes: Set<string>; inicial: number; aforo: number; recaudo: number; isBalance: boolean; unidades: Set<string> }
            >();

            for (const l of recLines) {
              const cName = l.concepto || l.codigo || 'Sin Concepto';
              const existing = conceptAgg.get(cName) || {
                name: cName,
                codes: new Set<string>(),
                inicial: 0,
                aforo: 0,
                recaudo: 0,
                isBalance: l.isBalance,
                unidades: new Set<string>(),
              };
              if (l.codigo) existing.codes.add(l.codigo);
              existing.aforo += l.aforo;
              existing.recaudo += selectedMonth === 'Todos' ? l.recaudoEfectivo : l.monthly[selectedMonth] || 0;
              if (l.unidad) existing.unidades.add(l.unidad);
              conceptAgg.set(cName, existing);
            }

            const conceptosList = Array.from(conceptAgg.values())
              .map((c) => {
                let initVal = 0;
                if (!c.isBalance) {
                  for (const code of c.codes) {
                    initVal +=
                      filtroUnidad !== 'Todas'
                        ? inicialByUnidadRecCode[`${filtroUnidad}||${recCode}||${code}`] || 0
                        : inicialByRecCode[`${recCode}||${code}`] || 0;
                  }
                  if (initVal === 0) {
                    const lowName = c.name.trim().toLowerCase();
                    initVal =
                      filtroUnidad !== 'Todas'
                        ? inicialByUnidadRecConcept[`${filtroUnidad}||${recCode}||${lowName}`] || 0
                        : inicialByRecConcept[`${recCode}||${lowName}`] || 0;
                  }
                }
                const cAforoM = c.aforo / 1e6;
                const cRecaudoM = c.recaudo / 1e6;
                const cEjec = cAforoM > 0 ? (cRecaudoM / cAforoM) * 100 : cRecaudoM > 0 ? 100 : 0;
                return {
                  name: c.name,
                  inicial: initVal / 1e6,
                  aforo: cAforoM,
                  recaudo: cRecaudoM,
                  ejecucionPct: parseFloat(cEjec.toFixed(1)),
                  unidadesCount: c.unidades.size,
                };
              })
              .filter((c) => Math.abs(c.aforo) > 0.0001 || Math.abs(c.recaudo) > 0.0001 || Math.abs(c.inicial) > 0.0001)
              .sort((a, b) => b.recaudo - a.recaudo);

            const rInicial =
              recursoFiltro === 'Recursos del Balance'
                ? 0
                : filtroUnidad !== 'Todas'
                  ? (inicialByUnidadRecurso[`${filtroUnidad}||${recCode}`] || 0) / 1e6
                  : (inicialByRecurso[recCode] || 0) / 1e6;
            const rAforo =
              useAuthoritativeResumen && rhRow
                ? rhRow.valor_aforo / 1e6
                : recLines.reduce((s, l) => s + l.aforo, 0) / 1e6;
            const rRecaudo =
              useAuthoritativeResumen && rhRow
                ? rhRow.total_recaudo / 1e6
                : recLines.reduce(
                    (s, l) => s + (selectedMonth === 'Todos' ? l.recaudoEfectivo : l.monthly[selectedMonth] || 0),
                    0
                  ) / 1e6;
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
  }, [
    filteredResumen,
    filteredIngresosLines,
    recursoFiltro,
    filtroUnidad,
    selectedMonth,
    inicialByRecurso,
    inicialByUnidadRecurso,
    inicialByRecCode,
    inicialByUnidadRecCode,
    inicialByRecConcept,
    inicialByUnidadRecConcept,
  ]);

  // Gastos por Macro-Categoría CCP (conservando Apropiación Inicial 2026)
  const gastosTiposGroups = useMemo(() => {
    const rhMap = new Map<string, ResumenHoyRowTS>();
    for (const r of resumenHoy) rhMap.set(r.recurso, r);

    const flujoCompByRec = new Map<string, number>();
    for (const g of gastosLines) {
      flujoCompByRec.set(g.recurso, (flujoCompByRec.get(g.recurso) || 0) + g.compromiso);
    }

    const gasIniByTipo = new Map<string, number>();
    const gasIniByTipoRec = new Map<string, number>();
    for (const row of inicialGasRows) {
      if (filtroGeneralRecurso !== 'Todos' && row.recurso !== filtroGeneralRecurso) continue;
      if (filtroMacroCategoria !== 'Todas' && getMacroIngresoGroup(row.recurso) !== filtroMacroCategoria) continue;
      if (filtroUnidad !== 'Todas' && row.unidad !== filtroUnidad) continue;
      gasIniByTipo.set(row.tipoGasto, (gasIniByTipo.get(row.tipoGasto) || 0) + row.valor);
      const trKey = `${row.tipoGasto}||${row.recurso}`;
      gasIniByTipoRec.set(trKey, (gasIniByTipoRec.get(trKey) || 0) + row.valor);
    }

    const tipoMap = new Map<
      string,
      {
        name: string;
        inicial: number;
        apropiacion: number;
        compromiso: number;
        pagoEst: number;
        recursos: Map<string, { code: string; name: string; inicial: number; apropiacion: number; compromiso: number; pagoEst: number }>;
      }
    >();

    for (const g of filteredGastosLines) {
      const tipo = g.tipoGasto;
      if (!tipoMap.has(tipo)) {
        tipoMap.set(tipo, {
          name: tipo,
          inicial: gasIniByTipo.get(tipo) || 0,
          apropiacion: 0,
          compromiso: 0,
          pagoEst: 0,
          recursos: new Map(),
        });
      }
      const bucket = tipoMap.get(tipo)!;
      const rhRow = rhMap.get(g.recurso);
      const flujoTotRec = flujoCompByRec.get(g.recurso) || 0;
      const lineComp = selectedMonth === 'Todos' ? g.compromiso : g.monthly[selectedMonth] || 0;
      const pagoLine = rhRow && flujoTotRec > 0 ? (lineComp / flujoTotRec) * rhRow.valor_pago : 0;

      bucket.apropiacion += g.apropiacion;
      bucket.compromiso += lineComp;
      bucket.pagoEst += pagoLine;

      if (!bucket.recursos.has(g.recurso)) {
        bucket.recursos.set(g.recurso, {
          code: g.recurso,
          name: getResourceDisplayLabel(g.recurso, rhRow?.nombre),
          inicial: gasIniByTipoRec.get(`${tipo}||${g.recurso}`) || 0,
          apropiacion: 0,
          compromiso: 0,
          pagoEst: 0,
        });
      }
      const rb = bucket.recursos.get(g.recurso)!;
      rb.apropiacion += g.apropiacion;
      rb.compromiso += lineComp;
      rb.pagoEst += pagoLine;
    }

    return Array.from(tipoMap.values())
      .map((t) => ({
        name: t.name,
        inicial: t.inicial / 1e6,
        apropiacion: t.apropiacion / 1e6,
        compromiso: t.compromiso / 1e6,
        pago: t.pagoEst / 1e6,
        recursos: Array.from(t.recursos.values())
          .map((r) => ({
            code: r.code,
            name: r.name,
            inicial: r.inicial / 1e6,
            apropiacion: r.apropiacion / 1e6,
            compromiso: r.compromiso / 1e6,
            pago: r.pagoEst / 1e6,
          }))
          .filter((r) => Math.abs(r.apropiacion) > 0.001 || Math.abs(r.compromiso) > 0.001 || Math.abs(r.inicial) > 0.001)
          .sort((a, b) => b.compromiso - a.compromiso),
      }))
      .filter((t) => Math.abs(t.apropiacion) > 0.001 || Math.abs(t.compromiso) > 0.001 || Math.abs(t.inicial) > 0.001)
      .sort((a, b) => b.compromiso - a.compromiso);
  }, [filteredGastosLines, gastosLines, resumenHoy, selectedMonth, inicialGasRows, filtroGeneralRecurso, filtroMacroCategoria, filtroUnidad]);

  // Ejecución de Conceptos de Gasto (ComposedChart)
  const { opReferences, operacionesData, totalOpApropiacion, totalOpCompromiso } = useMemo(() => {
    const refs = Array.from(new Set(filteredGastosLines.map((g) => g.tipoGasto))).sort();
    const opMap = new Map<string, { name: string; apropiacion: number; compromiso: number }>();
    let tAprop = 0;
    let tComp = 0;

    for (const g of filteredGastosLines) {
      if (filtroReferencia !== 'Todas' && g.tipoGasto !== filtroReferencia) continue;
      const conceptName = g.concepto || g.codigo || 'Sin Concepto';
      const lineComp = selectedMonth === 'Todos' ? g.compromiso : g.monthly[selectedMonth] || 0;
      const entry = opMap.get(conceptName) || { name: conceptName, apropiacion: 0, compromiso: 0 };
      entry.apropiacion += g.apropiacion / 1e6;
      entry.compromiso += lineComp / 1e6;
      opMap.set(conceptName, entry);
      tAprop += g.apropiacion / 1e6;
      tComp += lineComp / 1e6;
    }

    let data = Array.from(opMap.values())
      .filter((d) => d.apropiacion > 0.05 || d.compromiso > 0.05)
      .sort((a, b) => b.compromiso - a.compromiso)
      .map((item) => ({
        ...item,
        apropiacion: Math.round(item.apropiacion * 10) / 10,
        compromiso: Math.round(item.compromiso * 10) / 10,
        ejecucionPct: item.apropiacion > 0 ? Math.round((item.compromiso / item.apropiacion) * 100) : 0,
      }));

    if (filtroOperacionesLimit === 'Top 5') data = data.slice(0, 5);
    else if (filtroOperacionesLimit === 'Top 10') data = data.slice(0, 10);

    return {
      opReferences: refs,
      operacionesData: data,
      totalOpApropiacion: tAprop,
      totalOpCompromiso: tComp,
    };
  }, [filteredGastosLines, filtroReferencia, filtroOperacionesLimit, selectedMonth]);

  // Gastos de Personal (2.1.1 — Ene a Dic 2026)
  const { personalGroups, personalTotalApropiacion } = useMemo(() => {
    const p211 = filteredGastosLines.filter((g) => g.codigo.startsWith('2.1.1'));
    const activeMonths: MonthKey[] =
      selectedMonth !== 'Todos'
        ? [selectedMonth]
        : personalMesesFiltro.includes('Todos')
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
  }, [filteredGastosLines, personalMesesFiltro, selectedMonth]);

  // Columnas de la Tabla Maestra Interactiva de los 22 Recursos (Resumen Hoy)
  const resourceTableColumns: DataTableColumn<ResumenHoyRowTS>[] = useMemo(
    () => [
      {
        key: 'recurso',
        label: 'Recurso',
        accessor: (r) => r.nombre,
        render: (r) => (
          <div className="flex flex-col">
            <span className="font-bold text-white">{r.nombre}</span>
            <span className="text-[10px] text-on-surface-variant">{getMacroIngresoGroup(r.recurso)}</span>
          </div>
        ),
        footerTotal: (rows) => `TOTAL (${rows.length} recursos)`,
      },
      {
        key: 'inicial',
        label: 'Inicial 2026 ($M)',
        align: 'right',
        accessor: (r) => (inicialByRecurso[r.recurso] || 0) / 1e6,
        render: (r) => <span className="text-slate-300">{fmtM((inicialByRecurso[r.recurso] || 0) / 1e6)}</span>,
        footerTotal: (rows) => fmtM(rows.reduce((s, r) => s + (inicialByRecurso[r.recurso] || 0), 0) / 1e6),
      },
      {
        key: 'aforo',
        label: 'Aforo ($M)',
        align: 'right',
        accessor: (r) => r.valor_aforo / 1e6,
        render: (r) => fmtM(r.valor_aforo / 1e6),
        footerTotal: (rows) => fmtM(rows.reduce((s, r) => s + r.valor_aforo, 0) / 1e6),
      },
      {
        key: 'recaudo',
        label: 'Recaudo ($M)',
        align: 'right',
        accessor: (r) => r.total_recaudo / 1e6,
        render: (r) => <span className="text-[#ffcc29] font-bold">{fmtM(r.total_recaudo / 1e6)}</span>,
        footerTotal: (rows) => fmtM(rows.reduce((s, r) => s + r.total_recaudo, 0) / 1e6),
      },
      {
        key: 'pctRec',
        label: '% Rec.',
        align: 'right',
        accessor: (r) => (r.valor_aforo > 0 ? (r.total_recaudo / r.valor_aforo) * 100 : r.total_recaudo > 0 ? 100 : 0),
        render: (r) => {
          const pct = r.valor_aforo > 0 ? (r.total_recaudo / r.valor_aforo) * 100 : null;
          return pct === null ? (
            <span className="text-amber-300">S/Aforo</span>
          ) : (
            <span className={pct >= 100 ? 'text-[#4ade80] font-bold' : pct >= 80 ? 'text-sky-300' : 'text-amber-300'}>
              {pct.toFixed(1)}%
            </span>
          );
        },
        footerTotal: (rows) => {
          const af = rows.reduce((s, r) => s + r.valor_aforo, 0);
          const rec = rows.reduce((s, r) => s + r.total_recaudo, 0);
          return af > 0 ? `${((rec / af) * 100).toFixed(1)}%` : 'N/A';
        },
      },
      {
        key: 'compromiso',
        label: 'Compromiso ($M)',
        align: 'right',
        accessor: (r) => r.valor_compromiso / 1e6,
        render: (r) => fmtM(r.valor_compromiso / 1e6),
        footerTotal: (rows) => fmtM(rows.reduce((s, r) => s + r.valor_compromiso, 0) / 1e6),
      },
      {
        key: 'pago',
        label: 'Pago ($M)',
        align: 'right',
        accessor: (r) => r.valor_pago / 1e6,
        render: (r) => <span className="text-sky-300">{fmtM(r.valor_pago / 1e6)}</span>,
        footerTotal: (rows) => fmtM(rows.reduce((s, r) => s + r.valor_pago, 0) / 1e6),
      },
      {
        key: 'cxp',
        label: 'Pend. Pago C−P ($M)',
        align: 'right',
        accessor: (r) => r.compromisos_pendientes_pago / 1e6,
        render: (r) => fmtM(r.compromisos_pendientes_pago / 1e6),
        footerTotal: (rows) => fmtM(rows.reduce((s, r) => s + r.compromisos_pendientes_pago, 0) / 1e6),
      },
      {
        key: 'dispHoy',
        label: 'Disponible Hoy ($M)',
        align: 'right',
        accessor: (r) => r.disp_hoy_recaudo / 1e6,
        render: (r) => (
          <span className={r.disp_hoy_recaudo < 0 ? 'text-rose-300 font-bold' : 'text-[#4ade80]'}>
            {fmtM(r.disp_hoy_recaudo / 1e6)}
          </span>
        ),
        footerTotal: (rows) => fmtM(rows.reduce((s, r) => s + r.disp_hoy_recaudo, 0) / 1e6),
      },
      {
        key: 'cajaHoy',
        label: 'Caja Teórica ($M)',
        align: 'right',
        accessor: (r) => r.caja_presupuestal_teorica / 1e6,
        render: (r) => (
          <span className={r.caja_presupuestal_teorica < 0 ? 'text-rose-300 font-bold' : 'text-white font-bold'}>
            {fmtM(r.caja_presupuestal_teorica / 1e6)}
          </span>
        ),
        footerTotal: (rows) => fmtM(rows.reduce((s, r) => s + r.caja_presupuestal_teorica, 0) / 1e6),
      },
      {
        key: 'estado',
        label: 'Estado',
        align: 'center',
        sortable: false,
        accessor: (r) =>
          r.disp_hoy_recaudo < 0
            ? 'Déficit Disp.'
            : r.total_recaudo > r.valor_aforo
              ? 'Reaforo Req.'
              : 'Normal',
        render: (r) => {
          if (r.disp_hoy_recaudo < 0) {
            return (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                Déficit Disp.
              </span>
            );
          }
          if (r.total_recaudo > r.valor_aforo) {
            return (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Reaforo Req.
              </span>
            );
          }
          return (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              Equilibrado
            </span>
          );
        },
      },
    ],
    [inicialByRecurso]
  );

  if (dataStage === 'loading') {
    return (
      <div className="max-w-7xl mx-auto py-8">
        <StateView
          state="loading"
          title="Conciliando las 3 fuentes oficiales de Ingresos y Gastos (Diciembre 2026)..."
        />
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
    filtroMacroCategoria !== 'Todas' ||
    filtroUnidad !== 'Todas' ||
    recursoFiltro !== 'Todos' ||
    selectedMonth !== 'Todos' ||
    filtroReferencia !== 'Todas' ||
    !personalMesesFiltro.includes('Todos');

  const handleResetFilters = () => {
    setFiltroGeneralRecurso('Todos');
    setFiltroMacroCategoria('Todas');
    setFiltroUnidad('Todas');
    setRecursoFiltro('Todos');
    setSelectedMonth('Todos');
    setFiltroReferencia('Todas');
    setPersonalMesesFiltro(['Todos']);
    setExpandedPieGroup(null);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const baseCierre = financialTruth.cierre2026.escenarios.base.kpis;
  const maxHeatVal = Math.max(
    1,
    ...monthlySeries.flatMap((m) => [m.ingresos, m.compromisos])
  );

  return (
    <div className="flex flex-col gap-8 mb-20 max-w-7xl mx-auto">
      {/* Header Ejecutivo + Barra de Cross-Filtering Global */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[#ffcc29] text-xs uppercase tracking-widest font-bold font-mono">
                UPTC · VAFI 3.0
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <Database size={11} />
                {dataOrigin === 'csv_live'
                  ? '3 Fuentes Oficiales en Vivo · Excl. UNISALUD'
                  : 'Snapshot Conciliado 3 Fuentes · Excl. UNISALUD'}
              </span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold font-display text-white tracking-tight">
              Centro de Inteligencia Financiera
            </h2>
            <p className="text-xs font-mono text-on-surface-variant mt-1">
              Corte activo: <strong className="text-white">{fechaCorteHeader}</strong> · Conciliación transversal verificada
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 items-center">
            <button
              type="button"
              onClick={() => onNavigate('inteligencia-caja')}
              className="bg-sky-500/15 text-sky-300 border border-sky-400/30 px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 hover:bg-sky-500/25 transition-all cursor-pointer"
            >
              <Activity size={15} />
              Cierre Fiscal 2026
            </button>
            <button
              type="button"
              onClick={() => onNavigate('presupuesto-comparativo')}
              className="bg-purple-500/15 text-purple-300 border border-purple-400/30 px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 hover:bg-purple-500/25 transition-all cursor-pointer"
            >
              <TrendingUp size={15} />
              Proyecto 2027
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="bg-primary-container text-on-primary-container px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 hover:brightness-110 shadow-[0_4px_15px_rgba(255,204,41,0.2)] transition-all active:scale-95 cursor-pointer"
            >
              <Download size={16} />
              Exportar PDF
            </button>
          </div>
        </div>

        {/* Panel de Cross-Filtering Global y Breadcrumb de Drill-Down */}
        <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
                Macro-Categoría
              </span>
              <div className="flex items-center bg-white/5 rounded-xl border border-white/10 px-3 py-2">
                <Layers size={14} className="text-on-surface-variant mr-2 shrink-0" />
                <select
                  aria-label="Filtrar por macro-categoría de ingreso"
                  value={filtroMacroCategoria}
                  onChange={(e) => {
                    setFiltroMacroCategoria(e.target.value);
                    setFiltroGeneralRecurso('Todos');
                  }}
                  className="bg-transparent text-xs text-white outline-none font-mono cursor-pointer w-full"
                >
                  <option value="Todas" className="bg-[#0f172a]">Todas las Macro-Categorías (4)</option>
                  {VALID_MACRO_INGRESOS.map((m) => (
                    <option key={m} value={m} className="bg-[#0f172a]">{m}</option>
                  ))}
                </select>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
                Recurso Presupuestal
              </span>
              <div className="flex items-center bg-white/5 rounded-xl border border-white/10 px-3 py-2">
                <Filter size={14} className="text-on-surface-variant mr-2 shrink-0" />
                <select
                  aria-label="Filtrar tablero por recurso presupuestal"
                  value={filtroGeneralRecurso}
                  onChange={(e) => setFiltroGeneralRecurso(e.target.value)}
                  className="bg-transparent text-xs text-white outline-none font-mono cursor-pointer w-full"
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
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
                Unidad Ejecutora
              </span>
              <div className="flex items-center bg-white/5 rounded-xl border border-white/10 px-3 py-2">
                <Wallet size={14} className="text-on-surface-variant mr-2 shrink-0" />
                <select
                  aria-label="Filtrar por unidad ejecutora"
                  value={filtroUnidad}
                  onChange={(e) => setFiltroUnidad(e.target.value)}
                  className="bg-transparent text-xs text-white outline-none font-mono cursor-pointer w-full"
                >
                  <option value="Todas" className="bg-[#0f172a]">Todas las Unidades ({unidadesOptions.length})</option>
                  {unidadesOptions.map((u) => (
                    <option key={u} value={u} className="bg-[#0f172a]">
                      {u.length > 34 ? u.substring(0, 34) + '...' : u}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
                Corte Mensual (Cross-Filter)
              </span>
              <div className="flex items-center bg-white/5 rounded-xl border border-white/10 px-3 py-2">
                <Calendar size={14} className="text-on-surface-variant mr-2 shrink-0" />
                <select
                  aria-label="Filtrar por mes"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value as MonthKey | 'Todos')}
                  className="bg-transparent text-xs text-white outline-none font-mono cursor-pointer w-full"
                >
                  <option value="Todos" className="bg-[#0f172a]">Acumulado Anual (Ene–Dic 2026)</option>
                  {ALL_MONTHS_12.map((m) => (
                    <option key={m} value={m} className="bg-[#0f172a]">
                      {MONTH_LABELS_ES[m]} 2026
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>

          {/* Breadcrumb jerárquico de drill-down + filtros activos */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5 text-[11px] font-mono">
            <div className="flex flex-wrap items-center gap-1.5 text-on-surface-variant">
              <span className="uppercase text-[10px] font-bold">Jerarquía activa:</span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-white hover:text-[#ffcc29] font-bold cursor-pointer"
              >
                Nivel 1: Consolidado UPTC
              </button>
              {filtroMacroCategoria !== 'Todas' && (
                <>
                  <ChevronRight size={12} />
                  <button
                    type="button"
                    onClick={() => setFiltroGeneralRecurso('Todos')}
                    className="text-sky-300 hover:underline cursor-pointer"
                  >
                    Nivel 2: {filtroMacroCategoria}
                  </button>
                </>
              )}
              {filtroGeneralRecurso !== 'Todos' && (
                <>
                  <ChevronRight size={12} />
                  <span className="text-[#ffcc29] font-bold">
                    Nivel 3: Recurso {filtroGeneralRecurso}
                  </span>
                </>
              )}
              {filtroUnidad !== 'Todas' && (
                <>
                  <ChevronRight size={12} />
                  <span className="text-emerald-300 font-bold">Nivel 4: {filtroUnidad}</span>
                </>
              )}
              {selectedMonth !== 'Todos' && (
                <>
                  <ChevronRight size={12} />
                  <span className="text-purple-300 font-bold">Mes: {MONTH_LABELS_ES[selectedMonth]}</span>
                </>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={12} />
                Restablecer filtros
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Franja de Conservación de Presupuesto Inicial 2026 vs Definitivo Vigente */}
      <section aria-label="Presupuesto inicial frente a definitivo 2026" className="glass-card rounded-2xl p-4 border border-[#ffcc29]/25 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white/5 rounded-xl p-3.5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
            Presupuesto Inicial Ingresos 2026
          </span>
          <span className="text-lg font-bold font-mono text-white num-tabular mt-0.5 block">
            {fmtM(kpis.inicialIngresosM)} <span className="text-xs font-normal text-on-surface-variant">M</span>
          </span>
          <span className="text-[10px] font-mono text-slate-400">Aforo inicial aprobado (sin UNISALUD)</span>
        </div>
        <div className="bg-white/5 rounded-xl p-3.5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
            Modificaciones / Adiciones Ingresos
          </span>
          <span className={`text-lg font-bold font-mono num-tabular mt-0.5 block ${kpis.modificacionesIngresosM >= 0 ? 'text-[#4ade80]' : 'text-rose-300'}`}>
            {kpis.modificacionesIngresosM >= 0 ? '+' : ''}{fmtM(kpis.modificacionesIngresosM)} <span className="text-xs font-normal text-on-surface-variant">M</span>
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {kpis.modificacionesIngresosM >= 0 ? '+' : ''}{kpis.modificacionesIngresosPct.toFixed(1)}% frente al Inicial 2026
          </span>
        </div>
        <div className="bg-white/5 rounded-xl p-3.5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
            Apropiación Inicial Gastos 2026
          </span>
          <span className="text-lg font-bold font-mono text-white num-tabular mt-0.5 block">
            {fmtM(kpis.inicialGastosM)} <span className="text-xs font-normal text-on-surface-variant">M</span>
          </span>
          <span className="text-[10px] font-mono text-slate-400">Apropiación inicial CCP (sin UNISALUD)</span>
        </div>
        <div className="bg-white/5 rounded-xl p-3.5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
            Modificaciones / Adiciones Gastos
          </span>
          <span className={`text-lg font-bold font-mono num-tabular mt-0.5 block ${kpis.modificacionesGastosM >= 0 ? 'text-sky-300' : 'text-rose-300'}`}>
            {kpis.modificacionesGastosM >= 0 ? '+' : ''}{fmtM(kpis.modificacionesGastosM)} <span className="text-xs font-normal text-on-surface-variant">M</span>
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {kpis.modificacionesGastosM >= 0 ? '+' : ''}{kpis.modificacionesGastosPct.toFixed(1)}% frente a Aprop. Inicial
          </span>
        </div>
      </section>

      {/* Grid Ejecutivo de 8 Tarjetas KPI Interactivas */}
      <section aria-label="Indicadores financieros principales" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Aforo Definitivo Ingresos"
          value={fmtM(kpis.aforoM)}
          unit="mill. COP"
          tone="info"
          statusLabel={`Inicial ${fmtM(kpis.inicialIngresosM)}M`}
          source="Inicial 2026 + Resumen Hoy"
          progressPct={100}
          detailHint="Ver Inicial vs Aforo por fuente ↓"
          onClick={() => scrollToSection('sec-ingresos')}
        />
        <KpiCard
          label="Recaudo Efectivo"
          value={fmtM(kpis.recaudoM)}
          unit="mill. COP"
          tone={kpis.recaudoPct >= 90 ? 'positive' : 'warning'}
          statusLabel={`${kpis.recaudoPct.toFixed(1)}% del aforo`}
          source="Resumen Hoy.csv"
          progressPct={kpis.recaudoPct}
          detailHint="Explorar recaudo por recurso ↓"
          onClick={() => scrollToSection('sec-tabla-maestra')}
        />
        <KpiCard
          label="Apropiación Definitiva"
          value={fmtM(kpis.apropiacionM)}
          unit="mill. COP"
          tone="neutral"
          statusLabel={`Inicial ${fmtM(kpis.inicialGastosM)}M · Ejec ${kpis.compVsApropPct.toFixed(1)}%`}
          source="Inicial 2026 + Gastos Flujo"
          progressPct={kpis.compVsApropPct}
          detailHint="Ver grupos CCP de gasto ↓"
          onClick={() => scrollToSection('sec-gastos')}
        />
        <KpiCard
          label="Compromisos Presupuestales"
          value={fmtM(kpis.compromisoM)}
          unit="mill. COP"
          tone="gold"
          statusLabel={`${kpis.compVsRecaudoPct.toFixed(1)}% vs Recaudo`}
          source="Resumen Hoy.csv"
          progressPct={kpis.compVsRecaudoPct}
          detailHint="Abrir análisis Cierre 2026 →"
          onClick={() => onNavigate('inteligencia-caja')}
        />
        <KpiCard
          label="Pagos Efectivos"
          value={fmtM(kpis.pagoM)}
          unit="mill. COP"
          tone="info"
          statusLabel={`${kpis.pagoVsCompPct.toFixed(1)}% Pago/Comp.`}
          source="Resumen Hoy.csv"
          progressPct={kpis.pagoVsCompPct}
          detailHint="Abrir Tesorería y Caja Hoy →"
          onClick={() => onNavigate('caja-hoy')}
        />
        <KpiCard
          label="Compromisos Pendientes (C−P)"
          value={fmtM(kpis.cxpM)}
          unit="mill. COP"
          tone="warning"
          statusLabel="Rezago potencial"
          source="Resumen Hoy.csv"
          detailHint="Ver CxP vs Reservas →"
          onClick={() => onNavigate('inteligencia-caja')}
        />
        <KpiCard
          label="Caja Presupuestal Teórica"
          value={fmtM(kpis.cajaHoyM)}
          unit="mill. COP"
          tone={kpis.cajaHoyM >= 0 ? 'positive' : 'negative'}
          statusLabel={`Disp. Hoy ${fmtM(kpis.dispHoyM)}M`}
          source="Recaudo − Pago"
          detailHint="Conciliar con Bancos Tabla 2 →"
          onClick={() => onNavigate('informe-flujo-caja')}
        />
        <KpiCard
          label="Recursos del Balance 2026"
          value={fmtM(kpis.recursosBalanceM)}
          unit="mill. COP"
          tone="ai"
          statusLabel="Rubros 1.2.10.*"
          source="Ingresos Flujo(1).csv"
          active={recursoFiltro === 'Recursos del Balance'}
          detailHint={
            recursoFiltro === 'Recursos del Balance'
              ? 'Filtro activo · clic para ver Todos'
              : 'Clic para filtrar Recursos del Balance'
          }
          onClick={() => {
            setRecursoFiltro((prev) => (prev === 'Recursos del Balance' ? 'Todos' : 'Recursos del Balance'));
            scrollToSection('sec-ingresos');
          }}
        />
      </section>

      {/* Franja Ejecutiva de Proyección de Cierre 2026 y Riesgos Financieros Proactivos */}
      <section className="glass-card rounded-3xl p-6 border border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30">
              PROYECCIÓN CIERRE ESCENARIO BASE (DETERMINÍSTICO)
            </span>
            <span className="text-[10px] font-mono text-on-surface-variant">
              Diferenciado de ejecución efectiva al corte
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <span className="text-[10px] font-mono text-on-surface-variant block">Recaudo Cierre Est.</span>
              <span className="text-base font-bold font-mono text-white num-tabular">
                {fmtM(baseCierre.recaudoCierre / 1e6)} M
              </span>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <span className="text-[10px] font-mono text-on-surface-variant block">Pagos Cierre Est.</span>
              <span className="text-base font-bold font-mono text-sky-300 num-tabular">
                {fmtM(baseCierre.pagosCierre / 1e6)} M
              </span>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <span className="text-[10px] font-mono text-on-surface-variant block">Rezago Proyectado</span>
              <span className="text-base font-bold font-mono text-amber-300 num-tabular">
                {fmtM(baseCierre.rezagoTotalCierre / 1e6)} M
              </span>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <span className="text-[10px] font-mono text-on-surface-variant block">Caja Cierre Est.</span>
              <span className="text-base font-bold font-mono text-[#4ade80] num-tabular">
                {fmtM(baseCierre.cajaProyectadaCierre / 1e6)} M
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 lg:border-l border-white/10 lg:pl-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
              <ShieldAlert size={15} />
              {financialTruth.alertasProactivas.length} Alertas Financieras Activas
            </span>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="text-[11px] font-mono text-sky-300 hover:underline cursor-pointer"
            >
              Ver todas →
            </button>
          </div>
          <div className="space-y-1.5">
            {financialTruth.alertasProactivas.slice(0, 2).map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => onNavigate(al.moduloDestino)}
                className="w-full text-left p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/25 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-white truncate">{al.hallazgo}</span>
                  <span className="text-[10px] font-mono text-rose-300 shrink-0">{al.magnitud}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Gráficos Avanzados Fila 1: Evolución Mensual + Cascada (Waterfall) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <ChartContainer
            title="Evolución Mensual de Ingresos vs. Compromisos (Ene–Dic 2026)"
            subtitle="¿Cómo evoluciona el flujo mensual de ingresos frente a compromisos presupuestales? Haga clic en cualquier mes para aplicar cross-filtering."
            sourceLabel="Ingresos Flujo(1).csv & Gastos Flujo(1).csv"
            cutoffLabel={fechaCorteHeader}
            exportFileName="vafi_evolucion_mensual_2026"
            data={monthlySeries}
            tableColumns={[
              { key: 'mesCompleto', label: 'Mes' },
              { key: 'ingresos', label: 'Ingresos ($M)', align: 'right', format: (v) => fmtM(Number(v)) },
              { key: 'compromisos', label: 'Compromisos ($M)', align: 'right', format: (v) => fmtM(Number(v)) },
              { key: 'brecha', label: 'Saldo Mensual ($M)', align: 'right', format: (v) => fmtM(Number(v)) },
            ]}
            headerRight={
              <div className="flex items-center gap-1 text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => setVisibleSeries((s) => ({ ...s, ingresos: !s.ingresos }))}
                  className={`px-2 py-1 rounded border cursor-pointer ${
                    visibleSeries.ingresos
                      ? 'bg-[#ffcc29]/20 text-[#ffcc29] border-[#ffcc29]/40'
                      : 'bg-white/5 text-on-surface-variant border-white/10'
                  }`}
                >
                  Ingresos
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleSeries((s) => ({ ...s, compromisos: !s.compromisos }))}
                  className={`px-2 py-1 rounded border cursor-pointer ${
                    visibleSeries.compromisos
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                      : 'bg-white/5 text-on-surface-variant border-white/10'
                  }`}
                >
                  Compromisos
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleSeries((s) => ({ ...s, brecha: !s.brecha }))}
                  className={`px-2 py-1 rounded border cursor-pointer ${
                    visibleSeries.brecha
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-white/5 text-on-surface-variant border-white/10'
                  }`}
                >
                  Brecha
                </button>
              </div>
            }
            footerNote={`Línea punteada: promedio mensual de ingresos Ene–Nov (${fmtM(avgMonthlyIng)} M). Diciembre refleja ejecución parcial al corte.`}
          >
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={monthlySeries}
                  margin={{ top: 16, right: 12, left: 4, bottom: 8 }}
                  onClick={(state: any) => {
                    if (state && state.activePayload && state.activePayload[0]) {
                      const key = state.activePayload[0].payload.key as MonthKey;
                      setSelectedMonth((prev) => (prev === key ? 'Todos' : key));
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="mes" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}B`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--vafi-tooltip-bg)',
                      border: '1px solid var(--vafi-tooltip-border)',
                      borderRadius: '12px',
                      color: 'var(--vafi-tooltip-text)',
                      fontSize: '12px',
                    }}
                    formatter={(value: any, name: any) => [`${fmtM(Number(value) || 0)} M`, String(name || '')]}
                  />
                  <ReferenceLine
                    y={avgMonthlyIng}
                    stroke="#ffcc29"
                    strokeDasharray="4 4"
                    strokeOpacity={0.5}
                  />
                  {visibleSeries.ingresos && (
                    <Bar dataKey="ingresos" name="Ingresos Mensuales" fill="#ffcc29" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  )}
                  {visibleSeries.compromisos && (
                    <Bar dataKey="compromisos" name="Compromisos Mensuales" fill="#38bdf8" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  )}
                  {visibleSeries.brecha && (
                    <Line
                      type="monotone"
                      dataKey="brecha"
                      name="Saldo Mensual (Ing − Comp)"
                      stroke="#4ade80"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#4ade80' }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </ChartContainer>
        </div>

        <div className="xl:col-span-5">
          <ChartContainer
            title="Cascada de Equilibrio Presupuestal (Waterfall)"
            subtitle="¿Cómo evoluciona el Presupuesto Inicial 2026 hasta el Aforo Vigente, Recaudo, Compromisos, Disponible y Caja Teórica?"
            sourceLabel="Presupuesto Inicial 2026 + Resumen Hoy.csv"
            cutoffLabel={fechaCorteHeader}
            exportFileName="vafi_cascada_equilibrio_2026"
            data={waterfallData}
            tableColumns={[
              { key: 'etapa', label: 'Etapa del Puente' },
              { key: 'valor', label: 'Valor ($M COP)', align: 'right', format: (v) => fmtM(Number(v)) },
            ]}
            footerNote="Puente completo: Inicial 2026 + Adiciones/Modificaciones = Aforo Vigente; Caja Teórica = Recaudo Efectivo − Pagos Efectivos."
          >
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterfallData} margin={{ top: 18, right: 8, left: 4, bottom: 28 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis
                    dataKey="etapa"
                    stroke="#94a3b8"
                    fontSize={10}
                    angle={-22}
                    textAnchor="end"
                    interval={0}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}B`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--vafi-tooltip-bg)',
                      border: '1px solid var(--vafi-tooltip-border)',
                      borderRadius: '12px',
                      color: 'var(--vafi-tooltip-text)',
                      fontSize: '12px',
                    }}
                    formatter={(_value: any, name: any, props: any) => {
                      if (name === 'Base') return [null, null];
                      return [`${fmtM(Number(props?.payload?.valor) || 0)} M`, props?.payload?.etapa || ''];
                    }}
                  />
                  <Bar dataKey="base" name="Base" stackId="wf" fill="transparent" isAnimationActive={false} />
                  <Bar dataKey="delta" name="Magnitud ($M)" stackId="wf" radius={[4, 4, 0, 0]} maxBarSize={36}>
                    {waterfallData.map((entry, idx) => (
                      <Cell key={`wf-${idx}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartContainer>
        </div>
      </section>

      {/* Mapa de Calor Mensual (Patrones de Estacionalidad Ingresos vs Compromisos) */}
      <section className="glass-card rounded-[28px] p-6 md:p-8 border border-white/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-display font-bold text-white">
              Mapa de Calor de Estacionalidad Mensual (Ene–Dic 2026)
            </h3>
            <p className="text-xs text-on-surface-variant">
              Identifica picos de recaudo y concentración de compromisos. Clic en un mes para filtrar todo el tablero.
            </p>
          </div>
          {selectedMonth !== 'Todos' && (
            <button
              type="button"
              onClick={() => setSelectedMonth('Todos')}
              className="text-xs font-mono text-amber-300 hover:underline cursor-pointer"
            >
              Ver todos los meses (actual: {MONTH_LABELS_ES[selectedMonth]})
            </button>
          )}
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <div className="min-w-[760px] grid grid-cols-13 gap-1.5 text-[11px] font-mono">
            <div className="text-on-surface-variant font-bold py-2 px-2">Serie ($M)</div>
            {monthlySeries.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedMonth((prev) => (prev === m.key ? 'Todos' : m.key))}
                className={`py-2 text-center rounded-lg font-bold cursor-pointer transition-colors ${
                  selectedMonth === m.key
                    ? 'bg-[#ffcc29] text-black'
                    : 'bg-white/5 text-on-surface-variant hover:text-white'
                }`}
              >
                {m.mes}
              </button>
            ))}

            <div className="text-white font-bold py-2.5 px-2 flex items-center">Ingresos</div>
            {monthlySeries.map((m) => {
              const intensity = Math.min(0.85, Math.max(0.08, (m.ingresos / maxHeatVal) * 0.85));
              return (
                <button
                  key={`hi-${m.key}`}
                  type="button"
                  onClick={() => setSelectedMonth((prev) => (prev === m.key ? 'Todos' : m.key))}
                  style={{ backgroundColor: `rgba(255, 204, 41, ${intensity})` }}
                  className="py-2.5 px-1 rounded-lg text-center font-bold text-white num-tabular cursor-pointer hover:ring-1 hover:ring-white/50"
                  title={`${m.mesCompleto}: Ingresos ${fmtM(m.ingresos)} M`}
                >
                  {(m.ingresos / 1000).toFixed(1)}B
                </button>
              );
            })}

            <div className="text-white font-bold py-2.5 px-2 flex items-center">Compromisos</div>
            {monthlySeries.map((m) => {
              const intensity = Math.min(0.85, Math.max(0.08, (m.compromisos / maxHeatVal) * 0.85));
              return (
                <button
                  key={`hg-${m.key}`}
                  type="button"
                  onClick={() => setSelectedMonth((prev) => (prev === m.key ? 'Todos' : m.key))}
                  style={{ backgroundColor: `rgba(56, 189, 248, ${intensity})` }}
                  className="py-2.5 px-1 rounded-lg text-center font-bold text-white num-tabular cursor-pointer hover:ring-1 hover:ring-white/50"
                  title={`${m.mesCompleto}: Compromisos ${fmtM(m.compromisos)} M`}
                >
                  {(m.compromisos / 1000).toFixed(1)}B
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tabla Maestra Interactiva de los 22 Recursos (Resumen Hoy.csv) */}
      <section id="sec-tabla-maestra" className="scroll-mt-24">
        <DataTable
          title="Matriz Consolidada de Ejecución por Recurso (22 Fuentes Oficiales)"
          subtitle="Ordenable, buscable y exportable a CSV/Excel. Haga clic en cualquier fila para aplicar cross-filtering en todo el tablero."
          rows={filteredResumen}
          columns={resourceTableColumns}
          exportFileName="vafi_matriz_22_recursos_dic2026"
          pageSize={25}
          getRowKey={(r) => r.recurso}
          onRowClick={(r) =>
            setFiltroGeneralRecurso((prev) => (prev === r.recurso ? 'Todos' : r.recurso))
          }
        />
      </section>

      {/* Sección Análisis de Ingresos (Drill-Down Jerárquico de 3 Niveles) */}
      <section id="sec-ingresos" className="scroll-mt-24 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-display text-white flex items-center gap-2 font-bold">
              <Wallet className="text-[#ffcc29]" size={22} />
              Análisis Jerárquico de Ingresos (Macro → Recurso → Concepto)
            </h3>
            <p className="text-xs font-mono text-on-surface-variant mt-1">
              {recursoFiltro === 'Todos'
                ? 'Totales conciliados con Resumen Hoy.csv; desglose de conceptos desde Ingresos Flujo(1).csv'
                : recursoFiltro === 'Recursos del Balance'
                  ? 'Rubros 1.2.10.* (Recursos del Balance incorporados en 2026)'
                  : 'Ingresos corrientes y de capital sin Recursos del Balance'}
            </p>
          </div>
          <div className="flex bg-white/5 rounded-xl p-1 border border-white/10">
            {(['Todos', 'Recursos UPTC', 'Recursos del Balance'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRecursoFiltro(tab)}
                className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-colors cursor-pointer ${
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

        {ingresosTiposGroups.length === 0 ? (
          <StateView
            state="empty"
            title="Sin ingresos para la combinación de filtros activa"
            actionLabel="Restablecer filtros"
            onAction={handleResetFilters}
          />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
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
                .slice(0, 2);

              return (
                <div
                  key={id}
                  className="glass-card rounded-[24px] p-6 flex flex-col relative overflow-hidden transition-all duration-200"
                >
                  <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${color}`}></div>

                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setFiltroMacroCategoria((prev) => (prev === g.name ? 'Todas' : g.name))
                          }
                          className="text-left group cursor-pointer"
                          title="Clic para cruzar filtros por esta macro-categoría"
                        >
                          <h4 className="text-xl font-display font-bold text-white group-hover:text-[#ffcc29] transition-colors">
                            {g.name}
                          </h4>
                        </button>
                        <p className="text-[10px] text-on-surface-variant font-mono tracking-widest uppercase mb-4 mt-1">
                          {g.recursos.length} {g.recursos.length === 1 ? 'recurso' : 'recursos'} · Clic en título para filtrar
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-white/5 p-3 rounded-xl border border-white/10">
                        <div>
                          <span className="text-[10px] text-on-surface-variant block mb-0.5">Inicial 2026</span>
                          <span className="text-sm font-bold font-mono text-white num-tabular">
                            {fmtM(g.inicial)} <span className="text-[10px] text-on-surface-variant">M</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-on-surface-variant block mb-0.5">Aforo</span>
                          <span className="text-sm font-bold font-mono text-sky-300 num-tabular">
                            {fmtM(g.aforo)} <span className="text-[10px] text-on-surface-variant">M</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-on-surface-variant block mb-0.5">Recaudo</span>
                          <span className="text-sm font-bold font-mono text-primary-container num-tabular">
                            {fmtM(g.recaudo)} <span className="text-[10px] text-on-surface-variant">M</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="w-full md:w-56 flex flex-col items-center justify-center shrink-0 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
                      <div className="relative w-24 h-24 flex items-center justify-center mb-2">
                        <svg className="w-full h-full -rotate-90" aria-hidden="true">
                          <circle cx="48" cy="48" r="40" fill="transparent" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
                          <circle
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
                          <span className="text-lg font-bold text-white num-tabular">{g.ejecucionPct.toFixed(1)}%</span>
                          <span className="text-[9px] text-on-surface-variant font-mono">Ejecución</span>
                        </div>
                      </div>

                      <div className="w-full space-y-1.5">
                        {topSubItems.map((item) => (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() =>
                              setFiltroGeneralRecurso((prev) => (prev === item.code ? 'Todos' : item.code))
                            }
                            className="bg-white/5 hover:bg-white/10 px-2.5 py-1.5 rounded-lg flex justify-between items-center w-full cursor-pointer transition-colors"
                          >
                            <span className="text-[10px] text-on-surface-variant uppercase truncate mr-2" title={item.name}>
                              {item.name}
                            </span>
                            <span className="text-xs font-bold text-white whitespace-nowrap num-tabular">
                              {fmtM(item.recaudo)}M
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {g.recursos.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-white/10 w-full">
                      <button
                        type="button"
                        onClick={() => setExpandedIngresoGroup(isExpanded ? null : id)}
                        className="w-full flex items-center justify-center gap-2 text-xs font-mono text-on-surface-variant hover:text-white transition-colors bg-white/5 hover:bg-white/10 py-2 rounded-lg cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp size={16} /> Ocultar Recursos
                          </>
                        ) : (
                          <>
                            <ChevronDown size={16} /> Drill-down: Ver Recursos y Conceptos ({g.recursos.length})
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
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setFiltroGeneralRecurso((prev) => (prev === recItem.code ? 'Todos' : recItem.code))
                                    }
                                    className="flex-1 text-left cursor-pointer group"
                                  >
                                    <span className="text-xs font-bold text-white group-hover:text-[#ffcc29] block">
                                      {recItem.name}
                                    </span>
                                    <span className="text-[10px] font-mono text-on-surface-variant/80">
                                      Inicial: {fmtM(recItem.inicial)}M | Aforo: {fmtM(recItem.aforo)}M | Recaudo:{' '}
                                      {fmtM(recItem.recaudo)}M
                                    </span>
                                  </button>
                                  <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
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
                                      type="button"
                                      onClick={() => setExpandedRecursoItem(isRecExpanded ? null : recId)}
                                      className="text-[10px] font-mono px-2.5 py-1 rounded bg-white/5 hover:bg-white/15 text-primary-container hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                                    >
                                      {isRecExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                      {isRecExpanded ? 'Ocultar' : `Conceptos (${recItem.conceptos.length})`}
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
                                        <span className="col-span-2 text-on-surface-variant text-right num-tabular">
                                          {fmtM(cItem.inicial)}M
                                        </span>
                                        <span className="col-span-2 text-sky-300 text-right num-tabular">
                                          {fmtM(cItem.aforo)}M
                                        </span>
                                        <span className="col-span-2 text-primary-container font-bold text-right num-tabular">
                                          {fmtM(cItem.recaudo)}M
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
        )}
      </section>

      {/* Peso de Ingresos por Macro-Categoría (Pie interactivo con ChartContainer) */}
      <ChartContainer
        title="Participación de Ingresos por Macro-Categoría"
        subtitle="Seleccione un segmento para explorar su desglose de recursos y aplicar cross-filtering."
        sourceLabel="Resumen Hoy.csv"
        cutoffLabel={fechaCorteHeader}
        exportFileName="vafi_peso_ingresos_2026"
        data={ingresosTiposGroups.map((g) => ({
          macro: g.name,
          aforo: Math.round(g.aforo * 10) / 10,
          recaudo: Math.round(g.recaudo * 10) / 10,
          ejecucionPct: g.ejecucionPct,
        }))}
        tableColumns={[
          { key: 'macro', label: 'Macro-Categoría' },
          { key: 'aforo', label: 'Aforo ($M)', align: 'right', format: (v) => fmtM(Number(v)) },
          { key: 'recaudo', label: 'Recaudo ($M)', align: 'right', format: (v) => fmtM(Number(v)) },
          { key: 'ejecucionPct', label: '% Ejecución', align: 'right', format: (v) => `${v}%` },
        ]}
      >
        {(() => {
          const pieData = ingresosTiposGroups.map((g, idx) => ({
            name: g.name,
            value: Math.round(g.recaudo * 10) / 10,
            recursos: g.recursos,
            fill: idx % 4 === 0 ? '#4ade80' : idx % 4 === 1 ? '#8b5cf6' : idx % 4 === 2 ? '#f43f5e' : '#ffcc29',
          }));

          const activeItem = expandedPieGroup ? pieData.find((d) => d.name === expandedPieGroup) : null;
          const totalRecaudo = pieData.reduce((acc, curr) => acc + curr.value, 0);

          return (
            <div
              className={`grid grid-cols-1 ${
                expandedPieGroup && activeItem ? 'lg:grid-cols-2' : ''
              } gap-8 items-center`}
            >
              <div className="h-[360px] w-full cursor-pointer relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={expandedPieGroup && activeItem ? 130 : 155}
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
                          className="transition-all duration-200 hover:brightness-110"
                          style={{
                            opacity: expandedPieGroup && expandedPieGroup !== entry.name ? 0.35 : 1,
                            transform: activeIndex === index ? 'scale(1.03)' : 'scale(1)',
                            transformOrigin: 'center',
                          }}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: any, name: any) => {
                        const num = Number(value) || 0;
                        return [
                          `${fmtM(num)} mill (${totalRecaudo > 0 ? ((num / totalRecaudo) * 100).toFixed(1) : '0.0'}%)`,
                          String(name || ''),
                        ];
                      }}
                      contentStyle={{
                        backgroundColor: 'var(--vafi-tooltip-bg)',
                        border: '1px solid var(--vafi-tooltip-border)',
                        borderRadius: '12px',
                        color: 'var(--vafi-tooltip-text)',
                      }}
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      iconType="circle"
                      onClick={(e) => setExpandedPieGroup(e.value === expandedPieGroup ? null : String(e.value))}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {expandedPieGroup && activeItem && (
                <div className="space-y-4">
                  <div className="border-l-4 pl-5 py-1" style={{ borderColor: activeItem.fill }}>
                    <h4 className="text-2xl font-display font-bold text-white">{activeItem.name}</h4>
                    <p className="text-xl font-mono font-bold num-tabular" style={{ color: activeItem.fill }}>
                      {fmtM(activeItem.value)} millones
                    </p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Participación:{' '}
                      <strong className="text-white">
                        {totalRecaudo > 0 ? ((activeItem.value / totalRecaudo) * 100).toFixed(1) : '0.0'}%
                      </strong>{' '}
                      del recaudo visible
                    </p>
                  </div>

                  <div className="bg-white/5 rounded-2xl p-5 border border-white/10 max-h-[260px] overflow-y-auto custom-scrollbar space-y-3">
                    {[...activeItem.recursos]
                      .sort((a, b) => b.recaudo - a.recaudo)
                      .map((rec) => {
                        const pct = activeItem.value > 0 ? (rec.recaudo / activeItem.value) * 100 : 0;
                        return (
                          <button
                            key={rec.code}
                            type="button"
                            onClick={() =>
                              setFiltroGeneralRecurso((prev) => (prev === rec.code ? 'Todos' : rec.code))
                            }
                            className="w-full text-left flex flex-col gap-1.5 group cursor-pointer"
                          >
                            <div className="flex justify-between items-end text-xs">
                              <span className="text-white group-hover:text-[#ffcc29] font-medium truncate pr-3">
                                {rec.name}
                              </span>
                              <span className="font-mono font-bold text-white whitespace-nowrap num-tabular">
                                {fmtM(rec.recaudo)} M ({pct.toFixed(1)}%)
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: activeItem.fill }}
                              />
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </ChartContainer>

      {/* Sección Análisis de Gastos CCP */}
      <section id="sec-gastos" className="scroll-mt-24 space-y-6">
        <div>
          <h3 className="text-xl font-display text-white flex items-center gap-2 font-bold">
            <Wallet className="text-secondary" size={22} />
            Análisis de Gastos por Clasificación Presupuestal (CCP)
          </h3>
          <p className="text-xs font-mono text-on-surface-variant mt-1">
            Apropiación y Compromisos desde Gastos Flujo(1).csv (1.965 líneas) · Pago Efectivo conciliado por razón P/C de Resumen Hoy ({fmtM(kpis.pagoM)} M)
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {gastosTiposGroups.map((gasto, idx) => {
            const isExpanded = expandedGastoCardGroup === gasto.name;
            const pctNum = gasto.compromiso > 0 ? (gasto.pago / gasto.compromiso) * 100 : 0;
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
                className="glass-card rounded-[24px] p-6 flex flex-col relative overflow-hidden border border-white/10"
              >
                <div className={`absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b ${colorClass}`} />

                <div className="flex flex-col md:flex-row gap-6">
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-xl font-display font-bold text-white mb-1">{gasto.name}</h4>
                      <div className="grid grid-cols-2 gap-2 bg-white/5 p-2.5 rounded-xl border border-white/10 mb-4 mt-2">
                        <div>
                          <span className="text-[10px] text-on-surface-variant block">Inicial 2026</span>
                          <span className="text-xs font-bold font-mono text-white num-tabular">
                            {fmtM(gasto.inicial)} <span className="text-[10px] text-on-surface-variant">M</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-on-surface-variant block">Apropiación Vigente</span>
                          <span className="text-xs font-bold font-mono text-sky-300 num-tabular">
                            {fmtM(gasto.apropiacion)} <span className="text-[10px] text-on-surface-variant">M</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <span className="text-xs text-on-surface-variant block mb-0.5">Compromiso Acumulado</span>
                        <span className="text-2xl font-bold font-mono text-white num-tabular">
                          {fmtM(gasto.compromiso)} <span className="text-xs font-sans text-on-surface-variant font-normal">mill.</span>
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-on-surface-variant block mb-0.5">Pago Efectivo (Conciliado P/C)</span>
                        <span className="text-3xl font-display font-bold text-secondary num-tabular">
                          {fmtM(gasto.pago)} <span className="text-xs font-sans text-on-surface-variant font-normal">mill.</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full md:w-56 flex flex-col items-center justify-center shrink-0 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
                    <div className="relative w-28 h-28 flex items-center justify-center mb-4">
                      <svg className="w-full h-full -rotate-90" aria-hidden="true">
                        <circle cx="56" cy="56" r="48" fill="transparent" stroke="rgba(255,255,255,0.06)" strokeWidth="12" />
                        <circle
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
                        <span className="text-xl font-bold text-white num-tabular">{pctNum.toFixed(1)}%</span>
                        <span className="text-[9px] text-on-surface-variant font-mono">Pago/Comp</span>
                      </div>
                    </div>

                    <div className="w-full space-y-2">
                      {gasto.recursos.slice(0, 2).map((item) => (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() =>
                            setFiltroGeneralRecurso((prev) => (prev === item.code ? 'Todos' : item.code))
                          }
                          className="bg-white/5 hover:bg-white/10 px-3 py-2 rounded-lg flex justify-between items-center w-full cursor-pointer"
                        >
                          <span className="text-[10px] text-on-surface-variant uppercase truncate mr-2" title={item.name}>
                            {item.name}
                          </span>
                          <span className="text-xs font-bold text-white whitespace-nowrap num-tabular">
                            {fmtM(item.compromiso)}M
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {gasto.recursos.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/10 w-full">
                    <button
                      type="button"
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
                        <div className="flex justify-between items-center px-3 py-1.5 text-[10px] font-mono text-on-surface-variant/75 uppercase">
                          <span className="flex-1">Recurso</span>
                          <span className="w-20 text-right">Inicial</span>
                          <span className="w-20 text-right">Aprop.</span>
                          <span className="w-20 text-right">Comp.</span>
                          <span className="w-20 text-right">Pago Est.</span>
                        </div>
                        {gasto.recursos.map((rec) => (
                          <button
                            key={rec.code}
                            type="button"
                            onClick={() =>
                              setFiltroGeneralRecurso((prev) => (prev === rec.code ? 'Todos' : rec.code))
                            }
                            className="flex justify-between items-center bg-white/5 hover:bg-white/10 transition-colors px-3 py-2.5 rounded-lg w-full text-left cursor-pointer"
                          >
                            <span className="text-xs text-white truncate flex-1 mr-2" title={rec.name}>
                              {rec.name}
                            </span>
                            <span className="text-xs font-mono text-slate-300 w-20 text-right num-tabular">
                              {fmtM(rec.inicial)}M
                            </span>
                            <span className="text-xs font-mono text-sky-300 w-20 text-right num-tabular">
                              {fmtM(rec.apropiacion)}M
                            </span>
                            <span className="text-xs font-mono text-on-surface-variant w-20 text-right num-tabular">
                              {fmtM(rec.compromiso)}M
                            </span>
                            <span className="text-xs font-bold text-secondary w-20 text-right num-tabular">
                              {fmtM(rec.pago)}M
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Gráfico Ejecución de Principales Conceptos de Gasto (ChartContainer) */}
      <ChartContainer
        title="Ejecución de Operaciones y Conceptos de Gasto"
        subtitle={`Apropiación (${fmtM(totalOpApropiacion)} M) frente a Compromiso Acumulado (${fmtM(totalOpCompromiso)} M) por rubro CCP.`}
        sourceLabel="Gastos Flujo(1).csv"
        cutoffLabel={fechaCorteHeader}
        exportFileName="vafi_ejecucion_conceptos_gasto_2026"
        data={operacionesData}
        tableColumns={[
          { key: 'name', label: 'Concepto de Gasto' },
          { key: 'apropiacion', label: 'Apropiación ($M)', align: 'right', format: (v) => fmtM(Number(v)) },
          { key: 'compromiso', label: 'Compromiso ($M)', align: 'right', format: (v) => fmtM(Number(v)) },
          { key: 'ejecucionPct', label: '% Ejecución', align: 'right', format: (v) => `${v}%` },
        ]}
        headerRight={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
              <LayoutList className="w-3.5 h-3.5 text-secondary shrink-0" />
              <select
                aria-label="Cantidad de conceptos visibles"
                value={filtroOperacionesLimit}
                onChange={(e) => setFiltroOperacionesLimit(e.target.value)}
                className="bg-transparent text-white text-xs font-mono focus:outline-none cursor-pointer"
              >
                <option value="Top 5" className="bg-black">Top 5</option>
                <option value="Top 10" className="bg-black">Top 10</option>
                <option value="Todas" className="bg-black">Todos</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
              <Filter className="w-3.5 h-3.5 text-secondary shrink-0" />
              <select
                aria-label="Filtrar conceptos por tipo de gasto"
                value={filtroReferencia}
                onChange={(e) => setFiltroReferencia(e.target.value)}
                className="bg-transparent text-white text-xs font-mono focus:outline-none cursor-pointer max-w-[200px]"
              >
                <option value="Todas" className="bg-black">Todos los Grupos CCP</option>
                {opReferences.map((ref) => (
                  <option key={ref} value={ref} className="bg-black">
                    {ref}
                  </option>
                ))}
              </select>
            </div>
          </div>
        }
      >
        <div className="w-full h-[460px]">
          {operacionesData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={operacionesData} margin={{ top: 28, right: 20, left: 16, bottom: 90 }}>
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
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-26}
                  textAnchor="end"
                  height={95}
                  tickFormatter={(val: string) => (val.length > 28 ? val.substring(0, 28) + '...' : val)}
                />
                <YAxis
                  yAxisId="left"
                  stroke="none"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickFormatter={(val: number) => `$${val.toLocaleString('es-CO')}`}
                />
                <YAxis yAxisId="right" orientation="right" stroke="none" hide domain={[0, 'dataMax + 20']} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      return (
                        <div className="bg-[#0f172a] border border-white/15 rounded-xl p-4 shadow-2xl max-w-[300px]">
                          <p className="font-bold text-white text-xs mb-2.5 leading-tight">{label}</p>
                          <div className="space-y-1.5 text-xs font-mono">
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-400">Apropiación:</span>
                              <span className="font-bold text-white">{fmtM(item.apropiacion)} M</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-400">Compromiso:</span>
                              <span className="font-bold text-[#ffcc29]">{fmtM(item.compromiso)} M</span>
                            </div>
                            <div className="flex justify-between gap-4 pt-1.5 border-t border-white/10">
                              <span className="text-slate-400">Ejecución:</span>
                              <span className="font-bold text-[#22d3ee]">{item.ejecucionPct}%</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} verticalAlign="top" height={36} />
                <Bar
                  yAxisId="left"
                  dataKey="apropiacion"
                  name="Apropiación Vigente ($ M)"
                  fill="#1e293b"
                  barSize={44}
                  stroke="#334155"
                  strokeWidth={1}
                />
                <Bar yAxisId="left" dataKey="compromiso" name="Compromiso Acumulado ($ M)" barSize={44}>
                  {operacionesData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={`url(#barGrad-${index % 5})`} />
                  ))}
                  <LabelList
                    dataKey="ejecucionPct"
                    position="top"
                    offset={12}
                    formatter={(val: any) => `${val ?? 0}%`}
                    style={{
                      fill: '#fff',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      fontFamily: 'monospace',
                    }}
                  />
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="ejecucionPct"
                  name="Ejecución (%)"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  dot={{ r: 4.5, fill: '#0f172a', stroke: '#22d3ee', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <StateView
              state="empty"
              compact
              title="Sin conceptos de gasto para este filtro"
              actionLabel="Restablecer filtros"
              onAction={handleResetFilters}
            />
          )}
        </div>
      </ChartContainer>

      {/* Gastos de Personal (Grupo 2.1.1 — Ene a Dic 2026) */}
      <section className="glass-card rounded-[28px] p-6 md:p-10 border border-white/10 relative overflow-hidden space-y-8">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#ffcc29] via-[#38bdf8] to-[#4ade80]" />

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-5 gap-4">
          <div>
            <h3 className="text-2xl font-display font-bold text-white flex items-center gap-2">
              <CheckCircle className="text-[#4ade80]" size={20} />
              Gastos de Personal (Grupo 2.1.1)
            </h3>
            <p className="text-on-surface-variant font-mono text-xs mt-1">
              Compromisos mensuales Enero–Diciembre 2026 desde Gastos Flujo(1).csv (en millones de COP)
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 items-center">
            {(['Todos', ...ALL_MONTHS_12.map((m) => MONTH_LABELS_ES[m])] as string[]).map((mes) => {
              const isActive =
                selectedMonth !== 'Todos'
                  ? MONTH_LABELS_ES[selectedMonth] === mes
                  : personalMesesFiltro.includes(mes) ||
                    (mes !== 'Todos' && personalMesesFiltro.includes('Todos'));
              return (
                <button
                  key={mes}
                  type="button"
                  onClick={() => {
                    if (selectedMonth !== 'Todos') setSelectedMonth('Todos');
                    if (mes === 'Todos') {
                      setPersonalMesesFiltro(['Todos']);
                    } else {
                      let next = personalMesesFiltro.filter((m) => m !== 'Todos');
                      next = next.includes(mes) ? next.filter((m) => m !== mes) : [...next, mes];
                      setPersonalMesesFiltro(
                        next.length === 0 || next.length === ALL_MONTHS_12.length ? ['Todos'] : next
                      );
                    }
                  }}
                  className={`px-2.5 py-1 text-xs font-mono rounded-lg transition-all cursor-pointer ${
                    isActive
                      ? 'bg-primary-container text-black font-bold'
                      : 'bg-white/5 text-on-surface-variant hover:bg-white/10 border border-white/10'
                  }`}
                >
                  {mes === 'Todos' ? 'Todos' : mes.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 max-w-4xl mx-auto">
          {personalGroups.length > 0 ? (
            personalGroups.map((item) => {
              const valMill = item.value / 1e6;
              const maxValue = Math.max(...personalGroups.map((g) => g.value)) / 1e6 || 1;
              return (
                <div key={item.name} className="flex flex-col md:flex-row items-start md:items-center gap-2 md:gap-5">
                  <span className="md:w-72 text-left md:text-right text-xs font-bold text-white uppercase shrink-0">
                    {item.name}
                  </span>
                  <div className="flex-1 w-full flex items-center h-10 md:border-l border-white/10 md:pl-2 pr-28">
                    <div
                      className="h-full bg-gradient-to-r from-[#cc9a00] to-[#ffcc29] flex items-center relative rounded-r-md transition-all duration-300"
                      style={{ width: `${Math.max(2, (valMill / maxValue) * 100)}%`, minWidth: '6px' }}
                    >
                      <span className="absolute left-full ml-3 font-bold font-mono text-white text-sm whitespace-nowrap num-tabular">
                        {fmtM(valMill)} mill.
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <StateView state="empty" compact title="Sin compromisos 2.1.1 para el filtro seleccionado" />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 border-t border-white/10 max-w-4xl mx-auto">
          <div className="bg-white/5 rounded-2xl p-5 border border-white/10 text-center border-b-4 border-b-[#ffcc29]">
            <p className="text-2xl font-display font-bold text-white num-tabular">
              {fmtM(personalGroups.reduce((acc, g) => acc + g.value, 0) / 1e6)}{' '}
              <span className="text-xs font-sans font-normal text-on-surface-variant">mill.</span>
            </p>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#ffcc29] mt-1">
              Total Comprometido 2.1.1 (
              {selectedMonth !== 'Todos'
                ? MONTH_LABELS_ES[selectedMonth]
                : personalMesesFiltro.includes('Todos')
                  ? 'Ene–Dic'
                  : personalMesesFiltro.join(', ')}
              )
            </p>
          </div>
          <div className="bg-white/5 rounded-2xl p-5 border border-white/10 text-center border-b-4 border-b-secondary">
            <p className="text-2xl font-display font-bold text-white num-tabular">
              {fmtM(personalTotalApropiacion / 1e6)}{' '}
              <span className="text-xs font-sans font-normal text-on-surface-variant">mill.</span>
            </p>
            <p className="text-[11px] font-mono uppercase tracking-wider text-secondary mt-1">
              Apropiación Vigente Total 2.1.1 (2026)
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
