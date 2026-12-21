import { useState, useEffect } from 'react';
import {
  BarChart3,
  LineChart,
  Wallet,
  Users,
  FileText,
  Settings,
  FolderOpen,
  ArrowRight,
  GraduationCap,
  Bot,
  TrendingUp,
  Activity,
  CheckCircle,
  Database,
  Sparkles,
  Layers,
  Coins,
  Scale,
  Calendar,
  Moon,
  Sun,
} from 'lucide-react';

// Cifras conciliadas ligeras de Resumen Hoy.csv (Dic 2026, excl. UNISALUD) para no arrastrar datasets JSON al bundle inicial
const VERIFIED_RESUMEN_HOY_FALLBACK = {
  recursosCount: 22,
  aforo: 584_147_075_569,
  recaudo: 565_247_568_963,
  compromiso: 483_753_725_877,
  pago: 428_512_702_766,
  caja: 136_734_866_199,
  pctRecaudo: 96.76,
  r32Aforo: 3_790_273_830,
  r32Recaudo: 4_657_828_932,
  r32Disp: 2_049_299_448,
};

function parseCopLight(raw: string): number {
  let s = (raw || '').trim().replace(/^\ufeff/, '');
  if (!s || s === '-' || s === '$ -') return 0;
  let neg = false;
  if (s.startsWith('-')) { neg = true; s = s.slice(1).trim(); }
  s = s.replace(/\$/g, '').replace(/\s+/g, '');
  if (s.startsWith('-')) { neg = true; s = s.slice(1); }
  if (!s || s === '-') return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : 0;
}

const MODULES = [
  { id: 'dashboard', icon: BarChart3, title: 'Tablero Ejecutivo', desc: 'Centro de inteligencia financiera, KPIs interactivos, cascada de equilibrio y matriz de 22 recursos.' },
  { id: 'inteligencia-caja', icon: Activity, title: 'Inteligencia de Caja (CFO)', desc: 'Sistema determinístico de cierre fiscal 2026: rezago CxP/Reservas, 15 validaciones y pruebas de estrés.' },
  { id: 'caja-hoy', icon: Coins, title: 'Caja HOY', desc: 'Conciliación presupuestal y tesoral, 85 cuentas bancarias, cobertura de obligaciones y disponibilidad.' },
  { id: 'presupuesto-comparativo', icon: Scale, title: 'Comparación 2025–2027', desc: 'Análisis estructural 2025–2026 frente al Proyecto de Presupuesto 2027 ($523.290 M sin UNISALUD).' },
  { id: 'predictive', icon: TrendingUp, title: 'Proyección Financiera', desc: 'Simulador interactivo, modelos econométricos y escenarios de sensibilidad R20/R10.5.' },
  { id: 'multiyear', icon: Layers, title: 'Proyección Multivigencia', desc: 'Simulación presupuestal de mediano y largo plazo (1 a 20 años) con indexadores IPC e ICES DANE.' },
  { id: 'historical', icon: LineChart, title: 'Histórico Financiero', desc: 'Evolución histórica de ingresos y gastos en vigencias anteriores.' },
  { id: 'nomina', icon: Users, title: 'Nómina (2.1.1)', desc: 'Análisis de planta permanente, docentes ocasionales, catedráticos y prestaciones.' },
  { id: 'posgrados', icon: GraduationCap, title: 'Posgrados (R31)', desc: 'Matrículas de posgrado, sensibilidad regla del 40% VAFI y programas académicos.' },
  { id: 'budget', icon: Wallet, title: 'Costeo de Programa', desc: 'Estudio de viabilidad, simulador de matrícula, docentes y punto de equilibrio.' },
  { id: 'poa', icon: Layers, title: 'POA (Disponible)', desc: 'Control del Plan Operativo Anual 2026, solicitudes y disponibilidad por unidad.' },
  { id: 'insights', icon: Sparkles, title: 'Insights y Alertas', desc: 'Alertas financieras proactivas, reaforos requeridos y seguimiento de riesgos.' },
  { id: 'calendar', icon: Calendar, title: 'Calendario Fiscal', desc: 'Cronograma institucional 2026–2027 de cierres, rezago, PAC y reportes SIAF.' },
  { id: 'reports', icon: FileText, title: 'Reportes y Exportación', desc: 'Informes ejecutivos listos para exportar en PDF, Excel y CSV.' },
  { id: 'repository', icon: FolderOpen, title: 'Repositorio', desc: 'Documentos y anexos presupuestales en Google Drive institucional.' },
  { id: 'assistant', icon: Bot, title: 'CENTAVITO IA', desc: 'Copiloto financiero determinístico con 18 herramientas, RAG normativo y soporte de voz.' },
  { id: 'settings', icon: Settings, title: 'Configuración', desc: 'Carga de fuentes CSV, fecha de corte y panel de observabilidad IA.' },
];

