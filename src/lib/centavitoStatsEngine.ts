/**
 * CENTAVITO 4.0 — MOTOR ESTADÍSTICO, ECONOMÉTRICO Y DE SIMULACIÓN DETERMINÍSTICA
 *
 * Proporciona cálculo puro, verificable y reproducible sobre las series reales de VAFI:
 *  - Estadística descriptiva (media, mediana, percentiles P25/P75/P90, varianza, desv. estándar, CV).
 *  - Estadística inferencial (correlación de Pearson, regresión lineal OLS, R², intervalo 95%).
 *  - Series temporales con validación walk-forward sin fuga de datos futuros (SMA-3, SES, Holt/ETS)
 *    y métricas MAE, RMSE y WAPE para seleccionar el modelo más parsimonioso y preciso.
 *  - Simulación Monte Carlo determinística con semilla fija (Mulberry32, N=1000) para bandas P10/P50/P90.
 *  - Detección de anomalías por Z-score.
 *  - Índice de concentración de ingresos Herfindahl-Hirschman (HHI).
 *  - Simulador de sensibilidad de Posgrados (Recurso R31 — Regla institucional 40% VAF / 60% Programas).
 */

export interface DescriptiveStatsResult {
  count: number;
  sum: number;
  mean: number;
  median: number;
  p25: number;
  p75: number;
  p90: number;
  min: number;
  max: number;
  variance: number;
  stdDev: number;
  cvPct: number;
}

function percentileSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function computeDescriptiveStats(values: number[]): DescriptiveStatsResult {
  const clean = values.filter((v) => Number.isFinite(v));
  const n = clean.length;
  if (n === 0) {
    return { count: 0, sum: 0, mean: 0, median: 0, p25: 0, p75: 0, p90: 0, min: 0, max: 0, variance: 0, stdDev: 0, cvPct: 0 };
  }
  const sorted = [...clean].sort((a, b) => a - b);
  const sum = clean.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const variance = n > 1 ? clean.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);
  const cvPct = mean !== 0 ? Number(((stdDev / Math.abs(mean)) * 100).toFixed(2)) : 0;

  return {
    count: n,
    sum,
    mean,
    median: percentileSorted(sorted, 50),
    p25: percentileSorted(sorted, 25),
    p75: percentileSorted(sorted, 75),
    p90: percentileSorted(sorted, 90),
    min: sorted[0],
    max: sorted[n - 1],
    variance,
    stdDev,
    cvPct,
  };
}

/** Tasa de Crecimiento Compuesto (CAGR %) */
export function computeCagr(initialValue: number, finalValue: number, periods: number): number {
  if (initialValue <= 0 || finalValue <= 0 || periods <= 0) return 0;
  return Number((((finalValue / initialValue) ** (1 / periods) - 1) * 100).toFixed(2));
}

export interface OlsRegressionResult {
  n: number;
  slope: number;
  intercept: number;
  pearsonR: number;
  r2: number;
  standardError: number;
  nextForecast: number;
  ci95Low: number;
  ci95High: number;
}

/** Correlación de Pearson y Regresión Lineal OLS simple con intervalo aproximado 95% */
export function computePearsonAndOls(x: number[], y: number[]): OlsRegressionResult {
  const n = Math.min(x.length, y.length);
  if (n < 2) {
    return { n, slope: 0, intercept: y[0] || 0, pearsonR: 0, r2: 0, standardError: 0, nextForecast: y[0] || 0, ci95Low: y[0] || 0, ci95High: y[0] || 0 };
  }
  const meanX = x.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const meanY = y.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let cov = 0;
  let varX = 0;
  let varY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    cov += dx * dy;
    varX += dx * dx;
    varY += dy * dy;
  }
  const slope = varX > 0 ? cov / varX : 0;
  const intercept = meanY - slope * meanX;
  const pearsonR = varX > 0 && varY > 0 ? cov / Math.sqrt(varX * varY) : 0;
  const r2 = pearsonR * pearsonR;

  let sse = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * x[i];
    sse += (y[i] - pred) ** 2;
  }
  const se = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;
  const nextX = x[n - 1] + 1;
  const nextForecast = intercept + slope * nextX;
  const margin = 1.96 * se;

  return {
    n,
    slope,
    intercept,
    pearsonR: Number(pearsonR.toFixed(4)),
    r2: Number(r2.toFixed(4)),
    standardError: se,
    nextForecast,
    ci95Low: nextForecast - margin,
    ci95High: nextForecast + margin,
  };
}

