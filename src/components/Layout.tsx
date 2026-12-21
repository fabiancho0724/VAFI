import { lazy, ReactNode, Suspense, useEffect, useState } from 'react';
import { Eye, EyeOff, Maximize2 } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topnav } from './Topnav';
import { CentavitoAvatar, AvatarAnimationLevel } from './centavito/CentavitoAvatar';

function readAvatarAnimationPref(): AvatarAnimationLevel {
  try {
    const raw = localStorage.getItem('vafi_centavito_config_v4');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.avatarAnimationLevel === 'reduced' || parsed.avatarAnimationLevel === 'static_2d') {
        return parsed.avatarAnimationLevel;
      }
    }
  } catch {
    /* ignore */
  }
  return 'full';
}

const CentavitoGlobalDrawer = lazy(() =>
  import('./centavito/CentavitoGlobalDrawer').then((m) => ({ default: m.CentavitoGlobalDrawer }))
);

interface LayoutProps {
  children: ReactNode;
  currentScreen: string;
  onNavigate: (screen: string) => void;
}

export function Layout({ children, currentScreen, onNavigate }: LayoutProps) {
  const [centavitoOpen, setCentavitoOpen] = useState(false);
  const [centavitoHidden, setCentavitoHidden] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vafi_sidebarPinned') === 'true';
    } catch {
      return false;
    }
  });

  const avatarAnimLevel = readAvatarAnimationPref();

  const handleTogglePin = () => {
    setSidebarPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('vafi_sidebarPinned', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Atajo Alt + C para abrir/cerrar Centavito contextual desde cualquier vista
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setCentavitoHidden(false);
        setCentavitoOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showFloatingCompact = !centavitoOpen && currentScreen !== 'assistant';

  return (
    <div className="flex bg-background min-h-screen print:block print:bg-white print:min-h-0 print:w-full print:m-0 print:p-0">
      <a href="#vafi-main-content" className="skip-link">
        Saltar al contenido principal
      </a>

      <Sidebar
        currentScreen={currentScreen}
        onNavigate={onNavigate}
        isPinned={sidebarPinned}
        onTogglePin={handleTogglePin}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 pl-0 ${
          sidebarPinned ? 'md:pl-64' : 'md:pl-20'
        } print:pl-0 print:m-0 print:p-0 print:block print:w-full`}
      >
        <Topnav
          isPinned={sidebarPinned}
          currentScreen={currentScreen}
          onNavigate={onNavigate}
          onOpenCentavito={() => {
            setCentavitoHidden(false);
            setCentavitoOpen(true);
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main
          id="vafi-main-content"
          tabIndex={-1}
          className="flex-1 mt-16 p-4 sm:p-6 md:p-8 flex flex-col min-w-0 print:m-0 print:mt-0 print:p-0 print:block print:w-full"
        >
          <div className="flex-1 min-w-0 print:w-full print:m-0 print:p-0">{children}</div>
          <footer className="mt-8 text-center text-on-surface-variant font-mono text-xs py-4 border-t border-white/10 print:hidden">
            © Fabián L. Cely – VAFI 3.0 · Centavito AI 4.0 – Universidad Pedagógica y Tecnológica de Colombia (UPTC)
          </footer>
        </main>
      </div>

      {/* MODO COMPACTO FLOTANTE — Centavito 4.0 (expandible, inmersivo u ocultable sin obstruir tablas/gráficos) */}
      {showFloatingCompact && !centavitoHidden && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-1.5 print:hidden">
          <button
            type="button"
            onClick={() => setCentavitoHidden(true)}
            title="Ocultar avatar flotante Centavito"
            aria-label="Ocultar avatar flotante Centavito"
            className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-white/15 shadow-lg cursor-pointer"
          >
            <EyeOff size={13} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            title="Abrir Centavito 4.0 en Modo Inmersivo"
            aria-label="Abrir Centavito 4.0 en Modo Inmersivo"
            className="p-2 rounded-full bg-slate-900/90 hover:bg-slate-800 text-amber-300 border border-amber-400/35 shadow-lg cursor-pointer"
          >
            <Maximize2 size={13} />
          </button>
          <button
            type="button"
            onClick={() => setCentavitoOpen(true)}
            aria-label="Abrir Copiloto Financiero Centavito 4.0 y Voz (Alt+C)"
            className="pl-1.5 pr-4 py-1 rounded-full bg-slate-950/95 hover:bg-slate-900 text-white font-extrabold text-xs shadow-2xl border border-[#ffcc29]/60 flex items-center gap-2 transition-transform hover:scale-105 cursor-pointer"
          >
            <CentavitoAvatar
              state="idle"
              size="compact"
              animationLevel={avatarAnimLevel}
            />
            <div className="text-left leading-tight">
              <div className="text-[#ffcc29] text-[11px] font-extrabold">Centavito 4.0</div>
              <div className="text-[10px] text-slate-300 font-normal">Voz · Copiloto</div>
            </div>
          </button>
        </div>
      )}

      {showFloatingCompact && centavitoHidden && (
        <button
          type="button"
          onClick={() => setCentavitoHidden(false)}
          title="Mostrar Centavito 4.0"
          aria-label="Mostrar avatar Centavito 4.0"
          className="fixed bottom-5 right-5 z-40 px-3 py-1.5 rounded-full bg-slate-900/90 hover:bg-slate-800 text-amber-300 border border-amber-400/40 text-[11px] font-semibold shadow-lg flex items-center gap-1.5 cursor-pointer print:hidden"
        >
          <Eye size={13} /> Centavito
        </button>
      )}

      {/* MODO COPILOTO — Panel lateral integrado */}
      {centavitoOpen && (
        <Suspense fallback={null}>
          <CentavitoGlobalDrawer
            isOpen={centavitoOpen}
            onClose={() => setCentavitoOpen(false)}
            currentScreen={currentScreen}
            onNavigate={onNavigate}
          />
        </Suspense>
      )}
    </div>
  );
}
