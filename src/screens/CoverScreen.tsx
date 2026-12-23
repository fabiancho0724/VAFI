import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  Bot,
  Calendar,
  ChevronDown,
  Clock,
  Coins,
  FileCheck2,
  FileText,
  FolderOpen,
  GraduationCap,
  Landmark,
  Layers,
  LineChart,
  Menu,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  BUDGET_2027_SUMMARY,
  CoverDataPayload,
  CoverVigenciaKey,
  fetchCoverFinancialData,
  fmtCopCompact,
  fmtCopMillions,
  fmtPercent,
  getFallbackCoverPayload,
  InsightEpistemicKind,
} from '../lib/coverDataService';
import {
  CommandItem,
  CommandPalette,
  DataSourceStatus,
  FinancialMetricCard,
  FinancialStatusBadge,
  InsightCard,
  InteractiveModuleCard,
  ThemeSwitcher,
} from '../components/cover/CoverPrimitives';
import { FinancialIntelligenceCore } from '../components/cover/FinancialIntelligenceCore';
import { CoverCentavitoHero } from '../components/cover/CoverCentavitoHero';

// Fuente oficial de datos de portada: /data/cashflow_intelligence/Resumen%20Hoy.csv (excl. UNISALUD)
const UPTC_LOGO_URL =
  'https://raw.githubusercontent.com/fabiancho0724/VAFI-Reporte-Financiero/7601e17bbde30e0381cc947ff62d9345b0ec3853/uptc-blanco%20(1).png';

type ModuleDomain =
  | 'Todos'
  | 'Inteligencia y Caja'
  | 'Presupuesto y Proyecciones'
  | 'Posgrados y Personal'
  | 'Informes e IA';

interface CoverModuleDef {
  id: string; // Ruta exacta en VALID_SCREENS (verificada por test_35)
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  desc: string;
  domain: Exclude<ModuleDomain, 'Todos'>;
  accent: 'gold' | 'emerald' | 'sky' | 'violet';
  featured?: boolean;
  availability: 'Operativo' | 'Laboratorio';
  highlightLabel?: string;
  getMetric?: (p: CoverDataPayload) => string;
}

