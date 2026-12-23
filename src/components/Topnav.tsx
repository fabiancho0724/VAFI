import { useState, useEffect, useMemo, useRef } from 'react';
import { cn } from '../lib/utils';
import { Bot, Calendar, ChevronRight, Home, Menu, Moon, Search, Sun, Upload } from 'lucide-react';
import { NAV_ITEM_BY_SCREEN } from './Sidebar';
import { applyThemePreference, getStoredThemePreference, resolveTheme, subscribeThemeChanges } from '../lib/theme';

interface TopnavProps {
  isPinned: boolean;
  currentScreen: string;
  onNavigate: (s: string) => void;
  onOpenCentavito?: () => void;
  onOpenMobileMenu?: () => void;
}

const GLOBAL_SEARCH_ITEMS: { label: string; category: string; target: string; keywords: string }[] = [
  { label: 'Tablero Ejecutivo Institucional', category: 'Módulo', target: 'dashboard', keywords: 'tablero inicio kpi resumen dashboard equilibrio ingresos gastos' },
  { label: 'Inteligencia de Caja — Cierre Fiscal 2026 (Secciones A–H)', category: 'Módulo', target: 'inteligencia-caja', keywords: 'flujo caja cierre rezago cxp reservas reaforos nomina 76000' },
  { label: 'Complemento Derecho de Petición (Oficio 2 dic · 16 Numerales)', category: 'Informe', target: 'informe-flujo-caja', keywords: 'derecho peticion numeral 5 10 11 conciliacion 3550 informe' },
  { label: 'Informe de Caja Hoy', category: 'Módulo', target: 'caja-hoy', keywords: 'caja hoy bancos tesoreria disponibilidad' },
  { label: 'Comparación del Presupuesto 2025–2026–2027', category: 'Módulo', target: 'presupuesto-comparativo', keywords: 'comparacion presupuesto 2025 2026 2027 cps posgrados 523290' },
  { label: 'Proyección Financiera y Gratuidad R10.5', category: 'Módulo', target: 'predictive', keywords: 'proyeccion gratuidad 10.5 r20 arima 2027' },
  { label: 'Proyección Multivigencia (1–20 años IPC/ICES)', category: 'Módulo', target: 'multiyear', keywords: 'multivigencia largo plazo ices ipc 2027 2030' },
  { label: 'Presupuesto General', category: 'Módulo', target: 'presupuesto', keywords: 'presupuesto rubros apropiacion' },
  { label: 'Posgrados (Recurso R31 y Regla del 40%)', category: 'Módulo', target: 'posgrados', keywords: 'posgrados r31 40% facultades matriculas acuerdo 007' },
  { label: 'Simulador de Posgrados — VAFI Posgrados 360°', category: 'Laboratorio', target: 'simulador-posgrados', keywords: 'simulador posgrados 360 vbci vcap iaep creditos elasticidad monte carlo 41000 van pareto smlmv' },
  { label: 'Nómina Institucional (2.1.1)', category: 'Módulo', target: 'nomina', keywords: 'nomina personal 2.1.1 salarios primas prestaciones' },
  { label: 'Horas Cátedra (Acuerdo 015 de 2009)', category: 'Módulo', target: 'catedra', keywords: 'catedra escalafon acuerdo 015 docentes' },
  { label: 'Costeo de Programa Académico', category: 'Módulo', target: 'budget', keywords: 'costeo programa punto equilibrio matricula' },
  { label: 'Plan Operativo Anual — POA Disponible', category: 'Módulo', target: 'poa', keywords: 'poa disponible solicitudes unidades' },
  { label: 'Tesorería y Flujo de Caja Histórico', category: 'Módulo', target: 'cashflow', keywords: 'tesoreria bancos conciliacion' },
  { label: 'Histórico Financiero', category: 'Módulo', target: 'historical', keywords: 'historico gastos ingresos series' },
  { label: 'Informe Gerencial Ejecutivo', category: 'Informe', target: 'informe-gerencial', keywords: 'informe gerencial consejo superior' },
  { label: 'Insights Predictivos y Alertas', category: 'Analítica', target: 'insights', keywords: 'insights alertas riesgos predictivo' },
  { label: 'Calendario Fiscal UPTC 2026–2027', category: 'Planeación', target: 'calendar', keywords: 'calendario fiscal cierres fechas vencimientos' },
  { label: 'Reportes y Exportación PDF/Excel', category: 'Informe', target: 'reports', keywords: 'reportes exportar pdf excel csv' },
  { label: 'Repositorio Documental (Drive)', category: 'Archivo', target: 'repository', keywords: 'repositorio drive archivos documentos' },
  { label: 'Centavito IA (Pantalla Completa)', category: 'IA', target: 'assistant', keywords: 'centavito centavo ia chat asistente voz' },
  { label: 'Configuración, Carga CSV y Observabilidad IA', category: 'Admin', target: 'settings', keywords: 'configuracion admin observabilidad telemetria cargar csv' },
  { label: 'Recurso R10.5 — Política de Gratuidad (Alerta Déficit)', category: 'Recurso', target: 'inteligencia-caja', keywords: '10.5 r10.5 gratuidad men deficit' },
  { label: 'Recurso R15 — Regalías SGR ($480 M)', category: 'Recurso', target: 'inteligencia-caja', keywords: '15 r15 regalias sgr 480' },
  { label: 'Recurso R16.0 — Aportes Inversión (Alerta Déficit)', category: 'Recurso', target: 'inteligencia-caja', keywords: '16.0 r16.0 inversion deficit' },
  { label: 'Recurso R34 — Convenios sin Derechos (Acuerdo 060/2017)', category: 'Recurso', target: 'inteligencia-caja', keywords: '34 r34 convenios sin derechos acuerdo 060 deficit' },
];

