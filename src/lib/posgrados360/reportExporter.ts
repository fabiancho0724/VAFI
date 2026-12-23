/**
 * VAFI POSGRADOS 360° — GENERADOR DE INFORMES INSTITUCIONALES Y EXPORTACIONES
 *
 * Exporta informes técnicos diferenciados para 7 audiencias institucionales UPTC
 * en formatos PDF imprimible (HTML institucional), Excel multi-hoja (.xlsx),
 * CSV y JSON reproducible. Incluye las 16 secciones obligatorias y advertencia
 * explícita de documento técnico de apoyo (no certificación oficial).
 */
import * as XLSX from 'xlsx';
import {
  CreditBreakEvenResult,
  FinancialNpvResult,
  IaepResult,
  POSGRADOS_MODEL_VERSION,
  R31SustainabilityResult,
  VcapResult,
} from './financialEngine';
import {
  MultiYearProjectionResult,
  PosgradosMonteCarloResult,
  TornadoFactorRow,
} from './analyticsEngine';

export type ReportAudience =
  | 'Consejo Superior Universitario'
  | 'Rectoría'
  | 'Vicerrectoría Administrativa y Financiera'
  | 'Dirección de Planeación'
  | 'Comité de Posgrados'
  | 'Facultades'
  | 'Directores de programas';

export const REPORT_AUDIENCES: ReportAudience[] = [
  'Consejo Superior Universitario',
  'Rectoría',
  'Vicerrectoría Administrativa y Financiera',
  'Dirección de Planeación',
  'Comité de Posgrados',
  'Facultades',
  'Directores de programas',
];

export interface PosgradosReportBundle {
  audience: ReportAudience;
  scenarioName: string;
  cutoffDate: string;
  sources: string[];
  vcap: VcapResult;
  iaep: IaepResult;
  r31: R31SustainabilityResult;
  breakEven: CreditBreakEvenResult;
  monteCarlo: PosgradosMonteCarloResult;
  multiYear: MultiYearProjectionResult;
  npvBase: FinancialNpvResult;
  npvPesimista: FinancialNpvResult;
  npvOptimista: FinancialNpvResult;
  tornado: TornadoFactorRow[];
}