const COVER_MODULES: CoverModuleDef[] = [
  {
    id: 'dashboard',
    icon: BarChart3,
    title: 'Inteligencia Financiera',
    desc: 'Tablero ejecutivo consolidado con KPIs interactivos, cascada de equilibrio y matriz de 22 recursos.',
    domain: 'Inteligencia y Caja',
    accent: 'gold',
    featured: true,
    availability: 'Operativo',
    highlightLabel: 'Recaudo acumulado',
    getMetric: (p) => `${fmtCopMillions(p.totals.recaudo)} (${fmtPercent(p.totals.pctRecaudo)})`,
  },
  {
    id: 'inteligencia-caja',
    icon: Activity,
    title: 'Cierre Fiscal y Alertas',
    desc: 'Motor determinístico de cierre 2026: rezago CxP/Reservas, 15 validaciones, reaforos y estrés.',
    domain: 'Inteligencia y Caja',
    accent: 'emerald',
    featured: true,
    availability: 'Operativo',
    highlightLabel: 'Alertas activas',
    getMetric: (p) => `${p.totals.reaforoCount} reaforos · ${p.totals.deficitHoyCount} déficits`,
  },
  {
    id: 'simulador-posgrados',
    icon: GraduationCap,
    title: 'Posgrados 360°',
    desc: 'Laboratorio de valoración por créditos (VBCI/VCAP), 9 excepciones, IAEP, elasticidad, Monte Carlo 20.000 y VAN.',
    domain: 'Posgrados y Personal',
    accent: 'violet',
    featured: true,
    availability: 'Laboratorio',
    highlightLabel: 'Meta 2027 / VAN',
    getMetric: () => '$41.000 M · VAN $29.020 M',
  },
  {
    id: 'assistant',
    icon: Bot,
    title: 'Centavito IA 4.0',
    desc: 'Copiloto financiero conversacional con 50 herramientas determinísticas, RAG normativo UPTC y voz femenina.',
    domain: 'Informes e IA',
    accent: 'violet',
    featured: true,
    availability: 'Operativo',
    highlightLabel: 'Catálogo activo',
    getMetric: () => '50 herramientas · 10 normas RAG',
  },
  {
    id: 'caja-hoy',
    icon: Coins,
    title: 'Tesorería y Caja HOY',
    desc: 'Seguimiento a 85 cuentas bancarias, disponibilidades efectivas y conciliación tesoral por recurso.',
    domain: 'Inteligencia y Caja',
    accent: 'sky',
    availability: 'Operativo',
    highlightLabel: 'Caja teórica ref.',
    getMetric: (p) => fmtCopMillions(p.totals.cajaTeorica),
  },
  {
    id: 'cashflow',
    icon: TrendingUp,
    title: 'Flujo de Caja',
    desc: 'Entradas, salidas, liquidez mensual, cuentas por pagar y proyección de escenarios de cierre.',
    domain: 'Inteligencia y Caja',
    accent: 'emerald',
    availability: 'Operativo',
    highlightLabel: 'Saldo CxP',
    getMetric: (p) => fmtCopMillions(p.totals.cxp),
  },
  {
    id: 'presupuesto',
    icon: Landmark,
    title: 'Presupuesto General',
    desc: 'Análisis de aforos, apropiaciones, compromisos, obligaciones y ejecución por rubro presupuestal.',
    domain: 'Presupuesto y Proyecciones',
    accent: 'gold',
    availability: 'Operativo',
    highlightLabel: 'Aforo vigente',
    getMetric: (p) => fmtCopMillions(p.totals.aforo),
  },
  {
    id: 'presupuesto-comparativo',
    icon: Scale,
    title: 'Comparación 2025–2027',
    desc: 'Análisis estructural interanual y proyecto de presupuesto 2027 ($523.290 M sin UNISALUD).',
    domain: 'Presupuesto y Proyecciones',
    accent: 'sky',
    availability: 'Operativo',
    highlightLabel: 'Proyecto 2027',
    getMetric: () => fmtCopMillions(BUDGET_2027_SUMMARY.presupuestoTotalSinUnisalud, 0),
  },
  {
    id: 'predictive',
    icon: Sparkles,
    title: 'Proyecciones Financieras',
    desc: 'Modelos estadísticos y prospectivos de ingresos, gastos y escenarios de sensibilidad R20/R10.5.',
    domain: 'Presupuesto y Proyecciones',
    accent: 'violet',
    availability: 'Operativo',
  },
  {
    id: 'multiyear',
    icon: Layers,
    title: 'Proyección Multivigencia',
    desc: 'Simulación de mediano y largo plazo (1 a 20 años) con indexadores IPC e ICES DANE.',
    domain: 'Presupuesto y Proyecciones',
    accent: 'sky',
    availability: 'Operativo',
  },
  {
    id: 'historical',
    icon: LineChart,
    title: 'Histórico Financiero',
    desc: 'Evolución histórica de ejecución presupuestal por vigencia, fuente de financiación y rubro.',
    domain: 'Presupuesto y Proyecciones',
    accent: 'gold',
    availability: 'Operativo',
  },
  {
    id: 'poa',
    icon: Layers,
    title: 'POA (Disponible)',
    desc: 'Control del Plan Operativo Anual, solicitudes presupuestales y disponibilidad por unidad ejecutora.',
    domain: 'Presupuesto y Proyecciones',
    accent: 'emerald',
    availability: 'Operativo',
  },
  {
    id: 'posgrados',
    icon: GraduationCap,
    title: 'Sensibilidad R31 (Posgrados)',
    desc: 'Evaluación de escenarios del recurso 31, matrículas históricas y regla institucional del 40% VAFI.',
    domain: 'Posgrados y Personal',
    accent: 'gold',
    availability: 'Operativo',
    highlightLabel: 'Recaudo R31',
    getMetric: (p) => {
      const r31 = p.resources.find((r) => r.code === '31');
      return r31 ? `${fmtCopMillions(r31.recaudo)} (${fmtPercent(r31.pctRecaudo)})` : 'R31 Activo';
    },
  },
  {
    id: 'nomina',
    icon: Users,
    title: 'Nómina Institucional (2.1.1)',
    desc: 'Planta permanente, docentes ocasionales, prestaciones sociales y proyecciones de cierre laboral.',
    domain: 'Posgrados y Personal',
    accent: 'sky',
    availability: 'Operativo',
  },
  {
    id: 'catedra',
    icon: Clock,
    title: 'Horas Cátedra',
    desc: 'Liquidación y seguimiento de horas cátedra por facultad y escalafón (Acuerdo 015 de 2009).',
    domain: 'Posgrados y Personal',
    accent: 'gold',
    availability: 'Operativo',
  },
  {
    id: 'budget',
    icon: Wallet,
    title: 'Costeo de Programa',
    desc: 'Estudio de viabilidad académica, estructura de costos docentes y punto de equilibrio por cohorte.',
    domain: 'Posgrados y Personal',
    accent: 'emerald',
    availability: 'Operativo',
  },
  {
    id: 'informe-gerencial',
    icon: Award,
    title: 'Informe Gerencial',
    desc: 'Síntesis ejecutiva lista para sesiones del Consejo Superior Universitario y alta dirección.',
    domain: 'Informes e IA',
    accent: 'gold',
    availability: 'Operativo',
  },
  {
    id: 'informe-flujo-caja',
    icon: FileCheck2,
    title: 'Informes Flujo y Oficios',
    desc: 'Complemento técnico de 16 numerales, conciliaciones y anexos descargables en Word y Excel.',
    domain: 'Informes e IA',
    accent: 'sky',
    availability: 'Operativo',
  },
  {
    id: 'insights',
    icon: Sparkles,
    title: 'Insights y Alertas IA',
    desc: 'Tablero de alertas proactivas, seguimiento de reaforos y riesgos financieros identificados.',
    domain: 'Informes e IA',
    accent: 'violet',
    availability: 'Operativo',
  },
  {
    id: 'reports',
    icon: FileText,
    title: 'Reportes y Exportación',
    desc: 'Generación y descarga centralizada de informes institucionales en PDF, Excel y CSV.',
    domain: 'Informes e IA',
    accent: 'emerald',
    availability: 'Operativo',
  },
  {
    id: 'calendar',
    icon: Calendar,
    title: 'Calendario Fiscal',
    desc: 'Cronograma institucional 2026–2027 de cierres, rezago presupuestal, PAC y exportación .ICS.',
    domain: 'Informes e IA',
    accent: 'sky',
    availability: 'Operativo',
  },
  {
    id: 'repository',
    icon: FolderOpen,
    title: 'Repositorio Documental',
    desc: 'Acceso de solo lectura a soportes, acuerdos y anexos presupuestales en Google Drive UPTC.',
    domain: 'Informes e IA',
    accent: 'gold',
    availability: 'Operativo',
  },
  {
    id: 'settings',
    icon: Settings,
    title: 'Configuración y Admin IA',
    desc: 'Gestión de archivos CSV, fecha de corte, parámetros visuales y observabilidad de Centavito.',
    domain: 'Informes e IA',
    accent: 'sky',
    availability: 'Operativo',
  },
];

interface NavDropdownDef {
  menuKey: string;
  label: string;
  items: { route: string; title: string; desc: string }[];
}

