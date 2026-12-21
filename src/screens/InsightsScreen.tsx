import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  TrendingUp,
  Target,
  Download,
  LineChart as LineChartIcon,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { getVafiFinancialTruth } from '../lib/vafiFinancialTruthEngine';
import { ALL_MONTHS_12, MONTH_LABELS_ES } from '../lib/cierreFiscal2026Engine';
import { getInitialDataset } from '../lib/cashFlowIntelligenceEngine';
import { ChartContainer, KpiCard } from '../components/ui';

const fmtM = (n: number) => `$${(n / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;

export function InsightsScreen({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [horizon, setHorizon] = useState<'corto' | 'mediano'>('corto');
  const truth = useMemo(() => getVafiFinancialTruth(), []);
  const dataset = useMemo(() => getInitialDataset(), []);

  // Serie mensual real 2026 (Ene–Dic) desde budgetLines conciliados
  const shortTermData = useMemo(() => {
    const lines = dataset.budgetLines || [];
    return ALL_MONTHS_12.map((m) => {
      let ing = 0;
      let comp = 0;
      for (const l of lines) {
        if ((l.u || '').toUpperCase().includes('UNISALUD')) continue;
        const val = ((l.mCents && l.mCents[m]) || 0) / 100;
        if (l.t === 'I') ing += val;
        else if (l.t === 'G') comp += val;
      }
      return {
        name: MONTH_LABELS_ES[m].slice(0, 3),
        ingresos: Math.round((ing / 1e6) * 10) / 10,
        compromisos: Math.round((comp / 1e6) * 10) / 10,
      };
    });
  }, [dataset]);

  // Comparativo real de escenarios de cierre 2026 y Proyecto 2027
  const mediumTermData = useMemo(() => {
    const esc = truth.cierre2026.escenarios;
    return [
      {
        name: 'Cierre Conservador 2026',
        recaudo: Math.round(((esc.conservador?.kpis?.recaudoCierre || 0) / 1e6) * 10) / 10,
        pagos: Math.round(((esc.conservador?.kpis?.pagosCierre || 0) / 1e6) * 10) / 10,
      },
      {
        name: 'Cierre Base 2026',
        recaudo: Math.round(((esc.base?.kpis?.recaudoCierre || 0) / 1e6) * 10) / 10,
        pagos: Math.round(((esc.base?.kpis?.pagosCierre || 0) / 1e6) * 10) / 10,
      },
      {
        name: 'Cierre Favorable 2026',
        recaudo: Math.round(((esc.favorable?.kpis?.recaudoCierre || 0) / 1e6) * 10) / 10,
        pagos: Math.round(((esc.favorable?.kpis?.pagosCierre || 0) / 1e6) * 10) / 10,
      },
      {
        name: 'Proyecto 2027 (sin UNISALUD)',
        recaudo: Math.round(((truth.dimensiones.presupuestoProyecto2027SinUnisalud || 0) / 1e6) * 10) / 10,
        pagos: Math.round(((truth.dimensiones.presupuestoProyecto2027SinUnisalud || 0) / 1e6) * 10) / 10,
      },
    ];
  }, [truth]);

  const handleExportAlertsCSV = () => {
    const header = 'ID;Prioridad;Categoria;Hallazgo;Magnitud;Evidencia;Recomendacion';
    const rows = truth.alertasProactivas.map((a) =>
      [a.id, a.prioridad, a.categoria, a.hallazgo, a.magnitud, a.evidencia, a.recomendacionTecnica]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(';')
    );
    const blob = new Blob(['\uFEFF' + [header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'VAFI_UPTC_Alertas_Insights_Dic2026.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const baseK = truth.cierre2026.escenarios.base.kpis;

  return (
    <div className="flex flex-col mb-20 max-w-7xl mx-auto gap-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <p className="text-[#ffcc29] text-xs uppercase tracking-widest font-bold font-mono mb-1">
            UPTC · MOTOR DE VERDAD FINANCIERA ({truth.version})
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-3xl font-bold font-display text-white">Alertas Proactivas e Insights 2026–2027</h2>
            <span className="px-3 py-1 bg-emerald-500/15 text-emerald-300 rounded-full border border-emerald-500/30 text-[10px] font-mono font-bold">
              {truth.validacionTransversal.filter((v) => v.estado === 'CONSISTENTE').length}/{truth.validacionTransversal.length} reglas consistentes
            </span>
          </div>
          <p className="text-on-surface-variant mt-2 text-xs font-mono max-w-2xl">
            Corte verificado: {truth.fechaCorte}. Todos los indicadores son determinísticos a partir de las 3 fuentes oficiales (0% cifras simuladas).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportAlertsCSV}
            className="bg-white/5 hover:bg-white/10 text-white border border-white/10 px-4 py-2.5 rounded-xl font-mono font-bold flex items-center gap-2 transition-all text-xs cursor-pointer"
          >
            <Download size={15} />
            Exportar Alertas CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('inteligencia-caja')}
            className="bg-primary-container text-on-primary-container px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:brightness-110 transition-all text-xs cursor-pointer"
          >
            <Sliders size={15} />
            Abrir Simulador Cierre 2026
          </button>
        </div>
      </div>

      {/* 3 Tarjetas KPI Reales desde Motor de Verdad */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Brecha Fuentes Deficitarias (Base)"
          value={fmtM(baseK.brechaFuentesDeficitarias)}
          unit="COP"
          tone="negative"
          statusLabel={`${truth.cierre2026.escenarios.base.alertasDeficit.length} fuentes en alerta`}
          source="R10.5 · R16.0 · R34"
          detailHint="Inspeccionar fichas de déficit →"
          onClick={() => onNavigate('inteligencia-caja')}
        />
        <KpiCard
          label="Excedentes de Recaudo s/Aforo"
          value={fmtM(baseK.excesoRecaudoHoy)}
          unit="COP"
          tone="warning"
          statusLabel="9 recursos con reaforo"
          source="Resumen Hoy.csv"
          detailHint="Ver tabla de reaforos CSU →"
          onClick={() => onNavigate('inteligencia-caja')}
        />
        <KpiCard
          label="Cobertura Proyectada del Rezago"
          value={`${baseK.coberturaRezagoPct}%`}
          unit="Caja / (CxP + Res.)"
          tone="positive"
          statusLabel={`Rezago ${fmtM(baseK.rezagoTotalCierre)}`}
          source="Escenario Base Dic 2026"
          detailHint="Abrir conciliación Numeral 11 →"
          onClick={() => onNavigate('informe-flujo-caja')}
        />
      </div>

      {/* Selector de Horizonte Funcional */}
      <div className="glass-card rounded-2xl p-1.5 inline-flex items-center gap-1.5 w-max border border-white/10">
        <button
          type="button"
          onClick={() => setHorizon('corto')}
          className={`px-5 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
            horizon === 'corto'
              ? 'bg-primary-container text-black shadow-sm'
              : 'text-on-surface-variant hover:text-white hover:bg-white/5'
          }`}
        >
          Ejecución Mensual 2026 (Corto Plazo)
        </button>
        <button
          type="button"
          onClick={() => setHorizon('mediano')}
          className={`px-5 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
            horizon === 'mediano'
              ? 'bg-primary-container text-black shadow-sm'
              : 'text-on-surface-variant hover:text-white hover:bg-white/5'
          }`}
        >
          Escenarios Cierre 2026 vs. Proyecto 2027
        </button>
      </div>

      {horizon === 'corto' ? (
        <ChartContainer
          title="Comportamiento Mensual Real: Ingresos vs. Compromisos (Ene–Dic 2026)"
          subtitle="Serie histórica 2026 extraída de Ingresos Flujo(1).csv y Gastos Flujo(1).csv (excl. UNISALUD)."
          sourceLabel="Ingresos Flujo(1) & Gastos Flujo(1)"
          cutoffLabel="Diciembre 2026 (parcial)"
          exportFileName="vafi_insights_serie_mensual_2026"
          data={shortTermData}
          tableColumns={[
            { key: 'name', label: 'Mes' },
            { key: 'ingresos', label: 'Ingresos ($M)', align: 'right' },
            { key: 'compromisos', label: 'Compromisos ($M)', align: 'right' },
          ]}
        >
          <div className="w-full h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={shortTermData} margin={{ top: 10, right: 20, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="insIng" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ffcc29" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#ffcc29" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="insComp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}B`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--vafi-tooltip-bg)',
                    border: '1px solid var(--vafi-tooltip-border)',
                    borderRadius: '12px',
                    color: 'var(--vafi-tooltip-text)',
                  }}
                />
                <Area type="monotone" dataKey="ingresos" name="Ingresos ($M)" stroke="#ffcc29" strokeWidth={2.5} fill="url(#insIng)" />
                <Area type="monotone" dataKey="compromisos" name="Compromisos ($M)" stroke="#38bdf8" strokeWidth={2.5} fill="url(#insComp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartContainer>
      ) : (
        <ChartContainer
          title="Comparativo de Escenarios de Cierre 2026 vs. Proyecto Presupuesto 2027"
          subtitle="Comparación entre escenarios determinísticos de cierre 2026 (Conservador, Base, Favorable) y Proyecto 2027 ($523.290 M sin UNISALUD)."
          sourceLabel="vafiFinancialTruthEngine"
          cutoffLabel="Diciembre 2026"
          exportFileName="vafi_insights_escenarios_2026_2027"
          data={mediumTermData}
          tableColumns={[
            { key: 'name', label: 'Escenario / Vigencia' },
            { key: 'recaudo', label: 'Ingresos / Recaudo ($M)', align: 'right' },
            { key: 'pagos', label: 'Pagos / Apropiación ($M)', align: 'right' },
          ]}
        >
          <div className="w-full h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mediumTermData} margin={{ top: 10, right: 20, left: 10, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}B`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--vafi-tooltip-bg)',
                    border: '1px solid var(--vafi-tooltip-border)',
                    borderRadius: '12px',
                    color: 'var(--vafi-tooltip-text)',
                  }}
                />
                <Bar dataKey="recaudo" name="Ingresos / Recaudo ($M)" fill="#ffcc29" radius={[6, 6, 0, 0]} maxBarSize={48} />
                <Bar dataKey="pagos" name="Pagos / Apropiación ($M)" fill="#38bdf8" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartContainer>
      )}

      {/* Lista de las 6 Alertas Financieras Proactivas */}
      <section className="space-y-4">
        <h3 className="text-xl font-display font-bold text-white flex items-center gap-2">
          <LineChartIcon className="text-[#ffcc29]" size={20} />
          Matriz de Alertas Financieras Proactivas ({truth.alertasProactivas.length})
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {truth.alertasProactivas.map((a) => {
            const borderTone =
              a.prioridad === 'P0_CRITICA'
                ? 'border-l-rose-400'
                : a.prioridad === 'P1_ALTA'
                  ? 'border-l-amber-400'
                  : 'border-l-sky-400';
            const badgeTone =
              a.prioridad === 'P0_CRITICA'
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                : a.prioridad === 'P1_ALTA'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-sky-500/15 text-sky-300 border-sky-500/30';
            return (
              <div
                key={a.id}
                className={`glass-card rounded-2xl p-5 border border-white/10 border-l-4 ${borderTone} flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${badgeTone}`}>
                      {a.id} · {a.prioridad}
                    </span>
                    <span className="text-xs font-mono font-bold text-white num-tabular">{a.magnitud}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white leading-snug">{a.hallazgo}</h4>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    <strong className="text-white">Evidencia:</strong> {a.evidencia}
                  </p>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    <strong className="text-sky-300">Recomendación:</strong> {a.recomendacionTecnica}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onNavigate(a.moduloDestino)}
                    className="text-xs font-mono font-bold text-[#ffcc29] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Ir al módulo de análisis <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
