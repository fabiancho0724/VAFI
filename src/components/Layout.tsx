import { lazy, ReactNode, Suspense, useState } from 'react';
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

  return (
    <div className="flex bg-background min-h-screen print:block print:bg-white print:min-h-0 print:w-full print:m-0 print:p-0">
      <Sidebar currentScreen={currentScreen} onNavigate={onNavigate} />
      <div className="flex-1 flex flex-col transition-all duration-300 pl-20 print:pl-0 print:m-0 print:p-0 print:block print:w-full">
        <Topnav
          isThin={true}
          currentScreen={currentScreen}
          onNavigate={onNavigate}
          onOpenCentavito={() => setCentavitoOpen(true)}
        />
        <main className="flex-1 mt-16 p-6 md:p-8 flex flex-col print:m-0 print:mt-0 print:p-0 print:block print:w-full">
          <div className="flex-1 print:w-full print:m-0 print:p-0">
            {children}
          </div>
          <footer className="mt-8 text-center text-[#94a3b8] font-mono text-sm py-4 border-t border-white/10 print:hidden">
            ©Fabián L. Cely – VAFI – Universidad Pedagógica y Tecnológica de Colombia
          </footer>
        </main>
      </div>

      {/* Acceso contextual flotante a Centavito 2.0 + Voz desde cualquier módulo */}
      {!centavitoOpen && (
        <button
          onClick={() => setCentavitoOpen(true)}
          aria-label="Abrir Copiloto Financiero Centavito 2.0 y Voz"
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
