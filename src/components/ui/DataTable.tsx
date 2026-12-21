import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Columns,
  Download,
  FileSpreadsheet,
  Search,
} from 'lucide-react';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  defaultVisible?: boolean;
  accessor: (row: T) => string | number | null | undefined;
  render?: (row: T) => React.ReactNode;
  footerTotal?: (filteredRows: T[]) => string | React.ReactNode;
}

interface DataTableProps<T> {
  title: string;
  subtitle?: string;
  rows: T[];
  columns: DataTableColumn<T>[];
  exportFileName?: string;
  pageSize?: number;
  searchPlaceholder?: string;
  onRowClick?: (row: T) => void;
  getRowKey: (row: T, index: number) => string;
}

export function DataTable<T>({
  title,
  subtitle,
  rows,
  columns,
  exportFileName = 'tabla_vafi',
  pageSize = 25,
  searchPlaceholder = 'Buscar recurso, concepto o valor...',
  onRowClick,
  getRowKey,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [showColMenu, setShowColMenu] = useState(false);
  const [visibleKeys, setVisibleKeys] = useState<string[]>(() =>
    columns.filter((c) => c.defaultVisible !== false).map((c) => c.key)
  );

  const activeColumns = useMemo(
    () => columns.filter((c) => visibleKeys.includes(c.key)),
    [columns, visibleKeys]
  );

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = q
      ? rows.filter((row) =>
          columns.some((col) => {
            const v = col.accessor(row);
            return v !== null && v !== undefined && String(v).toLowerCase().includes(q);
          })
        )
      : rows;

    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col) {
        list = [...list].sort((a, b) => {
          const va = col.accessor(a);
          const vb = col.accessor(b);
          if (typeof va === 'number' && typeof vb === 'number') {
            return sortDir === 'asc' ? va - vb : vb - va;
          }
          const sa = String(va ?? '');
          const sb = String(vb ?? '');
          return sortDir === 'asc' ? sa.localeCompare(sb, 'es') : sb.localeCompare(sa, 'es');
        });
      }
    }
    return list;
  }, [rows, columns, search, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleExportCSV = () => {
    const header = activeColumns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(';');
    const body = filteredAndSorted.map((row) =>
      activeColumns
        .map((c) => {
          const val = c.accessor(row);
          const text = val === null || val === undefined ? 'N/D' : String(val);
          return `"${text.replace(/"/g, '""')}"`;
        })
        .join(';')
    );
    const blob = new Blob(['\uFEFF' + [header, ...body].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFileName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportXLSX = () => {
    const aoa = [
      activeColumns.map((c) => c.label),
      ...filteredAndSorted.map((row) =>
        activeColumns.map((c) => {
          const val = c.accessor(row);
          return val === null || val === undefined ? 'N/D' : val;
        })
      ),
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Datos_VAFI');
    XLSX.writeFile(wb, `${exportFileName}.xlsx`);
  };

  const hasFooterTotals = activeColumns.some((c) => typeof c.footerTotal === 'function');

  return (
    <div className="glass-card rounded-[28px] p-6 md:p-8 border border-white/10 space-y-5 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#38bdf8] via-[#ffcc29] to-[#4ade80]" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-display font-bold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-on-surface-variant mt-1">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="bg-white/5 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#ffcc29] w-56"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColMenu((s) => !s)}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Columns size={13} />
              Columnas
            </button>
            {showColMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#0b101d] border border-white/15 shadow-2xl p-2 z-30 space-y-1">
                {columns.map((c) => {
                  const checked = visibleKeys.includes(c.key);
                  return (
                    <label
                      key={c.key}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 text-xs text-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setVisibleKeys((prev) =>
                            prev.includes(c.key)
                              ? prev.length > 1
                                ? prev.filter((k) => k !== c.key)
                                : prev
                              : [...prev, c.key]
                          );
                        }}
                      />
                      <span className="truncate">{c.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={13} /> CSV
          </button>

          <button
            type="button"
            onClick={handleExportXLSX}
            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-mono font-bold text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet size={13} /> Excel
          </button>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[520px] custom-scrollbar rounded-2xl border border-white/10">
        <table className="w-full text-xs font-mono border-collapse">
          <thead className="sticky top-0 z-10 bg-surface-container">
            <tr className="border-b border-white/10 text-on-surface-variant uppercase text-[10px]">
              {activeColumns.map((col) => {
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    aria-sort={isSorted ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className={`py-3 px-3 whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    {col.sortable !== false ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                      >
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? <ArrowUp size={11} className="text-[#ffcc29]" /> : <ArrowDown size={11} className="text-[#ffcc29]" />
                        ) : (
                          <ArrowUpDown size={11} className="opacity-40" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={activeColumns.length} className="py-10 text-center text-on-surface-variant">
                  Sin registros que coincidan con «{search}».
                </td>
              </tr>
            ) : (
              pageRows.map((row, idx) => (
                <tr
                  key={getRowKey(row, idx)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`border-b border-white/5 transition-colors ${
                    onRowClick ? 'cursor-pointer hover:bg-[#ffcc29]/10' : 'hover:bg-white/5'
                  }`}
                >
                  {activeColumns.map((col) => {
                    const raw = col.accessor(row);
                    return (
                      <td
                        key={col.key}
                        className={`py-2.5 px-3 num-tabular whitespace-nowrap ${
                          col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                        } text-white`}
                      >
                        {col.render ? col.render(row) : raw === null || raw === undefined ? 'N/D' : raw}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>

          {hasFooterTotals && filteredAndSorted.length > 0 && (
            <tfoot className="sticky bottom-0 bg-surface-container border-t-2 border-[#ffcc29]/40 font-bold">
              <tr>
                {activeColumns.map((col) => (
                  <td
                    key={col.key}
                    className={`py-3 px-3 num-tabular whitespace-nowrap text-[#ffcc29] ${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    {col.footerTotal ? col.footerTotal(filteredAndSorted) : ''}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-on-surface-variant">
        <span>
          Mostrando <strong className="text-white">{pageRows.length}</strong> de{' '}
          <strong className="text-white">{filteredAndSorted.length}</strong> registros filtrados
          {filteredAndSorted.length !== rows.length && ` (de ${rows.length} totales)`}
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 disabled:opacity-40 hover:bg-white/10 cursor-pointer"
            >
              Anterior
            </button>
            <span>
              Página {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 disabled:opacity-40 hover:bg-white/10 cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
