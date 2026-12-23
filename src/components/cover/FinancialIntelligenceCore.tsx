import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Coins,
  GraduationCap,
  Layers,
  RefreshCw,
  Table2,
  TrendingUp,
} from 'lucide-react';
import {
  BUDGET_2027_SUMMARY,
  CoverDataPayload,
  CoverResourceRow,
  CoverVigenciaKey,
  fmtCopCompact,
  fmtCopMillions,
  fmtPercent,
} from '../../lib/coverDataService';

type CoreFocusKey = 'recaudo' | 'compromisos' | 'pagos' | 'disponibilidad' | 'flujo' | 'posgrados';

const FOCUS_TABS: {
  key: CoreFocusKey;
  label: string;
  route: string;
  routeLabel: string;
  icon: React.ComponentType<{ size?: number }>;
}[] = [
  { key: 'recaudo', label: 'Recaudo', route: 'dashboard', routeLabel: 'Abrir Tablero Ejecutivo', icon: TrendingUp },
  { key: 'compromisos', label: 'Compromisos', route: 'presupuesto', routeLabel: 'Abrir Presupuesto', icon: Layers },
  { key: 'pagos', label: 'Pagos y CxP', route: 'inteligencia-caja', routeLabel: 'Abrir Inteligencia de Caja', icon: Activity },
  { key: 'disponibilidad', label: 'Disponibilidad', route: 'caja-hoy', routeLabel: 'Conciliar en Caja HOY', icon: Coins },
  { key: 'flujo', label: 'Flujo de Caja', route: 'cashflow', routeLabel: 'Ver Flujo de Caja', icon: BarChart3 },
  { key: 'posgrados', label: 'Posgrados R31', route: 'simulador-posgrados', routeLabel: 'Abrir Posgrados 360°', icon: GraduationCap },
];

export interface FinancialIntelligenceCoreProps {
  payload: CoverDataPayload;
  vigencia: CoverVigenciaKey;
  onChangeVigencia: (v: CoverVigenciaKey) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onNavigate: (route: string) => void;
}

