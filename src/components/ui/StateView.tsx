import React from 'react';
import { AlertTriangle, Clock, Database, Lock, RefreshCw } from 'lucide-react';

export type VafiViewState = 'loading' | 'empty' | 'error' | 'stale' | 'restricted';

interface StateViewProps {
  state: VafiViewState;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export const StateView: React.FC<StateViewProps> = ({
  state,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) => {
  if (state === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`glass-card rounded-3xl ${compact ? 'p-5' : 'p-8'} space-y-4`}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#ffcc29]/30 border-t-[#ffcc29] animate-spin shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-4 w-48 rounded-lg vafi-skeleton" />
            <div className="h-3 w-72 max-w-full rounded-lg vafi-skeleton" />
          </div>
        </div>
        {!compact && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="h-24 rounded-2xl vafi-skeleton" />
            <div className="h-24 rounded-2xl vafi-skeleton" />
            <div className="h-24 rounded-2xl vafi-skeleton" />
          </div>
        )}
        {title && <p className="text-xs font-mono text-on-surface-variant">{title}</p>}
      </div>
    );
  }

  const config = {
    empty: {
      icon: Database,
      accent: 'text-sky-300 bg-sky-500/10 border-sky-500/25',
      defaultTitle: 'Sin registros para los filtros aplicados',
      defaultDesc: 'Ajuste los criterios de selección o restablezca los filtros activos para visualizar la información disponible.',
    },
    error: {
      icon: AlertTriangle,
      accent: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
      defaultTitle: 'No se pudo cargar la información solicitada',
      defaultDesc: 'Ocurrió un error al consultar la fuente de datos. Puede reintentar sin perder su contexto de trabajo.',
    },
    stale: {
      icon: Clock,
      accent: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
      defaultTitle: 'Información con fecha de corte anterior',
      defaultDesc: 'Verifique la fecha de corte activa antes de tomar decisiones presupuestales definitivas.',
    },
    restricted: {
      icon: Lock,
      accent: 'text-purple-300 bg-purple-500/10 border-purple-500/25',
      defaultTitle: 'Acceso restringido por perfil institucional',
      defaultDesc: 'Esta operación requiere autenticación institucional o permisos administrativos autorizados.',
    },
  }[state];

  const Icon = config.icon;

  return (
    <div
      role={state === 'error' ? 'alert' : 'status'}
      className={`glass-card rounded-2xl border ${compact ? 'p-4' : 'p-8 text-center'} flex ${
        compact ? 'flex-row items-center justify-between gap-4' : 'flex-col items-center justify-center gap-3'
      }`}
    >
      <div className={`flex ${compact ? 'items-center gap-3' : 'flex-col items-center gap-3'}`}>
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${config.accent}`}>
          <Icon size={20} />
        </div>
        <div className={compact ? 'text-left' : 'text-center max-w-md'}>
          <h4 className="text-sm font-bold text-white">{title || config.defaultTitle}</h4>
          <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{description || config.defaultDesc}</p>
        </div>
      </div>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-mono font-bold inline-flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer shrink-0"
        >
          <RefreshCw size={13} />
          {actionLabel}
        </button>
      )}
    </div>
  );
};