const HEADER_MENUS: NavDropdownDef[] = [
  {
    menuKey: 'inteligencia',
    label: 'Inteligencia y Caja',
    items: [
      { route: 'dashboard', title: 'Tablero Ejecutivo', desc: 'Consolidado institucional y matriz de 22 recursos' },
      { route: 'inteligencia-caja', title: 'Inteligencia de Caja', desc: 'Cierre fiscal 2026, rezago CxP y 15 validaciones' },
      { route: 'caja-hoy', title: 'Tesorería (Caja HOY)', desc: '85 cuentas bancarias y disponibilidad efectiva' },
      { route: 'cashflow', title: 'Flujo de Caja', desc: 'Liquidez mensual, pagos y escenarios de cierre' },
    ],
  },
  {
    menuKey: 'presupuesto',
    label: 'Presupuesto y Proyecciones',
    items: [
      { route: 'presupuesto', title: 'Presupuesto General', desc: 'Aforos, apropiaciones y rubros presupuestales' },
      { route: 'presupuesto-comparativo', title: 'Comparación 2025–2027', desc: 'Proyecto de presupuesto 2027 ($523.290 M)' },
      { route: 'predictive', title: 'Proyecciones Financieras', desc: 'Modelos estadísticos y sensibilidad R20/R10.5' },
      { route: 'multiyear', title: 'Proyección Multivigencia', desc: 'Horizonte 1 a 20 años con IPC e ICES DANE' },
      { route: 'historical', title: 'Histórico Financiero', desc: 'Series históricas por vigencia y recurso' },
    ],
  },
  {
    menuKey: 'posgrados',
    label: 'Posgrados 360°',
    items: [
      { route: 'simulador-posgrados', title: 'Laboratorio Posgrados 360°', desc: 'VBCI/VCAP, 9 excepciones, IAEP, Monte Carlo 20.000 y VAN' },
      { route: 'posgrados', title: 'Sensibilidad R31', desc: 'Análisis histórico R31 y regla del 40% VAFI' },
      { route: 'budget', title: 'Costeo de Programa', desc: 'Viabilidad académica y punto de equilibrio' },
      { route: 'nomina', title: 'Nómina y Cátedra', desc: 'Seguimiento 2.1.1 y personal docente' },
    ],
  },
];

type KpiDetailKey = 'aforo' | 'recaudo' | 'compromisos' | 'pagos' | 'cxp' | 'disponible' | 'caja';

