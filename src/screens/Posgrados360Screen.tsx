import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  Calculator,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Layers,
  Mic,
  Percent,
  RotateCcw,
  Save,
  Scale,
  Send,
  Shield,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AcademicLevel,
  AcademicModality,
  buildNpvStressComparison,
  calculateCreditBreakEven,
  calculateIAEP,
  calculateVBCI,
  calculateVCAP,
  DOCUMENTARY_VAN_BENCHMARKS,
  evaluateR31Sustainability,
  IAEP_REFERENCE_SCENARIOS,
  LEVEL_LABELS,
  MODALITY_LABELS,
  POSGRADOS_MODEL_VERSION,
  projectVbciByIaep,
} from '../lib/posgrados360/financialEngine';
import {
  analyzeObservationalCredits,
  DEFAULT_MONTE_CARLO_CONFIG,
  DOCUMENTARY_HISTORICAL_SERIES,
  DOCUMENTARY_OBSERVED_CREDITS_DIST,
  DOCUMENTARY_SMLMV_VS_CREDITS_107,
  estimateDemand,
  generateElasticityCurves,
  ObservedCreditRecord,
  PosgradosMonteCarloConfig,
  PosgradosMonteCarloResult,
  PRESET_SCENARIOS_12,
  projectMultiYearPosgrados,
  runCounterfactualCollection,
  runPosgradosMonteCarlo,
  runTornadoSensitivity,
} from '../lib/posgrados360/analyticsEngine';
import {
  appendAuditRun,
  AuditRunRecord,
  DataImportDomain,
  DataQualityReport,
  deleteSavedScenario,
  downloadImportTemplateCSV,
  importExternalPosgradosFile,
  InstitutionalProgramSummary,
  loadAuditRunLog,
  loadInstitutionalPosgradosSources,
  loadSavedScenarios,
  PosgradosUserRole,
  ROLE_PERMISSIONS,
  saveCustomScenario,
  SavedCustomScenario,
} from '../lib/posgrados360/dataPipeline';
import {
  exportPosgradosReportCSV,
  exportPosgradosReportExcel,
  exportPosgradosReportJSON,
  exportPosgradosReportPrintablePDF,
  REPORT_AUDIENCES,
  ReportAudience,
} from '../lib/posgrados360/reportExporter';
import { runCentavito2Query } from '../lib/centavito2CognitiveEngine';
import {
  loadVoiceSettings,
  speakCentavitoText,
  stopCentavitoSpeaking,
} from '../lib/centavitoVoiceService';
import { ChartContainer, KpiCard, StateView } from '../components/ui';
import { ValuationAndTuitionTab } from '../components/posgrados360/ValuationAndTuitionTab';
import { RiskAndOptimizationTab } from '../components/posgrados360/RiskAndOptimizationTab';

type TabKey =
  | 'resumen'
  | 'valoracion'
  | 'historico'
  | 'iaep_elasticidad'
  | 'montecarlo'
  | 'sostenibilidad'
  | 'datos_gov'
  | 'centavito_informes';

