import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Table as TableIcon,
  BarChart3,
  X,
} from 'lucide-react';

export interface ChartTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
  format?: (val: any) => string;
}

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  sourceLabel?: string;
  cutoffLabel?: string;
  exportFileName?: string;
  data?: Record<string, any>[];
  tableColumns?: ChartTableColumn[];
  headerRight?: React.ReactNode;
  footerNote?: string;
  children: React.ReactNode;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  sourceLabel,
  cutoffLabel,
  exportFileName = 'grafico_vafi',
  data = [],
  tableColumns = [],
  headerRight,
  footerNote,
  children,
}) => {
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const handleExportCSV = () => {
    if (!data.length) return;
    const cols = tableColumns.length
      ? tableColumns
      : Object.keys(data[0]).map((k) => ({ key: k, label: k }));
    const header = cols.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(';');
    const rows = data.map((row) =>
      cols
        .map((c) => {
          const raw = row[c.key];
          const text = raw === null || raw === undefined ? '' : String(raw);
          return `"${text.replace(/"/g, '""')}"`;
        })
        .join(';')
    );
    const bom = '\uFEFF';
    const blob = new Blob([bom + [header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFileName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportStatus('CSV exportado');
    setTimeout(() => setExportStatus(null), 2200);
  };

  const handleExportPNG = () => {
    const root = containerRef.current;
    if (!root) return;
    const svg = root.querySelector('svg.recharts-surface') as SVGSVGElement | null;
    if (!svg) {
      setExportStatus('Cambie a vista gráfico para exportar PNG');
      setTimeout(() => setExportStatus(null), 2500);
      return;
    }
    try {
      const rect = svg.getBoundingClientRect();
      const width = Math.max(600, Math.round(rect.width * 2));
      const height = Math.max(360, Math.round(rect.height * 2));
      const cloned = svg.cloneNode(true) as SVGSVGElement;
      cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      cloned.setAttribute('width', String(width));
      cloned.setAttribute('height', String(height));
      const svgStr = new XMLSerializer().serializeToString(cloned);
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height + 48;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const isLight = document.documentElement.getAttribute('data-theme') === 'light';
          ctx.fillStyle = isLight ? '#ffffff' : '#0d1017';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
          ctx.font = 'bold 20px Inter, sans-serif';
          ctx.fillText(`UPTC VAFI — ${title}`, 24, 32);
          ctx.drawImage(img, 0, 44, width, height);
          const pngUrl = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${exportFileName}.png`;
          a.click();
          setExportStatus('PNG exportado');
          setTimeout(() => setExportStatus(null), 2200);
        }
        URL.revokeObjectURL(url);
      };
      img.src = url;
    } catch {
      setExportStatus('No fue posible generar la imagen');
      setTimeout(() => setExportStatus(null), 2500);
    }
  };

  const body = (
    <div
      ref={containerRef}
      className={`glass-card rounded-[28px] p-6 md:p-8 border border-white/10 relative overflow-hidden flex flex-col gap-5 ${
        isFullscreen ? 'w-full h-full max-w-7xl mx-auto overflow-y-auto' : ''
      }`}
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#ffcc29] via-[#38bdf8] to-[#4ade80]" />

      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-xl md:text-2xl font-display font-bold text-white leading-tight">{title}</h3>
          {subtitle && <p className="text-xs text-on-surface-variant max-w-2xl leading-relaxed">{subtitle}</p>}
          {(sourceLabel || cutoffLabel) && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-mono text-on-surface-variant">
              {sourceLabel && <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">Fuente: {sourceLabel}</span>}
              {cutoffLabel && <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">Corte: {cutoffLabel}</span>}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {headerRight}
          {data.length > 0 && tableColumns.length > 0 && (
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'chart' ? 'table' : 'chart'))}
              aria-label={viewMode === 'chart' ? 'Ver tabla accesible de datos' : 'Ver gráfico interactivo'}
              title={viewMode === 'chart' ? 'Alternar a tabla accesible' : 'Alternar a gráfico'}
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {viewMode === 'chart' ? <TableIcon size={13} /> : <BarChart3 size={13} />}
              <span className="hidden sm:inline">{viewMode === 'chart' ? 'Tabla' : 'Gráfico'}</span>
            </button>
          )}
          {data.length > 0 && (
            <button
              type="button"
              onClick={handleExportCSV}
              aria-label={`Exportar datos de ${title} a CSV`}
              title="Exportar serie a CSV"
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} />
              <span className="hidden sm:inline">CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportPNG}
            aria-label={`Exportar imagen PNG de ${title}`}
            title="Exportar imagen PNG"
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ImageIcon size={13} />
            <span className="hidden sm:inline">PNG</span>
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver gráfico en pantalla completa'}
            title={isFullscreen ? 'Cerrar pantalla completa (Esc)' : 'Pantalla completa'}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {exportStatus && (
        <div role="status" className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-1.5 self-end">
          ✓ {exportStatus}
        </div>
      )}

      {viewMode === 'chart' ? (
        <div className="w-full">{children}</div>
      ) : (
        <div className="overflow-x-auto max-h-[420px] custom-scrollbar rounded-xl border border-white/10">
          <table className="w-full text-xs font-mono text-left border-collapse">
            <thead className="sticky top-0 bg-surface-container z-10">
              <tr className="border-b border-white/10 text-on-surface-variant uppercase text-[10px]">
                {tableColumns.map((col) => (
                  <th key={col.key} className={`py-2.5 px-3 ${col.align === 'right' ? 'text-right' : 'text-left'}`}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-white/5 hover:bg-white/5">
                  {tableColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-2 px-3 num-tabular ${col.align === 'right' ? 'text-right' : 'text-left'} text-white`}
                    >
                      {col.format ? col.format(row[col.key]) : row[col.key] ?? 'N/D'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {footerNote && (
        <p className="text-[11px] font-mono text-on-surface-variant border-t border-white/5 pt-3 leading-relaxed">
          {footerNote}
        </p>
      )}
    </div>
  );

  if (isFullscreen) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-4 md:p-8 flex flex-col"
      >
        <div className="flex justify-end mb-2 max-w-7xl w-full mx-auto">
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-mono inline-flex items-center gap-1 cursor-pointer"
          >
            <X size={14} /> Cerrar (Esc)
          </button>
        </div>
        {body}
      </div>
    );
  }

  return body;
};
