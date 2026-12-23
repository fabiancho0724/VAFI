import React, { Component, ErrorInfo, lazy, ReactNode, Suspense, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { CoverScreen } from './screens/CoverScreen';
import { applyThemePreference, getStoredThemePreference, subscribeThemeChanges } from './lib/theme';

// Code-splitting por ruta (VAFI 3.0 — 100% rutas cubiertas en React.lazy)
const DashboardScreen = lazy(() => import('./screens/DashboardScreen').then((m) => ({ default: m.DashboardScreen })));
const PredictiveScreen = lazy(() => import('./screens/PredictiveScreen').then((m) => ({ default: m.PredictiveScreen })));
const MultiYearProjectionScreen = lazy(() => import('./screens/MultiYearProjectionScreen').then((m) => ({ default: m.MultiYearProjectionScreen })));
const HistoricalScreen = lazy(() => import('./screens/HistoricalScreen').then((m) => ({ default: m.HistoricalScreen })));
const ProgramCostingScreen = lazy(() => import('./screens/ProgramCostingScreen').then((m) => ({ default: m.ProgramCostingScreen })));
const BudgetScreen = lazy(() => import('./screens/BudgetScreen').then((m) => ({ default: m.BudgetScreen })));
const CalendarScreen = lazy(() => import('./screens/CalendarScreen').then((m) => ({ default: m.CalendarScreen })));
const InsightsScreen = lazy(() => import('./screens/InsightsScreen').then((m) => ({ default: m.InsightsScreen })));
const SettingsScreen = lazy(() => import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const RepositoryScreen = lazy(() => import('./screens/RepositoryScreen').then((m) => ({ default: m.RepositoryScreen })));
const ExportReportScreen = lazy(() => import('./screens/ExportReportScreen').then((m) => ({ default: m.ExportReportScreen })));
const NominaScreen = lazy(() => import('./screens/NominaScreen').then((m) => ({ default: m.NominaScreen })));
const PosgradosScreen = lazy(() => import('./screens/PosgradosScreen').then((m) => ({ default: m.PosgradosScreen })));
const Posgrados360Screen = lazy(() => import('./screens/Posgrados360Screen').then((m) => ({ default: m.Posgrados360Screen })));
const HorasCatedraScreen = lazy(() => import('./screens/HorasCatedraScreen').then((m) => ({ default: m.HorasCatedraScreen })));
const AssistantScreen = lazy(() => import('./screens/AssistantScreen').then((m) => ({ default: m.AssistantScreen })));
const CashFlowScreen = lazy(() => import('./screens/CashFlowScreen').then((m) => ({ default: m.CashFlowScreen })));
const ExecutiveReportScreen = lazy(() => import('./screens/ExecutiveReportScreen').then((m) => ({ default: m.ExecutiveReportScreen })));
const PoaScreen = lazy(() => import('./screens/PoaScreen').then((m) => ({ default: m.PoaScreen })));
const CajaHoyScreen = lazy(() => import('./screens/CajaHoyScreen').then((m) => ({ default: m.CajaHoyScreen })));
const PresupuestoComparativoScreen = lazy(() => import('./screens/PresupuestoComparativoScreen').then((m) => ({ default: m.PresupuestoComparativoScreen })));
const CashFlowIntelligenceScreen = lazy(() => import('./screens/CashFlowIntelligenceScreen').then((m) => ({ default: m.CashFlowIntelligenceScreen })));

export const VALID_SCREENS: Record<string, string> = {
  cover: 'Portada Institucional',
  dashboard: 'Tablero Ejecutivo',
  'caja-hoy': 'Informe de Caja Hoy',
  'inteligencia-caja': 'Inteligencia de Caja (Cierre 2026)',
  'informe-flujo-caja': 'Informes y Derecho de Petición',
  predictive: 'Proyección Financiera',
  multiyear: 'Proyección Multivigencia',
  cashflow: 'Flujo de Caja',
  tesoreria: 'Tesorería',
  'informe-gerencial': 'Informe Gerencial',
  insights: 'Insights Predictivos',
  poa: 'POA (Disponible)',
  presupuesto: 'Presupuesto',
  'presupuesto-comparativo': 'Comparación Presupuesto 2025–2027',
  historical: 'Histórico Financiero',
  budget: 'Costeo de Programa',
  calendar: 'Calendario Fiscal',
  settings: 'Configuración y Admin IA',
  repository: 'Repositorio Documental',
  reports: 'Reportes y Exportación',
  nomina: 'Nómina Institucional',
  posgrados: 'Posgrados (R31)',
  'simulador-posgrados': 'Simulador de Posgrados (360°)',
  catedra: 'Horas Cátedra',
  assistant: 'CENTAVITO IA',
};

function getInitialScreenFromHash(): string {
  if (typeof window === 'undefined') return 'cover';
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  return hash && VALID_SCREENS[hash] ? hash : 'cover';
}

function ModuleLoadingFallback() {
  return (
    <div
      className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-slate-300"
      role="status"
      aria-live="polite"
    >
      <div className="w-10 h-10 rounded-full border-2 border-[#ffcc29]/30 border-t-[#ffcc29] animate-spin" />
      <p className="text-xs font-mono text-on-surface-variant">Cargando módulo financiero VAFI UPTC...</p>
    </div>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error.message, errorInfo.componentStack?.slice(0, 200));
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-on-surface flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md glass-card border border-rose-500/30 rounded-3xl p-8 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto text-xl font-bold">
              !
            </div>
            <h2 className="text-xl font-bold text-white">Se presentó un error en la vista</h2>
            <p className="text-xs text-on-surface-variant font-mono text-left bg-black/40 p-3 rounded-xl border border-white/10 overflow-x-auto max-h-32">
              {this.state.error?.message || 'Error de renderizado'}
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  window.location.hash = 'dashboard';
                  window.location.reload();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#ffcc29] hover:bg-amber-400 text-black font-bold text-xs transition-colors cursor-pointer"
              >
                Volver al Tablero
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<string>(getInitialScreenFromHash);

  useEffect(() => {
    // Restaurar preferencia de tema (claro / oscuro / sistema) al arrancar en cualquier ruta
    applyThemePreference(getStoredThemePreference());
    return subscribeThemeChanges(() => {});
  }, []);

  useEffect(() => {
    const label = VALID_SCREENS[currentScreen] || 'Plataforma Financiera';
    document.title = `VAFI UPTC — ${label}`;
    if (typeof window !== 'undefined') {
      const expected = currentScreen === 'cover' ? '' : `#${currentScreen}`;
      if (window.location.hash !== expected) {
        window.history.replaceState(null, '', expected || window.location.pathname);
      }
    }
  }, [currentScreen]);

  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialScreenFromHash();
      setCurrentScreen(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (screen: string) => {
    const target = VALID_SCREENS[screen] ? screen : 'dashboard';
    setCurrentScreen(target);
    if (typeof window !== 'undefined') {
      const nextHash = target === 'cover' ? '' : `#${target}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash || window.location.pathname);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (currentScreen === 'cover') {
    return <CoverScreen onNavigate={handleNavigate} />;
  }

  return (
    <ErrorBoundary>
      <Layout currentScreen={currentScreen} onNavigate={handleNavigate}>
        <Suspense fallback={<ModuleLoadingFallback />}>
          {currentScreen === 'dashboard' && <DashboardScreen onNavigate={handleNavigate} />}
          {currentScreen === 'caja-hoy' && <CajaHoyScreen onNavigate={handleNavigate} />}
          {currentScreen === 'inteligencia-caja' && (
            <CashFlowIntelligenceScreen key="inteligencia" initialTab="sec_a" />
          )}
          {currentScreen === 'informe-flujo-caja' && (
            <CashFlowIntelligenceScreen key="informe-institucional" initialTab="t13_informe" />
          )}
          {currentScreen === 'predictive' && <PredictiveScreen onNavigate={handleNavigate} />}
          {currentScreen === 'multiyear' && <MultiYearProjectionScreen onNavigate={handleNavigate} />}
          {(currentScreen === 'cashflow' || currentScreen === 'tesoreria') && (
            <CashFlowScreen
              initialTab={currentScreen === 'tesoreria' ? 'tesoreria' : undefined}
              onNavigate={handleNavigate}
            />
          )}
          {currentScreen === 'informe-gerencial' && <ExecutiveReportScreen onNavigate={handleNavigate} />}
          {currentScreen === 'insights' && <InsightsScreen onNavigate={handleNavigate} />}
          {currentScreen === 'poa' && <PoaScreen onNavigate={handleNavigate} />}
          {currentScreen === 'presupuesto' && <BudgetScreen onNavigate={handleNavigate} />}
          {currentScreen === 'presupuesto-comparativo' && (
            <PresupuestoComparativoScreen onNavigate={handleNavigate} />
          )}
          {currentScreen === 'historical' && <HistoricalScreen onNavigate={handleNavigate} />}
          {currentScreen === 'budget' && <ProgramCostingScreen onNavigate={handleNavigate} />}
          {currentScreen === 'calendar' && <CalendarScreen onNavigate={handleNavigate} />}
          {currentScreen === 'settings' && <SettingsScreen onNavigate={handleNavigate} />}
          {currentScreen === 'repository' && <RepositoryScreen onNavigate={handleNavigate} />}
          {currentScreen === 'reports' && <ExportReportScreen onNavigate={handleNavigate} />}
          {currentScreen === 'nomina' && <NominaScreen onNavigate={handleNavigate} />}
          {currentScreen === 'posgrados' && <PosgradosScreen onNavigate={handleNavigate} />}
          {currentScreen === 'simulador-posgrados' && <Posgrados360Screen onNavigate={handleNavigate} />}
          {currentScreen === 'catedra' && <HorasCatedraScreen onNavigate={handleNavigate} />}
          {currentScreen === 'assistant' && <AssistantScreen onNavigate={handleNavigate} />}
        </Suspense>
      </Layout>
    </ErrorBoundary>
  );
}
