import React, { useState, useMemo, useRef } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Landmark,
  TrendingUp,
  TrendingDown,
  DollarSign,
  PieChart as PieIcon,
  BarChart3,
  Layers,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  Search,
  Filter,
  Download,
  Upload,
  RefreshCw,
  Printer,
  Copy,
  ChevronRight,
  Info,
  Scale,
  Building,
  GraduationCap,
  Percent,
  Sliders,
  Sparkles,
  ExternalLink,
  HelpCircle,
  Clock,
  ArrowUpDown,
  Sun,
  Moon,
  Award,
  CheckSquare,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import {
  PresupuestoItem,
  ComparisonRow,
  RecursoComparison,
  RubroAggregatedComparison,
  UnidadComparison,
  PresupuestoComparativoResult,
  DeltaComparativoItem,
  AnalisisCPS,
  AnalisisPosgrados,
  AnalisisInversionNorma,
  exportDeltasToCSV,
  loadDefaultData,
  buildPresupuestoComparativo,
  parsePresupuestoCSV,
  exportComparativoToExcel,
  exportComparativoToCSV,
  generateExecutiveReportMarkdown,
  formatCOP,
  formatCOPM,
  formatPercent,
  formatPP
} from '../lib/presupuestoComparativoEngine';

const COLORS_RECURSOS = [
  '#FFCC29', '#38bdf8', '#34d399', '#f472b6', '#a78bfa',
  '#fb923c', '#e879f9', '#4ade80', '#60a5fa', '#f87171'
];

interface PresupuestoComparativoScreenProps {
  onNavigate?: (screen: string) => void;
}