export function FinancialIntelligenceCore({
  payload,
  vigencia,
  onChangeVigencia,
  onRefresh,
  isRefreshing,
  onNavigate,
}: FinancialIntelligenceCoreProps) {
  const [focus, setFocus] = useState<CoreFocusKey>('recaudo');
  const [selectedCode, setSelectedCode] = useState<string>('ALL');
  const [showTable, setShowTable] = useState(false);
  const [spotlight, setSpotlight] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 35,
    active: false,
  });

  const featuredResources = useMemo(() => {
    const priorityCodes = ['10.0', '33', '31', '14', '20', '16.0', '32', '34'];
    const map = new Map(payload.resources.map((r) => [r.code, r]));
    const picked: CoverResourceRow[] = [];
    for (const c of priorityCodes) {
      const r = map.get(c);
      if (r) picked.push(r);
    }
    return picked;
  }, [payload.resources]);

  const activeScope = useMemo(() => {
    if (focus === 'posgrados') {
      const r31 = payload.resources.find((r) => r.code === '31');
      if (r31) {
        return {
          title: '31 — Posgrados (R31)',
          aforo: r31.aforo,
          recaudo: r31.recaudo,
          compromiso: r31.compromiso,
          pago: r31.pago,
          cxp: r31.cxp,
          disponibleHoy: r31.disponibleHoy,
          cajaTeorica: r31.cajaTeorica,
          pctRecaudo: r31.pctRecaudo,
          pctCompromiso: r31.pctCompromiso,
          pctPago: r31.pctPagoSobreCompromiso,
        };
      }
    }
    if (selectedCode !== 'ALL') {
      const found = payload.resources.find((r) => r.code === selectedCode);
      if (found) {
        return {
          title: `${found.code} — ${found.name}`,
          aforo: found.aforo,
          recaudo: found.recaudo,
          compromiso: found.compromiso,
          pago: found.pago,
          cxp: found.cxp,
          disponibleHoy: found.disponibleHoy,
          cajaTeorica: found.cajaTeorica,
          pctRecaudo: found.pctRecaudo,
          pctCompromiso: found.pctCompromiso,
          pctPago: found.pctPagoSobreCompromiso,
        };
      }
    }
    const t = payload.totals;
    return {
      title: `Consolidado Institucional (${t.recursosCount} recursos · sin UNISALUD)`,
      aforo: t.aforo,
      recaudo: t.recaudo,
      compromiso: t.compromiso,
      pago: t.pago,
      cxp: t.cxp,
      disponibleHoy: t.disponibleHoy,
      cajaTeorica: t.cajaTeorica,
      pctRecaudo: t.pctRecaudo,
      pctCompromiso: t.pctCompromiso,
      pctPago: t.pctPagoSobreCompromiso,
    };
  }, [focus, payload.resources, payload.totals, selectedCode]);

  const activeFocusMeta = FOCUS_TABS.find((t) => t.key === focus) || FOCUS_TABS[0];

  const primaryGauge = useMemo(() => {
    if (vigencia === '2027') {
      return {
        label: 'Proyecto Presupuesto 2027 (sin UNISALUD)',
        value: fmtCopMillions(BUDGET_2027_SUMMARY.presupuestoTotalSinUnisalud, 0),
        pct: 90.3,
        pctText: '90,3% Func.',
        sub: `Funcionamiento ${fmtCopMillions(BUDGET_2027_SUMMARY.funcionamiento, 0)} · Inversión ${fmtCopMillions(BUDGET_2027_SUMMARY.inversion, 0)}`,
        accent: '#ffc400',
      };
    }
    switch (focus) {
      case 'compromisos':
        return {
          label: 'Compromisos Presupuestales',
          value: fmtCopMillions(activeScope.compromiso),
          pct: activeScope.pctCompromiso,
          pctText: fmtPercent(activeScope.pctCompromiso),
          sub: `Sobre aforo vigente de ${fmtCopMillions(activeScope.aforo)}`,
          accent: '#ffc400',
        };
      case 'pagos':
        return {
          label: 'Pagos Efectivos Acumulados',
          value: fmtCopMillions(activeScope.pago),
          pct: activeScope.pctPago,
          pctText: fmtPercent(activeScope.pctPago),
          sub: `CxP pendientes (Compromiso − Pago): ${fmtCopMillions(activeScope.cxp)}`,
          accent: '#38bdf8',
        };
      case 'disponibilidad':
        return {
          label: 'Disponible Hoy (Recaudo − Compromisos)',
          value: fmtCopMillions(activeScope.disponibleHoy),
          pct: activeScope.recaudo > 0 ? Math.max(0, (activeScope.disponibleHoy / activeScope.recaudo) * 100) : 0,
          pctText: activeScope.disponibleHoy < 0 ? 'Déficit' : fmtPercent((activeScope.disponibleHoy / Math.max(activeScope.recaudo, 1)) * 100),
          sub: `Caja Teórica: ${fmtCopMillions(activeScope.cajaTeorica)} (distinta de saldo bancario)`,
          accent: activeScope.disponibleHoy < 0 ? '#f43f5e' : '#10b981',
        };
      case 'flujo':
        return {
          label: 'Caja Teórica Presupuestal',
          value: fmtCopMillions(activeScope.cajaTeorica),
          pct: activeScope.recaudo > 0 ? Math.max(0, (activeScope.cajaTeorica / activeScope.recaudo) * 100) : 0,
          pctText: fmtPercent((activeScope.cajaTeorica / Math.max(activeScope.recaudo, 1)) * 100),
          sub: `Recaudo ${fmtCopMillions(activeScope.recaudo)} − Pagos ${fmtCopMillions(activeScope.pago)}`,
          accent: '#38bdf8',
        };
      case 'posgrados':
        return {
          label: 'Recurso 31 — Posgrados (Corte Dic 2026)',
          value: fmtCopMillions(activeScope.recaudo),
          pct: activeScope.pctRecaudo,
          pctText: fmtPercent(activeScope.pctRecaudo),
          sub: `Meta 2027 Posgrados 360°: ${fmtCopMillions(BUDGET_2027_SUMMARY.r31MetaPosgrados, 0)} · Mediana MC: ${fmtCopMillions(BUDGET_2027_SUMMARY.r31MedianaMonteCarlo, 0)}`,
          accent: '#c4b5fd',
        };
      default:
        return {
          label: 'Recaudo Efectivo Acumulado',
          value: fmtCopMillions(activeScope.recaudo),
          pct: activeScope.pctRecaudo,
          pctText: fmtPercent(activeScope.pctRecaudo),
          sub: `Aforo vigente ${fmtCopMillions(activeScope.aforo)} · ${payload.totals.reaforoCount} recursos sobre aforo`,
          accent: '#10b981',
        };
    }
  }, [activeScope, focus, payload.totals.reaforoCount, vigencia]);

  // Funnel proporcional real del alcance seleccionado
  const funnelBars = useMemo(() => {
    if (vigencia === '2027') {
      const base = BUDGET_2027_SUMMARY.presupuestoTotalSinUnisalud;
      return [
        { label: 'Presup. 2027', val: base, pct: 100, color: '#ffc400' },
        { label: 'Funcionamiento', val: BUDGET_2027_SUMMARY.funcionamiento, pct: (BUDGET_2027_SUMMARY.funcionamiento / base) * 100, color: '#38bdf8' },
        { label: 'Inversión', val: BUDGET_2027_SUMMARY.inversion, pct: (BUDGET_2027_SUMMARY.inversion / base) * 100, color: '#10b981' },
        { label: 'Meta R31 2027', val: BUDGET_2027_SUMMARY.r31MetaPosgrados, pct: (BUDGET_2027_SUMMARY.r31MetaPosgrados / base) * 100, color: '#c4b5fd' },
      ];
    }
    const maxVal = Math.max(activeScope.aforo, activeScope.recaudo, activeScope.compromiso, 1);
    return [
      { label: 'Aforo Vigente', val: activeScope.aforo, pct: (activeScope.aforo / maxVal) * 100, color: '#94a3b8' },
      { label: 'Recaudo', val: activeScope.recaudo, pct: (activeScope.recaudo / maxVal) * 100, color: '#10b981' },
      { label: 'Compromisos', val: activeScope.compromiso, pct: (activeScope.compromiso / maxVal) * 100, color: '#ffc400' },
      { label: 'Pagos', val: activeScope.pago, pct: (activeScope.pago / maxVal) * 100, color: '#38bdf8' },
      { label: 'Caja Teórica', val: Math.max(0, activeScope.cajaTeorica), pct: (Math.max(0, activeScope.cajaTeorica) / maxVal) * 100, color: '#c4b5fd' },
    ];
  }, [activeScope, vigencia]);

  // Gauge SVG ring geometry
  const ringRadius = 38;
  const ringCirc = 2 * Math.PI * ringRadius;
  const clampedPct = Math.min(Math.max(primaryGauge.pct, 0), 100);
  const ringOffset = ringCirc * (1 - clampedPct / 100);

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setSpotlight({ x, y, active: true });
      }}
      onMouseLeave={() => setSpotlight((s) => ({ ...s, active: false }))}
      className="vafi-hero-console relative rounded-[24px] p-5 sm:p-6 overflow-hidden transition-shadow"
    >
      {/* Halo sutil reactivo al cursor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spotlight.active ? 1 : 0.45,
          background: `radial-gradient(380px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255, 196, 0, 0.12), transparent 65%)`,
        }}
      />

      <div className="relative z-10 space-y-4">
        {/* Top bar del núcleo financiero */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider vafi-console-gold">
              Financial Intelligence Core
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {(['2026', '2027'] as CoverVigenciaKey[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onChangeVigencia(v)}
                className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                  vigencia === v ? 'vafi-console-tab-active' : 'vafi-console-tab'
                }`}
              >
                {v === '2026' ? '2026 Corte Dic' : '2027 Proyecto'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowTable((t) => !t)}
              aria-label="Alternar vista tabular accesible"
              title="Vista tabular accesible"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                showTable ? 'vafi-console-tab-active' : 'vafi-console-tab'
              }`}
            >
              <Table2 size={13} />
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Actualizar cifras del núcleo financiero"
              title="Actualizar lectura CSV"
              className="p-1.5 rounded-lg vafi-console-tab cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Selector de indicador */}
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Indicadores del núcleo financiero">
          {FOCUS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = focus === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFocus(tab.key);
                  if (tab.key === 'posgrados') setSelectedCode('31');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  active ? 'vafi-console-tab-active font-semibold' : 'vafi-console-tab'
                }`}
              >
                <Icon size={12} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Bloque central: Gauge circular + valor principal */}
        <div className="vafi-console-card rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 92 92" className="w-24 h-24 -rotate-90" aria-hidden="true">
              <circle cx="46" cy="46" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="7" />
              <circle
                cx="46"
                cy="46"
                r={ringRadius}
                fill="none"
                stroke={primaryGauge.accent}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="absolute text-xs font-mono font-bold vafi-console-title num-tabular text-center px-1">
              {primaryGauge.pctText}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider vafi-console-muted block truncate">
              {vigencia === '2027' ? 'Escenario Proyectado 2027 (CSU)' : activeScope.title}
            </span>
            <p className="text-xs font-medium vafi-console-muted">{primaryGauge.label}</p>
            <div className="text-2xl sm:text-3xl font-display font-extrabold vafi-console-title num-tabular tracking-tight">
              {primaryGauge.value}
            </div>
            <p className="text-[11px] vafi-console-muted leading-snug">{primaryGauge.sub}</p>
          </div>
        </div>

        {/* Selector rápido de recurso (solo vigencia 2026) */}
        {vigencia === '2026' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono vafi-console-muted">
              <span>FILTRO RÁPIDO POR RECURSO (RESUMEN HOY)</span>
              <span>{payload.totals.recursosCount} fuentes activas</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCode('ALL');
                  if (focus === 'posgrados') setFocus('recaudo');
                }}
                className={`px-2 py-1 rounded-md font-mono text-[10px] cursor-pointer transition-colors ${
                  selectedCode === 'ALL' && focus !== 'posgrados' ? 'vafi-console-tab-active' : 'vafi-console-tab'
                }`}
              >
                Todos (22)
              </button>
              {featuredResources.map((r) => (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => {
                    setSelectedCode(r.code);
                    if (focus === 'posgrados' && r.code !== '31') setFocus('recaudo');
                  }}
                  className={`px-2 py-1 rounded-md font-mono text-[10px] cursor-pointer transition-colors ${
                    selectedCode === r.code ? 'vafi-console-tab-active' : 'vafi-console-tab'
                  }`}
                  title={r.rawLabel}
                >
                  R{r.code}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Embudo visual de ejecución o tabla accesible */}
        {showTable ? (
          <div className="vafi-console-card rounded-xl overflow-hidden">
            <table className="w-full text-left text-[11px] font-mono">
              <thead>
                <tr className="border-b border-white/10 vafi-console-muted">
                  <th className="py-2 px-3">Concepto</th>
                  <th className="py-2 px-3 text-right">Valor (COP)</th>
                  <th className="py-2 px-3 text-right">Relativo</th>
                </tr>
              </thead>
              <tbody>
                {funnelBars.map((bar) => (
                  <tr key={bar.label} className="border-b border-white/5 last:border-0">
                    <td className="py-1.5 px-3 vafi-console-title">{bar.label}</td>
                    <td className="py-1.5 px-3 text-right vafi-console-gold num-tabular">{fmtCopMillions(bar.val)}</td>
                    <td className="py-1.5 px-3 text-right vafi-console-muted num-tabular">{bar.pct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="vafi-console-card rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono vafi-console-muted">
              <span>CADENA PRESUPUESTAL Y DE CAJA</span>
              <span>Cifras en millones COP</span>
            </div>
            {funnelBars.map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="vafi-console-muted font-medium">{bar.label}</span>
                  <span className="font-mono font-bold vafi-console-title num-tabular">{fmtCopMillions(bar.val)}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(Math.max(bar.pct, 2), 100)}%`, backgroundColor: bar.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer de trazabilidad + acción directa */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono vafi-console-emerald">
            <CheckCircle2 size={12} />
            {payload.status === 'live' ? 'CSV Resumen Hoy cargado' : 'Base verificada Dic 2026'} · {fmtCopCompact(activeScope.cxp)} CxP
          </span>
          <button
            type="button"
            onClick={() => onNavigate(activeFocusMeta.route)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ffc400] hover:bg-amber-400 text-black font-mono font-bold text-[11px] transition-colors cursor-pointer"
          >
            <span>{activeFocusMeta.routeLabel}</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