const fmtM = (v: number) => `$ ${(v / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;
const fmtCOP = (v: number) => `$ ${Math.round(v).toLocaleString('es-CO')}`;

const TABS: { key: TabKey; label: string; icon: any }[] = [
  { key: 'resumen', label: '1. Resumen & Escenarios', icon: Layers },
  { key: 'valoracion', label: '2. VBCI / VCAP & Matrícula', icon: Calculator },
  { key: 'historico', label: '3. Histórico & SMLMV vs Créd.', icon: Scale },
  { key: 'iaep_elasticidad', label: '4. IAEP & Elasticidad', icon: Percent },
  { key: 'montecarlo', label: '5. Monte Carlo & Pareto', icon: Activity },
  { key: 'sostenibilidad', label: '6. R31, Equilibrio, 2036 & VAN', icon: TrendingUp },
  { key: 'datos_gov', label: '7. Datos ETL & Gobernanza', icon: Database },
  { key: 'centavito_informes', label: '8. Centavito IA & Informes', icon: Bot },
];

const CENTAVITO_POSGRADOS_PROMPTS = [
  '¿Qué ocurriría si aumentamos el valor del crédito en un 5 %?',
  '¿Cuántos estudiantes perderíamos si el valor de la matrícula aumenta un 10 %?',
  '¿Cuál es el riesgo de no alcanzar la meta de $41.000 millones en Monte Carlo?',
  '¿Cuántos créditos necesita vender una maestría para alcanzar su punto de equilibrio?',
  '¿Cuál es el impacto de un incremento extraordinario del salario mínimo (+23 %)?',
  '¿Cuál es la diferencia acumulada entre SMLMV y créditos para 2036?',
  '¿Cómo cambia el VAN 2027–2030 ante una reducción del 15 % en los ingresos?',
];

export function Posgrados360Screen({ onNavigate }: { onNavigate?: (s: string) => void }) {
  const [activeTab, setActiveTab] = useState<TabKey>('resumen');
  const [userRole, setUserRole] = useState<PosgradosUserRole>('Administrador');
  const perms = ROLE_PERMISSIONS[userRole];

  // Carga institucional inicial
  const [loading, setLoading] = useState(true);
  const [programs, setPrograms] = useState<InstitutionalProgramSummary[]>([]);
  const [observedRecords, setObservedRecords] = useState<ObservedCreditRecord[]>([]);
  const [previousRecordsSnapshot, setPreviousRecordsSnapshot] = useState<ObservedCreditRecord[] | null>(null);
  const [qualityReport, setQualityReport] = useState<DataQualityReport | null>(null);
  const [isMicrodataImported, setIsMicrodataImported] = useState(false);

  // Parámetros maestros reactivos del laboratorio
  const [activeScenarioName, setActiveScenarioName] = useState('1. Escenario Base Institucional');
  const [nivel, setNivel] = useState<AcademicLevel>('maestria');
  const [modalidad, setModalidad] = useState<AcademicModality>('presencial');
  const [cp, setCp] = useState(1.0);
  const [c, setC] = useState(1.0);
  const [e, setE] = useState(1.0);
  const [p, setP] = useState(1.0);

  // Parámetros IAEP y Elasticidad
  const [ipcPct, setIpcPct] = useState(5.1);
  const [icesPct, setIcesPct] = useState(5.8);
  const [smlmvVarPct, setSmlmvVarPct] = useState(8.0);
  const [wIpc, setWIpc] = useState(0.7);
  const [wIces, setWIces] = useState(0.1);
  const [wSmlmv, setWSmlmv] = useState(0.2);
  const [elasticidad, setElasticidad] = useState(-1.19);
  const [crecimientoOrganicoPct, setCrecimientoOrganicoPct] = useState(0.5);
  const [priceTestDeltaPct, setPriceTestDeltaPct] = useState(5.0);

  // Parámetros Contrafactual / R31 / Multivigencia / VAN
  const [cfCapCredits, setCfCapCredits] = useState(15);
  const [cfTermCredits, setCfTermCredits] = useState(4);
  const [filterFacultad, setFilterFacultad] = useState('Todas');
  const [deduccionCentralPct, setDeduccionCentralPct] = useState(45.5);
  const [costosDirectosPct, setCostosDirectosPct] = useState(35.0);
  const [multiYearHorizon, setMultiYearHorizon] = useState(10);
  const [discountRatePct, setDiscountRatePct] = useState(8.0);

  // Monte Carlo (corrida inicial reproducible con 20.000 iteraciones)
  const [mcConfig, setMcConfig] = useState<PosgradosMonteCarloConfig>(DEFAULT_MONTE_CARLO_CONFIG);
  const [mcResult, setMcResult] = useState<PosgradosMonteCarloResult>(() =>
    runPosgradosMonteCarlo(DEFAULT_MONTE_CARLO_CONFIG)
  );

  // Escenarios guardados, comparador hasta 5, auditoría y Centavito embebido
  const [savedScenarios, setSavedScenarios] = useState<SavedCustomScenario[]>(() => loadSavedScenarios());
  const [comparedPresetIds, setComparedPresetIds] = useState<string[]>(['base', 'optimista', 'pesimista', 'smlmv_extraordinario']);
  const [customScenarioTitle, setCustomScenarioTitle] = useState('');
  const [auditLog, setAuditLog] = useState<AuditRunRecord[]>(() => loadAuditRunLog());
  const [toast, setToast] = useState<string | null>(null);

  // ETL import state
  const [importDomain, setImportDomain] = useState<DataImportDomain>('academico');
  const [importPreview, setImportPreview] = useState<Record<string, any>[]>([]);

  // Informes & Centavito local
  const [reportAudience, setReportAudience] = useState<ReportAudience>('Consejo Superior Universitario');
  const [aiQuery, setAiQuery] = useState('');
  const [aiHistory, setAiHistory] = useState<{ q: string; answer: string; tools: string[]; speech: string }[]>([]);
  const [isSpeakingAi, setIsSpeakingAi] = useState(false);

  useEffect(() => {
    let active = true;
    loadInstitutionalPosgradosSources()
      .then((res) => {
        if (!active) return;
        setPrograms(res.programs);
        setObservedRecords(res.syntheticObservedRecords);
        setQualityReport(res.quality);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      stopCentavitoSpeaking();
    };
  }, []);

  const logRun = (moduleAction: string, parametersSummary: string, resultSummary: string, seed?: number) => {
    const rec = appendAuditRun({
      userRole,
      dataVersion: isMicrodataImported ? 'IMPORTADO_SIRA_LOCAL' : 'VAFI_POSGRADOS_2026',
      cutoffDate: qualityReport?.cutoffDate || '2026',
      moduleAction,
      seed,
      parametersSummary,
      resultSummary,
      warningsCount: qualityReport?.warnings.length || 0,
    });
    setAuditLog(loadAuditRunLog());
    setToast(`Corrida auditada registrada: ${rec.runId}`);
  };

  // Cálculos reactivos principales
  const vbciRes = useMemo(() => calculateVBCI({ nivel, modalidad }), [nivel, modalidad]);
  const vcapRes = useMemo(() => calculateVCAP({ vbci: vbciRes.vbciAplicable, cp, c, e, p }), [vbciRes.vbciAplicable, cp, c, e, p]);
  const iaepRes = useMemo(
    () => calculateIAEP({ ipcPct, icesPct, smlmvVarPct, wIpc, wIces, wSmlmv }),
    [ipcPct, icesPct, smlmvVarPct, wIpc, wIces, wSmlmv]
  );

  const vbciProjection5y = useMemo(
    () => projectVbciByIaep(vbciRes.vbciAplicable, Array(5).fill(iaepRes.iaepAplicablePct), 2026),
    [vbciRes.vbciAplicable, iaepRes.iaepAplicablePct]
  );

  const r31BaseRes = useMemo(
    () =>
      evaluateR31Sustainability({
        ingresosMatriculas: 45_472_060_134,
        deduccionCentralPct,
        costosDirectosBasePct: costosDirectosPct,
      }),
    [deduccionCentralPct, costosDirectosPct]
  );

  const breakEvenQuick = useMemo(
    () =>
      calculateCreditBreakEven({
        vcap: vcapRes.vcapRounded,
        factorEfectivoPago: 0.85,
        deduccionCentralPct,
        costoVariableUnitarioPorCredito: 145_000,
        costosFijosPeriodo: 42_000_000,
        creditosProyectadosPeriodo: 260,
        creditosPromedioPorEstudiante: 12,
      }),
    [vcapRes.vcapRounded, deduccionCentralPct]
  );

  const multiYearRes = useMemo(
    () =>
      projectMultiYearPosgrados({
        startYear: 2027,
        horizonYears: multiYearHorizon,
        baseYear: 2026,
        baseStudents: 6_897,
        baseRevenue2026: 45_472_060_134,
        avgCreditsPerStudentYear: 23,
        ipcPct,
        icesPct,
        smlmvVarPct,
        wIpc,
        wIces,
        wSmlmv,
        elasticidad,
        crecimientoOrganicoPct,
        deduccionCentralPct,
        costosDirectosPct,
        transitionRampPctPerYear: [40, 75, 100, 100, 100, 100, 100, 100, 100, 100],
        initialCreditDiscountVsSmlmvPct: -6.85,
      }),
    [multiYearHorizon, ipcPct, icesPct, smlmvVarPct, wIpc, wIces, wSmlmv, elasticidad, crecimientoOrganicoPct, deduccionCentralPct, costosDirectosPct]
  );

  const vanStressSummary = useMemo(
    () =>
      buildNpvStressComparison({
        baseFlows: DOCUMENTARY_VAN_BENCHMARKS.baseAnnualFlowsExact,
        tasaDescuentoPct: discountRatePct,
        inversionInicial: 0,
        mode: 'abc_dynamic',
        deduccionCentralPct,
        directCostsPct: costosDirectosPct,
      }),
    [discountRatePct, deduccionCentralPct, costosDirectosPct]
  );

  const tornadoData = useMemo(() => runTornadoSensitivity(45_472_060_134, elasticidad), [elasticidad]);

  // Datos observacionales y contrafactuales filtrados por facultad
  const facultadesList = useMemo(
    () => ['Todas', ...Array.from(new Set(programs.map((x) => x.facultad))).sort()],
    [programs]
  );

  const filteredObserved = useMemo(
    () => (filterFacultad === 'Todas' ? observedRecords : observedRecords.filter((r) => r.facultad === filterFacultad)),
    [observedRecords, filterFacultad]
  );

  const obsReport = useMemo(() => analyzeObservationalCredits(filteredObserved), [filteredObserved]);
  const cfReport = useMemo(
    () =>
      runCounterfactualCollection(filteredObserved, {
        creditosTerminacionAcademica: cfTermCredits,
        limiteMetodologicoCreditos: cfCapCredits,
      }),
    [filteredObserved, cfTermCredits, cfCapCredits]
  );

  // Elasticidad: punto actual + curvas
  const demandCheck = useMemo(
    () =>
      estimateDemand({
        demandaBase: 7_143,
        precioBase: vcapRes.vcapRounded,
        precioNuevo: vcapRes.vcapRounded * (1 + priceTestDeltaPct / 100),
        elasticidad,
        crecimientoOrganicoPct,
        creditosPromedio: 11.45,
        fhp: 0.85,
      }),
    [vcapRes.vcapRounded, priceTestDeltaPct, elasticidad, crecimientoOrganicoPct]
  );

  const elasticityCurves = useMemo(
    () =>
      generateElasticityCurves({
        demandaBase: 7_143,
        precioBase: vcapRes.vcapRounded,
        elasticidad,
        crecimientoOrganicoPct,
        creditosPromedio: 11.45,
        fhp: 0.85,
      }),
    [vcapRes.vcapRounded, elasticidad, crecimientoOrganicoPct]
  );

  // Comparador simultáneo de hasta 5 escenarios
  const comparedScenariosMetrics = useMemo(() => {
    return comparedPresetIds
      .slice(0, 5)
      .map((id) => PRESET_SCENARIOS_12.find((s) => s.id === id))
      .filter(Boolean)
      .map((sc) => {
        const s = sc!;
        const scIaep = calculateIAEP({
          ipcPct: s.ipcPct,
          icesPct: s.icesPct,
          smlmvVarPct: s.smlmvVarPct,
          wIpc: s.wIpc,
          wIces: s.wIces,
          wSmlmv: s.wSmlmv,
        });
        const scVcap = calculateVCAP({ vbci: vbciRes.vbciAplicable, cp: s.cp, c: s.c, e: s.e, p: s.p });
        const scMulti = projectMultiYearPosgrados({
          startYear: 2027,
          horizonYears: 4,
          baseYear: 2026,
          baseStudents: 6_897,
          baseRevenue2026: 45_472_060_134,
          avgCreditsPerStudentYear: 23,
          ipcPct: s.ipcPct,
          icesPct: s.icesPct,
          smlmvVarPct: s.smlmvVarPct,
          wIpc: s.wIpc,
          wIces: s.wIces,
          wSmlmv: s.wSmlmv,
          elasticidad: s.elasticidad,
          crecimientoOrganicoPct: s.crecimientoOrganicoPct,
          deduccionCentralPct: s.deduccionCentralPct,
          costosDirectosPct: s.costosDirectosPct,
          transitionRampPctPerYear: [50, 80, 100, 100],
          initialCreditDiscountVsSmlmvPct: -6.85,
        });
        const scR31 = evaluateR31Sustainability({
          ingresosMatriculas: scMulti.rows[0]?.creditsRevenueNominal || 43_000_000_000,
          deduccionCentralPct: s.deduccionCentralPct,
          costosDirectosBasePct: s.costosDirectosPct,
        });
        return {
          id: s.id,
          nombre: s.nombre,
          origen: s.origen,
          iaepPct: scIaep.iaepAplicablePct,
          vcap: scVcap.vcapRounded,
          recaudo4yM: Number((scMulti.cumulativeCreditsNominal / 1e6).toFixed(1)),
          deltaVsSmlmv4yM: Number((scMulti.cumulativeDeltaCreditsVsSmlmv / 1e6).toFixed(1)),
          margenPct: scR31.margenOperacionalPct,
          rcco: scR31.rcco,
        };
      });
  }, [comparedPresetIds, vbciRes.vbciAplicable]);

  const applyPresetScenario = (id: string) => {
    const sc = PRESET_SCENARIOS_12.find((x) => x.id === id);
    if (!sc) return;
    setActiveScenarioName(sc.nombre);
    setIpcPct(sc.ipcPct);
    setIcesPct(sc.icesPct);
    setSmlmvVarPct(sc.smlmvVarPct);
    setWIpc(sc.wIpc);
    setWIces(sc.wIces);
    setWSmlmv(sc.wSmlmv);
    setElasticidad(sc.elasticidad);
    setCp(sc.cp);
    setC(sc.c);
    setE(sc.e);
    setP(sc.p);
    setDeduccionCentralPct(sc.deduccionCentralPct);
    setCostosDirectosPct(sc.costosDirectosPct);
    setCrecimientoOrganicoPct(sc.crecimientoOrganicoPct);
    setToast(`Escenario aplicado: ${sc.nombre}`);
  };

  const handleSaveCurrentScenario = () => {
    if (!perms.canSaveScenarios) {
      setToast(`El rol "${userRole}" no tiene permiso para guardar escenarios.`);
      return;
    }
    const title = customScenarioTitle.trim() || `${activeScenarioName} (${new Date().toLocaleTimeString('es-CO')})`;
    const next = saveCustomScenario({
      id: `SC-${Date.now()}`,
      nombre: title,
      savedAt: new Date().toLocaleString('es-CO'),
      authorRole: userRole,
      params: { nivel, modalidad, cp, c, e, p, ipcPct, icesPct, smlmvVarPct, wIpc, wIces, wSmlmv, elasticidad, deduccionCentralPct, costosDirectosPct },
      kpiSummary: {
        vcap: vcapRes.vcapRounded,
        iaepPct: iaepRes.iaepAplicablePct,
        vanBase: vanStressSummary.base.van,
        riskPct: mcResult.probIncumplimientoAnualPct,
      },
    });
    setSavedScenarios(next);
    setCustomScenarioTitle('');
    logRun('Guardar Escenario', title, `VCAP=${fmtCOP(vcapRes.vcapRounded)} | IAEP=${iaepRes.iaepAplicablePct}%`);
  };

  const handleImportFile = async (file: File) => {
    if (!perms.canImportData) {
      setToast(`El rol "${userRole}" no tiene permiso para importar archivos.`);
      return;
    }
    try {
      const res = await importExternalPosgradosFile(file, importDomain);
      setImportPreview(res.rows.slice(0, 6));
      setQualityReport(res.quality);
      if (res.observedCredits.length > 0) {
        setPreviousRecordsSnapshot(observedRecords);
        setObservedRecords(res.observedCredits);
        setIsMicrodataImported(true);
      }
      logRun(
        `Importación ETL (${importDomain})`,
        `${file.name} (${res.quality.totalRows} filas)`,
        `Calidad ${res.quality.qualityScorePct}% | Duplicados ${res.quality.duplicateRows}`
      );
    } catch {
      setToast('Error al procesar el archivo. Verifique formato CSV, XLSX o JSON válido.');
    }
  };

  const handleRollbackImport = () => {
    if (!previousRecordsSnapshot) return;
    setObservedRecords(previousRecordsSnapshot);
    setPreviousRecordsSnapshot(null);
    setIsMicrodataImported(false);
    setImportPreview([]);
    setToast('Importación revertida al snapshot institucional anterior.');
  };

  const buildReportBundle = () => ({
    audience: reportAudience,
    scenarioName: activeScenarioName,
    cutoffDate: qualityReport?.cutoffDate || '2026',
    sources: [
      'Documento Técnico Acuerdo Financiero de Posgrados UPTC (2026)',
      'Resumen Posgrados.csv & Resumen Posgrados ingresos.csv',
      isMicrodataImported ? 'Microdatos anonimizados importados localmente' : 'Base institucional agregada VAFI',
    ],
    vcap: vcapRes,
    iaep: iaepRes,
    r31: r31BaseRes,
    breakEven: breakEvenQuick,
    monteCarlo: mcResult,
    multiYear: multiYearRes,
    npvBase: vanStressSummary.base,
    npvPesimista: vanStressSummary.pesimista,
    npvOptimista: vanStressSummary.optimista,
    tornado: tornadoData,
  });

  const handleAskCentavitoPosgrados = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    const res = runCentavito2Query(trimmed, {
      currentScreen: 'simulador-posgrados',
      vigencia: '2027',
      fechaCorte: qualityReport?.cutoffDate || '2026',
      userRole: 'DIRECTIVO_VAFI',
    });
    setAiHistory((prev) => [
      { q: trimmed, answer: res.respuestaEjecutiva, tools: res.toolsExecuted, speech: res.speechSummary },
      ...prev,
    ]);
    setAiQuery('');
    logRun('Consulta Centavito Posgrados', trimmed.slice(0, 80), `Tools: ${res.toolsExecuted.join(', ')}`);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-8">
        <StateView state="loading" title="Cargando VAFI POSGRADOS 360° — Laboratorio de Simulación e Inteligencia Financiera..." />
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 pb-16">
      {/* Encabezado Empresarial VAFI POSGRADOS 360° */}
      <section className="glass-card p-5 border border-[#ffcc29]/35 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#ffcc29]/20 text-[#ffcc29] border border-[#ffcc29]/40 text-[10px] font-mono font-bold">
                VAFI POSGRADOS 360° · {POSGRADOS_MODEL_VERSION}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px] font-mono">
                {programs.length} programas cargados · Escenario: {activeScenarioName}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight flex items-center gap-2.5">
              <GraduationCap className="text-[#ffcc29]" size={28} />
              Laboratorio de Simulación e Inteligencia Financiera de Posgrados
            </h1>
            <p className="text-xs text-on-surface-variant">
              Modelo integral por créditos académicos (VBCI · VCAP · IAEP · 9 Excepciones · Contrafactual SMLMV vs Créditos · Elasticidad -1,19 · Monte Carlo 20.000 · R31 ABC · VAN 2027–2030 · Pareto).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 bg-white/5 border border-outline-variant rounded-xl px-2.5 py-1.5">
              <Shield size={13} className="text-[#ffcc29]" />
              <span className="text-on-surface-variant text-[10px] uppercase font-mono">Rol:</span>
              <select
                aria-label="Seleccionar rol de gobernanza"
                value={userRole}
                onChange={(ev) => setUserRole(ev.target.value as PosgradosUserRole)}
                className="bg-transparent text-xs font-bold text-on-surface outline-none cursor-pointer"
              >
                {(Object.keys(ROLE_PERMISSIONS) as PosgradosUserRole[]).map((r) => (
                  <option key={r} value={r} className="bg-[#0f172a]">{r}</option>
                ))}
              </select>
            </label>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('posgrados')}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-on-surface border border-outline-variant cursor-pointer"
              >
                Ir a Posgrados (R31) Histórico
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('centavito_informes')}
              className="px-3.5 py-2 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={14} /> Informes & IA
            </button>
          </div>
        </div>

        {/* Barra de 9 KPIs Ejecutivos Reactivos */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-2.5">
          {[
            { label: 'Recaudo Proy. 2027', val: fmtM(multiYearRes.rows[0]?.creditsRevenueNominal || 0), sub: 'Modelo créditos', tone: 'text-[#ffcc29]' },
            { label: 'Matrículas Esp.', val: mcResult.estudiantesMedianaAnual.toLocaleString('es-CO'), sub: 'Acum. semestral', tone: 'text-white' },
            { label: 'VCAP Activo', val: fmtCOP(vcapRes.vcapRounded), sub: `${LEVEL_LABELS[nivel].slice(0, 4)}. ${MODALITY_LABELS[modalidad].slice(0, 4)}.`, tone: 'text-sky-300' },
            { label: 'IAEP Aplicable', val: `${iaepRes.iaepAplicablePct.toFixed(2)}%`, sub: iaepRes.pisoIpcActivado ? 'Piso IPC activo' : 'Fórmula ponderada', tone: 'text-emerald-300' },
            { label: 'Margen Oper. R31', val: `${r31BaseRes.margenOperacionalPct}%`, sub: `RCCO ${r31BaseRes.rcco}x`, tone: 'text-emerald-300' },
            { label: 'VAN Base 27–30', val: fmtM(vanStressSummary.base.van), sub: `Tasa ${discountRatePct}% E.A.`, tone: 'text-[#ffcc29]' },
            { label: 'Riesgo Meta MC', val: `${mcResult.probIncumplimientoAnualPct}%`, sub: `Meta ${fmtM(mcResult.metaAnual)}`, tone: mcResult.probIncumplimientoAnualPct > 35 ? 'text-rose-400' : 'text-amber-300' },
            { label: 'Créd. Equilibrio', val: breakEvenQuick.creditosEquilibrio !== null ? `${breakEvenQuick.creditosEquilibrio} cr` : 'N/A', sub: `Semáforo ${breakEvenQuick.semaforo}`, tone: 'text-sky-300' },
            { label: `Δ vs SMLMV (${multiYearHorizon}a)`, val: `${multiYearRes.cumulativeDeltaCreditsVsSmlmv >= 0 ? '+' : ''}${fmtM(multiYearRes.cumulativeDeltaCreditsVsSmlmv)}`, sub: multiYearRes.favorableToCredits ? 'Favor Créditos' : 'Favor SMLMV', tone: multiYearRes.favorableToCredits ? 'text-emerald-300' : 'text-rose-300' },
          ].map((k) => (
            <div key={k.label} className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-[10px] font-mono text-on-surface-variant truncate">{k.label}</div>
              <div className={`text-sm font-extrabold font-mono mt-0.5 truncate ${k.tone}`}>{k.val}</div>
              <div className="text-[9px] font-mono text-slate-400 truncate">{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Navegación de 8 Pestañas Coherentes */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-outline-variant" role="tablist" aria-label="Secciones VAFI Posgrados 360">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.key)}
                className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#ffcc29] text-black border-[#ffcc29] shadow-lg'
                    : 'bg-white/5 text-on-surface-variant border-outline-variant hover:bg-white/10 hover:text-on-surface'
                }`}
              >
                <Icon size={14} />
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {toast && (
        <div className="px-4 py-2 rounded-xl bg-sky-500/15 border border-sky-500/35 text-xs text-sky-200 flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="font-bold cursor-pointer">×</button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: RESUMEN EJECUTIVO & LABORATORIO DE 12 ESCENARIOS + TORNADO     */}
      {/* ===================================================================== */}
      {activeTab === 'resumen' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 glass-card p-5 border border-outline-variant space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                    <Sliders size={16} className="text-[#ffcc29]" />
                    19. Laboratorio de 12 Escenarios Preconfigurados
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Distingue parámetros <b>DOCUMENTALES</b> del Acuerdo Financiero frente a <b>EXPLORATORIOS</b>. Seleccione uno para cargar todo el laboratorio.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {PRESET_SCENARIOS_12.map((sc) => {
                  const isActive = activeScenarioName === sc.nombre;
                  const isCompared = comparedPresetIds.includes(sc.id);
                  return (
                    <div
                      key={sc.id}
                      className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                        isActive ? 'bg-[#ffcc29]/15 border-[#ffcc29]/50' : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => applyPresetScenario(sc.id)}
                          className="text-left font-bold text-on-surface hover:text-[#ffcc29] cursor-pointer"
                        >
                          {sc.nombre}
                        </button>
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
                            sc.origen === 'DOCUMENTAL'
                              ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                              : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                          }`}
                        >
                          {sc.origen}
                        </span>
                      </div>
                      <p className="text-[11px] text-on-surface-variant leading-snug">{sc.descripcion}</p>
                      <div className="flex items-center justify-between pt-1 text-[10px] font-mono">
                        <span className="text-slate-400">IPC {sc.ipcPct}% · SMLMV {sc.smlmvVarPct}% · ε={sc.elasticidad}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setComparedPresetIds((prev) =>
                              prev.includes(sc.id)
                                ? prev.filter((x) => x !== sc.id)
                                : prev.length < 5
                                  ? [...prev, sc.id]
                                  : prev
                            )
                          }
                          className={`px-2 py-0.5 rounded border cursor-pointer ${
                            isCompared
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : 'bg-white/5 text-slate-400 border-white/10'
                          }`}
                        >
                          {isCompared ? 'Comparando ✓' : '+ Comparar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Guardar escenario personalizado */}
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-outline-variant">
                <input
                  type="text"
                  value={customScenarioTitle}
                  onChange={(ev) => setCustomScenarioTitle(ev.target.value)}
                  placeholder="Nombre del escenario personalizado..."
                  className="flex-1 min-w-[200px] bg-surface-container border border-outline-variant rounded-xl px-3 py-2 text-xs text-on-surface"
                />
                <button
                  type="button"
                  onClick={handleSaveCurrentScenario}
                  className="px-3.5 py-2 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={13} /> Guardar Escenario ({savedScenarios.length})
                </button>
              </div>
            </div>

            {/* Análisis Tornado de Sensibilidad */}
            <div className="lg:col-span-5">
              <ChartContainer
                title="Diagrama Tornado — Sensibilidad del Excedente R31 ($M)"
                subtitle="Impacto bidireccional (choque adverso vs favorable) sobre el excedente operacional base."
                sourceLabel="Motor Sensibilidad Posgrados 360°"
                exportFileName="vafi_posgrados_tornado"
                data={tornadoData}
                tableColumns={[
                  { key: 'variable', label: 'Variable Determinante' },
                  { key: 'lowDeltaM', label: 'Adverso ($M)', align: 'right' },
                  { key: 'highDeltaM', label: 'Favorable ($M)', align: 'right' },
                  { key: 'spreadM', label: 'Amplitud ($M)', align: 'right' },
                ]}
              >
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={tornadoData} layout="vertical" margin={{ top: 8, right: 16, left: 10, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                      <XAxis type="number" stroke="#94a3b8" fontSize={10} />
                      <YAxis type="category" dataKey="variable" width={135} stroke="#cbd5e1" fontSize={9} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }}
                        formatter={(v: any, n: any) => [`$${v} M`, n]}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="lowDeltaM" name="Escenario Adverso ($M)" fill="#f43f5e" radius={[4, 0, 0, 4]} />
                      <Bar dataKey="highDeltaM" name="Escenario Favorable ($M)" fill="#4ade80" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartContainer>
            </div>
          </div>

          {/* Tabla comparativa simultánea de hasta 5 escenarios */}
          <div className="glass-card p-5 border border-outline-variant space-y-3">
            <h3 className="text-sm font-extrabold text-on-surface">
              Comparador Simultáneo de Escenarios ({comparedScenariosMetrics.length} / 5 seleccionados)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-outline-variant text-on-surface-variant text-[10px] uppercase font-mono">
                    <th className="py-2 text-left">Escenario</th>
                    <th className="py-2 text-center">Origen</th>
                    <th className="py-2 text-right">IAEP Aplic.</th>
                    <th className="py-2 text-right">VCAP Ref.</th>
                    <th className="py-2 text-right">Recaudo 4 Años ($M)</th>
                    <th className="py-2 text-right">Δ vs SMLMV ($M)</th>
                    <th className="py-2 text-right">Margen R31</th>
                    <th className="py-2 text-right">RCCO</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {comparedScenariosMetrics.map((m) => (
                    <tr key={m.id} className="border-b border-white/5 hover:bg-white/5">
                      <td className="py-2 font-sans font-bold text-on-surface">{m.nombre}</td>
                      <td className="py-2 text-center text-[10px]">{m.origen}</td>
                      <td className="py-2 text-right text-sky-300">{m.iaepPct.toFixed(2)}%</td>
                      <td className="py-2 text-right text-white">{fmtCOP(m.vcap)}</td>
                      <td className="py-2 text-right text-[#ffcc29] font-bold">${m.recaudo4yM.toLocaleString('es-CO')} M</td>
                      <td className={`py-2 text-right font-bold ${m.deltaVsSmlmv4yM >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {m.deltaVsSmlmv4yM >= 0 ? '+' : ''}${m.deltaVsSmlmv4yM.toLocaleString('es-CO')} M
                      </td>
                      <td className="py-2 text-right">{m.margenPct}%</td>
                      <td className="py-2 text-right font-bold text-emerald-300">{m.rcco}x</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {savedScenarios.length > 0 && (
              <div className="pt-3 border-t border-outline-variant space-y-2">
                <div className="text-xs font-bold text-amber-300">Escenarios Personalizados Guardados ({savedScenarios.length})</div>
                <div className="flex flex-wrap gap-2">
                  {savedScenarios.map((sv) => (
                    <div key={sv.id} className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] flex items-center gap-2">
                      <span className="font-bold text-white">{sv.nombre}</span>
                      <span className="font-mono text-sky-300">{fmtCOP(sv.kpiSummary.vcap)}</span>
                      <button
                        type="button"
                        onClick={() => setSavedScenarios(deleteSavedScenario(sv.id))}
                        aria-label={`Eliminar escenario ${sv.nombre}`}
                        className="text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: VALORACIÓN VBCI / VCAP & SIMULADOR INDIVIDUAL DE MATRÍCULA     */}
      {/* ===================================================================== */}
      {activeTab === 'valoracion' && (
        <ValuationAndTuitionTab
          nivel={nivel}
          setNivel={setNivel}
          modalidad={modalidad}
          setModalidad={setModalidad}
          cp={cp}
          setCp={setCp}
          c={c}
          setC={setC}
          e={e}
          setE={setE}
          p={p}
          setP={setP}
          canEditStructural={perms.canEditStructuralParams}
          programs={programs}
          onLogRun={(a, pr, r) => logRun(a, pr, r)}
        />
      )}

      {/* ===================================================================== */}
      {/* TAB 3: HISTÓRICO, CRÉDITOS OBSERVADOS, CONTRAFACTUAL Y SMLMV VS CRÉD. */}
      {/* ===================================================================== */}
      {activeTab === 'historico' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <ChartContainer
                title="Evolución Histórica de Recaudo y Matrícula de Posgrados (2020–2026)"
                subtitle="Contracción poblacional del -25,6% frente al encarecimiento indexado al SMLMV (Fuente: SIRA / VAFI)."
                sourceLabel="Documento Técnico Sec. 2.2"
                exportFileName="vafi_posgrados_historico_2020_2026"
                data={DOCUMENTARY_HISTORICAL_SERIES.map((h) => ({
                  vigencia: h.vigencia,
                  recaudoM: Number((h.recaudoCOP / 1e6).toFixed(1)),
                  estudiantes: h.estudiantesActivos,
                  smlmvPct: h.smlmvVarPct,
                }))}
                tableColumns={[
                  { key: 'vigencia', label: 'Vigencia' },
                  { key: 'recaudoM', label: 'Recaudo ($M)', align: 'right' },
                  { key: 'estudiantes', label: 'Estudiantes', align: 'right' },
                  { key: 'smlmvPct', label: 'Var. SMLMV (%)', align: 'right' },
                ]}
              >
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={DOCUMENTARY_HISTORICAL_SERIES.map((h) => ({ ...h, recaudoM: Math.round(h.recaudoCOP / 1e6) }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="vigencia" stroke="#94a3b8" fontSize={11} />
                      <YAxis yAxisId="left" stroke="#ffcc29" fontSize={10} />
                      <YAxis yAxisId="right" orientation="right" stroke="#38bdf8" fontSize={10} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar yAxisId="left" dataKey="recaudoM" name="Recaudo ($M COP)" fill="#ffcc29" radius={[4, 4, 0, 0]} />
                      <Line yAxisId="right" type="monotone" dataKey="estudiantesActivos" name="Estudiantes Activos" stroke="#38bdf8" strokeWidth={2.5} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </ChartContainer>
            </div>

            {/* Análisis Observacional Puro de Créditos Inscritos */}
            <div className="lg:col-span-5 glass-card p-5 border border-outline-variant space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-on-surface">
                  9. Análisis Observacional de Créditos Inscritos
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  {isMicrodataImported ? 'Microdato SIRA' : 'Perfil Institucional'}
                </span>
              </div>
              <p className="text-[11px] text-on-surface-variant">{obsReport.advertenciaObservacional}</p>
              <div className="grid grid-cols-3 gap-2 font-mono text-center">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-slate-400">&lt; 10 cr</div>
                  <div className="text-base font-extrabold text-amber-300">{obsReport.rangos.menosDe10.pct}%</div>
                  <div className="text-[9px] text-slate-400">Doc: {DOCUMENTARY_OBSERVED_CREDITS_DIST.menosDe10Pct}%</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-slate-400">10 – 15 cr</div>
                  <div className="text-base font-extrabold text-emerald-300">{obsReport.rangos.entre10y15.pct}%</div>
                  <div className="text-[9px] text-slate-400">Doc: {DOCUMENTARY_OBSERVED_CREDITS_DIST.entre10y15Pct}%</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-slate-400">&gt; 15 cr</div>
                  <div className="text-base font-extrabold text-sky-300">{obsReport.rangos.masDe15.pct}%</div>
                  <div className="text-[9px] text-slate-400">Doc: {DOCUMENTARY_OBSERVED_CREDITS_DIST.masDe15Pct}%</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="p-2 rounded bg-white/5">Matrículas vs Únicos: <b>{obsReport.totalRegistrosMatriculas} / {obsReport.estudiantesUnicos}</b></div>
                <div className="p-2 rounded bg-white/5">Media / Mediana / SD: <b>{obsReport.promedio} / {obsReport.mediana} / {obsReport.desvStd}</b></div>
                <div className="p-2 rounded bg-white/5">P25 / P75 / P90: <b>{obsReport.p25} / {obsReport.p75} / {obsReport.p90}</b></div>
                <div className="p-2 rounded bg-white/5">Sin cr. con matr.: <b>{obsReport.registrosSinCreditosConMatricula}</b></div>
              </div>
            </div>
          </div>

          {/* Motor Contrafactual (4 Magnitudes + Terminación 4 cr + Tope 15 cr) */}
          <div className="glass-card p-5 border border-[#ffcc29]/30 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-on-surface">
                  10. Motor de Recaudo Histórico Contrafactual (4 Magnitudes + FHP Jerárquico)
                </h3>
                <p className="text-xs text-on-surface-variant">{cfReport.notaMetodologica}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Filtrar por facultad"
                  value={filterFacultad}
                  onChange={(ev) => setFilterFacultad(ev.target.value)}
                  className="bg-surface-container border border-outline-variant rounded-lg px-2 py-1 text-xs text-on-surface max-w-[200px]"
                >
                  {facultadesList.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <label className="flex items-center gap-1">
                  <span className="text-[10px] text-on-surface-variant">Tope sim.:</span>
                  <input type="number" min={7} max={24} value={cfCapCredits} onChange={(ev) => setCfCapCredits(Math.max(7, Number(ev.target.value) || 15))} className="w-14 bg-surface-container border border-outline-variant rounded px-1.5 py-1 font-mono text-xs" />
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-[10px] text-on-surface-variant">Term. acad.:</span>
                  <input type="number" min={0} max={10} value={cfTermCredits} onChange={(ev) => setCfTermCredits(Math.max(0, Number(ev.target.value) || 4))} className="w-12 bg-surface-container border border-outline-variant rounded px-1.5 py-1 font-mono text-xs" />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[10px] text-on-surface-variant">1. Matrícula Bruta Histórica</div>
                <div className="text-base font-extrabold text-white mt-0.5">{fmtM(cfReport.matriculaBrutaHistorica)}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[10px] text-on-surface-variant">2. Recaudo Histórico Efectivo</div>
                <div className="text-base font-extrabold text-sky-300 mt-0.5">{fmtM(cfReport.recaudoHistoricoEfectivo)}</div>
                <div className="text-[10px] text-slate-400">FHP agregado: {cfReport.fhpInstitucionalAgregado}%</div>
              </div>
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[10px] text-on-surface-variant">3. Matrícula Bruta Créditos</div>
                <div className="text-base font-extrabold text-amber-300 mt-0.5">{fmtM(cfReport.matriculaBrutaModeloCreditos)}</div>
                <div className="text-[10px] text-slate-400">Var. Bruta: {cfReport.variacionBrutaPct >= 0 ? '+' : ''}{cfReport.variacionBrutaPct}%</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#ffcc29]/15 border border-[#ffcc29]/40">
                <div className="text-[10px] text-amber-200">4. Recaudo Neto Créditos</div>
                <div className="text-base font-extrabold text-[#ffcc29] mt-0.5">{fmtM(cfReport.recaudoNetoModeloCreditos)}</div>
                <div className="text-[10px] text-amber-200">Var. Neta: {cfReport.variacionNetaPct >= 0 ? '+' : ''}{cfReport.variacionNetaPct}%</div>
              </div>
            </div>

            {/* Comparativo Documental 107 Programas SMLMV vs Créditos */}
            <ChartContainer
              title="11. Comparador Integral SMLMV vs. Modelo por Créditos (Base Documental 107 Programas / 6.945 Registros)"
              subtitle="Muestra el trade-off estructural: Especializaciones (-20,46%) compensado parcialmente por Maestrías (+21,05%) y Doctorados (+23,33%); total -6,85% estático."
              sourceLabel="Sección 8.3 Documento Técnico"
              exportFileName="vafi_posgrados_smlmv_vs_creditos"
              data={DOCUMENTARY_SMLMV_VS_CREDITS_107.map((d) => ({
                nivel: d.nivel,
                smlmvM: Number((d.recaudoSmlmv / 1e6).toFixed(1)),
                creditosM: Number((d.recaudoCreditos / 1e6).toFixed(1)),
                varPct: d.varPct,
              }))}
              tableColumns={[
                { key: 'nivel', label: 'Nivel de Formación' },
                { key: 'smlmvM', label: 'Recaudo SMLMV ($M)', align: 'right' },
                { key: 'creditosM', label: 'Recaudo Créditos ($M)', align: 'right' },
                { key: 'varPct', label: 'Variación (%)', align: 'right', format: (v) => `${v}%` },
              ]}
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={DOCUMENTARY_SMLMV_VS_CREDITS_107.map((d) => ({
                      nivel: d.nivel,
                      SMLMV: Number((d.recaudoSmlmv / 1e6).toFixed(1)),
                      Creditos: Number((d.recaudoCreditos / 1e6).toFixed(1)),
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="nivel" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="SMLMV" name="Modelo Tradicional SMLMV ($M)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Creditos" name="Modelo por Créditos ($M)" fill="#ffcc29" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartContainer>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: SIMULADOR IAEP + MOTOR ELASTICIDAD PRECIO-DEMANDA              */}
      {/* ===================================================================== */}
      {activeTab === 'iaep_elasticidad' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Simulador IAEP */}
            <div className="lg:col-span-6 glass-card p-5 border border-[#ffcc29]/30 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-on-surface">
                    7. Índice de Ajuste Económico de Posgrados (IAEP)
                  </h3>
                  <p className="text-[11px] font-mono text-on-surface-variant">
                    IAEP = max(w_IPC·IPC + w_ICES·ICES + w_SMLMV·ΔSMLMV, IPC)
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const ref = IAEP_REFERENCE_SCENARIOS.estabilidad_2022;
                      setIpcPct(ref.ipcPct);
                      setIcesPct(ref.icesPct);
                      setSmlmvVarPct(ref.smlmvVarPct);
                      setWIpc(ref.wIpc);
                      setWIces(ref.wIces);
                      setWSmlmv(ref.wSmlmv);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/35 text-[11px] font-bold cursor-pointer"
                  >
                    Ref. 2022 (6,228%)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ref = IAEP_REFERENCE_SCENARIOS.volatilidad_2026;
                      setIpcPct(ref.ipcPct);
                      setIcesPct(ref.icesPct);
                      setSmlmvVarPct(ref.smlmvVarPct);
                      setWIpc(ref.wIpc);
                      setWIces(ref.wIces);
                      setWSmlmv(ref.wSmlmv);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 text-[11px] font-bold cursor-pointer"
                  >
                    Ref. 2026 (8,011%)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">IPC Anual (%)</span>
                  <input type="number" step={0.1} value={ipcPct} onChange={(ev) => setIpcPct(Number(ev.target.value) || 0)} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">ICES Anual (%)</span>
                  <input type="number" step={0.1} value={icesPct} onChange={(ev) => setIcesPct(Number(ev.target.value) || 0)} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">Variación SMLMV (%)</span>
                  <input type="number" step={0.1} value={smlmvVarPct} onChange={(ev) => setSmlmvVarPct(Number(ev.target.value) || 0)} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">Peso IPC (norm. {(iaepRes.weightsNormalized.wIpc * 100).toFixed(0)}%)</span>
                  <input type="number" step={0.05} min={0} max={1} value={wIpc} onChange={(ev) => setWIpc(Math.max(0, Number(ev.target.value) || 0))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">Peso ICES (norm. {(iaepRes.weightsNormalized.wIces * 100).toFixed(0)}%)</span>
                  <input type="number" step={0.05} min={0} max={1} value={wIces} onChange={(ev) => setWIces(Math.max(0, Number(ev.target.value) || 0))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">Peso SMLMV (norm. {(iaepRes.weightsNormalized.wSmlmv * 100).toFixed(0)}%)</span>
                  <input type="number" step={0.05} min={0} max={1} value={wSmlmv} onChange={(ev) => setWSmlmv(Math.max(0, Number(ev.target.value) || 0))} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs font-mono">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-on-surface-variant">IAEP Calculado</div>
                  <div className="text-base font-extrabold text-white">{iaepRes.iaepCalculadoPct.toFixed(3)}%</div>
                </div>
                <div className="p-3 rounded-xl bg-[#ffcc29]/15 border border-[#ffcc29]/40">
                  <div className="text-[10px] text-amber-200">IAEP Aplicable</div>
                  <div className="text-base font-extrabold text-[#ffcc29]">{iaepRes.iaepAplicablePct.toFixed(3)}%</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-on-surface-variant">VBCI Proy. 2027</div>
                  <div className="text-base font-extrabold text-sky-300">{fmtCOP(vbciProjection5y[1]?.vbci || vbciRes.vbciAplicable)}</div>
                </div>
              </div>

              {iaepRes.alertaPisoIpc && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{iaepRes.alertaPisoIpc}</span>
                </div>
              )}

              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={vbciProjection5y}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="year" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }}
                      formatter={(v: any) => [fmtCOP(Number(v)), 'VBCI Proyectado']}
                    />
                    <Bar dataKey="vbci" name="Proyección VBCI (COP)" fill="#ffcc29" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Motor Elasticidad Precio-Demanda */}
            <div className="lg:col-span-6 glass-card p-5 border border-outline-variant space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-on-surface">
                  12. Motor de Elasticidad Precio-Demanda (ε Ref. = -1,19)
                </h3>
                <p className="text-[11px] text-on-surface-variant">
                  {demandCheck.especificacionUsada}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">Elasticidad (ε)</span>
                  <input type="number" step={0.05} min={-3} max={0} value={elasticidad} onChange={(ev) => setElasticidad(Number(ev.target.value) || -1.19)} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">Variación Tarifa Prueba (%)</span>
                  <input type="number" step={1} min={-30} max={30} value={priceTestDeltaPct} onChange={(ev) => setPriceTestDeltaPct(Number(ev.target.value) || 0)} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
                <label className="block">
                  <span className="text-[10px] text-on-surface-variant">Crecimiento Orgánico (%)</span>
                  <input type="number" step={0.5} min={-10} max={15} value={crecimientoOrganicoPct} onChange={(ev) => setCrecimientoOrganicoPct(Number(ev.target.value) || 0)} className="mt-0.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2 py-1.5 font-mono text-on-surface" />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs font-mono">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-on-surface-variant">Demanda Proyectada</div>
                  <div className="text-base font-extrabold text-white">{demandCheck.demandaProyectada.toLocaleString('es-CO')}</div>
                  <div className={`text-[10px] ${demandCheck.variacionDemandaEstudiantes >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {demandCheck.variacionDemandaEstudiantes >= 0 ? '+' : ''}{demandCheck.variacionDemandaEstudiantes} est. ({demandCheck.variacionDemandaPct}%)
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-on-surface-variant">Recaudo Estimado</div>
                  <div className="text-base font-extrabold text-[#ffcc29]">{fmtM(demandCheck.recaudoNuevoEstimado)}</div>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-[10px] text-on-surface-variant">Impacto Recaudo</div>
                  <div className={`text-base font-extrabold ${demandCheck.variacionRecaudoCOP >= 0 ? 'text-emerald-300' : 'text-rose-400'}`}>
                    {demandCheck.variacionRecaudoCOP >= 0 ? '+' : ''}{fmtM(demandCheck.variacionRecaudoCOP)}
                  </div>
                </div>
              </div>

              {demandCheck.alertaImpactoNegativoRecaudo && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5 text-rose-400" />
                  <span>{demandCheck.alertaImpactoNegativoRecaudo}</span>
                </div>
              )}

              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={elasticityCurves}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="etiqueta" stroke="#94a3b8" fontSize={10} />
                    <YAxis yAxisId="left" stroke="#38bdf8" fontSize={10} />
                    <YAxis yAxisId="right" orientation="right" stroke="#ffcc29" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', fontSize: '11px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line yAxisId="left" type="monotone" dataKey="estudiantes" name="Curva Precio–Demanda (Est.)" stroke="#38bdf8" strokeWidth={2.5} />
                    <Line yAxisId="right" type="monotone" dataKey="recaudoM" name="Curva Precio–Recaudo ($M)" stroke="#ffcc29" strokeWidth={2.5} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5 & TAB 6: MONTE CARLO / PARETO & R31 / EQUILIBRIO / 2036 / VAN   */}
      {/* ===================================================================== */}
      {(activeTab === 'montecarlo' || activeTab === 'sostenibilidad') && (
        <RiskAndOptimizationTab
          viewMode={activeTab === 'montecarlo' ? 'montecarlo_opt' : 'r31_multi_van'}
          mcConfig={mcConfig}
          setMcConfig={setMcConfig}
          mcResult={mcResult}
          setMcResult={setMcResult}
          vcap={vcapRes.vcapRounded}
          vbci={vbciRes.vbciAplicable}
          elasticidad={elasticidad}
          deduccionCentralPct={deduccionCentralPct}
          setDeduccionCentralPct={setDeduccionCentralPct}
          costosDirectosPct={costosDirectosPct}
          setCostosDirectosPct={setCostosDirectosPct}
          multiYearHorizon={multiYearHorizon}
          setMultiYearHorizon={setMultiYearHorizon}
          multiYearResult={multiYearRes}
          discountRatePct={discountRatePct}
          setDiscountRatePct={setDiscountRatePct}
          onLogRun={logRun}
        />
      )}

      {/* ===================================================================== */}
      {/* TAB 7: DATOS ETL (CSV/XLSX/JSON), CALIDAD, PLANTILLAS Y GOBERNANZA    */}
      {/* ===================================================================== */}
      {activeTab === 'datos_gov' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 glass-card p-5 border border-outline-variant space-y-4">
              <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                <Upload size={16} className="text-[#ffcc29]" />
                8. Importador ETL Normalizado (CSV, XLSX, JSON) y Plantillas
              </h3>
              <p className="text-xs text-on-surface-variant">
                Anonimiza automáticamente cédulas/IDs estudiantiles, valida esquema, detecta duplicados y negativos, concilia totales y permite reversión (rollback) sin alterar archivos oficiales.
              </p>

              <div className="flex flex-wrap gap-2">
                {(['academico', 'financiero', 'macroeconomico'] as DataImportDomain[]).map((dom) => (
                  <button
                    key={dom}
                    type="button"
                    onClick={() => setImportDomain(dom)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border cursor-pointer ${
                      importDomain === dom
                        ? 'bg-[#ffcc29] text-black border-[#ffcc29]'
                        : 'bg-white/5 text-on-surface-variant border-outline-variant'
                    }`}
                  >
                    Dominio: {dom}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 text-xs font-bold inline-flex items-center gap-2 cursor-pointer">
                  <Upload size={14} /> Cargar archivo (.csv / .xlsx / .json)
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls,.json"
                    className="hidden"
                    onChange={(ev) => ev.target.files?.[0] && handleImportFile(ev.target.files[0])}
                  />
                </label>

                {previousRecordsSnapshot && (
                  <button
                    type="button"
                    onClick={handleRollbackImport}
                    className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-500/35 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={13} /> Revertir Importación (Rollback)
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-outline-variant space-y-2">
                <div className="text-xs font-bold text-on-surface">Plantillas Oficiales de Importación CSV (SIRA / R31 / Macro):</div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => downloadImportTemplateCSV('academico')} className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs border border-outline-variant inline-flex items-center gap-1 cursor-pointer">
                    <Download size={12} /> Plantilla Académica SIRA
                  </button>
                  <button type="button" onClick={() => downloadImportTemplateCSV('financiero')} className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs border border-outline-variant inline-flex items-center gap-1 cursor-pointer">
                    <Download size={12} /> Plantilla Financiera R31
                  </button>
                  <button type="button" onClick={() => downloadImportTemplateCSV('macroeconomico')} className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs border border-outline-variant inline-flex items-center gap-1 cursor-pointer">
                    <Download size={12} /> Plantilla Macroeconómica IAEP
                  </button>
                </div>
              </div>

              {importPreview.length > 0 && (
                <div className="text-[11px] bg-slate-950/70 p-3 rounded-xl border border-white/10 overflow-x-auto">
                  <div className="font-bold text-emerald-300 mb-1">Vista previa anonimizada (primeras {importPreview.length} filas):</div>
                  <pre className="font-mono text-[10px] text-slate-300">{JSON.stringify(importPreview.slice(0, 3), null, 2)}</pre>
                </div>
              )}
            </div>

            {/* Reporte de Calidad de Datos + Permisos RBAC */}
            <div className="lg:col-span-6 glass-card p-5 border border-outline-variant space-y-4 text-xs">
              <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-400" />
                17. Calidad de Datos y Gobernanza por Roles (RBAC)
              </h3>
              {qualityReport && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] text-on-surface-variant">Calidad Global</div>
                      <div className="text-base font-extrabold text-emerald-300">{qualityReport.qualityScorePct}%</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] text-on-surface-variant">Filas Válidas</div>
                      <div className="text-base font-bold text-white">{qualityReport.validRows} / {qualityReport.totalRows}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] text-on-surface-variant">Duplicados / Neg.</div>
                      <div className="text-base font-bold text-amber-300">{qualityReport.duplicateRows} / {qualityReport.negativeValueCells}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="text-[10px] text-on-surface-variant">Total Neto Conc.</div>
                      <div className="text-sm font-bold text-[#ffcc29]">{fmtM(qualityReport.reconciledNetTotal)}</div>
                    </div>
                  </div>
                  {qualityReport.warnings.map((w, i) => (
                    <div key={i} className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
                      • {w}
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-outline-variant space-y-1.5">
                <div className="font-bold text-on-surface">Permisos activos para rol "{userRole}":</div>
                <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                  {Object.entries(perms).map(([k, v]) => (
                    <span key={k} className={`px-2 py-0.5 rounded border ${v ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-rose-500/10 text-rose-300 border-rose-500/25'}`}>
                      {k}: {v ? 'SÍ' : 'NO'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Trazabilidad de Corridas Auditadas */}
          <div className="glass-card p-5 border border-outline-variant space-y-3">
            <h3 className="text-sm font-extrabold text-on-surface">
              23. Registro Inmutable de Trazabilidad de Corridas ({auditLog.length})
            </h3>
            {auditLog.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                Ejecute Monte Carlo, guarde un escenario o registre una valoración VCAP para visualizar el historial completo con ID de corrida, rol, versión del modelo, semilla y resultado.
              </p>
            ) : (
              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-outline-variant text-on-surface-variant text-[10px] uppercase font-mono">
                      <th className="py-2 text-left">ID Corrida</th>
                      <th className="py-2 text-left">Fecha/Hora</th>
                      <th className="py-2 text-left">Rol</th>
                      <th className="py-2 text-left">Acción</th>
                      <th className="py-2 text-left">Parámetros</th>
                      <th className="py-2 text-left">Resultado</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono text-[11px]">
                    {auditLog.slice(0, 15).map((r) => (
                      <tr key={r.runId} className="border-b border-white/5">
                        <td className="py-1.5 text-[#ffcc29]">{r.runId}</td>
                        <td className="py-1.5 text-slate-400">{r.timestamp}</td>
                        <td className="py-1.5 text-sky-300">{r.userRole}</td>
                        <td className="py-1.5 font-sans font-semibold text-white">{r.moduleAction}</td>
                        <td className="py-1.5 text-slate-300">{r.parametersSummary}</td>
                        <td className="py-1.5 text-emerald-300">{r.resultSummary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 8: CENTAVITO IA POSGRADOS & GENERADOR DE INFORMES (7 AUDIENCIAS)  */}
      {/* ===================================================================== */}
      {activeTab === 'centavito_informes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Centavito IA Especialista Posgrados */}
          <div className="lg:col-span-7 glass-card p-5 border border-[#ffcc29]/30 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                  <Bot size={18} className="text-[#ffcc29]" />
                  20. Centavito IA — Analista Especialista de Posgrados UPTC
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Conectado a las 12 herramientas determinísticas de VAFI Posgrados 360° (cero cifras inventadas, voz femenina colombiana, solo lectura sobre parámetros aprobados).
                </p>
              </div>
              {isSpeakingAi && (
                <button
                  type="button"
                  onClick={() => {
                    stopCentavitoSpeaking();
                    setIsSpeakingAi(false);
                  }}
                  className="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-200 border border-rose-500/40 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Square size={11} /> Detener voz
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CENTAVITO_POSGRADOS_PROMPTS.map((pr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAskCentavitoPosgrados(pr)}
                  className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-[#ffcc29]/15 hover:text-[#ffcc29] text-on-surface-variant border border-outline-variant cursor-pointer"
                >
                  {pr}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={aiQuery}
                onChange={(ev) => setAiQuery(ev.target.value)}
                onKeyDown={(ev) => ev.key === 'Enter' && handleAskCentavitoPosgrados(aiQuery)}
                placeholder="Pregunte sobre VBCI, VCAP, IAEP, Monte Carlo $41.000M, equilibrio, VAN o 2036..."
                className="flex-1 bg-surface-container border border-outline-variant rounded-xl px-3 py-2 text-xs text-on-surface"
              />
              <button
                type="button"
                onClick={() => handleAskCentavitoPosgrados(aiQuery)}
                className="px-4 py-2 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send size={14} /> Consultar
              </button>
            </div>

            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {aiHistory.map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#ffcc29]">{item.q}</span>
                    <button
                      type="button"
                      onClick={() => {
                        speakCentavitoText(item.speech, loadVoiceSettings(), {
                          onStart: () => setIsSpeakingAi(true),
                          onEnd: () => setIsSpeakingAi(false),
                        });
                      }}
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/15 text-[10px] font-mono inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 size={11} /> Escuchar
                    </button>
                  </div>
                  <p className="text-on-surface leading-relaxed">{item.answer.replace(/\*\*/g, '')}</p>
                  <div className="text-[10px] font-mono text-sky-300">Herramientas ejecutadas: {item.tools.join(', ')}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Generador de Informes Institucionales (7 Audiencias) */}
          <div className="lg:col-span-5 glass-card p-5 border border-outline-variant space-y-4">
            <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
              <FileText size={18} className="text-sky-400" />
              22. Generación Automática de Informes (16 Secciones)
            </h3>
            <p className="text-xs text-on-surface-variant">
              Exporte informes diferenciados por órgano directivo con trazabilidad completa, fuentes, fecha de corte, versión del modelo y aviso de documento técnico de apoyo.
            </p>

            <label className="block text-xs">
              <span className="text-on-surface-variant">Audiencia / Órgano Institucional Destino:</span>
              <select
                value={reportAudience}
                onChange={(ev) => setReportAudience(ev.target.value as ReportAudience)}
                className="mt-1 w-full bg-surface-container border border-outline-variant rounded-xl px-3 py-2 text-xs text-on-surface font-semibold"
              >
                {REPORT_AUDIENCES.map((aud) => (
                  <option key={aud} value={aud}>{aud}</option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  exportPosgradosReportPrintablePDF(buildReportBundle());
                  logRun('Exportar Informe PDF', `Audiencia: ${reportAudience}`, activeScenarioName);
                }}
                className="p-3 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText size={15} /> Informe Institucional PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  exportPosgradosReportExcel(buildReportBundle());
                  logRun('Exportar Excel (.xlsx)', `Audiencia: ${reportAudience}`, activeScenarioName);
                }}
                className="p-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet size={15} /> Libro Excel Multi-Hoja (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => {
                  exportPosgradosReportCSV(buildReportBundle());
                  logRun('Exportar CSV', `Audiencia: ${reportAudience}`, activeScenarioName);
                }}
                className="p-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download size={15} /> Serie Multivigencia (.csv)
              </button>
              <button
                type="button"
                onClick={() => {
                  exportPosgradosReportJSON(buildReportBundle());
                  logRun('Exportar Manifiesto JSON', `Audiencia: ${reportAudience}`, activeScenarioName);
                }}
                className="p-3 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download size={15} /> Manifiesto Auditable (.json)
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200">
              <b>Advertencia institucional:</b> Todos los reportes generados corresponden a documentos técnicos de apoyo para decisión colegiada y no sustituyen certificaciones financieras ni resoluciones tarifarias oficiales.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
