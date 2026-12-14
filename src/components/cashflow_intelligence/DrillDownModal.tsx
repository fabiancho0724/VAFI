import React, { useState, useMemo } from 'react';
import { X, Download, Search, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import {
  CompactCashFlowRecord,
  centsToNum,
  fmtCOP,
  MONTH_LABELS,
  exportCleanedLongitudinalCSV,
} from '../../lib/cashFlowIntelligenceEngine';

interface DrillDownModalProps {
  title: string;
  subtitle?: string;
  records: CompactCashFlowRecord[];
  onClose: () => void;
}

export function DrillDownModal({ title, subtitle, records, onClose }: DrillDownModalProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.n.toLowerCase().includes(q) ||
        r.c.toLowerCase().includes(q) ||
        r.u.toLowerCase().includes(q) ||
        r.r.toLowerCase().includes(q) ||
        String(r.l).includes(q)
    );
  }, [records, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const slice = filtered.slice((page - 1) * pageSize, page * pageSize);

  const sumIng = filtered.filter((r) => r.t === 'I').reduce((a, b) => a + b.cents, 0);
  const sumGas = filtered.filter((r) => r.t === 'G').reduce((a, b) => a + b.cents, 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle drill-down: ${title}`}
    >
      <div className="bg-[#111114] border border-white/15 rounded-2xl w-full max-w-6xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-4 bg-white/[0.02]">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#ffcc29] uppercase tracking-wider">
              <FileSpreadsheet size={14} />
              Trazabilidad Drill-Down hasta Registro Original CSV
            </div>
            <h3 className="text-lg font-bold text-white mt-0.5">{title}</h3>
            {subtitle && <p className="text-xs text-zinc-400">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportCleanedLongitudinalCSV(filtered, `drilldown_${title.replace(/[^a-z0-9]/gi, '_')}.csv`)}
              className="px-3 py-1.5 rounded-lg bg-[#ffcc29]/15 hover:bg-[#ffcc29]/25 text-[#ffcc29] border border-[#ffcc29]/30 text-xs font-mono flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} /> Exportar CSV ({filtered.length})
            </button>
            <button
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-black/30">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Filtrar por código, concepto, línea CSV..."
              className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#ffcc29]"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-mono tabular-nums">
            <span className="text-emerald-400">Ingresos: {fmtCOP(centsToNum(sumIng), 2)}</span>
            <span className="text-rose-400">Gastos: {fmtCOP(centsToNum(sumGas), 2)}</span>
            <span className="text-[#ffcc29]">Diferencial: {fmtCOP(centsToNum(sumIng - sumGas), 2)}</span>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-[#18181b] text-zinc-400 font-mono uppercase text-[10px] border-b border-white/10">
              <tr>
                <th className="p-2.5">Archivo / Línea</th>
                <th className="p-2.5">Mes</th>
                <th className="p-2.5">Tipo</th>
                <th className="p-2.5">Recurso</th>
                <th className="p-2.5">Código</th>
                <th className="p-2.5">Unidad / Sección</th>
                <th className="p-2.5">Concepto</th>
                <th className="p-2.5 text-right">Valor Exacto</th>
                <th className="p-2.5">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {slice.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.03]">
                  <td className="p-2.5 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                    {r.f.replace('.csv', '')} <span className="text-[#38bdf8]">L{r.l}</span>
                  </td>
                  <td className="p-2.5 font-mono text-zinc-300">{MONTH_LABELS[r.m] || r.m}</td>
                  <td className="p-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.t === 'I' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
                      {r.t === 'I' ? 'INGRESO' : 'GASTO'}
                    </span>
                  </td>
                  <td className="p-2.5 font-mono text-[#ffcc29] font-bold">{r.r}</td>
                  <td className="p-2.5 font-mono text-zinc-300">{r.c}</td>
                  <td className="p-2.5 text-zinc-300 max-w-[180px] truncate" title={`${r.u} / ${r.s}`}>{r.u}</td>
                  <td className="p-2.5 text-zinc-200 max-w-[260px] truncate" title={r.n}>{r.n}</td>
                  <td className={`p-2.5 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${r.neg ? 'text-amber-400' : 'text-white'}`}>
                    {fmtCOP(centsToNum(r.cents), 2)}
                  </td>
                  <td className="p-2.5">
                    {r.neg || r.dup ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-amber-400 font-mono">
                        <AlertTriangle size={11} />
                        {r.neg ? 'Ajuste Neg.' : 'Dup. Potencial'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-400 font-mono">Validado</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-t border-white/10 flex items-center justify-between text-xs font-mono text-zinc-400 bg-black/40">
          <span>Mostrando {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} de {filtered.length} registros</span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            >
              Anterior
            </button>
            <span>Pág. {page} / {totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
