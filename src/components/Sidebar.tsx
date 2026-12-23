import { useEffect, useState } from 'react';
import { cn } from '../lib/utils';
import {
  LayoutDashboard,
  LineChart,
  BarChart3,
  Wallet,
  Landmark,
  FileText,
  Settings,
  FolderOpen,
  Users,
  GraduationCap,
  Bot,
  Coins,
  Banknote,
  Award,
  Layers,
  Clock,
  Scale,
  BrainCircuit,
  FileCheck2,
  Calendar,
  Sparkles,
  TrendingUp,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';

export interface NavItemDef {
  screen: string;
  label: string;
  group: string;
  icon: any;
}

export const NAV_GROUPS: { title: string; items: NavItemDef[] }[] = [
  {
    title: 'Ejecutivo & Caja',
    items: [
      { screen: 'dashboard', label: 'Tablero', group: 'Ejecutivo & Caja', icon: LayoutDashboard },
      { screen: 'inteligencia-caja', label: 'Inteligencia de Caja', group: 'Ejecutivo & Caja', icon: BrainCircuit },
      { screen: 'caja-hoy', label: 'Informe de Caja', group: 'Ejecutivo & Caja', icon: Banknote },
      { screen: 'cashflow', label: 'Flujo de Caja', group: 'Ejecutivo & Caja', icon: Coins },
      { screen: 'informe-flujo-caja', label: 'Informes Flujo', group: 'Ejecutivo & Caja', icon: FileCheck2 },
    ],
  },
  {
    title: 'Presupuesto & Proyección',
    items: [
      { screen: 'presupuesto', label: 'Presupuesto', group: 'Presupuesto & Proyección', icon: Landmark },
      { screen: 'presupuesto-comparativo', label: 'Comparación 25–27', group: 'Presupuesto & Proyección', icon: Scale },
      { screen: 'predictive', label: 'Proyección Financiera', group: 'Presupuesto & Proyección', icon: BarChart3 },
      { screen: 'multiyear', label: 'Multivigencia', group: 'Presupuesto & Proyección', icon: TrendingUp },
      { screen: 'poa', label: 'POA (Disponible)', group: 'Presupuesto & Proyección', icon: Layers },
      { screen: 'historical', label: 'Histórico', group: 'Presupuesto & Proyección', icon: LineChart },
    ],
  },
  {
    title: 'Personal & Académico',
    items: [
      { screen: 'nomina', label: 'Nómina', group: 'Personal & Académico', icon: Users },
      { screen: 'posgrados', label: 'Posgrados (R31)', group: 'Personal & Académico', icon: GraduationCap },
      { screen: 'simulador-posgrados', label: 'Simulador de Posgrados', group: 'Personal & Académico', icon: Sparkles },
      { screen: 'catedra', label: 'Horas Cátedra', group: 'Personal & Académico', icon: Clock },
      { screen: 'budget', label: 'Costeo Programa', group: 'Personal & Académico', icon: Wallet },
    ],
  },
  {
    title: 'Informes & Planeación',
    items: [
      { screen: 'informe-gerencial', label: 'Informe Gerencial', group: 'Informes & Planeación', icon: Award },
      { screen: 'insights', label: 'Insights IA', group: 'Informes & Planeación', icon: Sparkles },
      { screen: 'reports', label: 'Reportes', group: 'Informes & Planeación', icon: FileText },
      { screen: 'calendar', label: 'Calendario Fiscal', group: 'Informes & Planeación', icon: Calendar },
    ],
  },
  {
    title: 'Copiloto & Admin',
    items: [
      { screen: 'assistant', label: 'CENTAVITO IA', group: 'Copiloto & Admin', icon: Bot },
      { screen: 'repository', label: 'Repositorio', group: 'Copiloto & Admin', icon: FolderOpen },
      { screen: 'settings', label: 'Configuración', group: 'Copiloto & Admin', icon: Settings },
    ],
  },
];

export const NAV_ITEM_BY_SCREEN: Record<string, NavItemDef> = Object.fromEntries(
  NAV_GROUPS.flatMap((g) => g.items).map((it) => [it.screen, it])
);

interface SidebarProps {
  currentScreen: string;
  onNavigate: (s: string) => void;
  isPinned: boolean;
  onTogglePin: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  currentScreen,
  onNavigate,
  isPinned,
  onTogglePin,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [isHovered, setIsHovered] = useState(false);
  const expanded = isPinned || isHovered || mobileOpen;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (screen: string) => {
    onNavigate(screen);
    if (mobileOpen) onCloseMobile();
  };

  return (
    <>
      {/* Backdrop móvil */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label="Menú lateral de navegación VAFI"
        className={cn(
          'fixed left-0 top-0 h-full flex flex-col z-50 md:z-40 bg-surface-container-low/95 backdrop-blur-xl border-r border-white/10 transition-all duration-200 print:hidden',
          mobileOpen ? 'translate-x-0 w-72 p-4 shadow-2xl' : '-translate-x-full md:translate-x-0',
          !mobileOpen && (expanded ? 'md:w-64 md:p-4 md:shadow-2xl' : 'md:w-20 md:items-center md:py-4 md:px-2')
        )}
      >
        {/* Marca institucional + control de fijado/cierre */}
        <div
          className={cn(
            'mb-4 pb-3 border-b border-white/10 flex items-center shrink-0',
            expanded ? 'justify-between px-1' : 'justify-center'
          )}
        >
          <button
            type="button"
            onClick={() => handleSelect('cover')}
            aria-label="Ir a portada institucional VAFI UPTC"
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <img
              src="https://raw.githubusercontent.com/fabiancho0724/VAFI-Reporte-Financiero/7601e17bbde30e0381cc947ff62d9345b0ec3853/uptc-blanco%20(1).png"
              alt="Logo UPTC"
              className="w-9 h-9 object-contain group-hover:scale-105 transition-transform"
            />
            {expanded && (
              <div>
                <span className="block font-display font-extrabold text-base text-[#ffcc29] leading-none">
                  VAFI 3.0
                </span>
                <span className="block font-mono text-[9px] uppercase tracking-widest text-on-surface-variant mt-0.5">
                  UPTC Finanzas
                </span>
              </div>
            )}
          </button>

          {expanded && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onTogglePin}
                aria-label={isPinned ? 'Contraer menú lateral' : 'Fijar menú lateral expandido'}
                title={isPinned ? 'Contraer menú lateral' : 'Fijar menú lateral expandido'}
                className="hidden md:flex p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-on-surface-variant hover:text-white transition-colors cursor-pointer"
              >
                {isPinned ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
              </button>
              {mobileOpen && (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Cerrar menú móvil"
                  className="md:hidden p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-on-surface-variant hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Navegación agrupada */}
        <nav aria-label="Módulos financieros VAFI" className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-0.5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {expanded ? (
                <p className="px-3 pt-1 pb-0.5 text-[10px] font-mono font-bold uppercase tracking-widest text-on-surface-variant/75">
                  {group.title}
                </p>
              ) : (
                <div className="w-8 h-px bg-white/10 mx-auto my-2" aria-hidden="true" />
              )}

              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  currentScreen === item.screen ||
                  (item.screen === 'cashflow' && currentScreen === 'tesoreria');

                return (
                  <button
                    key={item.screen}
                    type="button"
                    onClick={() => handleSelect(item.screen)}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    title={!expanded ? item.label : undefined}
                    className={cn(
                      'transition-all duration-150 cursor-pointer relative',
                      expanded
                        ? 'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left'
                        : 'w-11 h-11 mx-auto flex items-center justify-center rounded-xl',
                      isActive
                        ? 'bg-[#ffcc29] text-black font-bold shadow-[0_0_16px_rgba(255,204,41,0.28)]'
                        : 'text-on-surface-variant hover:text-white hover:bg-white/10 font-medium'
                    )}
                  >
                    <Icon size={expanded ? 17 : 20} strokeWidth={isActive ? 2.5 : 2} className="shrink-0" />
                    {expanded && <span className="text-xs truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