const fmtM = (n: number) => `$${(n / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })}M`;

export function CoverScreen({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [activeFeature, setActiveFeature] = useState(0);
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('vafi_theme') === 'light' ? 'light' : 'dark'
  );

  // Carga ligera en vivo desde Resumen Hoy.csv (sin importar JSON de 2,7 MB al bundle inicial)
  const [liveTotals, setLiveTotals] = useState(VERIFIED_RESUMEN_HOY_FALLBACK);

  useEffect(() => {
    let cancelled = false;
    fetch('/data/cashflow_intelligence/Resumen%20Hoy.csv')
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((text) => {
        const lines = text.replace(/^\ufeff/, '').split(/\r?\n/).slice(1);
        let count = 0;
        let aforo = 0;
        let recaudo = 0;
        let compromiso = 0;
        let pago = 0;
        let caja = 0;
        let r32Aforo = 0;
        let r32Recaudo = 0;
        let r32Disp = 0;
        for (const ln of lines) {
          if (!ln.trim()) continue;
          const cols = ln.split(';');
          const rec = (cols[0] || '').trim();
          if (!rec) continue;
          count += 1;
          const vRec = parseCopLight(cols[1] || '');
          const vAfo = parseCopLight(cols[2] || '');
          const vCom = parseCopLight(cols[3] || '');
          const vPag = parseCopLight(cols[4] || '');
          const vDis = parseCopLight(cols[7] || '');
          const vCaj = parseCopLight(cols[8] || '');
          recaudo += vRec;
          aforo += vAfo;
          compromiso += vCom;
          pago += vPag;
          caja += vCaj;
          if (rec.startsWith('32-')) {
            r32Aforo = vAfo;
            r32Recaudo = vRec;
            r32Disp = vDis;
          }
        }
        if (!cancelled && count > 0) {
          setLiveTotals({
            recursosCount: count,
            aforo,
            recaudo,
            compromiso,
            pago,
            caja,
            pctRecaudo: aforo > 0 ? (recaudo / aforo) * 100 : 0,
            r32Aforo,
            r32Recaudo,
            r32Disp,
          });
        }
      })
      .catch(() => {
        // Mantiene VERIFIED_RESUMEN_HOY_FALLBACK conciliado
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const features = [
    {
      title: 'Control de Caja y Cierre Fiscal en Tiempo Real',
      desc: 'Conciliación exacta entre Resumen Hoy, Ingresos Flujo(1) y Gastos Flujo(1) con alertas automáticas de liquidez, rezago (CxP/Reservas) y reaforos.',
    },
    {
      title: 'Escenarios Predictivos y Sensibilidad',
      desc: 'Simule variaciones de recaudo, nómina de diciembre, inversión y regla del 40% en R31 Posgrados con actualización dinámica inmediata.',
    },
    {
      title: 'Desglose Jerárquico de 22 Fuentes Oficiales',
      desc: 'Drill-down desde consolidado institucional hasta macro-categoría, recurso, unidad ejecutora y rubro CCP con exportación CSV y Excel.',
    },
  ];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('vafi_theme', theme);
  }, [theme]);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [features.length]);

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col relative overflow-x-hidden selection:bg-[#ffcc29] selection:text-black">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#ffcc29]/5 blur-[160px] pointer-events-none z-0" />
      <div className="absolute top-[30%] right-[-10%] w-[40%] h-[40%] rounded-full bg-[#38bdf8]/5 blur-[180px] pointer-events-none z-0" />

      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-background/85 border-b border-white/10 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="https://raw.githubusercontent.com/fabiancho0724/VAFI-Reporte-Financiero/7601e17bbde30e0381cc947ff62d9345b0ec3853/uptc-blanco%20(1).png"
              alt="Logo UPTC"
              className="h-9 object-contain"
            />
            <div className="w-[1px] h-6 bg-white/10 hidden sm:block" />
            <span className="text-sm font-mono font-bold tracking-widest text-[#ffcc29] uppercase hidden sm:block">
              VAFI 3.0 · UPTC
            </span>
          </div>

          <nav aria-label="Accesos rápidos de portada" className="hidden md:flex items-center gap-5">
            <button type="button" onClick={() => onNavigate('dashboard')} className="text-xs font-mono text-on-surface-variant hover:text-white transition-colors uppercase tracking-wider cursor-pointer">
              Tablero
            </button>
            <button type="button" onClick={() => onNavigate('inteligencia-caja')} className="text-xs font-mono text-[#38bdf8] font-bold hover:text-white transition-colors uppercase tracking-wider cursor-pointer">
              Inteligencia Caja
            </button>
            <button type="button" onClick={() => onNavigate('caja-hoy')} className="text-xs font-mono text-[#ffcc29] font-bold hover:text-white transition-colors uppercase tracking-wider cursor-pointer">
              Caja HOY
            </button>
            <button type="button" onClick={() => onNavigate('presupuesto-comparativo')} className="text-xs font-mono text-on-surface-variant hover:text-white transition-colors uppercase tracking-wider cursor-pointer">
              Presupuesto 25–27
            </button>
            <button type="button" onClick={() => onNavigate('assistant')} className="text-xs font-mono text-on-surface-variant hover:text-white transition-colors uppercase tracking-wider cursor-pointer">
              CENTAVITO IA
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={15} className="text-amber-300" /> : <Moon size={15} className="text-sky-600" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-5 py-2.5 bg-[#ffcc29] text-black rounded-xl font-bold text-xs font-mono uppercase tracking-wider hover:bg-amber-400 transition-all shadow-[0_4px_20px_rgba(255,204,41,0.2)] cursor-pointer"
            >
              Ingresar
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 flex flex-col z-10 space-y-20">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center pt-4">
          <div className="lg:col-span-7 flex flex-col space-y-7 text-left">
            <div className="inline-flex items-center gap-2 self-start bg-white/5 border border-white/10 px-4 py-1.5 rounded-full">
              <Sparkles size={14} className="text-[#ffcc29]" />
              <span className="text-[10px] font-mono text-on-surface uppercase tracking-widest font-bold">
                Plataforma de Inteligencia Financiera Institucional · UPTC
              </span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-display font-extrabold tracking-tight text-white leading-[1.1] max-w-2xl">
              Control Inteligente, <br className="hidden sm:inline" />
              Decisiones <span className="text-[#ffcc29]">Estratégicas</span>
            </h1>

            <p className="text-base sm:text-lg text-on-surface-variant max-w-xl leading-relaxed">
              Consolide, audite, visualice y proyecte el presupuesto y flujo de caja de la Universidad Pedagógica y Tecnológica de Colombia con trazabilidad verificada al peso y soporte cognitivo Centavito 2.0.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-8 py-4 bg-[#ffcc29] text-black rounded-2xl font-bold text-sm font-mono uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-amber-400 transition-all shadow-[0_8px_30px_rgba(255,204,41,0.2)] cursor-pointer"
              >
                Ingresar al Tablero
                <ArrowRight size={18} />
              </button>

              <a
                href="#modules-section"
                className="px-8 py-4 bg-white/5 text-white border border-white/10 rounded-2xl font-bold text-sm font-mono uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-white/10 transition-all"
              >
                Explorar Módulos
              </a>
            </div>

            <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-6 text-left">
              <div>
                <span className="text-2xl font-bold font-mono text-white tracking-tight num-tabular">
                  {liveTotals.pctRecaudo.toFixed(1)}%
                </span>
                <span className="text-[10px] text-on-surface-variant block uppercase tracking-wider font-mono mt-1">
                  Ejecución Recaudo
                </span>
              </div>
              <div>
                <span className="text-2xl font-bold font-mono text-white tracking-tight num-tabular">
                  {liveTotals.recursosCount}
                </span>
                <span className="text-[10px] text-on-surface-variant block uppercase tracking-wider font-mono mt-1">
                  Recursos Conciliados
                </span>
              </div>
              <div>
                <span className="text-2xl font-bold font-mono text-white tracking-tight">3 Fuentes</span>
                <span className="text-[10px] text-on-surface-variant block uppercase tracking-wider font-mono mt-1">
                  Corte Dic 2026
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-[#ffcc29]/10 to-cyan-500/10 rounded-[32px] blur-2xl z-0 scale-95 pointer-events-none" />
            <div className="relative glass-card rounded-[32px] border border-white/10 p-2 overflow-hidden shadow-2xl z-10 w-full max-w-[450px]">
              <img
                src="/financial_hero.png"
                alt="VAFI Analítica Financiera UPTC"
                className="w-full h-auto object-cover rounded-[24px] shadow-2xl"
              />
            </div>
          </div>
        </section>

        {/* BANNER DE CIFRAS REALES CONCILIADAS (CORTE DICIEMBRE 2026) */}
        <section className="glass-card rounded-[28px] border border-white/10 p-6 md:p-8 relative overflow-hidden shadow-xl">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 bg-[#4ade80]/10 text-[#4ade80] px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest mb-2 border border-[#4ade80]/30">
                Corte Oficial Diciembre 2026 · 3 Fuentes Conciliadas
              </span>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Ejecución Consolidada Vigente (Resumen Hoy · Excl. UNISALUD)
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Aforo vigente {fmtM(liveTotals.aforo)} · Conciliado en vivo con Ingresos Flujo(1) y Gastos Flujo(1).
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto shrink-0 lg:border-l border-white/10 lg:pl-6">
              <div className="bg-white/5 px-4 py-3 rounded-xl border border-white/10">
                <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-mono block">Recaudo Real</span>
                <span className="text-lg font-bold font-mono text-[#4ade80] num-tabular">{fmtM(liveTotals.recaudo)}</span>
              </div>
              <div className="bg-white/5 px-4 py-3 rounded-xl border border-white/10">
                <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-mono block">Compromisos</span>
                <span className="text-lg font-bold font-mono text-[#ffcc29] num-tabular">{fmtM(liveTotals.compromiso)}</span>
              </div>
              <div className="bg-white/5 px-4 py-3 rounded-xl border border-white/10">
                <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-mono block">Pago Efectivo</span>
                <span className="text-lg font-bold font-mono text-[#38bdf8] num-tabular">{fmtM(liveTotals.pago)}</span>
              </div>
              <div className="bg-white/5 px-4 py-3 rounded-xl border border-white/10">
                <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-mono block">Caja Teórica</span>
                <span className="text-lg font-bold font-mono text-white num-tabular">{fmtM(liveTotals.caja)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* BENEFICIOS CLAVE */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-[24px] p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-[#ffcc29]/15 text-[#ffcc29] flex items-center justify-center mb-5">
              <Database size={20} />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Fuente Única de Verdad</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Motor determinístico que concilia al peso las 3 fuentes institucionales, separa recursos del balance y bloquea inconsistencias.
            </p>
          </div>

          <div className="glass-card rounded-[24px] p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-[#38bdf8]/15 text-[#38bdf8] flex items-center justify-center mb-5">
              <TrendingUp size={20} />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Analítica y Simulación Interactiva</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Gráficos interactivos con drill-down, cross-filtering, exportación CSV/Excel/PNG y simuladores de cierre y sensibilidad presupuestal.
            </p>
          </div>

          <div className="glass-card rounded-[24px] p-6 border border-white/10">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-300 flex items-center justify-center mb-5">
              <Sparkles size={20} />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Centavito 2.0 Integrado</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Copiloto contextual con 18 herramientas determinísticas, base normativa UPTC, comandos de voz y navegación directa a módulos.
            </p>
          </div>
        </section>

        {/* MÓDULOS DE LA PLATAFORMA (ACCESIBLES POR TECLADO) */}
        <section id="modules-section" className="space-y-8 scroll-mt-20">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <h2 className="text-3xl font-display font-extrabold text-white">Módulos de la Plataforma</h2>
            <p className="text-sm text-on-surface-variant">
              Acceso directo a los 17 módulos especializados de gestión presupuestal, tesorería, proyección y control.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {MODULES.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="group relative glass-card p-5 text-left cursor-pointer overflow-hidden transition-all duration-200 hover:border-[#ffcc29]/40 hover:-translate-y-1 flex flex-col"
              >
                <div className="absolute top-0 left-0 w-[3px] h-0 bg-[#ffcc29] transition-all duration-200 group-hover:h-full" />
                <div className="flex justify-between items-start mb-3.5 w-full">
                  <div className="p-2.5 bg-white/5 rounded-xl text-on-surface-variant group-hover:bg-[#ffcc29] group-hover:text-black transition-all">
                    <mod.icon size={19} />
                  </div>
                  <ArrowRight
                    size={16}
                    className="text-on-surface-variant/40 group-hover:text-[#ffcc29] group-hover:translate-x-0.5 transition-all"
                  />
                </div>
                <h3 className="text-base font-bold text-white mb-1">{mod.title}</h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">{mod.desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* SHOWCASE CENTAVITO CON CIFRAS 100% REALES DE RESUMEN HOY */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center glass-card rounded-[32px] p-8 lg:p-12 relative overflow-hidden">
          <div className="lg:col-span-5 flex flex-col space-y-5">
            <span className="text-[10px] font-mono text-[#ffcc29] font-bold uppercase tracking-wider">
              Seguridad, Trazabilidad y Control
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
              Gestión Financiera Universitaria de Precisión
            </h2>

            <div className="space-y-3">
              {features.map((feat, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveFeature(idx)}
                  className={`w-full text-left p-4 rounded-2xl cursor-pointer border transition-all ${
                    activeFeature === idx
                      ? 'bg-white/5 border-white/15 shadow-lg'
                      : 'bg-transparent border-transparent hover:bg-white/5'
                  }`}
                >
                  <div className="flex gap-3">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        activeFeature === idx ? 'bg-[#ffcc29] text-black' : 'bg-white/10 text-on-surface-variant'
                      }`}
                    >
                      <CheckCircle size={12} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{feat.title}</h3>
                      {activeFeature === idx && (
                        <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">{feat.desc}</p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 flex justify-center">
            <div className="w-full max-w-[520px] glass-card rounded-2xl border border-white/15 p-5 shadow-2xl space-y-3.5">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="text-[10px] font-mono text-purple-300 uppercase tracking-wider font-bold">
                  CENTAVITO 2.0 · DATO VERIFICADO
                </span>
              </div>

              <div className="bg-white/5 p-3 rounded-xl border border-white/10 font-mono text-xs text-white">
                <span className="text-[9px] text-[#ffcc29] uppercase font-bold block mb-1">CONSULTA</span>
                «¿Cuál es el estado real del recurso 32-Extensión en Resumen Hoy?»
              </div>

              <div className="bg-white/5 p-4 rounded-xl border border-white/10 text-xs text-on-surface leading-relaxed space-y-2">
                <span className="text-[9px] text-purple-300 uppercase font-bold font-mono block">
                  RESPUESTA DETERMINÍSTICA (RESUMEN HOY · DIC 2026)
                </span>
                <p>
                  El recurso <strong className="text-[#ffcc29]">32-Extensión</strong> registra un aforo vigente de{' '}
                  <strong className="text-white num-tabular">{fmtM(liveTotals.r32Aforo)}</strong> y un recaudo acumulado de{' '}
                  <strong className="text-[#4ade80] num-tabular">{fmtM(liveTotals.r32Recaudo)}</strong> (exceso sobre aforo sujeto a reaforo formal CSU), con disponibilidad hoy de{' '}
                  <strong className="text-sky-300 num-tabular">{fmtM(liveTotals.r32Disp)}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('assistant')}
                  className="text-[11px] font-mono text-sky-300 hover:underline inline-flex items-center gap-1 cursor-pointer pt-1"
                >
                  Abrir Centavito 2.0 y consultar en vivo <ArrowRight size={12} />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-auto border-t border-white/10 bg-background">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <img
              src="https://raw.githubusercontent.com/fabiancho0724/VAFI-Reporte-Financiero/7601e17bbde30e0381cc947ff62d9345b0ec3853/uptc-blanco%20(1).png"
              alt="Logo UPTC"
              className="h-8 object-contain opacity-80"
            />
            <span className="text-xs font-mono text-on-surface-variant uppercase tracking-widest">
              VAFI 3.0 · UPTC
            </span>
          </div>
          <div className="text-center md:text-right font-mono text-[11px] text-on-surface-variant">
            <p>© Fabián L. Cely – VAFI – Universidad Pedagógica y Tecnológica de Colombia</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
