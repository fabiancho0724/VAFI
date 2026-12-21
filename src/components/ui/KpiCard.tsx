import React from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Info,
  Sparkles,
  Minus,
} from 'lucide-react';

export type FinancialTone = 'positive' | 'negative' | 'warning' | 'info' | 'ai' | 'neutral' | 'gold';

export interface KpiCardProps {
  label: string;
  value: string;
  unit?: string;
  cutoffDate?: string;
  source?: string;
  variationLabel?: string;
  statusLabel?: string;
  tone?: FinancialTone;
  progressPct?: number;
  detailHint?: string;
  active?: boolean;
  onClick?: () => void;
}

const TONE_MAP: Record<
  FinancialTone,
  {
    stripe: string;
    badge: string;
    valueText: string;
    bar: string;
    icon: React.ComponentType<{ size?: number }>;
  }
> = {
  gold: {
    stripe: 'from-[#ffcc29] to-amber-500',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    valueText: 'text-[#ffcc29]',
    bar: 'bg-[#ffcc29]',
    icon: CheckCircle2,
  },
  positive: {
    stripe: 'from-emerald-400 to-teal-500',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    valueText: 'text-[#4ade80]',
    bar: 'bg-[#4ade80]',
    icon: CheckCircle2,
  },
  negative: {
    stripe: 'from-rose-400 to-red-500',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    valueText: 'text-rose-300',
    bar: 'bg-rose-400',
    icon: ShieldAlert,
  },
  warning: {
    stripe: 'from-amber-400 to-orange-500',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    valueText: 'text-amber-300',
    bar: 'bg-amber-400',
    icon: AlertTriangle,
  },
  info: {
    stripe: 'from-sky-400 to-cyan-500',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    valueText: 'text-sky-300',
    bar: 'bg-sky-400',
    icon: Info,
  },
  ai: {
    stripe: 'from-violet-400 to-purple-500',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    valueText: 'text-purple-300',
    bar: 'bg-purple-400',
    icon: Sparkles,
  },
  neutral: {
    stripe: 'from-slate-400 to-slate-500',
    badge: 'bg-white/10 text-slate-300 border-white/15',
    valueText: 'text-white',
    bar: 'bg-slate-400',
    icon: Minus,
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  unit = 'COP',
  cutoffDate,
  source,
  variationLabel,
  statusLabel,
  tone = 'info',
  progressPct,
  detailHint,
  active = false,
  onClick,
}) => {
  const cfg = TONE_MAP[tone];
  const StatusIcon = cfg.icon;
  const Wrapper: any = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group relative glass-card rounded-2xl p-5 text-left w-full overflow-hidden flex flex-col justify-between gap-3 transition-all ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:border-[#ffcc29]/40' : ''
      } ${active ? 'ring-2 ring-[#ffcc29] border-[#ffcc29]/50' : ''}`}
    >
      <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${cfg.stripe}`} />

      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-on-surface-variant font-bold leading-snug">
          {label}
        </span>
        {onClick && (
          <ArrowUpRight
            size={15}
            className="text-on-surface-variant group-hover:text-[#ffcc29] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="flex items-baseline gap-1.5 flex-wrap">
        <span className={`text-2xl sm:text-[26px] font-display font-extrabold num-tabular leading-none ${cfg.valueText}`}>
          {value}
        </span>
        {unit && <span className="text-[11px] font-mono text-on-surface-variant">{unit}</span>}
      </div>

      {typeof progressPct === 'number' && (
        <div className="w-full space-y-1">
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${cfg.bar}`}
              style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-white/5">
        {statusLabel ? (
          <span className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${cfg.badge}`}>
            <StatusIcon size={11} />
            {statusLabel}
          </span>
        ) : variationLabel ? (
          <span className="text-[11px] font-mono text-on-surface-variant">{variationLabel}</span>
        ) : (
          <span />
        )}
        {(cutoffDate || source) && (
          <span className="text-[10px] font-mono text-on-surface-variant/80 truncate max-w-[160px]" title={`${source || ''} · ${cutoffDate || ''}`}>
            {source || cutoffDate}
          </span>
        )}
      </div>

      {detailHint && (
        <span className="text-[10px] font-mono text-sky-300/90 group-hover:underline">
          {detailHint}
        </span>
      )}
    </Wrapper>
  );
};
