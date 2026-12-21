import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  Download,
  ArrowRight,
  CheckCircle2,
  List,
  Grid,
} from 'lucide-react';

interface FiscalEvent {
  id: string;
  year: number;
  month: number; // 0-indexed (11 = Diciembre)
  day: number;
  title: string;
  time: string;
  area: string;
  category: 'cierre' | 'comite' | 'reporte' | 'pac';
  description: string;
  targetScreen: string;
}

const MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const FISCAL_EVENTS: FiscalEvent[] = [
  {
    id: 'ev-dic-02',
    year: 2026,
    month: 11,
    day: 2,
    title: 'Oficio Derecho de Petición (Numerales 1–16)',
    time: '09:00',
    area: 'Vicerrectoría Administrativa y Financiera',
    category: 'reporte',
    description: 'Radicación de conciliación presupuestal y bancaria (Tablas 1–3 y Numeral 11 sin duplicar Comprobante 3550).',
    targetScreen: 'informe-flujo-caja',
  },
  {
    id: 'ev-dic-15',
    year: 2026,
    month: 11,
    day: 15,
    title: 'Corte 3 Fuentes y Validación de Reaforos',
    time: '17:00',
    area: 'Dirección Financiera y Presupuesto',
    category: 'comite',
    description: 'Conciliación Resumen Hoy ($565.247,6 M recaudo), Ingresos Flujo(1) y Gastos Flujo(1); revisión de 9 recursos en exceso sobre aforo.',
    targetScreen: 'inteligencia-caja',
  },
  {
    id: 'ev-dic-22',
    year: 2026,
    month: 11,
    day: 22,
    title: 'Liquidación Nómina y Prestaciones de Diciembre',
    time: '14:00',
    area: 'Talento Humano y Tesorería',
    category: 'cierre',
    description: 'Cierre de obligaciones salariales y prestacionales grupo 2.1.1 (parámetro prudencial $76.000 M).',
    targetScreen: 'nomina',
  },
  {
    id: 'ev-dic-28',
    year: 2026,
    month: 11,
    day: 28,
    title: 'Comité Presupuestal de Cierre y Depuración de CDP/CRP',
    time: '08:00 - 11:00',
    area: 'Consejo Superior / VAFI',
    category: 'comite',
    description: 'Verificación de compromisos sin ejecución y constitución preliminar de Cuentas por Pagar y Reservas Presupuestales.',
    targetScreen: 'inteligencia-caja',
  },
  {
    id: 'ev-dic-31',
    year: 2026,
    month: 11,
    day: 31,
    title: 'Cierre Definitivo de Vigencia Fiscal 2026',
    time: '23:59',
    area: 'Vicerrectoría Administrativa y Financiera',
    category: 'cierre',
    description: 'Clausura contable y presupuestal vigencia 2026; determinación de rezago definitivo y excedentes netos Art. 9.',
    targetScreen: 'inteligencia-caja',
  },
  {
    id: 'ev-ene-15',
    year: 2027,
    month: 0,
    day: 15,
    title: 'Apertura Presupuesto 2027 y Programación PAC',
    time: '08:00',
    area: 'Planeación y Presupuesto',
    category: 'pac',
    description: 'Incorporación operativa del Presupuesto 2027 ($523.290 M sin UNISALUD / Unidad 01 $439.856 M) y primera doceava de Gratuidad R10.5.',
    targetScreen: 'presupuesto-comparativo',
  },
  {
    id: 'ev-ene-20',
    year: 2027,
    month: 0,
    day: 20,
    title: 'Constitución Formal de Reservas y Cuentas por Pagar',
    time: '16:00',
    area: 'Contabilidad y Tesorería',
    category: 'reporte',
    description: 'Resolución definitiva del rezago presupuestal 2026 respaldado 100% en extractos bancarios conciliados.',
    targetScreen: 'caja-hoy',
  },
  {
    id: 'ev-feb-15',
    year: 2027,
    month: 1,
    day: 15,
    title: 'Reporte Consolidado CHIP / SIAF Cierre 2026',
    time: '18:00',
    area: 'Contaduría y Control Interno',
    category: 'reporte',
    description: 'Transmisión oficial de ejecución presupuestal y estados financieros a entes de control.',
    targetScreen: 'reports',
  },
];

const CATEGORY_STYLE: Record<FiscalEvent['category'], { border: string; badge: string; dot: string; label: string }> = {
  cierre: { border: 'border-l-rose-400', badge: 'bg-rose-500/15 text-rose-300', dot: 'bg-rose-400', label: 'Cierre' },
  comite: { border: 'border-l-sky-400', badge: 'bg-sky-500/15 text-sky-300', dot: 'bg-sky-400', label: 'Comité' },
  reporte: { border: 'border-l-[#ffcc29]', badge: 'bg-amber-500/15 text-amber-300', dot: 'bg-[#ffcc29]', label: 'Reporte' },
  pac: { border: 'border-l-emerald-400', badge: 'bg-emerald-500/15 text-emerald-300', dot: 'bg-emerald-400', label: 'PAC' },
};