export function CoverScreen({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [payload, setPayload] = useState<CoverDataPayload>(() => getFallbackCoverPayload());
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [vigencia, setVigencia] = useState<CoverVigenciaKey>('2026');
  const [selectedKpi, setSelectedKpi] = useState<KpiDetailKey>('recaudo');
  const [activeDomain, setActiveDomain] = useState<ModuleDomain>('Todos');
  const [moduleSearch, setModuleSearch] = useState('');
  const [insightFilter, setInsightFilter] = useState<'TODOS' | InsightEpistemicKind>('TODOS');

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [pendingCentavitoPrompt, setPendingCentavitoPrompt] = useState<string | null>(null);

  const loadData = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);
    setFetchError(null);
    try {
      const fresh = await fetchCoverFinancialData();
      setPayload(fresh);
    } catch (err: any) {
      setFetchError(err?.message || 'Error leyendo archivo CSV');
    } finally {
      setIsInitialLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Atajo global Cmd+K / Ctrl+K para CommandPalette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpenDropdown(null);
        setNotificationsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleConsultCentavito = (prompt?: string) => {
    if (prompt) setPendingCentavitoPrompt(prompt);
    scrollToSection('centavito-cover-section');
  };

  const commandItems = useMemo<CommandItem[]>(() => {
    const modItems: CommandItem[] = COVER_MODULES.map((m) => ({
      key: `mod-${m.id}`,
      label: m.title,
      category: m.domain,
      description: m.desc,
      keywords: `${m.id} ${m.title} ${m.domain} ${m.desc}`,
      action: () => onNavigate(m.id),
    }));

    const resItems: CommandItem[] = payload.resources.map((r) => ({
      key: `res-${r.code}`,
      label: `Recurso ${r.code} — ${r.name}`,
      category: 'Recurso 2026',
      description: `Recaudo ${fmtCopMillions(r.recaudo)} (${fmtPercent(r.pctRecaudo)}) · Disponible Hoy ${fmtCopMillions(r.disponibleHoy)}`,
      keywords: `recurso r${r.code} ${r.code} ${r.name} aforo recaudo caja`,
      action: () =>
        handleConsultCentavito(
          `¿Cuál es la situación financiera, recaudo, compromisos y disponibilidad del recurso ${r.code}-${r.name}?`
        ),
    }));

    const aiItems: CommandItem[] = [
      {
        key: 'ai-exec',
        label: 'Preguntar a Centavito: Ejecución financiera UPTC',
        category: 'Centavito IA',
        description: 'Ejecuta consulta determinística sobre recaudo, compromisos, pagos y caja.',
        keywords: 'centavito ia pregunta ejecucion financiera recaudo',
        action: () => handleConsultCentavito('¿Cómo está la ejecución financiera de la Universidad?'),
      },
      {
        key: 'ai-r31',
        label: 'Preguntar a Centavito: Situación financiera del Recurso R31',
        category: 'Centavito IA',
        description: 'Analiza posgrados R31, regla del 40% y proyección Posgrados 360°.',
        keywords: 'centavito r31 posgrados vbci vcap monte carlo',
        action: () => handleConsultCentavito('¿Cuál es la situación financiera del recurso R31?'),
      },
    ];

    return [...aiItems, ...modItems, ...resItems];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onNavigate, payload.resources]);

  // Definición de tarjetas KPI del Centro de Control (separando cada concepto presupuestal y de caja)
  const kpiCards = useMemo(() => {
    const t = payload.totals;
    const topRecaudoSeries = payload.resources.slice(0, 7).map((r) => r.recaudo / 1e6).reverse();
    const topCompSeries = payload.resources.slice(0, 7).map((r) => r.compromiso / 1e6).reverse();
    const topPagoSeries = payload.resources.slice(0, 7).map((r) => r.pago / 1e6).reverse();
    const topCxpSeries = [...payload.resources].sort((a, b) => b.cxp - a.cxp).slice(0, 7).map((r) => r.cxp / 1e6).reverse();
    const topDispSeries = payload.resources.slice(0, 7).map((r) => Math.max(0, r.disponibleHoy) / 1e6).reverse();
    const topCajaSeries = payload.resources.slice(0, 7).map((r) => Math.max(0, r.cajaTeorica) / 1e6).reverse();

    return [
      {
        key: 'aforo' as KpiDetailKey,
        title: 'Aforo Vigente',
        value: fmtCopMillions(t.aforo),
        subtitle: `Presupuesto de ingresos aforado sobre ${t.recursosCount} fuentes oficiales (excl. UNISALUD).`,
        cutoffDate: payload.cutoffLabel,
        source: 'Resumen Hoy.csv',
        definition:
          'Estimación oficial de ingresos aprobada y modificada en la vigencia (aforo definitivo). Sirve como techo de referencia para evaluar el porcentaje de recaudo y posibles reaforos.',
        progressPct: 100,
        progressLabel: 'Base presupuestal vigente',
        sparkline: payload.resources.slice(0, 7).map((r) => r.aforo / 1e6).reverse(),
        sparkColor: '#94a3b8',
        statusTone: 'neutral' as const,
        statusLabel: 'Base oficial',
        targetRoute: 'presupuesto',
        targetLabel: 'Explorar Presupuesto General',
        topDrivers: [...payload.resources].sort((a, b) => b.aforo - a.aforo).slice(0, 5).map((r) => ({
          label: `${r.code}-${r.name}`,
          val: fmtCopMillions(r.aforo),
          share: fmtPercent((r.aforo / Math.max(t.aforo, 1)) * 100),
        })),
      },
      {
        key: 'recaudo' as KpiDetailKey,
        title: 'Recaudo Efectivo',
        value: fmtCopMillions(t.recaudo),
        subtitle: `${fmtPercent(t.pctRecaudo)} del aforo vigente · ${t.reaforoCount} recursos superan su aforo.`,
        cutoffDate: payload.cutoffLabel,
        source: 'Resumen Hoy.csv',
        definition:
          'Ingresos efectivamente recaudados en las 22 fuentes institucionales durante la vigencia. Es distinto del aforo y no equivale al saldo libremente disponible cuando existen compromisos.',
        progressPct: t.pctRecaudo,
        progressLabel: 'Ejecución de recaudo vs. aforo',
        sparkline: topRecaudoSeries,
        sparkColor: '#10b981',
        statusTone: 'positive' as const,
        statusLabel: `${fmtPercent(t.pctRecaudo)} aforo`,
        targetRoute: 'dashboard',
        targetLabel: 'Analizar recaudo en Tablero',
        topDrivers: [...payload.resources].sort((a, b) => b.recaudo - a.recaudo).slice(0, 5).map((r) => ({
          label: `${r.code}-${r.name}`,
          val: fmtCopMillions(r.recaudo),
          share: fmtPercent((r.recaudo / Math.max(t.recaudo, 1)) * 100),
        })),
      },
      {
        key: 'compromisos' as KpiDetailKey,
        title: 'Compromisos Presupuestales',
        value: fmtCopMillions(t.compromiso),
        subtitle: `${fmtPercent(t.pctCompromiso)} del aforo vigente. Un mayor compromiso implica mayor exigencia de respaldo en caja.`,
        cutoffDate: payload.cutoffLabel,
        source: 'Resumen Hoy.csv',
        definition:
          'Actos administrativos, contratos y nóminas perfeccionados con cargo al presupuesto. No equivale a desembolso efectivo ni se clasifica automáticamente como favorable al aumentar.',
        progressPct: t.pctCompromiso,
        progressLabel: 'Ejecución comprometida vs. aforo',
        sparkline: topCompSeries,
        sparkColor: '#ffc400',
        statusTone: 'info' as const,
        statusLabel: `${fmtPercent(t.pctCompromiso)} ejec.`,
        targetRoute: 'presupuesto',
        targetLabel: 'Ver detalle de ejecución',
        topDrivers: [...payload.resources].sort((a, b) => b.compromiso - a.compromiso).slice(0, 5).map((r) => ({
          label: `${r.code}-${r.name}`,
          val: fmtCopMillions(r.compromiso),
          share: fmtPercent((r.compromiso / Math.max(t.compromiso, 1)) * 100),
        })),
      },
      {
        key: 'pagos' as KpiDetailKey,
        title: 'Pagos Efectivos',
        value: fmtCopMillions(t.pago),
        subtitle: `${fmtPercent(t.pctPagoSobreCompromiso)} de los compromisos ya girados efectivamente.`,
        cutoffDate: payload.cutoffLabel,
        source: 'Resumen Hoy.csv',
        definition:
          'Desembolsos efectivamente realizados con cargo a los compromisos de la vigencia. La diferencia frente a compromisos corresponde a las Cuentas por Pagar / rezago en trámite.',
        progressPct: t.pctPagoSobreCompromiso,
        progressLabel: 'Giro efectivo vs. compromisos',
        sparkline: topPagoSeries,
        sparkColor: '#38bdf8',
        statusTone: 'info' as const,
        statusLabel: `${fmtPercent(t.pctPagoSobreCompromiso)} comp.`,
        targetRoute: 'cashflow',
        targetLabel: 'Revisar pagos en Flujo de Caja',
        topDrivers: [...payload.resources].sort((a, b) => b.pago - a.pago).slice(0, 5).map((r) => ({
          label: `${r.code}-${r.name}`,
          val: fmtCopMillions(r.pago),
          share: fmtPercent((r.pago / Math.max(t.pago, 1)) * 100),
        })),
      },
      {
        key: 'cxp' as KpiDetailKey,
        title: 'Cuentas por Pagar (CxP)',
        value: fmtCopMillions(t.cxp),
        subtitle: `Brecha pendiente entre compromisos y pagos (${fmtPercent(100 - t.pctPagoSobreCompromiso)}).`,
        cutoffDate: payload.cutoffLabel,
        source: 'Resumen Hoy.csv',
        definition:
          'Compromisos perfeccionados aún no pagados al corte (Compromiso − Pago). Exige cobertura con liquidez real para constituir reservas o cuentas por pagar al cierre fiscal.',
        progressPct: 100 - t.pctPagoSobreCompromiso,
        progressLabel: 'Proporción pendiente de giro',
        sparkline: topCxpSeries,
        sparkColor: '#f59e0b',
        statusTone: 'warning' as const,
        statusLabel: 'Seguimiento rezago',
        targetRoute: 'inteligencia-caja',
        targetLabel: 'Auditar CxP y Reservas',
        topDrivers: [...payload.resources].sort((a, b) => b.cxp - a.cxp).slice(0, 5).map((r) => ({
          label: `${r.code}-${r.name}`,
          val: fmtCopMillions(r.cxp),
          share: fmtPercent((r.cxp / Math.max(t.cxp, 1)) * 100),
        })),
      },
      {
        key: 'disponible' as KpiDetailKey,
        title: 'Disponible Hoy',
        value: fmtCopMillions(t.disponibleHoy),
        subtitle: `Recaudo menos compromisos · ${t.deficitHoyCount} recursos presentan saldo negativo (${fmtCopCompact(t.deficitHoyTotal)}).`,
        cutoffDate: payload.cutoffLabel,
        source: 'Resumen Hoy.csv',
        definition:
          'Margen presupuestal respaldado por recaudo efectivo (Recaudo − Compromisos). Se distingue del Disponible Proyectado ($100.393,3 M) porque excluye ingresos aún no recaudados.',
        progressPct: t.recaudo > 0 ? (t.disponibleHoy / t.recaudo) * 100 : 0,
        progressLabel: 'Disponible hoy / Recaudo',
        sparkline: topDispSeries,
        sparkColor: t.deficitHoyCount > 0 ? '#f59e0b' : '#10b981',
        statusTone: t.deficitHoyCount > 0 ? 'warning' : 'positive',
        statusLabel: `${t.deficitHoyCount} alertas déficit`,
        targetRoute: 'inteligencia-caja',
        targetLabel: 'Revisar recursos en déficit',
        topDrivers: [...payload.resources]
          .sort((a, b) => a.disponibleHoy - b.disponibleHoy)
          .slice(0, 5)
          .map((r) => ({
            label: `${r.code}-${r.name}`,
            val: fmtCopMillions(r.disponibleHoy),
            share: r.disponibleHoy < 0 ? 'Déficit' : 'Superávit',
          })),
      },
      {
        key: 'caja' as KpiDetailKey,
        title: 'Caja Teórica Presupuestal',
        value: fmtCopMillions(t.cajaTeorica),
        subtitle: 'Recaudo menos pagos efectivos. Para validar saldo bancario real (85 cuentas) consulte Caja HOY.',
        cutoffDate: payload.cutoffLabel,
        source: 'Resumen Hoy.csv',
        definition:
          'Liquidez presupuestal derivada de Recaudo Efectivo menos Pagos Efectivos. Incluye recursos con destinación específica y respaldo de CxP; no sustituye el extracto bancario de Tesorería.',
        progressPct: t.recaudo > 0 ? (t.cajaTeorica / t.recaudo) * 100 : 0,
        progressLabel: 'Caja teórica / Recaudo',
        sparkline: topCajaSeries,
        sparkColor: '#8b5cf6',
        statusTone: 'info' as const,
        statusLabel: 'Distinta de bancos',
        targetRoute: 'caja-hoy',
        targetLabel: 'Conciliar 85 cuentas en Caja HOY',
        topDrivers: [...payload.resources].sort((a, b) => b.cajaTeorica - a.cajaTeorica).slice(0, 5).map((r) => ({
          label: `${r.code}-${r.name}`,
          val: fmtCopMillions(r.cajaTeorica),
          share: fmtPercent((r.cajaTeorica / Math.max(t.cajaTeorica, 1)) * 100),
        })),
      },
    ];
  }, [payload]);

  const activeKpiDetail = kpiCards.find((k) => k.key === selectedKpi) || kpiCards[1];

  const filteredModules = useMemo(() => {
    const q = moduleSearch
      .trim()
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '');
    return COVER_MODULES.filter((m) => {
      const domainOk = activeDomain === 'Todos' || m.domain === activeDomain;
      if (!domainOk) return false;
      if (!q) return true;
      const hay = `${m.title} ${m.desc} ${m.domain}`
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [activeDomain, moduleSearch]);

  const filteredInsights = useMemo(() => {
    if (insightFilter === 'TODOS') return payload.insights;
    return payload.insights.filter((i) => i.epistemic === insightFilter);
  }, [insightFilter, payload.insights]);

  const alertCount = payload.insights.filter((i) => i.severity === 'critical' || i.severity === 'warning').length;

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col relative overflow-x-hidden selection:bg-[#ffc400] selection:text-black">
      {/* Skip link WCAG 2.2 AA */}
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido principal
      </a>

      {/* Fondo arquitectónico sutil (sin neón invasivo ni costos altos de GPU) */}
      <div aria-hidden="true" className="vafi-hero-grid absolute inset-x-0 top-0 h-[620px] pointer-events-none z-0" />
      <div
        aria-hidden="true"
        className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#ffc400]/8 blur-[120px] pointer-events-none z-0"
      />
      <div
        aria-hidden="true"
        className="absolute top-32 -right-24 w-[380px] h-[380px] rounded-full bg-[#38bdf8]/8 blur-[120px] pointer-events-none z-0"
      />

      {/* =====================================================================
          HEADER PERSISTENTE, COMPACTO Y ADAPTATIVO (SECCIÓN 5)
          ===================================================================== */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/88 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Identidad institucional UPTC + VAFI */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Inicio VAFI UPTC"
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <span className="vafi-brand-badge px-2.5 py-1.5 rounded-xl flex items-center justify-center shrink-0">
                <img
                  src={UPTC_LOGO_URL}
                  alt="Escudo oficial Universidad Pedagógica y Tecnológica de Colombia"
                  className="h-6 sm:h-7 w-auto object-contain"
                />
              </span>
              <div className="text-left hidden sm:block">
                <span className="text-xs font-display font-extrabold tracking-tight text-white block leading-none">
                  VAFI <span className="text-[#ffcc29]">UPTC</span>
                </span>
                <span className="text-[9px] font-mono uppercase tracking-widest text-on-surface-variant block mt-0.5">
                  Financial Intelligence · v4.1
                </span>
              </div>
            </button>
          </div>

          {/* Navegación inteligente con menús desplegables funcionales (Desktop) */}
          <nav aria-label="Navegación principal de portada" className="hidden lg:flex items-center gap-1">
            {HEADER_MENUS.map((menu) => {
              const isOpen = openDropdown === menu.menuKey;
              return (
                <div key={menu.menuKey} className="relative">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      setOpenDropdown(isOpen ? null : menu.menuKey);
                      setNotificationsOpen(false);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      isOpen
                        ? 'bg-white/10 text-white'
                        : 'text-on-surface-variant hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span>{menu.label}</span>
                    <ChevronDown size={13} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 mt-2 w-80 glass-panel rounded-2xl border border-white/15 p-2 shadow-2xl z-50 space-y-1"
                    >
                      {menu.items.map((item) => (
                        <button
                          key={item.route}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenDropdown(null);
                            onNavigate(item.route);
                          }}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer block"
                        >
                          <span className="text-xs font-semibold text-white block">{item.title}</span>
                          <span className="text-[11px] text-on-surface-variant block mt-0.5">{item.desc}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => handleConsultCentavito()}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-purple-300 hover:bg-white/5 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles size={13} />
              <span>Centavito IA</span>
            </button>
          </nav>

          {/* Utilidades: Buscador Cmd+K, Alertas, Tema, Ingresar y Menú móvil */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Abrir buscador global de módulos y recursos"
              className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-on-surface-variant cursor-pointer"
            >
              <Search size={14} className="text-[#ffcc29]" />
              <span className="hidden md:inline">Buscar...</span>
              <kbd className="hidden xl:inline-flex px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-white">
                ⌘K
              </kbd>
            </button>

            {/* Centro de notificaciones (alertas reales derivadas de Resumen Hoy) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setOpenDropdown(null);
                }}
                aria-label={`Notificaciones financieras (${alertCount} alertas activas)`}
                aria-expanded={notificationsOpen}
                className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-on-surface-variant hover:text-white cursor-pointer"
              >
                <Bell size={15} />
                {alertCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-black text-[9px] font-mono font-bold flex items-center justify-center">
                    {alertCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-panel rounded-2xl border border-white/15 p-3 shadow-2xl z-50 space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <span className="text-xs font-display font-bold text-white">Alertas Financieras Activas</span>
                    <span className="text-[10px] font-mono text-on-surface-variant">{payload.cutoffLabel}</span>
                  </div>
                  {payload.insights
                    .filter((i) => i.severity === 'critical' || i.severity === 'warning')
                    .map((alert) => (
                      <button
                        key={alert.key}
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          onNavigate(alert.targetRoute);
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 space-y-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{alert.title}</span>
                          <span className="text-[10px] font-mono font-bold text-[#ffcc29] shrink-0">
                            {alert.indicatorValue}
                          </span>
                        </div>
                        <p className="text-[11px] text-on-surface-variant line-clamp-2">{alert.whatHappened}</p>
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      scrollToSection('centavito-insights-section');
                    }}
                    className="w-full py-2 text-center text-[11px] font-mono font-semibold text-sky-300 hover:underline cursor-pointer"
                  >
                    Ver todos los hallazgos en Centavito Insights
                  </button>
                </div>
              )}
            </div>

            <ThemeSwitcher compact />

            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-[#ffc400] hover:bg-amber-400 text-black rounded-xl font-bold text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer"
            >
              <span>Ingresar</span>
              <ArrowRight size={13} />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Cerrar menú móvil' : 'Abrir menú móvil'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </div>

        {/* Menú móvil desplegable */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-background/95 backdrop-blur-xl px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {[
                { route: 'dashboard', label: 'Tablero Ejecutivo' },
                { route: 'inteligencia-caja', label: 'Inteligencia Caja' },
                { route: 'caja-hoy', label: 'Caja HOY' },
                { route: 'simulador-posgrados', label: 'Posgrados 360°' },
                { route: 'presupuesto-comparativo', label: 'Presupuesto 25–27' },
                { route: 'assistant', label: 'Centavito IA 4.0' },
              ].map((it) => (
                <button
                  key={it.route}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate(it.route);
                  }}
                  className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left text-xs font-semibold text-white cursor-pointer"
                >
                  {it.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('dashboard');
              }}
              className="w-full py-3 rounded-xl bg-[#ffc400] text-black font-mono font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Ingresar al Centro de Inteligencia
            </button>
          </div>
        )}
      </header>

      {/* =====================================================================
          CONTENIDO PRINCIPAL
          ===================================================================== */}
      <main
        id="contenido-principal"
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 z-10 space-y-16 sm:space-y-20"
      >
        {/* -----------------------------------------------------------------
            1. HERO PRINCIPAL + FINANCIAL INTELLIGENCE CORE (SECCIONES 6 Y 7)
            ----------------------------------------------------------------- */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center pt-2">
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <FinancialStatusBadge
                tone="info"
                label="VAFI · Financial Intelligence Platform · UPTC"
                size="xs"
              />
              <FinancialStatusBadge
                tone="positive"
                label={`Corte ${payload.cutoffLabel} · 22 Recursos`}
                size="xs"
              />
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-display font-extrabold tracking-tight text-white leading-[1.08]">
              Inteligencia financiera para{' '}
              <span className="vafi-gold-gradient-text">transformar decisiones.</span>
            </h1>

            <p className="text-base sm:text-lg text-on-surface-variant max-w-xl leading-relaxed">
              Analiza, proyecta y transforma la gestión financiera de la UPTC mediante información consolidada, modelos predictivos e inteligencia artificial.
            </p>

            {/* Acciones prioritarias + acción secundaria */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-6 py-3.5 bg-[#ffc400] hover:bg-amber-400 text-black rounded-xl font-bold text-xs sm:text-sm font-mono uppercase tracking-wider inline-flex items-center gap-2 transition-colors shadow-lg cursor-pointer"
              >
                <span>Ingresar al centro de inteligencia</span>
                <ArrowRight size={16} />
              </button>

              <button
                type="button"
                onClick={() => handleConsultCentavito()}
                className="px-5 py-3.5 bg-white/5 hover:bg-white/10 text-white border border-white/15 rounded-xl font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles size={15} className="text-purple-300" />
                <span>Consultar a Centavito</span>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('ecosistema-modulos')}
                className="px-4 py-3 text-xs font-mono font-semibold text-on-surface-variant hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Explorar módulos</span>
                <ArrowUpRight size={14} />
              </button>
            </div>

            {/* Franja sintética de prueba institucional */}
            <div className="pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="text-xl sm:text-2xl font-display font-extrabold text-white num-tabular block">
                  {fmtPercent(payload.totals.pctRecaudo)}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
                  Ejecución Recaudo
                </span>
              </div>
              <div>
                <span className="text-xl sm:text-2xl font-display font-extrabold text-white num-tabular block">
                  {payload.totals.recursosCount}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
                  Recursos (sin UNISALUD)
                </span>
              </div>
              <div>
                <span className="text-xl sm:text-2xl font-display font-extrabold text-white num-tabular block">
                  50
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
                  Herramientas IA
                </span>
              </div>
              <div>
                <span className="text-xl sm:text-2xl font-display font-extrabold text-white num-tabular block">
                  {COVER_MODULES.length}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
                  Módulos Operativos
                </span>
              </div>
            </div>
          </div>

          {/* Columna derecha: Financial Intelligence Core interactivo */}
          <div className="lg:col-span-6">
            <FinancialIntelligenceCore
              payload={payload}
              vigencia={vigencia}
              onChangeVigencia={setVigencia}
              onRefresh={() => void loadData(true)}
              isRefreshing={isRefreshing}
              onNavigate={onNavigate}
            />
          </div>
        </section>

        {/* -----------------------------------------------------------------
            2. RESUMEN EJECUTIVO & CENTRO DE CONTROL KPI (SECCIONES 8 Y 9)
            ----------------------------------------------------------------- */}
        <section aria-labelledby="centro-control-heading" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <FinancialStatusBadge tone="positive" label={`Corte ${payload.cutoffLabel} · Excl. UNISALUD`} size="xs" />
                <span className="text-[11px] font-mono text-on-surface-variant">
                  Actualización periódica vía archivos CSV oficiales
                </span>
              </div>
              <h2 id="centro-control-heading" className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                Centro de Control de Indicadores Financieros
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-3xl">
                Seleccione cualquier tarjeta para inspeccionar su definición contable-presupuestal, principales recursos impulsores y acceder al módulo correspondiente.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('caja-hoy')}
              className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-semibold text-sky-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Coins size={14} />
              <span>Ver saldo bancario (85 cuentas) en Caja HOY</span>
              <ArrowUpRight size={13} />
            </button>
          </div>

          {isInitialLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="glass-card rounded-2xl p-5 h-44 vafi-skeleton" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {kpiCards.slice(0, 4).map((card) => (
                <FinancialMetricCard
                  key={card.key}
                  title={card.title}
                  value={card.value}
                  subtitle={card.subtitle}
                  cutoffDate={card.cutoffDate}
                  source={card.source}
                  definition={card.definition}
                  progressPct={card.progressPct}
                  progressLabel={card.progressLabel}
                  sparkline={card.sparkline}
                  sparkColor={card.sparkColor}
                  statusTone={card.statusTone}
                  statusLabel={card.statusLabel}
                  selected={selectedKpi === card.key}
                  onSelect={() => setSelectedKpi(card.key)}
                />
              ))}
            </div>
          )}

          {/* Segunda fila: CxP, Disponible Hoy, Caja Teórica + Panel de Detalle Interactivo */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {kpiCards.slice(4).map((card) => (
                <FinancialMetricCard
                  key={card.key}
                  title={card.title}
                  value={card.value}
                  subtitle={card.subtitle}
                  cutoffDate={card.cutoffDate}
                  source={card.source}
                  definition={card.definition}
                  progressPct={card.progressPct}
                  progressLabel={card.progressLabel}
                  sparkline={card.sparkline}
                  sparkColor={card.sparkColor}
                  statusTone={card.statusTone}
                  statusLabel={card.statusLabel}
                  selected={selectedKpi === card.key}
                  onSelect={() => setSelectedKpi(card.key)}
                />
              ))}
            </div>

            {/* Panel exploratorio del KPI seleccionado */}
            <aside
              aria-label={`Detalle del indicador ${activeKpiDetail.title}`}
              className="lg:col-span-5 glass-card rounded-2xl p-5 border border-[#ffcc29]/30 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#ffcc29] font-bold">
                    Explorador de Indicador Seleccionado
                  </span>
                  <FinancialStatusBadge tone={activeKpiDetail.statusTone} label={activeKpiDetail.statusLabel} size="xs" />
                </div>

                <div>
                  <h3 className="text-lg font-display font-bold text-white">{activeKpiDetail.title}</h3>
                  <div className="text-2xl font-display font-extrabold text-[#ffcc29] num-tabular mt-0.5">
                    {activeKpiDetail.value} <span className="text-xs font-mono text-on-surface-variant">COP</span>
                  </div>
                </div>

                <p className="text-xs text-on-surface-variant leading-relaxed">{activeKpiDetail.definition}</p>

                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant block">
                    Principales recursos asociados ({payload.cutoffLabel})
                  </span>
                  {activeKpiDetail.topDrivers.map((d) => (
                    <div
                      key={d.label}
                      className="flex items-center justify-between text-[11px] py-1 px-2.5 rounded-lg bg-white/5 border border-white/10"
                    >
                      <span className="text-slate-200 truncate pr-2">{d.label}</span>
                      <span className="font-mono font-semibold text-white num-tabular shrink-0">
                        {d.val} <span className="text-on-surface-variant">({d.share})</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(activeKpiDetail.targetRoute)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#ffc400] hover:bg-amber-400 text-black font-mono font-bold text-xs flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>{activeKpiDetail.targetLabel}</span>
                <ArrowRight size={14} />
              </button>
            </aside>
          </div>
        </section>

        {/* -----------------------------------------------------------------
            3. ECOSISTEMA INTERACTIVO DE MÓDULOS (BENTO + EXPLORADOR · SEC. 10)
            ----------------------------------------------------------------- */}
        <section id="ecosistema-modulos" aria-labelledby="ecosistema-heading" className="space-y-6 scroll-mt-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <FinancialStatusBadge tone="info" label={`${COVER_MODULES.length} Módulos Operativos`} size="xs" />
              <h2 id="ecosistema-heading" className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                Ecosistema Interactivo de Módulos Financieros
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-2xl">
                Cada acceso conduce a un módulo real implementado y conectado a las fuentes presupuestales y financieras de la UPTC.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
                <input
                  type="text"
                  value={moduleSearch}
                  onChange={(e) => setModuleSearch(e.target.value)}
                  placeholder="Filtrar módulo..."
                  aria-label="Filtrar módulos de VAFI"
                  className="pl-8 pr-3 py-2 rounded-xl bg-white/5 border border-white/15 text-xs text-white placeholder:text-slate-400 w-48 sm:w-56"
                />
              </div>
            </div>
          </div>

          {/* Filtros de dominio */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar módulos por dominio">
            {(
              [
                'Todos',
                'Inteligencia y Caja',
                'Presupuesto y Proyecciones',
                'Posgrados y Personal',
                'Informes e IA',
              ] as ModuleDomain[]
            ).map((dom) => {
              const active = activeDomain === dom;
              const count = dom === 'Todos' ? COVER_MODULES.length : COVER_MODULES.filter((m) => m.domain === dom).length;
              return (
                <button
                  key={dom}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveDomain(dom)}
                  className={`px-3 py-1.5 rounded-xl font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#ffc400] text-black'
                      : 'bg-white/5 text-on-surface-variant border border-white/10 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {dom} ({count})
                </button>
              );
            })}
          </div>

          {/* Bento Grid principal (destacados primero cuando sin filtro) */}
          {filteredModules.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center space-y-3 border border-white/10">
              <p className="text-sm text-on-surface-variant">
                No se encontraron módulos que coincidan con «{moduleSearch}».
              </p>
              <button
                type="button"
                onClick={() => {
                  setModuleSearch('');
                  setActiveDomain('Todos');
                }}
                className="px-4 py-2 rounded-xl bg-white/10 text-xs font-mono text-white cursor-pointer"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredModules.map((mod) => (
                <InteractiveModuleCard
                  key={mod.id}
                  icon={mod.icon}
                  title={mod.title}
                  description={mod.desc}
                  category={mod.domain}
                  accent={mod.accent}
                  featured={mod.featured}
                  availability={mod.availability}
                  highlightLabel={mod.highlightLabel}
                  highlightMetric={mod.getMetric ? mod.getMetric(payload) : undefined}
                  onOpen={() => onNavigate(mod.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* -----------------------------------------------------------------
            4. CENTAVITO IA 4.0 PROTAGONISTA INTERACTIVO (SECCIÓN 11)
            ----------------------------------------------------------------- */}
        <CoverCentavitoHero
          payload={payload}
          onNavigate={onNavigate}
          externalPrompt={pendingCentavitoPrompt}
          onClearExternalPrompt={() => setPendingCentavitoPrompt(null)}
        />

        {/* -----------------------------------------------------------------
            5. INTELIGENCIA PROACTIVA — CENTAVITO INSIGHTS (SECCIÓN 12)
            ----------------------------------------------------------------- */}
        <section
          id="centavito-insights-section"
          aria-labelledby="insights-heading"
          className="space-y-6 scroll-mt-20"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <FinancialStatusBadge tone="ai" label="Centavito Insights · Reglas Verificables" size="xs" />
              <h2 id="insights-heading" className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                Hallazgos Financieros Proactivos
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-2xl">
                Alertas e indicadores generados automáticamente sobre la base vigente, diferenciando hechos observados, inferencias presupuestales y escenarios proyectados.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar hallazgos por naturaleza">
              {(
                [
                  { k: 'TODOS', label: 'Todos' },
                  { k: 'HECHO', label: 'Hechos observados' },
                  { k: 'INFERENCIA', label: 'Inferencias' },
                  { k: 'PROYECCION', label: 'Proyecciones' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.k}
                  type="button"
                  role="tab"
                  aria-selected={insightFilter === tab.k}
                  onClick={() => setInsightFilter(tab.k)}
                  className={`px-3 py-1.5 rounded-xl font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                    insightFilter === tab.k
                      ? 'bg-[#ffc400] text-black'
                      : 'bg-white/5 text-on-surface-variant border border-white/10 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredInsights.map((ins) => (
              <InsightCard key={ins.key} insight={ins} onNavigate={onNavigate} />
            ))}
          </div>
        </section>

        {/* -----------------------------------------------------------------
            6. TRANSPARENCIA Y CONFIABILIDAD FINANCIERA (SECCIÓN 16)
            ----------------------------------------------------------------- */}
        <DataSourceStatus
          payload={payload}
          isRefreshing={isRefreshing}
          errorMessage={fetchError}
          onRetry={() => void loadData(true)}
          onNavigate={onNavigate}
        />
      </main>

      {/* =====================================================================
          FOOTER INSTITUCIONAL UPTC
          ===================================================================== */}
      <footer className="mt-auto border-t border-white/10 bg-background/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="vafi-brand-badge px-2.5 py-1.5 rounded-xl inline-flex items-center">
              <img src={UPTC_LOGO_URL} alt="Logo UPTC" className="h-6 w-auto object-contain" />
            </span>
            <div>
              <span className="text-xs font-display font-bold text-white block">
                VAFI — Financial Intelligence Platform · UPTC
              </span>
              <span className="text-[10px] font-mono text-on-surface-variant block">
                Vicerrectoría Administrativa y Financiera · Estándar WCAG 2.2 AA
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-4 text-[11px] font-mono text-on-surface-variant">
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <ShieldCheck size={13} /> Agregados públicos autorizados
            </span>
            <span>© Fabián L. Cely · UPTC</span>
          </div>
        </div>
      </footer>

      {/* Buscador global Cmd+K / Ctrl+K */}
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} items={commandItems} />
    </div>
  );
}
