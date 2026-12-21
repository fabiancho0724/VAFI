import { lazy, ReactNode, Suspense, useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topnav } from './Topnav';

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vafi_sidebarPinned') === 'true';
    } catch {
      return false;
    }
  });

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
        setCentavitoOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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
          onOpenCentavito={() => setCentavitoOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main
          id="vafi-main-content"
          tabIndex={-1}
          className="flex-1 mt-16 p-4 sm:p-6 md:p-8 flex flex-col min-w-0 print:m-0 print:mt-0 print:p-0 print:block print:w-full"
        >
          <div className="flex-1 min-w-0 print:w-full print:m-0 print:p-0">{children}</div>
          <footer className="mt-8 text-center text-on-surface-variant font-mono text-xs py-4 border-t border-white/10 print:hidden">
            © Fabián L. Cely – VAFI 3.0 – Universidad Pedagógica y Tecnológica de Colombia (UPTC)
          </footer>
        </main>
      </div>

      {/* Acceso contextual flotante a Centavito 2.0 + Voz desde cualquier módulo */}
      {!centavitoOpen && (
        <button
          type="button"
          onClick={() => setCentavitoOpen(true)}
          aria-label="Abrir Copiloto Financiero Centavito 2.0 y Voz (Alt+C)"
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-[#ffcc29] hover:bg-amber-400 text-black font-extrabold text-xs shadow-2xl border border-amber-300/60 flex items-center gap-2 transition-transform hover:scale-105 cursor-pointer print:hidden"
        >
          <Bot size={16} />
          <span>Centavito IA · Voz</span>
        </button>
      )}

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