export interface TimeSeriesModelMetric {
  model: 'SMA_3' | 'SES_035' | 'HOLT_ETS';
  label: string;
  mae: number;
  rmse: number;
  wapePct: number;
  nextForecast: number;
}

export interface TimeSeriesBacktestResult {
  observations: number;
  winner: TimeSeriesModelMetric;
  models: TimeSeriesModelMetric[];
  noFutureLeakage: true;
}

/**
 * Validación temporal walk-forward sin fuga de datos futuros (evalúa desde t=3 hasta n-1).
 * Selecciona el modelo con menor WAPE privilegiando parsimonia si empatan.
 */
export function backtestTimeSeriesModels(series: number[]): TimeSeriesBacktestResult {
  const clean = series.filter((v) => Number.isFinite(v));
  const n = clean.length;
  const evalStart = Math.min(3, Math.max(1, n - 1));

  const evalErrors = (preds: number[], actuals: number[]) => {
    if (actuals.length === 0) return { mae: 0, rmse: 0, wapePct: 0 };
    let absSum = 0;
    let sqSum = 0;
    let actSum = 0;
    for (let i = 0; i < actuals.length; i++) {
      const err = actuals[i] - preds[i];
      absSum += Math.abs(err);
      sqSum += err * err;
      actSum += Math.abs(actuals[i]);
    }
    const mae = absSum / actuals.length;
    const rmse = Math.sqrt(sqSum / actuals.length);
    const wapePct = actSum > 0 ? Number(((absSum / actSum) * 100).toFixed(2)) : 0;
    return { mae, rmse, wapePct };
  };

  // 1. Promedio Móvil Simple (ventana 3)
  const smaPreds: number[] = [];
  const actuals: number[] = [];
  for (let t = evalStart; t < n; t++) {
    const win = clean.slice(Math.max(0, t - 3), t);
    smaPreds.push(win.reduce((a, b) => a + b, 0) / win.length);
    actuals.push(clean[t]);
  }
  const smaNext = clean.slice(-3).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(3, n));

  // 2. Suavizamiento Exponencial Simple (SES alpha=0.35)
  const alpha = 0.35;
  let sesLevel = clean[0] || 0;
  const sesPreds: number[] = [];
  for (let t = 1; t < n; t++) {
    if (t >= evalStart) sesPreds.push(sesLevel);
    sesLevel = alpha * clean[t] + (1 - alpha) * sesLevel;
  }
  const sesNext = sesLevel;

  // 3. Holt Linear Trend (ETS aditivo, alpha=0.35, beta=0.15)
  const beta = 0.15;
  let hLevel = clean[0] || 0;
  let hTrend = n >= 2 ? clean[1] - clean[0] : 0;
  const holtPreds: number[] = [];
  for (let t = 1; t < n; t++) {
    const pred = hLevel + hTrend;
    if (t >= evalStart) holtPreds.push(pred);
    const prevLevel = hLevel;
    hLevel = alpha * clean[t] + (1 - alpha) * (hLevel + hTrend);
    hTrend = beta * (hLevel - prevLevel) + (1 - beta) * hTrend;
  }
  const holtNext = Math.max(0, hLevel + hTrend);

  const models: TimeSeriesModelMetric[] = [
    { model: 'SMA_3', label: 'Promedio Móvil (3 periodos)', ...evalErrors(smaPreds, actuals), nextForecast: smaNext },
    { model: 'SES_035', label: 'Suavizamiento Exponencial Simple (α=0.35)', ...evalErrors(sesPreds, actuals), nextForecast: sesNext },
    { model: 'HOLT_ETS', label: 'Tendencia Lineal de Holt (ETS)', ...evalErrors(holtPreds, actuals), nextForecast: holtNext },
  ];

  // Ordenar por menor WAPE (parsimonia primero si diferencia < 0.25 pp)
  const winner = [...models].sort((a, b) => {
    if (Math.abs(a.wapePct - b.wapePct) < 0.25) return 0;
    return a.wapePct - b.wapePct;
  })[0];

  return { observations: n, winner, models, noFutureLeakage: true };
}