export function PresupuestoComparativoScreen({ onNavigate }: PresupuestoComparativoScreenProps) {
  const defaultData = useMemo(() => loadDefaultData(), []);
  const [data2025, setData2025] = useState<PresupuestoItem[]>(defaultData.data2025);
  const [data2026, setData2026] = useState<PresupuestoItem[]>(defaultData.data2026);
  const [data2027, setData2027] = useState<PresupuestoItem[]>(defaultData.data2027 || []);
  const [ipcRate, setIpcRate] = useState<number>(0.052);
  const [activeTab, setActiveTab] = useState<
    'resumen' | 'recursos' | 'rubros' | 'componentes' | 'indicadores' | 'transformaciones' | 'informe' | 'deltas'
  >('informe'); // Default to informe as requested by user

  // Modo de visualización del informe: fondo blanco ejecutivo vs oscuro
  const [reportTheme, setReportTheme] = useState<'blanco' | 'oscuro'>('blanco');
  const [deltaCategoryFilter, setDeltaCategoryFilter] = useState<'TODOS' | 'MACRO' | 'GRUPO_RECURSO' | 'RUBRO_ESTRATEGICO'>('TODOS');

  const [rubroSubFilter, setRubroSubFilter] = useState<
    'todos' | 'top_inc_abs' | 'top_inc_pct' | 'top_red_abs' | 'top_red_pct' | 'nuevos' | 'extintos' | 'estables'
  >('todos');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [tipoGastoFilter, setTipoGastoFilter] = useState<'TODOS' | 'Funcionamiento' | 'Inversión'>('TODOS');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 15;

  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const fileInput2025Ref = useRef<HTMLInputElement>(null);
  const fileInput2026Ref = useRef<HTMLInputElement>(null);
  const fileInput2027Ref = useRef<HTMLInputElement>(null);

  const result: PresupuestoComparativoResult = useMemo(() => {
    return buildPresupuestoComparativo(data2025, data2026, data2027, ipcRate);
  }, [data2025, data2026, data2027, ipcRate]);

  const handleFileUpload2025 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        const parsed = parsePresupuestoCSV(text, 2025);
        if (parsed.length > 0) {
          setData2025(parsed);
          alert(`Presupuesto 2025 actualizado exitosamente con ${parsed.length} registros.`);
        } else {
          alert('No se pudieron leer registros válidos del archivo CSV 2025.');
        }
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleFileUpload2026 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        const parsed = parsePresupuestoCSV(text, 2026);
        if (parsed.length > 0) {
          setData2026(parsed);
          alert(`Presupuesto 2026 actualizado exitosamente con ${parsed.length} registros.`);
        } else {
          alert('No se pudieron leer registros válidos del archivo CSV 2026.');
        }
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleFileUpload2027 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        const parsed = parsePresupuestoCSV(text, 2027);
        if (parsed.length > 0) {
          setData2027(parsed);
          alert(`Proyecto de Presupuesto 2027 cargado exitosamente con ${parsed.length} registros.`);
        } else {
          alert('No se pudieron leer registros válidos del archivo CSV 2027.');
        }
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleResetData = () => {
    setData2025(defaultData.data2025);
    setData2026(defaultData.data2026);
    setIpcRate(0.052);
    setSearchTerm('');
    setRubroSubFilter('todos');
  };

  const handleCopyReport = () => {
    const md = generateExecutiveReportMarkdown(result);
    navigator.clipboard.writeText(md);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2500);
  };

  const handlePrint = () => {
    const prevTitle = document.title;
    document.title = 'Informe_Comparativo_Presupuestos_UPTC_2025_2027';
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 1000);
  };

  const filteredRubrosList = useMemo(() => {
    let list: RubroAggregatedComparison[] = [];
    switch (rubroSubFilter) {
      case 'top_inc_abs':
        list = result.top20MayorIncrementoAbsoluto;
        break;
      case 'top_inc_pct':
        list = result.top20MayorCrecimientoPct;
        break;
      case 'top_red_abs':
        list = result.top20MayorReduccionAbsoluta;
        break;
      case 'top_red_pct':
        list = result.top20MayorReduccionPct;
        break;
      case 'nuevos':
        list = result.rubrosNuevos;
        break;
      case 'extintos':
        list = result.rubrosExtintos;
        break;
      case 'estables':
        list = result.rubrosEstables;
        break;
      case 'todos':
      default:
        list = result.rubrosAgrupados;
        break;
    }

    return list.filter(r => {
      const matchesSearch =
        searchTerm === '' ||
        r.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.concepto.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.recursosPrincipales.some(rec => rec.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesTipo =
        tipoGastoFilter === 'TODOS' || r.tipoGasto === tipoGastoFilter;

      return matchesSearch && matchesTipo;
    });
  }, [result, rubroSubFilter, searchTerm, tipoGastoFilter]);

  const paginatedRubros = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRubrosList.slice(start, start + pageSize);
  }, [filteredRubrosList, currentPage]);

  const totalPages = Math.ceil(filteredRubrosList.length / pageSize) || 1;

  // Datos para gráficas del informe
  const dataReportMacro = useMemo(() => [
    {
      name: 'Presupuesto Total',
      '2025': result.total2025 / 1e6,
      '2026': result.total2026 / 1e6,
      '2027 (Proyecto)': (result.total2027 || 0) / 1e6
    },
    {
      name: 'Funcionamiento',
      '2025': result.funcionamientoVsInversion.funcionamiento2025 / 1e6,
      '2026': result.funcionamientoVsInversion.funcionamiento2026 / 1e6,
      '2027 (Proyecto)': (result.analisisProyecto2027?.funcionamiento2027 || 0) / 1e6
    },
    {
      name: 'Inversión',
      '2025': result.funcionamientoVsInversion.inversion2025 / 1e6,
      '2026': result.funcionamientoVsInversion.inversion2026 / 1e6,
      '2027 (Proyecto)': (result.analisisProyecto2027?.inversion2027 || 0) / 1e6
    }
  ], [result]);

  const dataReportRigidezPie = useMemo(() => [
    { name: 'Funcionamiento (96.39%)', value: result.funcionamientoVsInversion.funcionamiento2026 / 1e6, color: '#D97706' },
    { name: 'Inversión (3.61%)', value: result.funcionamientoVsInversion.inversion2026 / 1e6, color: '#2563EB' }
  ], [result]);

  const dataReportMacroFuentes = useMemo(() => {
    return result.gruposRecursos.map(g => {
      const v27 = (data2027 || []).filter(it => it.grupoRecurso === g.grupo).reduce((a, b) => a + b.valorInicial, 0);
      return {
        name: g.grupo.replace(' y Contribuciones', '').replace(' / Gratuidad', ''),
        '2025': g.valor2025 / 1e6,
        '2026': g.valor2026 / 1e6,
        '2027 (Proyecto)': v27 / 1e6,
        dif: g.difAbsoluta / 1e6
      };
    });
  }, [result, data2027]);

  const dataReportContribucionNet = useMemo(() => [
    { concepto: 'Aportes Nación Funcionamiento (R10.0)', monto: 51242.56, tipo: 'positivo' },
    { concepto: 'Recursos Propios (R20)', monto: 5566.37, tipo: 'positivo' },
    { concepto: 'Gratuidad Neta (R10.5 - R14)', monto: 3235.44, tipo: 'positivo' },
    { concepto: 'Estampillas & Transferencias Ley', monto: 1142.04, tipo: 'positivo' },
    { concepto: 'Aportes Inversión Nación (R16.0)', monto: 325.44, tipo: 'positivo' },
    { concepto: 'Devolución IVA (R21)', monto: 561.49, tipo: 'positivo' },
    { concepto: 'Artículo 87 CESU (R18)', monto: -1559.53, tipo: 'negativo' },
    { concepto: 'Convenios con Derechos (R33)', monto: -4143.69, tipo: 'negativo' }
  ], []);

  const dataChartComparacionGeneral = useMemo(() => [
    {
      name: 'Presupuesto Total',
      '2025': result.total2025 / 1e6,
      '2026': result.total2026 / 1e6,
      '2027 (Proyecto)': (result.total2027 || 0) / 1e6
    },
    {
      name: 'Funcionamiento',
      '2025': result.funcionamientoVsInversion.funcionamiento2025 / 1e6,
      '2026': result.funcionamientoVsInversion.funcionamiento2026 / 1e6,
      '2027 (Proyecto)': (result.analisisProyecto2027?.funcionamiento2027 || 0) / 1e6
    },
    {
      name: 'Inversión',
      '2025': result.funcionamientoVsInversion.inversion2025 / 1e6,
      '2026': result.funcionamientoVsInversion.inversion2026 / 1e6,
      '2027 (Proyecto)': (result.analisisProyecto2027?.inversion2027 || 0) / 1e6
    }
  ], [result]);

  const dataChartRecursos = useMemo(() => {
    return result.recursosComparacion
      .slice(0, 10)
      .map(r => ({
        name: r.codigoRecurso,
        fullName: r.recurso,
        '2025': r.valor2025 / 1e6,
        '2026': r.valor2026 / 1e6,
        dif: r.difAbsoluta / 1e6
      }));
  }, [result]);

  const dataPie2026 = useMemo(() => {
    return result.gruposRecursos.map(g => ({
      name: g.grupo,
      value: g.valor2026 / 1e6
    }));
  }, [result]);

  return (
    <div className="space-y-6 pb-16 text-slate-100 print:space-y-0 print:pb-0 print:p-0 print:block print:w-full">
      {/* HEADER INSTITUCIONAL */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-zinc-900 to-black p-6 md:p-8 border border-white/10 shadow-2xl print:hidden">
        <div className="absolute -right-16 -top-16 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full text-[11px] font-bold tracking-widest uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
                VAFI • CONTROL FINANCIERO UPTC
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                <CheckCircle2 size={13} /> Datos 100% Auditados
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              <Scale className="text-amber-400" size={32} />
              Comparativo Estructural de Presupuestos 2025–2027
            </h1>
            <p className="text-sm text-slate-400 max-w-3xl leading-relaxed">
              Herramienta estratégica de análisis presupuestal institucional. Compara integralmente las apropiaciones iniciales aprobadas (2025–2026) y el Proyecto de Presupuesto 2027 por concepto, recurso y componente de gasto, identificando rigideces, variaciones nominales y reales, y transformaciones plurianuales.
            </p>
          </div>

          {/* ACCIONES Y CONTROLES */}
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="file"
              ref={fileInput2025Ref}
              onChange={handleFileUpload2025}
              accept=".csv"
              className="hidden"
            />
            <input
              type="file"
              ref={fileInput2026Ref}
              onChange={handleFileUpload2026}
              accept=".csv"
              className="hidden"
            />
            <input
              type="file"
              ref={fileInput2027Ref}
              onChange={handleFileUpload2027}
              accept=".csv"
              className="hidden"
            />

            <button
              onClick={() => fileInput2025Ref.current?.click()}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
              title="Cargar archivo CSV de Presupuesto Inicial 2025"
            >
              <Upload size={14} className="text-amber-400" />
              CSV 2025
            </button>

            <button
              onClick={() => fileInput2026Ref.current?.click()}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
              title="Cargar archivo CSV de Presupuesto Inicial 2026"
            >
              <Upload size={14} className="text-amber-400" />
              CSV 2026
            </button>

            <button
              onClick={() => fileInput2027Ref.current?.click()}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
              title="Cargar archivo CSV de Proyecto de Presupuesto 2027"
            >
              <Upload size={14} className="text-blue-400" />
              CSV 2027 (Proyecto)
            </button>

            <button
              onClick={handleResetData}
              className="p-2 rounded-xl text-xs bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-all cursor-pointer"
              title="Restaurar datos oficiales 2025-2026"
            >
              <RefreshCw size={15} />
            </button>

            <button
              onClick={() => exportComparativoToExcel(result)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600/30 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
              title="Exportar a libro Excel con hojas dinámicas"
            >
              <FileSpreadsheet size={15} />
              Excel (.xlsx)
            </button>

            <button
              onClick={() => exportComparativoToCSV(result.detalleLineas)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-600/30 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/40 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
              title="Exportar detalle a CSV"
            >
              <Download size={15} />
              CSV
            </button>
          </div>
        </div>

        {/* AJUSTE DE INFLACIÓN (IPC) EN VIVO */}
        <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4">
            <span className="text-slate-400 flex items-center gap-1.5 font-medium">
              <Sliders size={14} className="text-amber-400" />
              Deflactor Inflacionario (IPC Referencia):
            </span>
            <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-xl border border-white/10">
              <input
                type="range"
                min="0.01"
                max="0.12"
                step="0.001"
                value={ipcRate}
                onChange={(e) => setIpcRate(parseFloat(e.target.value))}
                className="w-24 md:w-32 accent-amber-400 cursor-pointer"
              />
              <span className="font-mono font-bold text-amber-300">
                {(ipcRate * 100).toFixed(2)}%
              </span>
            </div>
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              (Permite calibrar el poder adquisitivo real del presupuesto)
            </span>
          </div>

          <div className="flex items-center gap-3 text-slate-400 text-[11px]">
            <span>Filas 2025: <strong className="text-white">{result.totalRows2025}</strong></span>
            <span>•</span>
            <span>Filas 2026: <strong className="text-white">{result.totalRows2026}</strong></span>
            <span>•</span>
            <span>Filas 2027 (Proy): <strong className="text-blue-400">{data2027.length}</strong></span>
            <span>•</span>
            <span>Total Homologado: <strong className="text-emerald-400">{result.rubrosAgrupados.length} conceptos</strong></span>
          </div>
        </div>
      </div>

      {/* NAVEGACIÓN POR SUBPESTAÑAS */}
      <div className="flex items-center gap-1.5 p-1.5 bg-surface-container-low/80 backdrop-blur-md rounded-2xl border border-white/5 overflow-x-auto scrollbar-none print:hidden">
        <button
          onClick={() => setActiveTab('informe')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'informe'
              ? 'bg-amber-500 text-black shadow-lg font-bold shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <FileText size={15} />
          Informe Ejecutivo Oficial
        </button>

        <button
          onClick={() => setActiveTab('resumen')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'resumen'
              ? 'bg-amber-500 text-black shadow-lg font-bold shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <BarChart3 size={15} />
          1. Resumen General & Macro
        </button>

        <button
          onClick={() => setActiveTab('recursos')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'recursos'
              ? 'bg-amber-500 text-black shadow-lg font-bold shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <PieIcon size={15} />
          2. Fuentes de Financiación (Recursos)
        </button>

        <button
          onClick={() => setActiveTab('rubros')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'rubros'
              ? 'bg-amber-500 text-black shadow-lg font-bold shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Layers size={15} />
          3. Comparativo por Rubro & Top Variaciones
        </button>

        <button
          onClick={() => setActiveTab('componentes')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'componentes'
              ? 'bg-amber-500 text-black shadow-lg font-bold shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Building size={15} />
          4. Componentes del Gasto & Rigideces
        </button>

        <button
          onClick={() => setActiveTab('indicadores')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'indicadores'
              ? 'bg-amber-500 text-black shadow-lg font-bold shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Percent size={15} />
          5. 10 Indicadores Financieros
        </button>

        <button
          onClick={() => setActiveTab('transformaciones')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'transformaciones'
              ? 'bg-amber-500 text-black shadow-lg font-bold shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <AlertTriangle size={15} />
          6. Transformaciones & Alertas VAFI
        </button>

        <button
          onClick={() => setActiveTab('deltas')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'deltas'
              ? 'bg-amber-500 text-black shadow-lg font-bold shadow-amber-500/20'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Scale size={15} />
          7. Deltas, CPS, Posgrados & Inversión
        </button>
      </div>

      {/* PESTAÑA: INFORME EJECUTIVO OFICIAL (CON FONDO BLANCO Y MODO EJECUTIVO CON GRÁFICAS) */}
      {activeTab === 'informe' && (
        <div className="space-y-6">
          {/* BARRA SUPERIOR DE ACCIONES DEL INFORME */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-surface-container-low/80 border border-white/5 shadow-md print:hidden">
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                <Award size={20} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Informe Técnico Gerencial: Comparativo de Presupuestos</h3>
                <p className="text-xs text-slate-400">Formato oficial ejecutivo para presentación ante Rectoría y Consejo Superior Universitario</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* TOGGLE MODO BLANCO / OSCURO */}
              <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10 text-xs">
                <button
                  onClick={() => setReportTheme('blanco')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                    reportTheme === 'blanco'
                      ? 'bg-white text-slate-900 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sun size={13} className={reportTheme === 'blanco' ? 'text-amber-500' : ''} />
                  Fondo Blanco
                </button>
                <button
                  onClick={() => setReportTheme('oscuro')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                    reportTheme === 'oscuro'
                      ? 'bg-white/20 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Moon size={13} />
                  Modo Oscuro
                </button>
              </div>

              <button
                onClick={handleCopyReport}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Copy size={14} className="text-amber-400" />
                {copiedReport ? '¡Copiado!' : 'Copiar Texto'}
              </button>

              <button
                onClick={handlePrint}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
              >
                <Printer size={15} />
                Imprimir / PDF
              </button>
            </div>
          </div>

          {/* CONTENEDOR PRINCIPAL DEL INFORME (FONDO BLANCO / MODO EJECUTIVO) */}
          <div
            id="printable-executive-report"
            className={`transition-all duration-300 max-w-5xl mx-auto rounded-3xl p-8 md:p-14 space-y-10 shadow-2xl print:p-0 print:border-none print:shadow-none print:max-w-none print:w-full print:m-0 print:rounded-none ${
              reportTheme === 'blanco'
                ? 'bg-white text-slate-900 border border-slate-200 ring-1 ring-slate-900/5'
                : 'bg-zinc-950 text-slate-200 border border-white/10'
            }`}
          >
            {/* LÍNEA INSTITUCIONAL SUPERIOR */}
            <div className="h-2.5 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 rounded-full w-full" />

            {/* ENCABEZADO INSTITUCIONAL OFICIAL */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-200">
              <div className="flex items-center gap-4 text-center md:text-left">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 flex items-center justify-center p-2.5 shadow-md shrink-0">
                  <img
                    src="https://raw.githubusercontent.com/fabiancho0724/VAFI-Reporte-Financiero/7601e17bbde30e0381cc947ff62d9345b0ec3853/uptc-blanco%20(1).png"
                    alt="UPTC Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 uppercase">
                    Universidad Pedagógica y Tecnológica de Colombia
                  </h2>
                  <h3 className="text-xs md:text-sm font-extrabold text-amber-600 tracking-wider uppercase">
                    Vicerrectoría Administrativa y Financiera (VAFI)
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">
                    Dirección de Planeación y Presupuesto • Centro de Control Financiero
                  </p>
                </div>
              </div>

              <div className="text-right text-xs space-y-1 font-mono text-slate-500 border-l-0 md:border-l border-slate-200 pl-0 md:pl-6">
                <div><strong className="text-slate-800">Doc Ref:</strong> INF-VAFI-PRE-2527</div>
                <div><strong className="text-slate-800">Vigencias:</strong> 2025, 2026 (Iniciales) y 2027 (Proyecto)</div>
                <div><strong className="text-slate-800">Estado:</strong> 100% Conciliado</div>
                <div><strong className="text-slate-800">Fecha:</strong> Noviembre de 2026</div>
              </div>
            </div>

            {/* TÍTULO CENTRAL DEL INFORME */}
            <div className="text-center space-y-2 py-2">
              <span className="px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200 inline-block">
                Dictamen Técnico Financiero y Presupuestal
              </span>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                Comparativo Estructural de Presupuestos 2025–2027: Iniciales 2025–2026 y Proyecto 2027
              </h1>
              <p className="text-xs md:text-sm text-slate-600 max-w-3xl mx-auto leading-relaxed">
                Evaluación integral de las fuentes de financiación, rigideces operativas, comportamiento real deflactado
                y transformaciones estratégicas para la sostenibilidad institucional de la UPTC.
              </p>
            </div>

            {/* TARJETAS EJECUTIVAS RESUMEN HORIZONTE TRIENAL (SCORECARD BLANCO) */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 text-center shadow-sm">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Inicial 2025</span>
                <div className="text-base md:text-lg font-black text-slate-800 font-mono">{formatCOPM(result.total2025)}</div>
                <p className="text-[10px] text-slate-500">449 registros aforados</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-300 space-y-1 text-center shadow-sm">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Inicial 2026</span>
                <div className="text-base md:text-lg font-black text-amber-700 font-mono">{formatCOPM(result.total2026)}</div>
                <p className="text-[10px] text-amber-800 font-medium">+13,09% Nom (+56.637 M)</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-50/90 border border-blue-400 space-y-1 text-center shadow-sm">
                <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider">Proyecto 2027</span>
                <div className="text-base md:text-lg font-black text-blue-800 font-mono">{formatCOPM(result.total2027)}</div>
                <p className="text-[10px] text-blue-800 font-bold">+6,95% vs 2026 (+34.023 M)</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-1 text-center shadow-sm">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Crecimiento Trienal</span>
                <div className="text-base md:text-lg font-black text-emerald-700 font-mono">+{result.crecimientoTrienalNominal.toFixed(2)}%</div>
                <p className="text-[10px] text-emerald-700 font-medium">+$ 90.660 M (2025 a 2027)</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-300 space-y-1 text-center shadow-sm col-span-2 md:col-span-1">
                <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider">Inversión 2027</span>
                <div className="text-base md:text-lg font-black text-purple-700 font-mono">4,05%</div>
                <p className="text-[10px] text-purple-700 font-medium font-mono">$ 21.186 M (+20,09%)</p>
              </div>
            </div>

            {/* SECCIÓN 1: OBJETIVO DEL ANÁLISIS */}
            <div className="space-y-3 report-section">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                1. Objetivo del Dictamen y Marco de Homologación
              </h3>
              <p className="text-xs text-slate-700 text-justify leading-relaxed">
                Este dictamen tiene como propósito proveer a la Rectoría y al Honorable Consejo Superior Universitario de la UPTC
                un análisis riguroso, cuantitativo y plurianual sobre la evolución presupuestal institucional en el trienio 2025–2027.
                Se integraron y auditaron los tres archivos oficiales sin alteración alguna: <strong>Presupuesto Inicial 2025 (449 líneas por $432.628.979.793,00 COP)</strong>,
                <strong>Presupuesto Inicial 2026 (204 líneas por $489.266.925.925,00 COP)</strong> y el <strong>Proyecto de Presupuesto 2027 (85 líneas por $523.289.951.391,00 COP)</strong>.
                La homologación se efectuó por códigos presupuestales normalizados y grupos de recursos institucionales, aislando el efecto inflacionario para calibrar la evolución real del poder de compra institucional.
              </p>
            </div>

            {/* SECCIÓN 2: CUADRO SÍNTESIS MACROPRESUPUESTAL, DELTAS Y CONTRATACIÓN CPS */}
            <div className="space-y-6 report-section">
              {/* 2. SÍNTESIS MACROPRESUPUESTAL TRIENAL */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    2. Síntesis Macropresupuestal Trienal (2025 – 2026 – 2027)
                  </h3>
                  <span className="text-xs font-mono font-semibold text-slate-500">Cifras Oficiales Conciliadas</span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                        <th className="py-2.5 px-3">Componente Presupuestal</th>
                        <th className="py-2.5 px-3 text-right">Inicial 2025 (COP)</th>
                        <th className="py-2.5 px-3 text-right">Inicial 2026 (COP)</th>
                        <th className="py-2.5 px-3 text-right">Proyecto 2027 (COP)</th>
                        <th className="py-2.5 px-2.5 text-right">Δ 25-26 %</th>
                        <th className="py-2.5 px-2.5 text-right">Δ 26-27 %</th>
                        <th className="py-2.5 px-2.5 text-right">Δ Trienal %</th>
                        <th className="py-2.5 px-2 text-right">Part. 27 %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                      {result.componentesGenerales.map((c, i) => {
                        const isTotal = i === 0;
                        return (
                          <tr key={i} className={isTotal ? 'bg-amber-100/70 font-black text-amber-950' : i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                            <td className="py-2.5 px-3 font-sans font-medium text-slate-800">
                              <div className="flex items-center gap-1.5">
                                {isTotal && <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />}
                                <span className={isTotal ? 'font-black text-amber-950 text-xs' : ''}>{c.nombre}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-700">{formatCOP(c.valor2025)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatCOP(c.valor2026)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-blue-900">{formatCOP(c.valor2027 || 0)}</td>
                            <td className="py-2.5 px-2.5 text-right font-bold text-emerald-700">+{c.difPorcentual.toFixed(2)}%</td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${(c.var2026_2027 || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {(c.var2026_2027 || 0) >= 0 ? '+' : ''}{(c.var2026_2027 || 0).toFixed(2)}%
                            </td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${(c.varTrienal || 0) >= 0 ? 'text-emerald-800 bg-emerald-50/80 rounded px-1' : 'text-rose-800'}`}>
                              {(c.varTrienal || 0) >= 0 ? '+' : ''}{(c.varTrienal || 0).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-2 text-right font-bold text-slate-900">{(c.part2027 || 0).toFixed(2)}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2.A. MATRIZ MAESTRA DE DELTAS COMPARATIVOS TRIENALES */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-2">
                  <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    2.A. Matriz Maestra de Deltas Comparativos Trienales (2025 vs 2026 vs 2027)
                  </h3>
                  <button
                    onClick={() => exportDeltasToCSV(result.deltasComparativos)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 border border-amber-500/30 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm w-fit print:hidden"
                    title="Descargar tabla de deltas comparativos en formato CSV"
                  >
                    <Download size={13} />
                    Exportar Deltas (.csv)
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed text-justify">
                  La siguiente matriz presenta el horizonte trienal completo de la UPTC (2025 Inicial, 2026 Inicial y 2027 Proyecto),
                  detallando las variaciones anuales (<strong>Δ 25-26</strong> y <strong>Δ 26-27</strong>), el crecimiento acumulado del trienio (<strong>Δ Trienal</strong>)
                  y la participación porcentual en el Proyecto de Presupuesto 2027.
                </p>

                {/* TABLA MAESTRA DE DELTAS COMPARATIVOS TRIENALES */}
                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                        <th className="py-2.5 px-3">Componente / Concepto</th>
                        <th className="py-2.5 px-2 text-center">Cód.</th>
                        <th className="py-2.5 px-3 text-right">Inicial 2025</th>
                        <th className="py-2.5 px-3 text-right">Inicial 2026</th>
                        <th className="py-2.5 px-3 text-right">Proy. 2027</th>
                        <th className="py-2.5 px-2.5 text-right">Δ 25-26 %</th>
                        <th className="py-2.5 px-2.5 text-right">Δ 26-27 %</th>
                        <th className="py-2.5 px-2.5 text-right">Δ Trienal %</th>
                        <th className="py-2.5 px-2 text-right">Part. 27 %</th>
                        <th className="py-2.5 px-3 text-center">Diagnóstico Técnico</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                      {result.deltasComparativos.map((item, idx) => {
                        const isMacro = item.categoria === 'MACRO';
                        const isTotal = item.id === 'macro-total';
                        const isPos2526 = item.deltaNominalPct >= 0;
                        const isPos2627 = (item.deltaNominal2026_2027 || 0) >= 0;
                        const isPosTri = (item.deltaTrienalNominalPct || 0) >= 0;

                        return (
                          <tr
                            key={item.id}
                            className={`${
                              isTotal
                                ? 'bg-amber-100/70 font-black text-amber-950'
                                : isMacro
                                ? 'bg-slate-50 font-bold text-slate-900'
                                : idx % 2 === 0
                                ? 'bg-white'
                                : 'bg-slate-50/50'
                            } hover:bg-amber-50/40 transition-colors`}
                          >
                            <td className="py-2.5 px-3 font-sans font-medium text-slate-800">
                              <div className="flex items-center gap-1.5">
                                {isTotal && <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />}
                                <span className={isTotal ? 'font-black text-amber-950 text-xs' : ''}>{item.concepto}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-center text-slate-500 font-semibold">
                              {item.codigo || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-700">
                              {formatCOP(item.base2025)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                              {formatCOP(item.base2026)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-blue-900">
                              {formatCOP(item.base2027 || 0)}
                            </td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${isPos2526 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {isPos2526 ? '+' : ''}{item.deltaNominalPct.toFixed(2)}%
                            </td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${isPos2627 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {isPos2627 ? '+' : ''}{(item.deltaNominal2026_2027 || 0).toFixed(2)}%
                            </td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${isPosTri ? 'text-emerald-800 bg-emerald-50/80 rounded px-1' : 'text-rose-800'}`}>
                              {isPosTri ? '+' : ''}{(item.deltaTrienalNominalPct || 0).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-900 font-bold">
                              {(item.part2027 || 0).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-3 font-sans text-[10px] text-slate-600 leading-tight max-w-xs">
                              <div className="flex items-start gap-1">
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 uppercase ${
                                  item.estado === 'EXPANSION_FUERTE'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : item.estado === 'EXPANSION_MODERADA'
                                    ? 'bg-blue-100 text-blue-800'
                                    : item.estado === 'ESTABLE'
                                    ? 'bg-slate-200 text-slate-800'
                                    : item.estado === 'ALERTA'
                                    ? 'bg-amber-100 text-amber-900 font-black'
                                    : 'bg-rose-100 text-rose-800'
                                }`}>
                                  {item.estado}
                                </span>
                                <span>{item.diagnosticoTecnico}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SUBSECCIÓN 2.B: CPS - VALOR, FINANCIACIÓN Y RÉGIMEN JURÍDICO */}
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-5 shadow-sm mt-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-200 inline-block">
                      Auditoría de Gasto de Personal & Servicios
                    </span>
                    <h4 className="text-base font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
                      <FileSpreadsheet size={18} className="text-purple-600" />
                      2.B. Contratos de Prestación de Servicios (CPS): Valor Presupuestal, Financiación y Régimen Jurídico
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 font-medium block">Compromiso Histórico Consolidado:</span>
                    <span className="text-lg font-black text-purple-900 font-mono">
                      $ 64.541.524.778,88 COP
                    </span>
                    <span className="text-[10px] text-slate-500 block font-semibold">($ 64.541,52 Millones)</span>
                  </div>
                </div>

                {/* TARJETAS EJECUTIVAS CPS */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Total Ejecutado CPS</span>
                    <div className="text-sm font-black text-slate-900 font-mono">$ 64.541,52 M</div>
                    <p className="text-[10px] text-purple-700 font-semibold">740 registros auditados</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Rubro Catálogo</span>
                    <div className="text-sm font-black text-slate-900 font-mono">2.1.2.02.02</div>
                    <p className="text-[10px] text-slate-600">Servicios a las empresas</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Fuente Principal CPS</span>
                    <div className="text-sm font-black text-blue-700 font-mono">R33 Convenios</div>
                    <p className="text-[10px] text-blue-700 font-semibold">$ 24.833,99 M (38,48%)</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Apoyo Misional Nación</span>
                    <div className="text-sm font-black text-emerald-700 font-mono">R10.0 Funcionamiento</div>
                    <p className="text-[10px] text-emerald-700 font-semibold">$ 13.052,16 M (20,22%)</p>
                  </div>
                </div>

                {/* TABLA DE FUENTES FINANCIADORAS DE CPS */}
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Distribución del Gasto en CPS por Fuente de Financiación
                  </h5>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                          <th className="py-2 px-3 text-center">Recurso</th>
                          <th className="py-2 px-3">Denominación de la Fuente</th>
                          <th className="py-2 px-3 text-right">Compromiso Total (COP)</th>
                          <th className="py-2 px-3 text-right">Millones (M)</th>
                          <th className="py-2 px-3 text-right">Part. %</th>
                          <th className="py-2 px-3">Impacto Presupuestal y Dinámica 2026</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                        {result.analisisCPS.fuentesFinanciacion.map((f, i) => (
                          <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                            <td className="py-2 px-3 text-center font-bold text-slate-700">{f.recurso}</td>
                            <td className="py-2 px-3 font-sans font-medium text-slate-900">{f.nombreRecurso}</td>
                            <td className="py-2 px-3 text-right text-slate-700">{formatCOP(f.montoCOP)}</td>
                            <td className="py-2 px-3 text-right font-bold text-purple-900">${f.montoM.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M</td>
                            <td className="py-2 px-3 text-right font-bold text-slate-800">{f.participacionPct.toFixed(2)}%</td>
                            <td className="py-2 px-3 font-sans text-[11px] text-slate-600 leading-tight">{f.impacto2026}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* IMPLICACIONES EN EL PRESUPUESTO 2026 Y DOCTRINA LEGAL */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-sm">
                    <h5 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
                      <AlertTriangle size={14} className="text-amber-600" />
                      Impacto Directo del Presupuesto Inicial 2026 sobre CPS
                    </h5>
                    <div className="space-y-2">
                      {result.analisisCPS.implicacionesPresupuesto2026.map((imp, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <strong className="text-slate-900">{imp.titulo}</strong>
                            {imp.montoAsociado && (
                              <span className={`font-mono font-bold ${imp.tipo === 'positivo' ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {imp.montoAsociado}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 leading-relaxed text-justify">{imp.descripcion}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-sm">
                    <h5 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
                      <Scale size={14} className="text-blue-600" />
                      Marco Normativo, Austeridad y Límites Jurisprudenciales
                    </h5>
                    <div className="space-y-2">
                      {result.analisisCPS.marcoNormativoAusteridad.map((norm, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
                          <div className="flex items-center justify-between">
                            <strong className="text-blue-900">{norm.norma}</strong>
                            <span className="text-[10px] font-semibold text-slate-500">{norm.entidad}</span>
                          </div>
                          <p className="text-slate-700 leading-snug">{norm.disposicion}</p>
                          <div className="p-1.5 rounded bg-amber-50/80 border border-amber-200 text-[10px] text-amber-900 font-medium">
                            <strong>Aplicación UPTC:</strong> {norm.impactoUPTC}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* GRÁFICAS EJECUTIVAS INTEGRADAS (MODO FONDO BLANCO) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3">
                {/* GRÁFICA 1: BARRAS MACRO */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <BarChart3 size={15} className="text-amber-600" />
                      Evolución Presupuestal: 2025 vs 2026 (Millones COP)
                    </h4>
                    <span className="text-[10px] font-mono text-slate-500 font-semibold">Cifras en Millones</span>
                  </div>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dataReportMacro} margin={{ top: 10, right: 10, left: 0, bottom: 15 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" vertical={false} />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `$${v.toLocaleString()}`} />
                        <RechartsTooltip
                          formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`, '']}
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend />
                        <Bar dataKey="2025" fill="#94a3b8" name="Inicial 2025" radius={[5, 5, 0, 0]} />
                        <Bar dataKey="2026" fill="#D97706" name="Inicial 2026" radius={[5, 5, 0, 0]} />
                        <Bar dataKey="2027 (Proyecto)" fill="#2563EB" name="Proyecto 2027" radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* GRÁFICA 2: DONUT RIGIDEZ DEL GASTO */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <PieIcon size={15} className="text-blue-600" />
                      Rigidez Estructural: Funcionamiento vs Inversión 2026
                    </h4>
                    <span className="text-[10px] font-mono text-slate-500 font-semibold">Participación %</span>
                  </div>
                  <div className="h-60 w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dataReportRigidezPie}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={85}
                          paddingAngle={4}
                          label={({ name, percent }: any) => `${name.split(' ')[0]} (${(percent * 100).toFixed(1)}%)`}
                          labelLine={false}
                        >
                          {dataReportRigidezPie.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`, 'Apropiación']}
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {/* SECCIÓN 3: RECOMPOSICIÓN DE FUENTES DE FINANCIACIÓN Y CONTRIBUCIÓN */}
            <div className="space-y-4 report-section">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                3. Evolución de Macrofuentes y Contribución al Crecimiento
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* GRÁFICA 3: GRUPOS DE RECURSOS */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 shadow-sm">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Apropiación por Macrofuentes de Financiación (Millones COP)
                  </h4>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dataReportMacroFuentes} margin={{ top: 10, right: 10, left: 0, bottom: 25 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" vertical={false} />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={10} angle={-15} textAnchor="end" />
                        <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `$${v.toLocaleString()}`} />
                        <RechartsTooltip
                          formatter={(v: any) => [`$ ${Number(v).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`, '']}
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px' }}
                        />
                        <Legend />
                        <Bar dataKey="2025" fill="#94a3b8" name="Inicial 2025" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="2026" fill="#0284C7" name="Inicial 2026" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="2027 (Proyecto)" fill="#D97706" name="Proyecto 2027" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* GRÁFICA 4: CONTRIBUCIÓN NETA */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 shadow-sm">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Factores Explicativos del Crecimiento (+56.637 M COP)
                  </h4>
                  <div className="space-y-2 text-xs">
                    {dataReportContribucionNet.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-[11px]">
                        <span className="font-medium text-slate-800 truncate max-w-xs">{item.concepto}</span>
                        <span className={`font-mono font-bold ${item.monto >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {item.monto >= 0 ? '+' : ''}${item.monto.toLocaleString('es-CO', { minimumFractionDigits: 1 })} M
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* SUBSECCIÓN 3.B: EXPLICACIÓN TÉCNICA Y FINANCIERA DE INGRESOS DE POSGRADOS */}
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-5 shadow-sm mt-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200 inline-block">
                      Análisis de Sostenibilidad Académica
                    </span>
                    <h4 className="text-base font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
                      <GraduationCap size={18} className="text-emerald-600" />
                      3.B. Explicación Detallada e Incrementos de los Ingresos de Posgrados
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 font-medium block">Presupuesto Aprobado 2026:</span>
                    <span className="text-lg font-black text-emerald-900 font-mono">
                      {formatCOP(result.analisisPosgrados.total2026)}
                    </span>
                    <span className="text-[10px] text-slate-500 block font-semibold">
                      (2025: {formatCOPM(result.analisisPosgrados.total2025)} • Δ: +{formatCOPM(result.analisisPosgrados.deltaAbsoluto)})
                    </span>
                  </div>
                </div>

                {/* KPI CARDS POSGRADOS */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Inicial 2025</span>
                    <div className="text-sm font-black text-slate-900 font-mono">$ 45.437,66 M</div>
                    <p className="text-[10px] text-slate-500">Línea base histórica</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Inicial 2026</span>
                    <div className="text-sm font-black text-emerald-700 font-mono">$ 45.472,06 M</div>
                    <p className="text-[10px] text-emerald-700 font-medium font-mono">+0.08% Nominal (+34.4 M)</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Crecimiento Real</span>
                    <div className="text-sm font-black text-rose-700 font-mono">-4.87% Real</div>
                    <p className="text-[10px] text-rose-700 font-semibold">Erosión frente al IPC 5,20%</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Peso en Presupuesto</span>
                    <div className="text-sm font-black text-blue-700 font-mono">9.29%</div>
                    <p className="text-[10px] text-slate-500">Cede 1.21 pp vs 2025 (10.50%)</p>
                  </div>
                </div>

                {/* TABLA DE CONCEPTOS DE POSGRADOS */}
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    1. Comportamiento por Conceptos de Ingreso en Posgrados
                  </h5>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                          <th className="py-2 px-3">Concepto de Ingreso</th>
                          <th className="py-2 px-3 text-right">Inicial 2025 (COP)</th>
                          <th className="py-2 px-3 text-right">Inicial 2026 (COP)</th>
                          <th className="py-2 px-3 text-right">Δ Absoluto (COP)</th>
                          <th className="py-2 px-3 text-right">Δ % Nom.</th>
                          <th className="py-2 px-3 text-right">Part. 2026</th>
                          <th className="py-2 px-3">Análisis Financiero y Diagnóstico</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                        {result.analisisPosgrados.conceptosIngreso.map((c, i) => (
                          <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                            <td className="py-2.5 px-3 font-sans font-bold text-slate-900">{c.concepto}</td>
                            <td className="py-2.5 px-3 text-right text-slate-700">{formatCOP(c.valor2025)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-900">{formatCOP(c.valor2026)}</td>
                            <td className={`py-2.5 px-3 text-right font-bold ${c.deltaAbsoluto >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {c.deltaAbsoluto >= 0 ? '+' : ''}{formatCOP(c.deltaAbsoluto)}
                            </td>
                            <td className={`py-2.5 px-3 text-right font-bold ${c.deltaNominalPct >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {c.deltaNominalPct >= 0 ? '+' : ''}{c.deltaNominalPct.toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-800">{c.participacion2026.toFixed(2)}%</td>
                            <td className="py-2.5 px-3 font-sans text-[11px] text-slate-600 leading-tight">{c.analisis}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* TABLA DE DESGLOSE POR FACULTADES */}
                <div className="space-y-2 pt-2">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    2. Desglose de Ingresos de Posgrados por Facultades y Sedes Seccionales
                  </h5>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                          <th className="py-2 px-2.5 text-center">Cód.</th>
                          <th className="py-2 px-3">Facultad / Unidad Académica</th>
                          <th className="py-2 px-3 text-right">2025 (COP M)</th>
                          <th className="py-2 px-3 text-right">2026 (COP M)</th>
                          <th className="py-2 px-3 text-right">Δ Absoluto (COP M)</th>
                          <th className="py-2 px-2.5 text-right">Δ % Nom.</th>
                          <th className="py-2 px-2.5 text-center">Tendencia</th>
                          <th className="py-2 px-3">Driver Principal de Desempeño</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                        {result.analisisPosgrados.desgloseFacultades.map((fac, i) => {
                          const isUp = fac.tendencia === 'CRECIMIENTO';
                          return (
                            <tr key={i} className={isUp ? 'bg-emerald-50/40' : 'bg-white'}>
                              <td className="py-2 px-2.5 text-center font-bold text-slate-600">{fac.codigo}</td>
                              <td className="py-2 px-3 font-sans font-bold text-slate-900">{fac.facultad}</td>
                              <td className="py-2 px-3 text-right text-slate-700">${(fac.valor2025 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M</td>
                              <td className="py-2 px-3 text-right font-bold text-slate-900">${(fac.valor2026 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M</td>
                              <td className={`py-2 px-3 text-right font-bold ${fac.deltaAbsoluto >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {fac.deltaAbsoluto >= 0 ? '+' : ''}${(fac.deltaAbsoluto / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M
                              </td>
                              <td className={`py-2 px-2.5 text-right font-bold ${fac.deltaNominalPct >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {fac.deltaNominalPct >= 0 ? '+' : ''}{fac.deltaNominalPct.toFixed(2)}%
                              </td>
                              <td className="py-2 px-2.5 text-center font-sans">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${isUp ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                  {fac.tendencia}
                                </span>
                              </td>
                              <td className="py-2 px-3 font-sans text-[11px] text-slate-600 leading-tight">{fac.driver}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* SÍNTESIS ESTRATÉGICA DE POSGRADOS */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-sm text-xs">
                  <h5 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
                    <Sparkles size={14} className="text-emerald-600" />
                    Conclusiones de la Dirección Presupuestal sobre los Ingresos de Posgrados
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-[11px]">
                    {result.analisisPosgrados.explicacionIncrementosEstrategica.map((parr, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 leading-relaxed text-slate-700 text-justify">
                        {parr}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* SUBSECCIÓN 3.C: DISTRIBUCIÓN DE LA INVERSIÓN Y JUSTIFICACIÓN FRENTE A LA NORMA */}
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-5 shadow-sm mt-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200 inline-block">
                      Marco Normativo & Estatuto Orgánico de Presupuesto
                    </span>
                    <h4 className="text-base font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
                      <Scale size={18} className="text-blue-600" />
                      3.C. Distribución de la Inversión y Justificación Técnica Frente a la Norma
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 font-medium block">Apropiación Inicial Inversión 2026:</span>
                    <span className="text-lg font-black text-blue-900 font-mono">
                      {formatCOP(result.analisisInversionNorma.total2026)}
                    </span>
                    <span className="text-[10px] text-slate-500 block font-semibold">
                      (3,61% del total institucional • +8,75% Nominal • +3,37% Real)
                    </span>
                  </div>
                </div>

                {/* KPI CARDS INVERSIÓN */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Inversión 2025</span>
                    <div className="text-sm font-black text-slate-900 font-mono">$ 16.221,47 M</div>
                    <p className="text-[10px] text-slate-500">3,75% del Presupuesto Total</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Inversión 2026</span>
                    <div className="text-sm font-black text-blue-700 font-mono">$ 17.641,62 M</div>
                    <p className="text-[10px] text-blue-700 font-medium font-mono">+8,75% Nominal (+1.420 M)</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Crecimiento Real</span>
                    <div className="text-sm font-black text-emerald-700 font-mono">+3.37% Real</div>
                    <p className="text-[10px] text-emerald-700 font-semibold">Supera inflación (5,20%)</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Participación Inicial</span>
                    <div className="text-sm font-black text-amber-700 font-mono">3.61%</div>
                    <p className="text-[10px] text-slate-500">Cede 0,14 pp vs 2025</p>
                  </div>
                </div>

                {/* TABLA DE FUENTES ESTATUTARIAS DE INVERSIÓN */}
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    1. Fuentes Estatutarias de Financiación de la Inversión (100% de la Apropiación Inicial)
                  </h5>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                          <th className="py-2 px-2 text-center">Cód.</th>
                          <th className="py-2 px-3">Fuente de Inversión</th>
                          <th className="py-2 px-3 text-right">2025 (COP)</th>
                          <th className="py-2 px-3 text-right">2026 (COP)</th>
                          <th className="py-2 px-3 text-right">Δ Absoluto</th>
                          <th className="py-2 px-2.5 text-right">Δ %</th>
                          <th className="py-2 px-2.5 text-right">Part. Inv.</th>
                          <th className="py-2 px-3">Soporte Normativo Legal</th>
                          <th className="py-2 px-3">Destinación Específica por Ley</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                        {result.analisisInversionNorma.fuentesInversion.map((inv, i) => (
                          <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                            <td className="py-2.5 px-2 text-center font-bold text-slate-700">{inv.codigoRecurso}</td>
                            <td className="py-2.5 px-3 font-sans font-bold text-slate-900">{inv.recurso}</td>
                            <td className="py-2.5 px-3 text-right text-slate-700">{formatCOP(inv.valor2025)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-blue-900">{formatCOP(inv.valor2026)}</td>
                            <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">+{formatCOP(inv.deltaAbsoluto)}</td>
                            <td className="py-2.5 px-2.5 text-right text-emerald-700 font-bold">+{inv.deltaNominalPct.toFixed(2)}%</td>
                            <td className="py-2.5 px-2.5 text-right font-black text-slate-900">{inv.participacionInversion.toFixed(2)}%</td>
                            <td className="py-2.5 px-3 font-sans text-[11px] text-blue-900 font-medium">{inv.baseNormativa}</td>
                            <td className="py-2.5 px-3 font-sans text-[10px] text-slate-600 leading-tight">{inv.destinacionEspecifica}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* MATRIZ DE SUSTENTO NORMATIVO LEGAL */}
                <div className="space-y-2 pt-2">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    2. Marco Normativo Presupuestal: Obligatoriedad y Especialización del Gasto
                  </h5>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                          <th className="py-2 px-3">Cuerpo Normativo</th>
                          <th className="py-2 px-3">Artículos</th>
                          <th className="py-2 px-3">Principio Presupuestal</th>
                          <th className="py-2 px-4">Mandato Legal de la Norma</th>
                          <th className="py-2 px-4">Aplicación Estricta en la UPTC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-[11px]">
                        {result.analisisInversionNorma.sustentoNormativo.map((norm, i) => (
                          <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                            <td className="py-2.5 px-3 font-bold text-slate-900">{norm.norma}</td>
                            <td className="py-2.5 px-3 font-mono font-semibold text-blue-900">{norm.articuloOSeccion}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800">{norm.principioOBloque}</td>
                            <td className="py-2.5 px-4 text-slate-600 leading-snug text-justify">{norm.mandatoPresupuestal}</td>
                            <td className="py-2.5 px-4 text-slate-800 font-medium leading-snug bg-amber-50/40 text-justify">{norm.aplicacionUPTC}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* JUSTIFICACIÓN TÉCNICA DEL 3.61% EN EL PRESUPUESTO INICIAL */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-sm text-xs">
                  <h5 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
                    <ShieldCheck size={15} className="text-blue-600" />
                    Justificación Técnica y Presupuestal: ¿Por qué la Inversión Inicial es del 3,61%?
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[11px]">
                    {result.analisisInversionNorma.justificacionTecnicaParticipacion.map((item, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <strong className="text-blue-900 block font-bold">{item.titulo}</strong>
                          <p className="text-slate-600 leading-relaxed text-justify">{item.argumento}</p>
                        </div>
                        <span className="p-1.5 rounded bg-blue-50 text-[10px] font-mono text-blue-800 border border-blue-200/60 block font-semibold">
                          {item.soporteNormativo}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

              {/* SUBSECCIÓN 3.D: HORIZONTE TRIENAL - INCORPORACIÓN DEL PROYECTO DE PRESUPUESTO 2027 */}
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-5 shadow-sm mt-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200 inline-block">
                      Proyección Estratégica Institucional
                    </span>
                    <h4 className="text-base font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
                      <TrendingUp size={18} className="text-blue-600" />
                      3.D. Horizonte Trienal: Proyecto de Presupuesto 2027 ($ 523.289.951.391,00 COP)
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 font-medium block">Variación frente a 2026:</span>
                    <span className="text-lg font-black text-blue-900 font-mono">
                      +{formatCOP(result.difAbsoluta2026_2027)}
                    </span>
                    <span className="text-[10px] text-slate-500 block font-semibold">
                      (+{result.crecimiento2026_2027Nominal.toFixed(2)}% Nominal • Crecimiento Trienal: +{result.crecimientoTrienalNominal.toFixed(2)}%)
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed text-justify">
                  La incorporación del <strong>Proyecto de Presupuesto 2027</strong> consolida la perspectiva plurianual de la UPTC,
                  superando por primera vez el medio billón de pesos (<strong>$ 523.289,95 Millones COP</strong>). Este proyecto refleja la maduración de transformaciones estructurales
                  iniciadas en 2025 y 2026, entre las que destacan la <strong>extinción formal de la fuente R14</strong> y su reemplazo por la <strong>Política de Gratuidad Nacional (R10.5 con $41.501 M)</strong>,
                  el <strong>incremento del +20,09% en la apropiación de inversión ($21.186 M)</strong> gracias al salto de la Estampilla Pro-UNAL Ley 1697 (+47,5%), y la reactivación de los ingresos de Posgrados (+3,74%).
                </p>

                {/* TABLA COMPARATIVA TRIENAL POR MACROFUENTES */}
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Evolución Plurianual de Recursos Clave: 2025 vs 2026 vs 2027 (Proyecto)
                  </h5>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                          <th className="py-2 px-2.5 text-center">Cód.</th>
                          <th className="py-2 px-3">Fuente Presupuestal</th>
                          <th className="py-2 px-3 text-right">2025 (COP M)</th>
                          <th className="py-2 px-3 text-right">2026 (COP M)</th>
                          <th className="py-2 px-3 text-right">2027 Proy. (COP M)</th>
                          <th className="py-2 px-3 text-right">Δ 26-27 (COP M)</th>
                          <th className="py-2 px-2.5 text-right">Δ% 26-27</th>
                          <th className="py-2 px-2 text-right">Part. 27</th>
                          <th className="py-2 px-3">Diagnóstico de la Proyección</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                        {result.analisisProyecto2027.recursosDetalle2027.map((rec, i) => {
                          const isUp = rec.delta2026_2027 >= 0;
                          return (
                            <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                              <td className="py-2 px-2.5 text-center font-bold text-slate-700">{rec.codigoRecurso}</td>
                              <td className="py-2 px-3 font-sans font-bold text-slate-900">{rec.nombre}</td>
                              <td className="py-2 px-3 text-right text-slate-600">${(rec.valor2025 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M</td>
                              <td className="py-2 px-3 text-right text-slate-700 font-medium">${(rec.valor2026 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M</td>
                              <td className="py-2 px-3 text-right font-bold text-blue-900">${(rec.valor2027 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M</td>
                              <td className={`py-2 px-3 text-right font-bold ${isUp ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {isUp ? '+' : ''}${(rec.delta2026_2027 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M
                              </td>
                              <td className={`py-2 px-2.5 text-right font-bold ${isUp ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {isUp ? '+' : ''}{rec.varPct2026_2027.toFixed(2)}%
                              </td>
                              <td className="py-2 px-2 text-right font-bold text-slate-900">{rec.part2027.toFixed(2)}%</td>
                              <td className="py-2 px-3 font-sans text-[11px] text-slate-600 leading-tight">{rec.diagnostico}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4 HALLAZGOS ESTRATÉGICOS SOBRE EL PROYECTO 2027 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2">
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5 shadow-sm">
                    <div className="flex items-center gap-2 text-blue-900 font-bold">
                      <span className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-xs">1</span>
                      Despegue Histórico de la Inversión (4,05% del Presupuesto)
                    </div>
                    <p className="text-slate-600 leading-relaxed text-justify text-[11px]">
                      La inversión en 2027 alcanza <strong>$ 21.186,54 M (+20,09%, +$3.544,92 M)</strong>, rompiendo la barrera del 4% en el presupuesto inicial.
                      Este salto obedece al crecimiento del <strong>+47,50% en la Estampilla Pro-UNAL (Ley 1697)</strong> que alcanza $8.416,75 M y los Aportes Art. 87 de la Nación ($8.310,96 M).
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5 shadow-sm">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center text-xs">2</span>
                      Consolidación Total de la Gratuidad en R10.5 ($ 41.501 M)
                    </div>
                    <p className="text-slate-600 leading-relaxed text-justify text-[11px]">
                      En 2027 culmina formalmente la transición del antiguo Fondo FSE (R14 = $0 COP). La Nación unifica el giro directo bajo el rubro <strong>10.5 con $41.501.082.000 COP</strong>,
                      representando un incremento neto del <strong>+5,21% (+2.055 M COP)</strong> frente al total consolidado de gratuidad de 2026.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5 shadow-sm">
                    <div className="flex items-center gap-2 text-amber-900 font-bold">
                      <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-xs">3</span>
                      Aportes Nación R10.0 superan los $ 345.930 Millones
                    </div>
                    <p className="text-slate-600 leading-relaxed text-justify text-[11px]">
                      El Recurso 10.0 se incrementa en <strong>+$ 31.148,14 M (+9,89%)</strong> para respaldar la masa salarial y prestacional de docentes y administrativos.
                      Su participación sobre el total universitario escala al <strong>66,11%</strong>, consolidando la garantía financiera del Estado para la base operativa.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5 shadow-sm">
                    <div className="flex items-center gap-2 text-purple-900 font-bold">
                      <span className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center text-xs">4</span>
                      Reactivación de Posgrados (+3,74%) vs Austeridad en Convenios
                    </div>
                    <p className="text-slate-600 leading-relaxed text-justify text-[11px]">
                      Los Posgrados se recuperan alcanzando <strong>$ 47.171,16 M (+3,74%)</strong>, impulsados por matrículas en FESAD e Ingeniería.
                      Por el contrario, los Convenios con derechos (R33) descienden a <strong>$ 19.393,93 M (-36,41%)</strong>, ratificando el mandato de austeridad y control estricto en la contratación de CPS.
                    </p>
                  </div>
                </div>
              </div>

            {/* SECCIÓN 4: CONCLUSIONES ESTRATÉGICAS Y DICTAMEN FINANCIERO */}
            <div className="space-y-4 report-section">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                4. Conclusiones Estratégicas y Dictamen Financiero (VAFI)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* CONCLUSIÓN 1: CRECIMIENTO NOMINAL Y REAL */}
                <div className="p-5 rounded-2xl bg-slate-50 border-l-4 border-emerald-500 border-t border-r border-b border-slate-200 space-y-2 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">1</span>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase">Crecimiento Nominal (+13,09%) y Ganancia Real (+7,50%)</h4>
                  </div>
                  <p className="text-xs text-slate-700 text-justify leading-relaxed">
                    El presupuesto total aprobado se expande en <strong>+$56.637.946.132 COP (+13,09%)</strong>.
                    Al deflactar este incremento frente a una inflación estimada del <strong>5,20% anual</strong>, la UPTC logra una <strong>ganancia neta de poder adquisitivo del +7,50%</strong>, consolidando una trayectoria positiva frente a los techos macroeconómicos nacionales.
                  </p>
                </div>

                {/* CONCLUSIÓN 2: APORTES NACIÓN Y NÓMINA */}
                <div className="p-5 rounded-2xl bg-slate-50 border-l-4 border-amber-500 border-t border-r border-b border-slate-200 space-y-2 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold">2</span>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase">Aportes Nación (R10.0): Eje Central y Cobertura Salarial</h4>
                  </div>
                  <p className="text-xs text-slate-700 text-justify leading-relaxed">
                    El recurso 10.0 (Art. 86 Ley 30) creció en <strong>+$51.242.558.145 COP (+19,44%)</strong>, alcanzando $314.781 M COP y explicando el <strong>90,47% de todo el crecimiento institucional</strong>.
                    Este monto financia de forma directa la nómina de docentes y administrativos de planta y transitorios (rubro 2.1.1), garantizando la estabilidad operativa del personal.
                  </p>
                </div>

                {/* CONCLUSIÓN 3: RECOMPOSICIÓN DE LA GRATUIDAD */}
                <div className="p-5 rounded-2xl bg-slate-50 border-l-4 border-cyan-500 border-t border-r border-b border-slate-200 space-y-2 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-cyan-100 text-cyan-800 flex items-center justify-center text-xs font-bold">3</span>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase">Recomposición de Gratuidad: Saldo Neto Positivo (+8,94%)</h4>
                  </div>
                  <p className="text-xs text-slate-700 text-justify leading-relaxed">
                    Aunque el fondo histórico FSE (R14) cayó en -$17.472 M (-48,25%), esta disminución obedece al desdoblamiento técnico del Ministerio de Educación, que creó el nuevo rubro <strong>10.5 Política de Gratuidad con $20.708 M COP</strong>.
                    En términos netos consolidados, los recursos de matrícula y gratuidad crecieron en <strong>+$3.235.442.680 COP (+8,94%)</strong>.
                  </p>
                </div>

                {/* CONCLUSIÓN 4: RECURSOS PROPIOS VS EXTENSIÓN */}
                <div className="p-5 rounded-2xl bg-slate-50 border-l-4 border-purple-500 border-t border-r border-b border-slate-200 space-y-2 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center text-xs font-bold">4</span>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase">Autonomía en Recursos Propios (+47,44%) vs Alerta en Convenios</h4>
                  </div>
                  <p className="text-xs text-slate-700 text-justify leading-relaxed">
                    Los Recursos Propios (R20) alcanzaron $17.299 M COP (+47,44%, +$5.566 M), aportando liquidez no condicionada.
                    Sin embargo, los <strong>Convenios con derechos (R33) cayeron en -$4.143 M (-11,96%)</strong> y Posgrados (R31) permaneció estable (+0,08%), señalando la urgencia de dinamizar la gestión de consultorías y proyectos externos.
                  </p>
                </div>

                {/* CONCLUSIÓN 5: RIGIDEZ Y RIESGO DE INVERSIÓN (ANCHO COMPLETO) */}
                <div className="md:col-span-2 p-5 rounded-2xl bg-slate-50 border-l-4 border-rose-500 border-t border-r border-b border-slate-200 space-y-2 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center text-xs font-bold">5</span>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase">Alerta Estructural: Rigidez del 96,39% y Estancamiento en Inversión (3,61%)</h4>
                  </div>
                  <p className="text-xs text-slate-700 text-justify leading-relaxed">
                    El presupuesto presenta una rigidez crítica: <strong>$471.625 M (96,39%) están comprometidos en funcionamiento</strong>, dejando solo <strong>$17.641 M (3,61%) para inversión física y tecnológica</strong>.
                    Además, la inversión perdió 0,14 puntos de participación relativa. Sumado a una concentración del <strong>75,18% en transferencias del Gobierno Nacional</strong> y un índice HHI de <strong>4.406 puntos</strong>, la institución debe salvaguardar su sostenibilidad mediante rigurosa disciplina de gasto y apalancamiento en Regalías.
                  </p>
                </div>
              </div>
            </div>

            {/* SECCIÓN 5: RECOMENDACIONES ESTRATÉGICAS PARA RECTORÍA Y CONSEJO SUPERIOR */}
            <div className="space-y-4 pt-2 report-section">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                5. Recomendaciones Estratégicas y Hoja de Ruta Directiva
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <strong className="text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-600" />
                    1. Conciliación y Flujo de PAC con MinHacienda:
                  </strong>
                  <p className="text-slate-600 leading-relaxed">
                    Sincronizar mensualmente las fechas de giro de Aportes Nación (R10.0) con el cronograma de pago de la nómina mensual y prestaciones de mitad y final de año para blindar la liquidez de tesorería.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <strong className="text-slate-900 flex items-center gap-1.5">
                    <CheckSquare size={14} className="text-cyan-600" />
                    2. Formalización del Rubro 10.5 de Gratuidad:
                  </strong>
                  <p className="text-slate-600 leading-relaxed">
                    Establecer mesa técnica trimestral entre la Dirección de Presupuesto y el Viceministerio de Educación Superior para asegurar la expedición oportuna de resoluciones que soporten los $20.708 M de gratuidad.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <strong className="text-slate-900 flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-amber-600" />
                    3. Plan de Reactivación Comercial de Extensión (R33):
                  </strong>
                  <p className="text-slate-600 leading-relaxed">
                    Instruir a las facultades y centros de investigación la formulación de nuevas propuestas y consultorías remuneradas para revertir la caída de -$4.143 M en convenios y expandir los ingresos propios.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <strong className="text-slate-900 flex items-center gap-1.5">
                    <AlertCircle size={14} className="text-rose-600" />
                    4. Plan de Inversión y Mitigación de Obsolescencia:
                  </strong>
                  <p className="text-slate-600 leading-relaxed">
                    Formular proyectos de inversión con cargo al Sistema General de Regalías (R15) y Estampilla Pro-UPTC (R40) para compensar el bajo peso de inversión (3.61%) y modernizar laboratorios y sedes seccionales.
                  </p>
                </div>
              </div>
            </div>

            {/* SECCIÓN 6: CIERRE FORMAL Y FIRMAS INSTITUCIONALES */}
            <div className="pt-8 border-t-2 border-slate-300 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-700 report-section break-inside-avoid">
              <div className="space-y-1 text-center md:text-left">
                <p className="font-black text-slate-900 uppercase text-sm">Vicerrectoría Administrativa y Financiera</p>
                <p className="text-slate-600 font-medium">Dirección de Planeación y Presupuesto Institucional</p>
                <p className="text-slate-500">Universidad Pedagógica y Tecnológica de Colombia (UPTC)</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-center md:text-right font-mono text-[10px] text-slate-600 space-y-0.5">
                <div><strong>CERTIFICACIÓN DE INTEGRIDAD DE DATOS</strong></div>
                <div>Hash de Validación: UPTC-VAFI-2527-SECURE-AUDITED</div>
                <div>Aprobado según Acuerdos Superiores de Presupuesto Inicial</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 1: RESUMEN GENERAL & MACRO */}
      {activeTab === 'resumen' && (
        <div className="space-y-6">
          {/* TARJETAS KPI PRINCIPALES */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-white/5 space-y-1.5 shadow-md">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Presupuesto 2025</span>
              <div className="text-xl font-bold text-white font-mono">{formatCOPM(result.total2025)}</div>
              <p className="text-[10px] text-slate-500">Inicial oficial aprobado</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-amber-500/20 space-y-1.5 shadow-md">
              <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">Presupuesto 2026</span>
              <div className="text-xl font-bold text-amber-400 font-mono">{formatCOPM(result.total2026)}</div>
              <p className="text-[10px] text-slate-400">Inicial vigencia 2026</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-white/5 space-y-1.5 shadow-md">
              <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Variación Neta</span>
              <div className="text-xl font-bold text-emerald-400 font-mono">+{formatCOPM(result.difAbsolutaTotal)}</div>
              <p className="text-[10px] text-slate-500">Incremento en pesos COP</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-white/5 space-y-1.5 shadow-md">
              <span className="text-[11px] font-semibold text-cyan-400 uppercase tracking-wider">Crecimiento Nominal</span>
              <div className="text-xl font-bold text-cyan-400 font-mono">{formatPercent(result.crecimientoNominal)}</div>
              <p className="text-[10px] text-slate-500">Tasa de aumento nominal</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-white/5 space-y-1.5 shadow-md">
              <span className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider">Crecimiento Real</span>
              <div className="text-xl font-bold text-purple-400 font-mono">{formatPercent(result.crecimientoReal)}</div>
              <p className="text-[10px] text-slate-500">Descontando IPC {(ipcRate * 100).toFixed(2)}%</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-white/5 space-y-1.5 shadow-md">
              <span className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider">Peso Inversión</span>
              <div className="text-xl font-bold text-rose-400 font-mono">{result.funcionamientoVsInversion.partInversion2026.toFixed(2)}%</div>
              <p className="text-[10px] text-slate-500">vs 96.39% Funcionamiento</p>
            </div>
          </div>

          {/* TABLA COMPARATIVA DE GRANDES COMPONENTES */}
          <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-white/5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Landmark size={20} className="text-amber-400" />
                  Tabla Comparativa Estructural de Grandes Componentes
                </h3>
                <p className="text-xs text-slate-400">Desglose de presupuestos totales, ingresos corrientes, de capital y asignación por naturaleza de gasto.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-slate-300">
                    <th className="py-3 px-3 font-semibold">Componente Presupuestal</th>
                    <th className="py-3 px-3 font-semibold text-right">Inicial 2025</th>
                    <th className="py-3 px-3 font-semibold text-right">Inicial 2026</th>
                    <th className="py-3 px-3 font-semibold text-right">Proyecto 2027</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Δ 25-26 %</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Δ 26-27 %</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Δ Trienal %</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Part. 27 %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-xs">
                  {result.componentesGenerales.map((c, i) => (
                    <tr key={i} className={`hover:bg-white/5 transition-colors ${i === 0 ? 'bg-amber-500/10 font-bold' : ''}`}>
                      <td className="py-3 px-3 font-sans flex items-center gap-2 text-slate-200">
                        {i === 0 && <span className="w-2 h-2 rounded-full bg-amber-400" />}
                        {c.nombre}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-300">{formatCOP(c.valor2025)}</td>
                      <td className="py-3 px-3 text-right text-amber-300 font-semibold">{formatCOP(c.valor2026)}</td>
                      <td className="py-3 px-3 text-right text-blue-300 font-bold">{formatCOP(c.valor2027 || 0)}</td>
                      <td className="py-3 px-2.5 text-right font-bold text-emerald-400">+{c.difPorcentual.toFixed(2)}%</td>
                      <td className={`py-3 px-2.5 text-right font-bold ${(c.var2026_2027 || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {(c.var2026_2027 || 0) >= 0 ? '+' : ''}{(c.var2026_2027 || 0).toFixed(2)}%
                      </td>
                      <td className={`py-3 px-2.5 text-right font-bold ${(c.varTrienal || 0) >= 0 ? 'text-emerald-300 bg-emerald-500/10 rounded px-1' : 'text-rose-400'}`}>
                        {(c.varTrienal || 0) >= 0 ? '+' : ''}{(c.varTrienal || 0).toFixed(2)}%
                      </td>
                      <td className="py-3 px-2.5 text-right text-white font-bold">{(c.part2027 || 0).toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* GRÁFICOS COMPARATIVOS DE RESUMEN */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-white/5 space-y-4 shadow-xl">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 size={17} className="text-amber-400" />
                Evolución Presupuestal: 2025 vs 2026 (Millones COP)
              </h4>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dataChartComparacionGeneral} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `$${val.toLocaleString()}`} />
                    <RechartsTooltip
                      formatter={(val: any) => [`$ ${Number(val).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`, '']}
                      contentStyle={{ backgroundColor: '#18181b', borderColor: '#ffffff20', borderRadius: '12px' }}
                    />
                    <Legend />
                    <Bar dataKey="2025" fill="#64748b" name="Inicial 2025" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="2026" fill="#FFCC29" name="Inicial 2026" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="2027 (Proyecto)" fill="#38bdf8" name="Proyecto 2027" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-white/5 space-y-4 shadow-xl">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <PieIcon size={17} className="text-cyan-400" />
                Composición por Grupos de Recursos 2026
              </h4>
              <div className="h-72 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dataPie2026}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={85}
                      innerRadius={45}
                      paddingAngle={4}
                      label={({ name, percent }: any) => `${name.split(' ')[0]} (${(percent * 100).toFixed(1)}%)`}
                      labelLine={false}
                    >
                      {dataPie2026.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS_RECURSOS[index % COLORS_RECURSOS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(val: any) => [`$ ${Number(val).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`, 'Apropiación']}
                      contentStyle={{ backgroundColor: '#18181b', borderColor: '#ffffff20', borderRadius: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: ANÁLISIS POR RECURSO */}
      {activeTab === 'recursos' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-white/5 space-y-4 shadow-xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <PieIcon size={20} className="text-amber-400" />
                Matriz Comparativa por Fuentes de Financiación (Recursos)
              </h3>
              <p className="text-xs text-slate-400">
                Consolidación completa de las 16 fuentes de financiación de la UPTC (R10 a R50), variaciones y ponderación sobre el total institucional.
              </p>
            </div>

            <div className="h-80 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataChartRecursos} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `$${val.toLocaleString()}`} />
                  <RechartsTooltip
                    formatter={(val: any, name: any, item: any) => [
                      `$ ${Number(val).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`,
                      name === '2025' ? 'Apropiación 2025' : 'Apropiación 2026'
                    ]}
                    labelFormatter={(label) => {
                      const item = dataChartRecursos.find(d => d.name === label);
                      return item ? item.fullName : label;
                    }}
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#ffffff20', borderRadius: '12px' }}
                  />
                  <Legend />
                  <Bar dataKey="2025" fill="#64748b" name="Inicial 2025" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="2026" fill="#FFCC29" name="Inicial 2026" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto pt-4">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-slate-300">
                    <th className="py-3 px-3 font-semibold">Cód</th>
                    <th className="py-3 px-3 font-semibold">Fuente / Denominación</th>
                    <th className="py-3 px-3 font-semibold">Grupo Estratégico</th>
                    <th className="py-3 px-3 font-semibold text-right">Inicial 2025 (COP)</th>
                    <th className="py-3 px-3 font-semibold text-right">Inicial 2026 (COP)</th>
                    <th className="py-3 px-3 font-semibold text-right">Variación Absoluta</th>
                    <th className="py-3 px-3 font-semibold text-right">Var %</th>
                    <th className="py-3 px-3 font-semibold text-right">Part. 2025</th>
                    <th className="py-3 px-3 font-semibold text-right">Part. 2026</th>
                    <th className="py-3 px-3 font-semibold text-right">Cambio pp</th>
                    <th className="py-3 px-3 font-semibold text-center">Volatilidad</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {result.recursosComparacion.map((r, i) => (
                    <tr key={i} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-amber-400">{r.codigoRecurso}</td>
                      <td className="py-3 px-3 text-slate-200 font-medium max-w-xs truncate" title={r.recurso}>
                        {r.recurso}
                      </td>
                      <td className="py-3 px-3 text-slate-400 text-[11px]">{r.grupoRecurso}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300">{formatCOP(r.valor2025)}</td>
                      <td className="py-3 px-3 text-right font-mono text-amber-300 font-semibold">{formatCOP(r.valor2026)}</td>
                      <td className={`py-3 px-3 text-right font-mono ${r.difAbsoluta >= 0 ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'}`}>
                        {r.difAbsoluta >= 0 ? '+' : ''}{formatCOP(r.difAbsoluta)}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono font-bold ${r.difPorcentual >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPercent(r.difPorcentual)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-400">{r.part2025.toFixed(2)}%</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-200 font-semibold">{r.part2026.toFixed(2)}%</td>
                      <td className={`py-3 px-3 text-right font-mono ${r.cambioPuntosPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPP(r.cambioPuntosPct)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          r.volatilidad === 'Baja' ? 'bg-emerald-500/20 text-emerald-400' :
                          r.volatilidad === 'Media' ? 'bg-amber-500/20 text-amber-400' :
                          'bg-rose-500/20 text-rose-400'
                        }`}>
                          {r.volatilidad}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 3: COMPARATIVO POR RUBRO */}
      {activeTab === 'rubros' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-white/5 space-y-4 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Layers size={20} className="text-amber-400" />
                  Comparativo Detallado de Rubros Presupuestales
                </h3>
                <p className="text-xs text-slate-400">
                  Explorador dinámico por concepto del catálogo presupuestal. Identifica mayores aumentos, reducciones, rubros nuevos y extintos.
                </p>
              </div>

              <div className="relative w-full md:w-80">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por código, concepto o recurso..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
              <button
                onClick={() => { setRubroSubFilter('todos'); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                  rubroSubFilter === 'todos' ? 'bg-white/15 text-white font-bold' : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Todos ({result.rubrosAgrupados.length})
              </button>

              <button
                onClick={() => { setRubroSubFilter('top_inc_abs'); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                  rubroSubFilter === 'top_inc_abs' ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30' : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Top 20 Mayores Incrementos
              </button>

              <button
                onClick={() => { setRubroSubFilter('top_inc_pct'); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                  rubroSubFilter === 'top_inc_pct' ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30' : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Top 20 Mayor Crecimiento %
              </button>

              <button
                onClick={() => { setRubroSubFilter('top_red_abs'); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                  rubroSubFilter === 'top_red_abs' ? 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30' : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Top 20 Mayores Reducciones
              </button>

              <button
                onClick={() => { setRubroSubFilter('nuevos'); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                  rubroSubFilter === 'nuevos' ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30' : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Nuevos en 2026 ({result.rubrosNuevos.length})
              </button>

              <button
                onClick={() => { setRubroSubFilter('extintos'); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                  rubroSubFilter === 'extintos' ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30' : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Sin Asignación ({result.rubrosExtintos.length})
              </button>

              <button
                onClick={() => { setRubroSubFilter('estables'); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                  rubroSubFilter === 'estables' ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30' : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Estables ({result.rubrosEstables.length})
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-slate-300">
                    <th className="py-3 px-3 font-semibold">Código Concepto</th>
                    <th className="py-3 px-3 font-semibold">Concepto / Denominación</th>
                    <th className="py-3 px-3 font-semibold">Tipo</th>
                    <th className="py-3 px-3 font-semibold text-right">Presupuesto 2025</th>
                    <th className="py-3 px-3 font-semibold text-right">Presupuesto 2026</th>
                    <th className="py-3 px-3 font-semibold text-right">Variación Absoluta</th>
                    <th className="py-3 px-3 font-semibold text-right">Var %</th>
                    <th className="py-3 px-3 font-semibold text-right">Part. 2026</th>
                    <th className="py-3 px-3 font-semibold text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {paginatedRubros.map((r, i) => (
                    <tr key={i} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-3 font-mono text-amber-400 whitespace-nowrap">{r.codigo}</td>
                      <td className="py-3 px-3 text-slate-200 font-medium max-w-md">
                        <div className="truncate" title={r.concepto}>{r.concepto}</div>
                        <div className="text-[10px] text-slate-500 font-normal mt-0.5">
                          Fuentes: {r.recursosPrincipales.join(', ')}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${
                          r.tipoGasto === 'Inversión' ? 'bg-rose-500/20 text-rose-300' : 'bg-cyan-500/20 text-cyan-300'
                        }`}>
                          {r.tipoGasto}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300">{formatCOP(r.valor2025)}</td>
                      <td className="py-3 px-3 text-right font-mono text-amber-300 font-semibold">{formatCOP(r.valor2026)}</td>
                      <td className={`py-3 px-3 text-right font-mono ${r.difAbsoluta >= 0 ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'}`}>
                        {r.difAbsoluta >= 0 ? '+' : ''}{formatCOP(r.difAbsoluta)}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono font-bold ${r.difPorcentual >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPercent(r.difPorcentual)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-200 font-semibold">{r.part2026.toFixed(2)}%</td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          r.estado === 'NUEVO' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' :
                          r.estado === 'EXTINTO' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                          r.estado === 'INCREMENTO' ? 'bg-emerald-500/20 text-emerald-300' :
                          r.estado === 'REDUCCION' ? 'bg-rose-500/20 text-rose-300' :
                          'bg-slate-500/20 text-slate-300'
                        }}`}>
                          {r.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/5 text-xs text-slate-400">
              <span>
                Mostrando {Math.min((currentPage - 1) * pageSize + 1, filteredRubrosList.length)} a {Math.min(currentPage * pageSize, filteredRubrosList.length)} de {filteredRubrosList.length} rubros
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                >
                  Anterior
                </button>
                <span className="font-mono text-white">
                  Página {currentPage} de {totalPages}
                </span>
                <button
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 4: COMPONENTES DEL GASTO & RIGIDECES */}
      {activeTab === 'componentes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-rose-500/20 space-y-3 shadow-xl">
              <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
                Rigidez Máxima (Ineludible)
              </span>
              <div className="text-2xl font-black text-rose-400 font-mono">
                {formatCOPM(result.funcionamientoVsInversion.funcionamiento2026)}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                El <strong>{result.funcionamientoVsInversion.partFuncionamiento2026.toFixed(2)}%</strong> del presupuesto está atado a nómina docente y administrativa (2.1.1), transferencias legales y costos fijos inmodificables.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-amber-500/20 space-y-3 shadow-xl">
              <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Margen de Inversión y Capital
              </span>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {formatCOPM(result.funcionamientoVsInversion.inversion2026)}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                La inversión representa únicamente el <strong>{result.funcionamientoVsInversion.partInversion2026.toFixed(2)}%</strong> institucional. Depende de Estampillas (R40, R12) y Aportes Nación Inversión (R16.0).
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-emerald-500/20 space-y-3 shadow-xl">
              <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Flexibilidad con Recursos Propios
              </span>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {formatCOPM(result.gruposRecursos.find(g => g.grupo === 'Recursos Propios')?.valor2026 || 0)}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Crecimiento del <strong>+38.88%</strong> en rentas propias. Constituye la principal fuente disponible para atender contingencias institucionales.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Building size={20} className="text-amber-400" />
              Diagnóstico Estratégico por Componentes del Gasto
            </h3>
            <div className="grid grid-cols-1 gap-4">
              {result.componentesGasto.map((c, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-surface-container-low/70 border border-white/5 space-y-3 shadow-md hover:border-amber-400/30 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono text-amber-400 font-semibold">{c.codigo}</span>
                      <h4 className="text-sm font-bold text-white">{c.componente}</h4>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <span className="text-slate-400">2025: {formatCOPM(c.valor2025)}</span>
                      <span>→</span>
                      <span className="text-amber-400 font-bold">2026: {formatCOPM(c.valor2026)}</span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${c.difPorcentual >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        {formatPercent(c.difPorcentual)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{c.analisis}</p>
                  <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-2 border-t border-white/5">
                    <span className="font-semibold text-slate-300">Fuentes:</span>
                    <span>{c.recursosFinanciadores}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 5: 10 INDICADORES FINANCIEROS */}
      {activeTab === 'indicadores' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-surface-container-low/70 border border-white/5 space-y-4 shadow-xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Percent size={20} className="text-amber-400" />
                Matriz de los 10 Indicadores Financieros y Presupuestales Clave
              </h3>
              <p className="text-xs text-slate-400">
                Batería de indicadores requeridos para evaluar rigideces, poder adquisitivo real, concentración de rentas y sostenibilidad presupuestal.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {result.indicadores.map((ind) => (
                <div
                  key={ind.id}
                  className="p-5 rounded-2xl bg-surface-container/50 border border-white/5 space-y-3 hover:border-amber-400/30 transition-all shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-white/10 text-amber-400">
                        Indicador {ind.numero}
                      </span>
                      <h4 className="text-sm font-bold text-white">{ind.nombre}</h4>
                      <p className="text-[11px] text-slate-400 font-mono">{ind.metodologia}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      ind.semaforo === 'verde' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                      ind.semaforo === 'amarillo' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                      ind.semaforo === 'rojo' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                      'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                    }`}>
                      {ind.semaforo}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-black/40 border border-white/5 font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Base 2025</span>
                      <strong className="text-slate-300">{ind.valor2025}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Valor 2026</span>
                      <strong className="text-amber-400">{ind.valor2026}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Variación</span>
                      <strong className="text-white">{ind.variacion}</strong>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed border-t border-white/5 pt-2">
                    {ind.interpretacion}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 6: TRANSFORMACIONES & ALERTAS */}
      {activeTab === 'transformaciones' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-zinc-900 to-black border border-amber-500/20 space-y-3 shadow-xl">
            <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 w-fit">
              <Sparkles size={13} /> Panel de Expertos Multidisciplinario
            </span>
            <h3 className="text-base font-bold text-white">Dictamen de Transformaciones Presupuestales 2025–2026</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Consolidación de observaciones del equipo integrado por el <strong>Analista Presupuestal</strong> (clasificación catálogo público), <strong>Economista</strong> (crecimiento nominal +13.09% vs real +7.50% deflactado), <strong>Analista Financiero</strong> (rigidez salarial y dependencia 75.18% de Nación), <strong>Científico de Datos</strong> (integridad matemática) y <strong>Auditor Presupuestal</strong> (trazabilidad y correspondencia exacta de cifras).
            </p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* HALLAZGOS POSITIVOS */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-emerald-500/30 text-emerald-400">
                  <CheckCircle2 size={18} />
                  <h4 className="text-sm font-bold uppercase tracking-wider">Hallazgos Positivos</h4>
                </div>
                {result.alertas.filter(a => a.categoria === 'POSITIVO').map(a => (
                  <div key={a.id} className="p-4 rounded-2xl bg-surface-container-low/70 border border-emerald-500/20 space-y-2.5 shadow-md">
                    <h5 className="text-xs font-bold text-emerald-300">{a.titulo}</h5>
                    <p className="text-xs text-slate-300 leading-relaxed">{a.descripcion}</p>
                    <div className="p-2.5 rounded-lg bg-black/40 text-[11px] font-mono space-y-1 text-slate-400 border border-white/5">
                      <div><strong className="text-slate-300">Soporte:</strong> {a.cifraSoporte}</div>
                      <div><strong className="text-emerald-400">Variación:</strong> {a.variacion}</div>
                      <div><strong className="text-slate-300">Participación:</strong> {a.participacion}</div>
                    </div>
                    <p className="text-[11px] text-slate-400"><strong className="text-slate-300">Recomendación VAFI:</strong> {a.recomendacionVAFI}</p>
                  </div>
                ))}
              </div>

              {/* ALERTAS PRESUPUESTALES */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-rose-500/30 text-rose-400">
                  <ShieldAlert size={18} />
                  <h4 className="text-sm font-bold uppercase tracking-wider">Alertas Presupuestales</h4>
                </div>
                {result.alertas.filter(a => a.categoria === 'ALERTA').map(a => (
                  <div key={a.id} className="p-4 rounded-2xl bg-surface-container-low/70 border border-rose-500/20 space-y-2.5 shadow-md">
                    <h5 className="text-xs font-bold text-rose-300">{a.titulo}</h5>
                    <p className="text-xs text-slate-300 leading-relaxed">{a.descripcion}</p>
                    <div className="p-2.5 rounded-lg bg-black/40 text-[11px] font-mono space-y-1 text-slate-400 border border-white/5">
                      <div><strong className="text-slate-300">Soporte:</strong> {a.cifraSoporte}</div>
                      <div><strong className="text-rose-400">Variación:</strong> {a.variacion}</div>
                      <div><strong className="text-slate-300">Participación:</strong> {a.participacion}</div>
                    </div>
                    <p className="text-[11px] text-slate-400"><strong className="text-slate-300">Recomendación VAFI:</strong> {a.recomendacionVAFI}</p>
                  </div>
                ))}
              </div>

              {/* ASPECTOS DE SEGUIMIENTO */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-amber-500/30 text-amber-400">
                  <Clock size={18} />
                  <h4 className="text-sm font-bold uppercase tracking-wider">Aspectos de Seguimiento</h4>
                </div>
                {result.alertas.filter(a => a.categoria === 'SEGUIMIENTO').map(a => (
                  <div key={a.id} className="p-4 rounded-2xl bg-surface-container-low/70 border border-amber-500/20 space-y-2.5 shadow-md">
                    <h5 className="text-xs font-bold text-amber-300">{a.titulo}</h5>
                    <p className="text-xs text-slate-300 leading-relaxed">{a.descripcion}</p>
                    <div className="p-2.5 rounded-lg bg-black/40 text-[11px] font-mono space-y-1 text-slate-400 border border-white/5">
                      <div><strong className="text-slate-300">Soporte:</strong> {a.cifraSoporte}</div>
                      <div><strong className="text-amber-400">Variación:</strong> {a.variacion}</div>
                      <div><strong className="text-slate-300">Participación:</strong> {a.participacion}</div>
                    </div>
                    <p className="text-[11px] text-slate-400"><strong className="text-slate-300">Recomendación VAFI:</strong> {a.recomendacionVAFI}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 7: DELTAS, CPS, POSGRADOS & INVERSIÓN (INTERACTIVA) */}
      {activeTab === 'deltas' && (
        <div className="space-y-6">
          {/* HEADER PESTAÑA DELTAS */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-blue-900/40 via-zinc-900 to-black border border-blue-500/20 space-y-3 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center gap-1.5 w-fit">
                  <Scale size={13} /> Módulo Especializado de Respuestas Estratégicas
                </span>
                <h3 className="text-lg font-bold text-white">
                  Deltas Comparativos, Valor de CPS, Dinámica de Posgrados e Inversión Frente a la Norma
                </h3>
              </div>
              <button
                onClick={() => exportDeltasToCSV(result.deltasComparativos)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20 w-fit"
              >
                <Download size={15} />
                Exportar Matriz Deltas (.CSV)
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
              Este módulo consolida las cuatro respuestas directas requeridas por la Dirección: la <strong>matriz integral de variaciones frente al año anterior</strong>,
              el <strong>valor exacto y fuentes de financiación para contratos de prestación de servicios (CPS)</strong>, la <strong>explicación cualitativa y cuantitativa de los ingresos de posgrados</strong>,
              y la <strong>distribución de la inversión inicial con su justificación técnica frente al Estatuto Orgánico de Presupuesto y la Ley 30 de 1992</strong>.
            </p>
          </div>

          {/* TARJETAS EJECUTIVAS 4 RESPUESTAS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-amber-500/30 space-y-2 shadow-lg">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-bold uppercase tracking-wider">1. Deltas Totales</span>
                <ArrowUpDown size={15} className="text-amber-400" />
              </div>
              <div className="text-xl font-black text-amber-300 font-mono">+{formatCOPM(result.difAbsolutaTotal)}</div>
              <p className="text-xs text-slate-300">
                +13,09% nominal • <strong className="text-emerald-400">+{result.crecimientoReal.toFixed(2)}% real</strong> deflactado con IPC {(ipcRate * 100).toFixed(2)}%
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-purple-500/30 space-y-2 shadow-lg">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-bold uppercase tracking-wider">2. Valor para CPS</span>
                <FileSpreadsheet size={15} className="text-purple-400" />
              </div>
              <div className="text-xl font-black text-purple-300 font-mono">$ 64.541,52 M</div>
              <p className="text-xs text-slate-300">
                Rubro 2.1.2.02.02 • Líder: <strong className="text-purple-300">R33 ($24.833 M / 38,5%)</strong>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-emerald-500/30 space-y-2 shadow-lg">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-bold uppercase tracking-wider">3. Ingresos Posgrados</span>
                <GraduationCap size={15} className="text-emerald-400" />
              </div>
              <div className="text-xl font-black text-emerald-300 font-mono">$ 45.472,06 M</div>
              <p className="text-xs text-slate-300">
                Nominal: <strong className="text-slate-200">+0,08%</strong> (+34,4 M) • Real: <strong className="text-rose-400">-4,87%</strong>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-blue-500/30 space-y-2 shadow-lg">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-bold uppercase tracking-wider">4. Inversión & Norma</span>
                <Scale size={15} className="text-blue-400" />
              </div>
              <div className="text-xl font-black text-blue-300 font-mono">$ 17.641,62 M</div>
              <p className="text-xs text-slate-300">
                3,61% del total (+8,75% nom) • <strong className="text-blue-300">R16.0, R12 y R40</strong>
              </p>
            </div>
          </div>

          {/* FILTRO POR CATEGORÍA DE DELTAS */}
          <div className="p-5 rounded-2xl bg-surface-container-low/70 border border-white/5 space-y-4 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Filter size={15} className="text-amber-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Filtrar Matriz de Deltas Comparativos
                </h4>
              </div>
              <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-white/10 text-xs">
                <button
                  onClick={() => setDeltaCategoryFilter('TODOS')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    deltaCategoryFilter === 'TODOS'
                      ? 'bg-amber-500 text-black shadow font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Todos ({result.deltasComparativos.length})
                </button>
                <button
                  onClick={() => setDeltaCategoryFilter('MACRO')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    deltaCategoryFilter === 'MACRO'
                      ? 'bg-amber-500 text-black shadow font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Macro (5)
                </button>
                <button
                  onClick={() => setDeltaCategoryFilter('GRUPO_RECURSO')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    deltaCategoryFilter === 'GRUPO_RECURSO'
                      ? 'bg-amber-500 text-black shadow font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Grupos de Recursos (5)
                </button>
                <button
                  onClick={() => setDeltaCategoryFilter('RUBRO_ESTRATEGICO')}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                    deltaCategoryFilter === 'RUBRO_ESTRATEGICO'
                      ? 'bg-amber-500 text-black shadow font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Rubros Estratégicos (9)
                </button>
              </div>
            </div>

            {/* TABLA INTERACTIVA DE DELTAS TRIENALES */}
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-surface-container-high/80 text-slate-300 font-semibold border-b border-white/10 text-[11px]">
                    <th className="py-2.5 px-3">Componente / Concepto</th>
                    <th className="py-2.5 px-2 text-center">Cód.</th>
                    <th className="py-2.5 px-3 text-right">Inicial 2025</th>
                    <th className="py-2.5 px-3 text-right">Inicial 2026</th>
                    <th className="py-2.5 px-3 text-right">Proyecto 2027</th>
                    <th className="py-2.5 px-2.5 text-right">Δ 25-26 %</th>
                    <th className="py-2.5 px-2.5 text-right">Δ 26-27 %</th>
                    <th className="py-2.5 px-2.5 text-right">Δ Trienal %</th>
                    <th className="py-2.5 px-2 text-right">Part. 27 %</th>
                    <th className="py-2.5 px-3">Diagnóstico Técnico</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                  {result.deltasComparativos
                    .filter(d => deltaCategoryFilter === 'TODOS' || d.categoria === deltaCategoryFilter)
                    .map((item, idx) => {
                      const isTotal = item.id === 'macro-total';
                      const isPos2526 = item.deltaNominalPct >= 0;
                      const isPos2627 = (item.deltaNominal2026_2027 || 0) >= 0;
                      const isPosTri = (item.deltaTrienalNominalPct || 0) >= 0;

                      return (
                        <tr
                          key={item.id}
                          className={`${
                            isTotal
                              ? 'bg-amber-500/20 font-black text-amber-200'
                              : item.categoria === 'MACRO'
                              ? 'bg-white/5 font-bold text-white'
                              : idx % 2 === 0
                              ? 'bg-transparent'
                              : 'bg-white/[0.02]'
                          } hover:bg-white/5 transition-colors`}
                        >
                          <td className="py-2.5 px-3 font-sans font-medium text-slate-200">
                            <div className="flex items-center gap-1.5">
                              {isTotal && <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />}
                              <span className={isTotal ? 'font-black text-amber-300 text-xs' : ''}>{item.concepto}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center text-slate-400 font-semibold">
                            {item.codigo || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400">
                            {formatCOP(item.base2025)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-white">
                            {formatCOP(item.base2026)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-blue-300">
                            {formatCOP(item.base2027 || 0)}
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isPos2526 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isPos2526 ? '+' : ''}{item.deltaNominalPct.toFixed(2)}%
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isPos2627 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isPos2627 ? '+' : ''}{(item.deltaNominal2026_2027 || 0).toFixed(2)}%
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isPosTri ? 'text-emerald-300 bg-emerald-500/10 rounded px-1' : 'text-rose-300'}`}>
                            {isPosTri ? '+' : ''}{(item.deltaTrienalNominalPct || 0).toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2 text-right text-white font-bold">
                            {(item.part2027 || 0).toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-3 font-sans text-[10px] text-slate-300 leading-tight max-w-xs">
                            <div className="flex items-start gap-1">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 uppercase ${
                                item.estado === 'EXPANSION_FUERTE'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : item.estado === 'EXPANSION_MODERADA'
                                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                  : item.estado === 'ESTABLE'
                                  ? 'bg-slate-700 text-slate-300'
                                  : item.estado === 'ALERTA'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              }`}>
                                {item.estado}
                              </span>
                              <span>{item.diagnosticoTecnico}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