const fmtCOP = (v: number) => `$ ${Math.round(v).toLocaleString('es-CO')}`;
const fmtM = (v: number) => `$ ${(v / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;

export function exportPosgradosReportExcel(bundle: PosgradosReportBundle): void {
  const wb = XLSX.utils.book_new();

  const resumenRows = [
    ['INFORME TÉCNICO DE SIMULACIÓN — VAFI POSGRADOS 360° (UPTC)'],
    ['Audiencia destino', bundle.audience],
    ['Escenario simulado', bundle.scenarioName],
    ['Fecha de generación', new Date().toLocaleString('es-CO')],
    ['Fecha de corte de datos', bundle.cutoffDate],
    ['Versión del modelo', POSGRADOS_MODEL_VERSION],
    ['Fuentes', bundle.sources.join(' | ')],
    ['AVISO', 'Documento técnico de apoyo a la toma de decisiones; NO constituye certificación financiera oficial ni acto administrativo tarifario.'],
    [],
    ['INDICADOR CLAVE', 'VALOR'],
    ['VBCI Aplicable (COP/crédito)', bundle.vcap.vbci],
    ['VCAP Calculado (COP/crédito)', bundle.vcap.vcapRounded],
    ['Índice Ponderado VCAP', bundle.vcap.weightedIndexClamped],
    ['IAEP Calculado (%)', bundle.iaep.iaepCalculadoPct],
    ['IAEP Aplicable con piso IPC (%)', bundle.iaep.iaepAplicablePct],
    ['Ingresos R31 Simulados (COP)', bundle.r31.ingresosTotales],
    ['Deducción Central 45,5% (COP)', bundle.r31.deduccionCentralCOP],
    ['Costos Operativos Directos (COP)', bundle.r31.costosDirectosTotales],
    ['Excedente Operacional R31 (COP)', bundle.r31.excedenteNetoOperacional],
    ['Margen Operacional (%)', bundle.r31.margenOperacionalPct],
    ['RCCO (Razón Cobertura Costos)', bundle.r31.rcco],
    ['Créditos de Equilibrio', bundle.breakEven.creditosEquilibrio ?? 'No finito'],
    ['Estudiantes Equivalentes Equilibrio', bundle.breakEven.estudiantesEquivalentesRequeridos ?? 'No finito'],
    ['Monte Carlo Mediana Anual (COP)', bundle.monteCarlo.medianaAnual],
    ['Monte Carlo P5 / P95 (COP)', `${fmtCOP(bundle.monteCarlo.p5)} / ${fmtCOP(bundle.monteCarlo.p95)}`],
    ['Probabilidad Incumplimiento Meta (%)', bundle.monteCarlo.probIncumplimientoAnualPct],
    ['VAN 2027–2030 Base al 8% E.A. (COP)', bundle.npvBase.van],
    ['VAN Pesimista / Optimista (COP)', `${fmtCOP(bundle.npvPesimista.van)} / ${fmtCOP(bundle.npvOptimista.van)}`],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(resumenRows);
  XLSX.utils.book_append_sheet(wb, ws1, 'Resumen_Ejecutivo');

  const wsMulti = XLSX.utils.json_to_sheet(
    bundle.multiYear.rows.map((r) => ({
      Vigencia: r.year,
      'IAEP (%)': r.iaepPct,
      'Estudiantes SMLMV': r.smlmvStudents,
      'Estudiantes Créditos': r.creditsStudents,
      'Recaudo SMLMV Nominal (COP)': r.smlmvRevenueNominal,
      'Recaudo Créditos Nominal (COP)': r.creditsRevenueNominal,
      'Recaudo Transición Nominal (COP)': r.transitionRevenueNominal,
      'Recaudo Créditos Real (COP Base)': r.creditsRevenueReal,
      'Diferencial Créditos vs SMLMV (COP)': r.deltaCreditsVsSmlmvNominal,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsMulti, 'Multivigencia');

  const wsVan = XLSX.utils.json_to_sheet(
    bundle.npvBase.rows.map((r) => ({
      Vigencia: r.year,
      Periodo_t: r.t,
      'Ingresos (COP)': r.ingresos,
      'Egresos (COP)': r.egresos,
      'Flujo Neto FNE (COP)': r.flujoNeto,
      'Factor Descuento': r.factorDescuento,
      'Flujo Descontado (COP)': r.flujoDescontado,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsVan, 'VAN_Flujos');

  const wsAbc = XLSX.utils.json_to_sheet(
    bundle.r31.actividadesABC.map((a) => ({
      Actividad_ABC: a.actividad,
      Naturaleza: a.tipo,
      'Participación Directos (%)': a.participacionDirectosPct,
      'Costo Estimado (COP)': a.valorCOP,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsAbc, 'Costeo_ABC_R31');

  XLSX.writeFile(wb, `VAFI_Posgrados360_${bundle.scenarioName.replace(/\W+/g, '_')}_${Date.now()}.xlsx`);
}

export function exportPosgradosReportJSON(bundle: PosgradosReportBundle): void {
  const payload = {
    meta: {
      system: 'VAFI POSGRADOS 360° — UPTC',
      modelVersion: POSGRADOS_MODEL_VERSION,
      generatedAt: new Date().toISOString(),
      disclaimer: 'Documento técnico de apoyo; no constituye certificación financiera oficial.',
    },
    ...bundle,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VAFI_Posgrados360_Corrida_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportPosgradosReportCSV(bundle: PosgradosReportBundle): void {
  const headers = ['Vigencia', 'IAEP_Pct', 'Estudiantes_SMLMV', 'Estudiantes_Creditos', 'Recaudo_SMLMV_COP', 'Recaudo_Creditos_COP', 'Recaudo_Transicion_COP', 'Delta_COP'];
  const lines = [
    headers.join(';'),
    ...bundle.multiYear.rows.map((r) =>
      [r.year, r.iaepPct, r.smlmvStudents, r.creditsStudents, r.smlmvRevenueNominal, r.creditsRevenueNominal, r.transitionRevenueNominal, r.deltaCreditsVsSmlmvNominal].join(';')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VAFI_Posgrados360_Proyeccion_${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Genera informe institucional de 16 secciones listo para impresión/guardar como PDF */
export function exportPosgradosReportPrintablePDF(bundle: PosgradosReportBundle): void {
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Informe Técnico VAFI Posgrados 360° — ${bundle.audience}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; font-size: 12px; }
    h1 { font-size: 18px; border-bottom: 3px solid #eab308; padding-bottom: 8px; margin-bottom: 4px; }
    h2 { font-size: 14px; margin-top: 20px; color: #1e293b; border-left: 4px solid #eab308; padding-left: 8px; }
    .meta { background: #f8fafc; border: 1px solid #cbd5e1; padding: 12px; border-radius: 8px; margin: 12px 0; }
    .warn { background: #fffbeb; border: 1px solid #f59e0b; padding: 10px; border-radius: 6px; font-size: 11px; margin: 12px 0; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 11px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right; }
    th:first-child, td:first-child { text-align: left; }
    th { background: #0f172a; color: #ffffff; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <h1>UNIVERSIDAD PEDAGÓGICA Y TECNOLÓGICA DE COLOMBIA — VAFI POSGRADOS 360°</h1>
  <div><strong>Informe Técnico de Simulación e Inteligencia Financiera</strong> · Destinatario: <strong>${bundle.audience}</strong></div>
  <div class="meta">
    <strong>Escenario:</strong> ${bundle.scenarioName} |
    <strong>Fecha de generación:</strong> ${new Date().toLocaleString('es-CO')} |
    <strong>Fecha de corte:</strong> ${bundle.cutoffDate} |
    <strong>Versión modelo:</strong> ${POSGRADOS_MODEL_VERSION}
  </div>
  <div class="warn"><strong>AVISO DE GOBERNANZA:</strong> Este documento constituye un insumo técnico de apoyo para análisis colegiado; no sustituye certificaciones contables oficiales ni actos administrativos tarifarios aprobados por el Consejo Superior Universitario.</div>

  <h2>1–4. Resumen Ejecutivo, Escenario, Parámetros y Metodología</h2>
  <p>Se evaluó la transición al modelo de liquidación por créditos académicos bajo VBCI = 0,90 × PVI (${fmtCOP(bundle.vcap.vbci)}/crédito), VCAP ponderado = <strong>${fmtCOP(bundle.vcap.vcapRounded)}/crédito</strong> (factor ${bundle.vcap.weightedIndexClamped}) e IAEP aplicable = <strong>${bundle.iaep.iaepAplicablePct.toFixed(3)}%</strong> (con piso obligatorio en IPC).</p>

  <h2>5–7. Valoración, Comparación de Esquemas y Proyección Multivigencia</h2>
  <table>
    <thead><tr><th>Vigencia</th><th>IAEP (%)</th><th>Est. SMLMV</th><th>Est. Créditos</th><th>Recaudo SMLMV</th><th>Recaudo Créditos</th><th>Diferencial</th></tr></thead>
    <tbody>
      ${bundle.multiYear.rows.map((r) => `<tr><td>${r.year}</td><td>${r.iaepPct.toFixed(2)}%</td><td>${r.smlmvStudents.toLocaleString('es-CO')}</td><td>${r.creditsStudents.toLocaleString('es-CO')}</td><td>${fmtM(r.smlmvRevenueNominal)}</td><td>${fmtM(r.creditsRevenueNominal)}</td><td>${fmtM(r.deltaCreditsVsSmlmvNominal)}</td></tr>`).join('')}
    </tbody>
  </table>

  <h2>8–11. Sostenibilidad R31, Equilibrio por Créditos, Monte Carlo (${bundle.monteCarlo.iterations.toLocaleString('es-CO')} iter.) y VAN</h2>
  <table>
    <thead><tr><th>Indicador</th><th>Resultado Simulado</th><th>Unidad / Nota</th></tr></thead>
    <tbody>
      <tr><td>Ingresos R31 / Deducción Central 45,5% / Costos Directos</td><td>${fmtM(bundle.r31.ingresosTotales)} / ${fmtM(bundle.r31.deduccionCentralCOP)} / ${fmtM(bundle.r31.costosDirectosTotales)}</td><td>Margen operacional ${bundle.r31.margenOperacionalPct}% (RCCO ${bundle.r31.rcco}x)</td></tr>
      <tr><td>Punto de Equilibrio por Créditos</td><td>${bundle.breakEven.creditosEquilibrio ?? 'No finito'} créditos (${bundle.breakEven.estudiantesEquivalentesRequeridos ?? 'N/A'} est.)</td><td>Semáforo: ${bundle.breakEven.semaforo.toUpperCase()}</td></tr>
      <tr><td>Monte Carlo — Mediana Anual / P5–P95</td><td>${fmtM(bundle.monteCarlo.medianaAnual)} (${fmtM(bundle.monteCarlo.p5)} a ${fmtM(bundle.monteCarlo.p95)})</td><td>Riesgo incumplimiento meta ${fmtM(bundle.monteCarlo.metaAnual)}: ${bundle.monteCarlo.probIncumplimientoAnualPct}%</td></tr>
      <tr><td>VAN 2027–2030 (8% E.A.) — Pesimista / Base / Optimista</td><td>${fmtM(bundle.npvPesimista.van)} / ${fmtM(bundle.npvBase.van)} / ${fmtM(bundle.npvOptimista.van)}</td><td>TIR: ${bundle.npvBase.tir.applicable ? `${bundle.npvBase.tir.valuePct}%` : 'No aplicable (I₀ = $0)'}</td></tr>
    </tbody>
  </table>

  <h2>12–16. Conclusiones, Advertencias, Fuentes y Trazabilidad</h2>
  <p><strong>Fuentes utilizadas:</strong> ${bundle.sources.join(' · ')}.</p>
  <p><strong>Sensibilidad principal (Tornado):</strong> ${bundle.tornado.slice(0, 3).map((t) => `${t.variable} (amplitud ${fmtM(t.spreadM * 1e6)})`).join('; ')}.</p>
  <p><strong>Advertencias metodológicas:</strong> ${bundle.monteCarlo.advertenciaSupuestos} ${bundle.r31.desgloseReferenciaR31.notaSinDobleConteo}</p>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=980,height=720');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 300);
  } else {
    // Fallback descarga directa HTML imprimible si popup bloqueado
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Informe_VAFI_Posgrados360_${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