export function CalendarScreen({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11); // Diciembre 2026
  const [viewMode, setViewMode] = useState<'month' | 'list'>('month');
  const [selectedDay, setSelectedDay] = useState<number | null>(21);
  const [exportToast, setExportToast] = useState<string | null>(null);

  const goPrevMonth = () => {
    setSelectedDay(null);
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setSelectedDay(null);
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToCurrent = () => {
    setViewYear(2026);
    setViewMonth(11);
    setSelectedDay(21);
  };

  const calendarCells = useMemo(() => {
    const firstDayJs = new Date(viewYear, viewMonth, 1).getDay(); // 0=Dom..6=Sab
    const mondayOffset = (firstDayJs + 6) % 7; // 0=Lun..6=Dom
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalSlots = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;

    return Array.from({ length: totalSlots }, (_, idx) => {
      const dayNum = idx - mondayOffset + 1;
      const inMonth = dayNum >= 1 && dayNum <= daysInMonth;
      const events = inMonth
        ? FISCAL_EVENTS.filter((e) => e.year === viewYear && e.month === viewMonth && e.day === dayNum)
        : [];
      return { dayNum, inMonth, events };
    });
  }, [viewYear, viewMonth]);

  const monthEvents = useMemo(
    () =>
      FISCAL_EVENTS.filter((e) => e.year === viewYear && e.month === viewMonth).sort((a, b) => a.day - b.day),
    [viewYear, viewMonth]
  );

  const displayedEvents = useMemo(() => {
    if (selectedDay !== null) {
      const exact = monthEvents.filter((e) => e.day === selectedDay);
      if (exact.length > 0) return exact;
    }
    return monthEvents.length > 0 ? monthEvents : FISCAL_EVENTS.slice(0, 4);
  }, [monthEvents, selectedDay]);

  const handleExportICS = () => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//UPTC VAFI 3.0//Calendario Fiscal//ES',
      ...FISCAL_EVENTS.flatMap((ev) => {
        const dt = `${ev.year}${pad(ev.month + 1)}${pad(ev.day)}`;
        return [
          'BEGIN:VEVENT',
          `UID:${ev.id}@vafi.uptc.edu.co`,
          `DTSTART;VALUE=DATE:${dt}`,
          `SUMMARY:${ev.title}`,
          `DESCRIPTION:${ev.description} (${ev.area})`,
          'END:VEVENT',
        ];
      }),
      'END:VCALENDAR',
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'VAFI_UPTC_Calendario_Fiscal_2026_2027.ics';
    a.click();
    URL.revokeObjectURL(url);
    setExportToast('Cronograma fiscal exportado (.ICS)');
    setTimeout(() => setExportToast(null), 3000);
  };

  return (
    <div className="flex flex-col mb-20 max-w-7xl mx-auto gap-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <p className="text-secondary text-xs uppercase tracking-widest font-bold font-mono mb-1">
            UPTC · CRONOGRAMA FISCAL 2026–2027
          </p>
          <h2 className="text-3xl font-bold font-display text-white mb-1">Calendario Fiscal y Planeación</h2>
          <p className="text-on-surface-variant text-sm max-w-2xl">
            Hitos de cierre de vigencia 2026, constitución de rezago presupuestal, programación PAC 2027 y reportes a entes de control.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={goToCurrent}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-white cursor-pointer"
          >
            Dic 2026 (Hoy)
          </button>
          <button
            type="button"
            onClick={handleExportICS}
            className="px-4 py-2 rounded-xl bg-primary-container text-on-primary-container font-bold text-xs font-mono inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer"
          >
            <Download size={14} /> Exportar .ICS
          </button>
        </div>
      </div>

      {exportToast && (
        <div role="status" className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono inline-flex items-center gap-2 self-start">
          <CheckCircle2 size={14} /> {exportToast}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 glass-card rounded-[28px] p-6 md:p-8">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div className="flex items-center gap-3">
              <h3 className="text-2xl font-bold text-white min-w-[180px]">
                {MONTH_NAMES_ES[viewMonth]} {viewYear}
              </h3>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="Mes anterior"
                  className="p-2 bg-white/5 hover:bg-white/15 border border-white/10 rounded-lg text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="Mes siguiente"
                  className="p-2 bg-white/5 hover:bg-white/15 border border-white/10 rounded-lg text-white transition-colors cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="flex gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={`text-xs font-mono font-bold px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'month' ? 'bg-primary-container text-black' : 'text-on-surface-variant hover:text-white'
                }`}
              >
                <Grid size={13} /> Mes
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`text-xs font-mono font-bold px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'list' ? 'bg-primary-container text-black' : 'text-on-surface-variant hover:text-white'
                }`}
              >
                <List size={13} /> Lista ({FISCAL_EVENTS.length})
              </button>
            </div>
          </div>

          {viewMode === 'month' ? (
            <div className="grid grid-cols-7 gap-px bg-white/10 border border-white/10 rounded-2xl overflow-hidden">
              {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day) => (
                <div
                  key={day}
                  className="bg-surface-container p-2.5 text-center text-[11px] font-mono font-bold text-on-surface-variant uppercase tracking-wider"
                >
                  {day}
                </div>
              ))}
              {calendarCells.map((cell, i) => {
                const isToday = viewYear === 2026 && viewMonth === 11 && cell.dayNum === 21;
                const isSelected = cell.inMonth && selectedDay === cell.dayNum;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!cell.inMonth}
                    onClick={() => cell.inMonth && setSelectedDay(cell.dayNum)}
                    className={`bg-surface-container-low min-h-[76px] sm:min-h-[88px] p-2 text-left flex flex-col justify-between transition-colors relative ${
                      !cell.inMonth ? 'opacity-25 cursor-default' : 'cursor-pointer hover:bg-white/10'
                    } ${isSelected ? 'ring-2 ring-inset ring-[#ffcc29] bg-[#ffcc29]/10' : ''} ${
                      isToday && !isSelected ? 'bg-sky-500/10' : ''
                    }`}
                  >
                    <span
                      className={`text-xs font-mono ${
                        isToday ? 'text-[#ffcc29] font-extrabold' : 'text-white'
                      }`}
                    >
                      {cell.inMonth ? cell.dayNum : ''}
                    </span>

                    {cell.events.length > 0 && (
                      <div className="space-y-1 w-full">
                        {cell.events.map((ev) => (
                          <div
                            key={ev.id}
                            className={`text-[9px] font-mono px-1.5 py-0.5 rounded truncate ${CATEGORY_STYLE[ev.category].badge}`}
                            title={ev.title}
                          >
                            {ev.title}
                          </div>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {FISCAL_EVENTS.map((ev) => (
                <div
                  key={ev.id}
                  className={`p-4 bg-white/5 rounded-2xl border border-white/10 border-l-4 ${CATEGORY_STYLE[ev.category].border} flex flex-col sm:flex-row justify-between gap-3`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${CATEGORY_STYLE[ev.category].badge}`}>
                        {ev.day} {MONTH_NAMES_ES[ev.month].slice(0, 3)} {ev.year} · {ev.time}
                      </span>
                      <span className="text-xs font-bold text-white">{ev.title}</span>
                    </div>
                    <p className="text-xs text-on-surface-variant">{ev.description}</p>
                    <p className="text-[11px] font-mono text-on-surface-variant/80">{ev.area}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(ev.targetScreen)}
                    className="self-start sm:self-center px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-sky-300 text-xs font-mono inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    Abrir módulo <ArrowRight size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="glass-card rounded-[28px] p-6">
            <h3 className="text-lg font-display font-bold text-white mb-4 flex items-center gap-2">
              <CalendarIcon className="text-[#ffcc29]" size={18} />
              {selectedDay ? `Hitos — ${selectedDay} de ${MONTH_NAMES_ES[viewMonth]}` : `Hitos de ${MONTH_NAMES_ES[viewMonth]} ${viewYear}`}
            </h3>

            <div className="space-y-3">
              {displayedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className={`p-4 bg-white/5 rounded-2xl border-l-4 ${CATEGORY_STYLE[ev.category].border} space-y-2`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-white text-sm leading-snug">{ev.title}</h4>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded shrink-0 ${CATEGORY_STYLE[ev.category].badge}`}>
                      {ev.day} {MONTH_NAMES_ES[ev.month].slice(0, 3)}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">{ev.description}</p>
                  <div className="flex items-center justify-between pt-1 text-[11px] text-on-surface-variant font-mono">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={11} /> {ev.time}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(ev.targetScreen)}
                      className="text-sky-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      Ir al módulo <ArrowRight size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-[28px] p-6 bg-amber-500/10 border border-amber-500/25 flex gap-3.5">
            <AlertCircle className="text-[#ffcc29] shrink-0 mt-0.5" size={22} />
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white">Alerta Activa de Cierre Fiscal 2026</h4>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Quedan 10 días calendario para el cierre de vigencia al 31 de diciembre de 2026. Revise las fuentes con disponibilidad negativa (R10.5, R16.0 y R34) y los 9 recursos con reaforo requerido.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('inteligencia-caja')}
                className="text-xs font-mono font-bold text-[#ffcc29] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <FileText size={13} /> Abrir Panel de Cierre Fiscal 2026 →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