export function Topnav({
  isPinned,
  currentScreen,
  onNavigate,
  onOpenCentavito,
  onOpenMobileMenu,
}: TopnavProps) {
  const [fechaCorte, setFechaCorte] = useState<string>(
    () => localStorage.getItem('vafi_fechaCorte') || 'Diciembre 2026 (3 Fuentes)'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => resolveTheme(getStoredThemePreference()));
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return subscribeThemeChanges((_pref, resolved) => setTheme(resolved));
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyThemePreference(next);
  };

  useEffect(() => {
    const updateFecha = () => {
      const saved = localStorage.getItem('vafi_fechaCorte');
      if (saved) setFechaCorte(saved);
    };
    updateFecha();
    window.addEventListener('storage', updateFecha);
    return () => window.removeEventListener('storage', updateFecha);
  }, []);

  // Atajo de teclado Ctrl/Cmd + K para buscador global
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    if (!q) return GLOBAL_SEARCH_ITEMS.slice(0, 6);
    return GLOBAL_SEARCH_ITEMS.filter(
      (it) =>
        it.label.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').includes(q) ||
        it.keywords.includes(q)
    ).slice(0, 8);
  }, [searchQuery]);

  const activeNav = NAV_ITEM_BY_SCREEN[currentScreen];

  return (
    <header
      className={cn(
        'fixed top-0 right-0 left-0 h-16 bg-background/90 backdrop-blur-md flex justify-between items-center px-4 md:px-6 z-30 transition-all duration-200 print:hidden border-b border-white/10',
        isPinned ? 'md:left-64' : 'md:left-20'
      )}
    >
      <div className="flex items-center gap-3 md:gap-4 flex-1 min-w-0">
        {/* Botón hamburguesa en móviles */}
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú de navegación"
            className="md:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white cursor-pointer shrink-0"
          >
            <Menu size={18} />
          </button>
        )}

        {/* Breadcrumbs institucionales */}
        <nav aria-label="Ruta de navegación" className="hidden sm:flex items-center gap-1.5 text-xs font-mono min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('cover')}
            aria-label="Inicio VAFI"
            className="text-on-surface-variant hover:text-[#ffcc29] transition-colors cursor-pointer shrink-0"
          >
            <Home size={14} />
          </button>
          <ChevronRight size={12} className="text-on-surface-variant/60 shrink-0" />
          <span className="text-on-surface-variant truncate hidden xl:inline">
            {activeNav?.group || 'VAFI UPTC'}
          </span>
          <ChevronRight size={12} className="text-on-surface-variant/60 shrink-0 hidden xl:inline" />
          <span className="font-bold text-white truncate">
            {activeNav?.label || currentScreen}
          </span>
        </nav>

        {/* Fecha de corte oficial */}
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 transition-all cursor-pointer shrink-0"
          title="Configurar fecha de corte u observabilidad IA"
        >
          <Calendar size={13} className="text-[#ffcc29]" />
          <span className="text-[11px] font-mono font-bold text-[#ffcc29] truncate max-w-[165px]">
            {fechaCorte}
          </span>
        </button>

        {/* Buscador global funcional con Ctrl+K */}
        <div className="relative hidden lg:block w-72 xl:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-3.5 h-3.5" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setSearchOpen(false);
                searchInputRef.current?.blur();
              }
              if (e.key === 'Enter' && searchResults.length > 0) {
                onNavigate(searchResults[0].target);
                setSearchQuery('');
                setSearchOpen(false);
              }
            }}
            placeholder="Buscar módulo o recurso (⌘K)..."
            aria-label="Búsqueda global VAFI"
            className="w-full bg-white/5 border border-white/10 rounded-full pl-9 pr-12 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#ffcc29] text-on-surface"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-on-surface-variant pointer-events-none">
            ⌘K
          </kbd>
          {searchOpen && searchResults.length > 0 && (
            <div
              role="listbox"
              aria-label="Resultados de búsqueda global"
              className="absolute top-10 left-0 right-0 bg-[#0b101d] border border-white/15 rounded-2xl shadow-2xl overflow-hidden z-50"
            >
              {searchResults.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onMouseDown={() => {
                    onNavigate(item.target);
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-white/10 flex items-center justify-between gap-2 border-b border-white/5 last:border-0 cursor-pointer"
                >
                  <span className="text-xs text-white font-medium truncate">{item.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono shrink-0">
                    {item.category}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onOpenCentavito && (
          <button
            type="button"
            onClick={onOpenCentavito}
            aria-label="Abrir copiloto financiero Centavito IA"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/35 text-xs font-mono font-bold text-purple-300 transition-all cursor-pointer"
          >
            <Bot size={14} />
            <span className="hidden sm:inline">Centavito IA</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
          title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition-all cursor-pointer"
        >
          {theme === 'dark' ? <Sun size={14} className="text-amber-300" /> : <Moon size={14} className="text-sky-600" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-label="Ir a Administración y Datos"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white transition-all cursor-pointer"
        >
          <Upload size={13} className="text-[#38bdf8]" />
          <span className="hidden sm:inline">Admin</span>
        </button>
      </div>
    </header>
  );
}