/** Generador pseudoaleatorio determinístico Mulberry32 (reproducible en auditoría) */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleStandardNormal(rand: () => number): number {
  const u1 = Math.max(1e-10, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export interface MonteCarloSimulationResult {
  trials: number;
  seed: number;
  basePostRezago: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  mean: number;
  stdDev: number;
  probPositivePostRezagoPct: number;
  histogram: { name: string; value: number }[];
  assumptions: string;
}

/**
 * Simulación Monte Carlo reproducible (N=1.000) sobre disponibilidad neta post-rezago al cierre 2026.
 */
export function runDeterministicMonteCarlo(params: {
  baseDispPostRezago: number;
  recaudoPendienteDic: number;
  nominaDicTotal: number;
  rezagoTotal: number;
  recaudoVolPct?: number; // ej. 18% desv. estándar en recaudo pendiente dic
  nominaVolPct?: number; // ej. 3.5% desv. estándar en nómina dic
  rezagoVolPct?: number; // ej. 6% desv. estándar en rezago
  trials?: number;
  seed?: number;
}): MonteCarloSimulationResult {
  const trials = Math.min(5000, Math.max(200, params.trials || 1000));
  const seed = params.seed ?? 20261231;
  const recVol = (params.recaudoVolPct ?? 18) / 100;
  const nomVol = (params.nominaVolPct ?? 3.5) / 100;
  const rezVol = (params.rezagoVolPct ?? 6) / 100;
  const rand = mulberry32(seed);

  const outcomes: number[] = [];
  let positiveCount = 0;

  for (let i = 0; i < trials; i++) {
    const zRec = sampleStandardNormal(rand);
    const zNom = sampleStandardNormal(rand);
    const zRez = sampleStandardNormal(rand);

    // Choque acotado en [-3σ, +3σ]
    const dRec = params.recaudoPendienteDic * Math.max(-0.55, Math.min(0.4, zRec * recVol));
    const dNom = params.nominaDicTotal * Math.max(-0.08, Math.min(0.12, zNom * nomVol));
    const dRez = params.rezagoTotal * Math.max(-0.15, Math.min(0.18, zRez * rezVol));

    const val = params.baseDispPostRezago + dRec - dNom - dRez;
    outcomes.push(val);
    if (val >= 0) positiveCount += 1;
  }

  const stats = computeDescriptiveStats(outcomes);
  const sorted = [...outcomes].sort((a, b) => a - b);
  const p10 = percentileSorted(sorted, 10);

  // Histograma en 6 bandas en $M para gráfico interactivo
  const minM = Math.floor(stats.min / 1e6);
  const maxM = Math.ceil(stats.max / 1e6);
  const bins = 6;
  const stepM = Math.max(1, (maxM - minM) / bins);
  const histogram = Array.from({ length: bins }, (_, idx) => {
    const lo = minM + idx * stepM;
    const hi = lo + stepM;
    const count = outcomes.filter((v) => {
      const m = v / 1e6;
      return idx === bins - 1 ? m >= lo && m <= hi : m >= lo && m < hi;
    }).length;
    return { name: `${Math.round(lo)} a ${Math.round(hi)}M`, value: count };
  });

  return {
    trials,
    seed,
    basePostRezago: params.baseDispPostRezago,
    p10,
    p25: stats.p25,
    p50: stats.median,
    p75: stats.p75,
    p90: stats.p90,
    mean: stats.mean,
    stdDev: stats.stdDev,
    probPositivePostRezagoPct: Number(((positiveCount / trials) * 100).toFixed(1)),
    histogram,
    assumptions: `Simulación Monte Carlo determinística (${trials} iteraciones, semilla ${seed}) con volatilidad σ=${Math.round(recVol * 100)}% en recaudo pendiente de diciembre, σ=${(nomVol * 100).toFixed(1)}% en nómina dic y σ=${Math.round(rezVol * 100)}% en rezago presupuestal.`,
  };
}

export interface ZScoreAnomalyItem {
  label: string;
  value: number;
  zScore: number;
  direction: 'ALTO' | 'BAJO';
}

export function detectZScoreAnomalies(
  items: { label: string; value: number }[],
  threshold = 1.6
): ZScoreAnomalyItem[] {
  const stats = computeDescriptiveStats(items.map((i) => i.value));
  if (stats.stdDev === 0) return [];
  return items
    .map((item) => {
      const z = (item.value - stats.mean) / stats.stdDev;
      return {
        label: item.label,
        value: item.value,
        zScore: Number(z.toFixed(2)),
        direction: (z >= 0 ? 'ALTO' : 'BAJO') as 'ALTO' | 'BAJO',
      };
    })
    .filter((x) => Math.abs(x.zScore) >= threshold)
    .sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));
}

