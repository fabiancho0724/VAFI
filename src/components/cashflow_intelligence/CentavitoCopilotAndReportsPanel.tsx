import React, { useState } from 'react';
import { Bot, Send, FileText, Download, Printer, ShieldCheck, BookOpen } from 'lucide-react';
import {
  CashFlowFilters,
  CashFlowIntelligenceResult,
  exportCashFlowToExcel,
  exportCleanedLongitudinalCSV,
  generateInstitutionalMarkdownReport,
} from '../../lib/cashFlowIntelligenceEngine';
import {
  answerCashFlowCopilotQuestion,
  BENCHMARK_COPILOT_QUESTIONS,
  CopilotAnswer,
} from '../../lib/centavitoCashFlowCopilot';
import { CierreFiscal2026ResultTS } from '../../lib/cierreFiscal2026Engine';

interface Props {
  result: CashFlowIntelligenceResult;
  filters: CashFlowFilters;
  cierreFiscal?: CierreFiscal2026ResultTS;
}

export function CentavitoCopilotAndReportsPanel({ result, filters, cierreFiscal }: Props) {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<CopilotAnswer[]>(() => [
    answerCashFlowCopilotQuestion(BENCHMARK_COPILOT_QUESTIONS[0], result, filters, cierreFiscal),
  ]);

  const handleAsk = (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    const ans = answerCashFlowCopilotQuestion(trimmed, result, filters, cierreFiscal);
    setHistory((prev) => [ans, ...prev]);
    setInput('');
  };

  const downloadMarkdown = (type: 'ejecutivo' | 'riesgos' | 'conciliacion' | 'escenarios' | 'cierre') => {
    const md = generateInstitutionalMarkdownReport(result, type);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `UPTC_VAFI_Informe_${type}_2026.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* COPILOTO FINANCIERO — CENTAVITO */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ffcc29]/20 border border-[#ffcc29]/40 flex items-center justify-center text-[#ffcc29]">
              <Bot size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Copiloto Financiero Determinístico — CENTAVITO</h3>
              <p className="text-xs text-zinc-400">
                Consulta exclusivamente el motor determinístico en centavos enteros (cero aritmética por inferencia textual; 8 campos de trazabilidad por respuesta).
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1">
            <ShieldCheck size={12} /> Motor Verificable Activo
          </span>
        </div>

        {/* 10 Benchmark Questions Quick Chips */}
        <div className="space-y-2">
          <p className="text-[10px] font-mono uppercase text-zinc-400">Preguntas Institucionales de Referencia (Sección 13):</p>
          <div className="flex flex-wrap gap-2">
            {BENCHMARK_COPILOT_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => handleAsk(q)}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-[#ffcc29]/15 border border-white/10 hover:border-[#ffcc29]/40 text-[11px] text-zinc-200 hover:text-[#ffcc29] transition-all cursor-pointer text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input Box */}
        <form
          onSubmit={(e) => { e.preventDefault(); handleAsk(input); }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Formule una pregunta financiera sobre ingresos, gastos, nómina, recursos negativos, tesorería o escenarios..."
            className="flex-1 bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#ffcc29]"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#ffcc29] hover:bg-[#ffcc29]/90 text-black font-bold text-xs font-mono flex items-center gap-1.5 cursor-pointer"
          >
            <Send size={14} /> Consultar
          </button>
        </form>

        {/* Structured Auditable Answers */}
        <div className="space-y-4 max-h-[540px] overflow-y-auto pr-1 custom-scrollbar">
          {history.map((ans) => (
            <div key={ans.id} className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#ffcc29]">{ans.pregunta}</p>
                <span className="text-[10px] font-mono text-zinc-500">{ans.timestamp}</span>
              </div>
              <p className="text-xs text-zinc-100 leading-relaxed">{ans.respuesta}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ans.cifrasUtilizadas.map((c, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-white/[0.03] border border-white/5">
                    <span className="text-[10px] text-zinc-400 block truncate" title={c.label}>{c.label}</span>
                    <span className="text-xs font-mono font-bold text-white tabular-nums">{c.valor}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[10px] font-mono text-zinc-400">
                <div><strong className="text-zinc-300">Período:</strong> {ans.periodoAnalizado}</div>
                <div><strong className="text-zinc-300">Filtros:</strong> {ans.filtrosAplicados}</div>
                <div><strong className="text-zinc-300">Método:</strong> {ans.metodoCalculo}</div>
                <div><strong className="text-zinc-300">Fuente:</strong> {ans.fuenteInformacion}</div>
                <div><strong className="text-emerald-400">Validación:</strong> {ans.estadoValidacion}</div>
                <div><strong className="text-amber-400">Limitaciones:</strong> {ans.limitaciones}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 16 — EXPORT CENTER */}
      <div className="glass-card p-6 space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Download size={18} className="text-[#38bdf8]" />
          Centro de Reportes y Exportaciones Institucionales (Sección 16)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => exportCashFlowToExcel(result)}
            className="p-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download size={14} /> Excel Multi-Hoja (.xlsx)
          </button>
          <button
            onClick={() => exportCleanedLongitudinalCSV(result.filteredRecords)}
            className="p-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download size={14} /> CSV Depurado (.csv)
          </button>
          <button
            onClick={() => window.print()}
            className="p-3 rounded-xl bg-[#ffcc29]/15 hover:bg-[#ffcc29]/25 border border-[#ffcc29]/30 text-[#ffcc29] text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer size={14} /> Imprimir / Guardar PDF
          </button>
          <button
            onClick={() => downloadMarkdown('ejecutivo')}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText size={14} /> Informe Ejecutivo (.md)
          </button>
          <button
            onClick={() => downloadMarkdown('riesgos')}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-mono flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText size={14} /> Informe de Riesgos
          </button>
          <button
            onClick={() => downloadMarkdown('conciliacion')}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-mono flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText size={14} /> Informe Conciliación
          </button>
          <button
            onClick={() => downloadMarkdown('escenarios')}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-mono flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText size={14} /> Informe Escenarios
          </button>
          <button
            onClick={() => downloadMarkdown('cierre')}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-mono flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText size={14} /> Informe Cierre Vigencia
          </button>
        </div>
      </div>

      {/* SECTION 14 — 10-SECTION INSTITUTIONAL ARGUMENT ENGINE */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <BookOpen size={18} className="text-[#ffcc29]" />
            Motor de Generación Automática de Argumentos (Estructura Institucional 10 Secciones)
          </h3>
          <span className="text-[10px] font-mono text-zinc-400">Rectoría • VAFI • Tesorería • Presupuesto • CSU • Control</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {result.argumentos10Secciones.map((sec) => (
            <div key={sec.orden} className="p-4 rounded-xl bg-black/35 border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-white">{sec.titulo}</h4>
                <span className="px-2 py-0.5 rounded bg-white/10 text-[#ffcc29] font-mono text-[9px] uppercase">{sec.etiqueta}</span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">{sec.texto}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
