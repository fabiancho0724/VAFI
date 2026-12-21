import { useState, useEffect, useMemo } from 'react';
import { cn } from '../lib/utils';
import { Bot, Calendar, Moon, Search, Sun, Upload } from 'lucide-react';

interface TopnavProps {
  isThin: boolean;
  currentScreen: string;
  onNavigate: (s: string) => void;
  onOpenCentavito?: () => void;
}

const GLOBAL_SEARCH_ITEMS: { label: string; category: string; target: string; keywords: string }[] = [
  { label: 'Inteligencia de Caja — Cierre Fiscal 2026 (Secciones A–H)', category: 'Módulo', target: 'inteligencia-caja', keywords: 'flujo caja cierre rezago cxp reservas reaforos nomina 76000' },
  { label: 'Complemento Derecho de Petición (Oficio 2 dic · 16 Numerales)', category: 'Informe', target: 'informe-flujo-caja', keywords: 'derecho peticion numeral 5 10 11 conciliacion 3550 informe' },
  { label: 'Tablero Ejecutivo Institucional', category: 'Módulo', target: 'dashboard', keywords: 'tablero inicio kpi resumen dashboard' },
  { label: 'Informe de Caja Hoy', category: 'Módulo', target: 'caja-hoy', keywords: 'caja hoy bancos tesoreria disponibilidad' },
  { label: 'Comparación del Presupuesto 2025–2026–2027', category: 'Módulo', target: 'presupuesto-comparativo', keywords: 'comparacion presupuesto 2025 2026 2027 cps posgrados 523290' },
  { label: 'Proyección Financiera y Gratuidad R10.5', category: 'Módulo', target: 'predictive', keywords: 'proyeccion gratuidad 10.5 r20 arima 2027' },
  { label: 'Posgrados (Recurso R31 y Regla del 40%)', category: 'Módulo', target: 'posgrados', keywords: 'posgrados r31 40% facultades matriculas' },
  { label: 'Nómina Institucional (2.1.1)', category: 'Módulo', target: 'nomina', keywords: 'nomina personal 2.1.1 salarios primas prestaciones' },
  { label: 'Horas Cátedra (Acuerdo 015 de 2009)', category: 'Módulo', target: 'catedra', keywords: 'catedra escalafon acuerdo 015 docentes' },
  { label: 'Plan Operativo Anual — POA Disponible', category: 'Módulo', target: 'poa', keywords: 'poa disponible solicitudes unidades' },
  { label: 'Tesorería y Flujo de Caja Histórico', category: 'Módulo', target: 'cashflow', keywords: 'tesoreria bancos conciliacion' },
  { label: 'Histórico Financiero', category: 'Módulo', target: 'historical', keywords: 'historico gastos ingresos series' },
  { label: 'Centavito IA (Pantalla Completa)', category: 'IA', target: 'assistant', keywords: 'centavito centavo ia chat asistente voz' },
  { label: 'Configuración, Carga CSV y Observabilidad IA', category: 'Admin', target: 'settings', keywords: 'configuracion admin observabilidad telemetria cargar csv' },
  { label: 'Recurso R10.5 — Política de Gratuidad (Alerta Déficit)', category: 'Recurso', target: 'inteligencia-caja', keywords: '10.5 r10.5 gratuidad men deficit' },
  { label: 'Recurso R15 — Regalías SGR ($480 M)', category: 'Recurso', target: 'inteligencia-caja', keywords: '15 r15 regalias sgr 480' },
  { label: 'Recurso R16.0 — Aportes Inversión (Alerta Déficit)', category: 'Recurso', target: 'inteligencia-caja', keywords: '16.0 r16.0 inversion deficit' },
  { label: 'Recurso R34 — Convenios sin Derechos (Acuerdo 060/2017)', category: 'Recurso', target: 'inteligencia-caja', keywords: '34 r34 convenios sin derechos acuerdo 060 deficit' },
];

export function Topnav({ isThin, currentScreen, onNavigate, onOpenCentavito }: TopnavProps) {
  const [fechaCorte, setFechaCorte] = useState<string>(
    () => localStorage.getItem('vafi_fechaCorte') || 'Diciembre 2026 (3 Fuentes)'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('vafi_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('vafi_theme', theme);
  }, [theme]);

  useEffect(() => {
    const updateFecha = () => {
      const saved = localStorage.getItem('vafi_fechaCorte');
      if (saved) setFechaCorte(saved);
    };
    updateFecha();
    window.addEventListener('storage', updateFecha);
    return () => window.removeEventListener('storage', updateFecha);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    if (!q) return [];
    return GLOBAL_SEARCH_ITEMS.filter(
      (it) => it.label.toLowerCase().includes(q) || it.keywords.includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  return (
    <header
      className={cn(
        'fixed top-0 right-0 h-16 bg-background/85 backdrop-blur-md flex justify-between items-center px-6 md:px-8 z-30 transition-all duration-300 print:hidden border-b border-white/10',
        isThin ? 'left-20' : 'left-64'
      )}
    >
      <div className="flex items-center gap-4 md:gap-6 flex-1">
        {isThin && <h1 className="text-lg font-bold text-on-surface font-display">VAFI UPTC</h1>}

        {/* Fecha de corte oficial */}
        <button
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 transition-all cursor-pointer shadow-sm group"
          title="Haga clic para configurar fecha de corte u observabilidad IA"
        >
          <Calendar size={14} className="text-[#ffcc29]" />
          <span className="text-[10px] font-mono text-white/70 uppercase tracking-wider font-bold hidden sm:inline">Corte:</span>
          <span className="text-xs font-mono font-bold text-[#ffcc29]">{fechaCorte}</span>
        </button>

        {/* Búsqueda global funcional (Sección 12) */}
        <div className={cn('relative hidden lg:block', isThin ? 'w-72' : 'w-80')}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-4 h-4" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Buscar módulo, recurso (R10.5, R31) o informe..."
            aria-label="Búsqueda global VAFI"
            className="w-full bg-white/5 border border-white/10 rounded-full pl-10 pr-4 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#ffcc29] text-on-surface"
          />
          {searchOpen && searchResults.length > 0 && (
            <div className="absolute top-10 left-0 right-0 bg-[#0b101d] border border-white/15 rounded-2xl shadow-2xl overflow-hidden z-50">
              {searchResults.map((item, idx) => (
                <button
                  key={idx}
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

      <div className="flex items-center gap-2">
        {onOpenCentavito && (
          <button
            onClick={onOpenCentavito}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ffcc29]/15 hover:bg-[#ffcc29]/25 border border-[#ffcc29]/35 text-xs font-mono font-bold text-[#ffcc29] transition-all cursor-pointer"
          >
            <Bot size={14} />
            <span className="hidden sm:inline">Centavito IA</span>
          </button>
        )}

        <button
          onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          aria-label="Cambiar modo oscuro o claro"
          title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition-all cursor-pointer"
        >
          {theme === 'dark' ? <Sun size={14} className="text-amber-300" /> : <Moon size={14} className="text-sky-600" />}
        </button>

        <button
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white transition-all cursor-pointer"
        >
          <Upload size={13} className="text-[#38bdf8]" />
          <span className="hidden sm:inline">Admin & Datos</span>
        </button>
      </div>
    </header>
  );
}