export interface IncomeConcentrationResult {
  totalValue: number;
  hhi: number;
  classification: 'BAJA' | 'MODERADA' | 'ALTA';
  top3SharePct: number;
  top5SharePct: number;
  topSources: { code: string; name: string; value: number; sharePct: number }[];
}

export function computeIncomeConcentrationHHI(
  items: { code: string; name: string; value: number }[]
): IncomeConcentrationResult {
  const positive = items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  const totalValue = positive.reduce((s, i) => s + i.value, 0);
  if (totalValue <= 0) {
    return { totalValue: 0, hhi: 0, classification: 'BAJA', top3SharePct: 0, top5SharePct: 0, topSources: [] };
  }

  let hhi = 0;
  const withShare = positive.map((item) => {
    const sharePct = (item.value / totalValue) * 100;
    hhi += sharePct * sharePct;
    return { ...item, sharePct: Number(sharePct.toFixed(2)) };
  });

  const hhiRounded = Math.round(hhi);
  const classification: 'BAJA' | 'MODERADA' | 'ALTA' =
    hhiRounded > 2500 ? 'ALTA' : hhiRounded >= 1500 ? 'MODERADA' : 'BAJA';

  const top3SharePct = Number(withShare.slice(0, 3).reduce((s, i) => s + i.sharePct, 0).toFixed(2));
  const top5SharePct = Number(withShare.slice(0, 5).reduce((s, i) => s + i.sharePct, 0).toFixed(2));

  return {
    totalValue,
    hhi: hhiRounded,
    classification,
    top3SharePct,
    top5SharePct,
    topSources: withShare.slice(0, 6),
  };
}

export interface R31SensitivityResult {
  shockRecaudoPct: number;
  cuotaVafPct: number;
  recaudoBaseR31: number;
  recaudoSimuladoR31: number;
  deltaRecaudoR31: number;
  aporteVaf40Base: number;
  aporteVaf40Simulado: number;
  deltaAporteVaf: number;
  operacionProgramas60Simulado: number;
  cajaCierreBaseR31: number;
  cajaCierreSimuladaR31: number;
  esHipotetico: true;
}

/** Simulador determinístico de sensibilidad de Posgrados (R31) bajo regla institucional 40% VAF / 60% Programas */
export function simulateR31PosgradosSensitivity(params: {
  recaudoBaseR31: number;
  cajaCierreBaseR31: number;
  shockRecaudoPct: number;
  cuotaVafPct?: number;
}): R31SensitivityResult {
  const cuotaVafPct = Math.min(60, Math.max(20, params.cuotaVafPct ?? 40));
  const factor = 1 + params.shockRecaudoPct / 100;
  const recaudoSimuladoR31 = Math.round(params.recaudoBaseR31 * factor);
  const deltaRecaudoR31 = recaudoSimuladoR31 - params.recaudoBaseR31;
  const aporteVaf40Base = Math.round(params.recaudoBaseR31 * (cuotaVafPct / 100));
  const aporteVaf40Simulado = Math.round(recaudoSimuladoR31 * (cuotaVafPct / 100));
  const deltaAporteVaf = aporteVaf40Simulado - aporteVaf40Base;
  const operacionProgramas60Simulado = recaudoSimuladoR31 - aporteVaf40Simulado;
  const cajaCierreSimuladaR31 = params.cajaCierreBaseR31 + deltaRecaudoR31;

  return {
    shockRecaudoPct: params.shockRecaudoPct,
    cuotaVafPct,
    recaudoBaseR31: params.recaudoBaseR31,
    recaudoSimuladoR31,
    deltaRecaudoR31,
    aporteVaf40Base,
    aporteVaf40Simulado,
    deltaAporteVaf,
    operacionProgramas60Simulado,
    cajaCierreBaseR31: params.cajaCierreBaseR31,
    cajaCierreSimuladaR31,
    esHipotetico: true,
  };
}
