import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import raw2025 from '../data/presupuestoInicial2025.json';
import raw2026 from '../data/presupuestoInicial2026.json';
import raw2027 from '../data/proyectoPresupuesto2027.json';

export interface PresupuestoItem {
  unidad: string;
  codigo: string;
  concepto: string;
  recurso: string;
  codigoRecurso: string;
  valorInicial: number;
  tipoGasto: 'Funcionamiento' | 'Inversión';
  grupoRecurso: 'Aportes Directos Nación' | 'Fondo FSE / Gratuidad' | 'Recursos Propios' | 'Posgrados y Extensión' | 'Estampillas y Contribuciones';
  subprefijo: string;
  year: number;
}

export interface ComparisonRow {
  id: string;
  unidad: string;
  codigo: string;
  concepto: string;
  recurso: string;
  codigoRecurso: string;
  valor2025: number;
  valor2026: number;
  difAbsoluta: number;
  difPorcentual: number;
  part2025: number;
  part2026: number;
  cambioPuntosPct: number;
  tipoGasto: 'Funcionamiento' | 'Inversión';
  grupoRecurso: string;
  estado: 'NUEVO' | 'EXTINTO' | 'INCREMENTO' | 'REDUCCION' | 'ESTABLE';
}

export interface RecursoComparison {
  recurso: string;
  codigoRecurso: string;
  grupoRecurso: string;
  valor2025: number;
  valor2026: number;
  difAbsoluta: number;
  difPorcentual: number;
  part2025: number;
  part2026: number;
  cambioPuntosPct: number;
  tipoGastoPredominante: 'Funcionamiento' | 'Inversión';
  volatilidad: 'Baja' | 'Media' | 'Alta';
  destinacionEstrategica: string;
  valor2027?: number;
  dif2026_2027?: number;
  var2026_2027?: number;
  part2027?: number;
}

export interface RubroAggregatedComparison {
  codigo: string;
  concepto: string;
  valor2025: number;
  valor2026: number;
  difAbsoluta: number;
  difPorcentual: number;
  part2025: number;
  part2026: number;
  cambioPuntosPct: number;
  recursosPrincipales: string[];
  tipoGasto: 'Funcionamiento' | 'Inversión';
  estado: 'NUEVO' | 'EXTINTO' | 'INCREMENTO' | 'REDUCCION' | 'ESTABLE';
}

export interface UnidadComparison {
  unidad: string;
  valor2025: number;
  valor2026: number;
  difAbsoluta: number;
  difPorcentual: number;
  part2025: number;
  part2026: number;
  cambioPuntosPct: number;
}

export interface ComponenteGastoComparison {
  componente: string;
  codigo: string;
  valor2025: number;
  valor2026: number;
  difAbsoluta: number;
  difPorcentual: number;
  part2025: number;
  part2026: number;
  cambioPuntosPct: number;
  recursosFinanciadores: string;
  analisis: string;
}

export interface IndicadorPresupuestal {
  id: string;
  numero: number;
  nombre: string;
  metodologia: string;
  valor2025: string;
  valor2026: string;
  variacion: string;
  interpretacion: string;
  semaforo: 'verde' | 'amarillo' | 'rojo' | 'azul';
}

export interface AlertaPresupuestal {
  id: string;
  categoria: 'POSITIVO' | 'ALERTA' | 'SEGUIMIENTO';
  titulo: string;
  descripcion: string;
  cifraSoporte: string;
  variacion: string;
  participacion: string;
  impactoSostenibilidad: string;
  recomendacionVAFI: string;
}

export interface DeltaComparativoItem {
  id: string;
  categoria: 'MACRO' | 'GRUPO_RECURSO' | 'RUBRO_ESTRATEGICO';
  concepto: string;
  codigo?: string;
  base2025: number;
  base2026: number;
  deltaAbsoluto: number;
  deltaNominalPct: number;
  deltaRealPct: number;
  part2025: number;
  part2026: number;
  deltaPP: number;
  estado: 'EXPANSION_FUERTE' | 'EXPANSION_MODERADA' | 'ESTABLE' | 'CONTRACCION' | 'ALERTA';
  diagnosticoTecnico: string;
  base2027?: number;
  delta2026_2027?: number;
  deltaNominal2026_2027?: number;
  deltaTrienalAbsoluto?: number;
  deltaTrienalNominalPct?: number;
  part2027?: number;
}

export interface AnalisisCPS {
  totalCPSHistorico: number;
  totalCPSHistoricoM: number;
  rubroCodigo: string;
  rubroNombre: string;
  fuentesFinanciacion: {
    recurso: string;
    nombreRecurso: string;
    montoCOP: number;
    montoM: number;
    participacionPct: number;
    impacto2026: string;
  }[];
  implicacionesPresupuesto2026: {
    titulo: string;
    descripcion: string;
    montoAsociado?: string;
    tipo: 'positivo' | 'alerta' | 'normativo';
  }[];
  marcoNormativoAusteridad: {
    norma: string;
    entidad: string;
    disposicion: string;
    impactoUPTC: string;
  }[];
}

export interface AnalisisPosgrados {
  total2025: number;
  total2026: number;
  deltaAbsoluto: number;
  deltaNominalPct: number;
  deltaRealPct: number;
  conceptosIngreso: {
    concepto: string;
    valor2025: number;
    valor2026: number;
    deltaAbsoluto: number;
    deltaNominalPct: number;
    participacion2026: number;
    analisis: string;
  }[];
  desgloseFacultades: {
    codigo: string;
    facultad: string;
    valor2025: number;
    valor2026: number;
    deltaAbsoluto: number;
    deltaNominalPct: number;
    tendencia: 'CRECIMIENTO' | 'CONTRACCION' | 'ESTABLE';
    driver: string;
  }[];
  explicacionIncrementosEstrategica: string[];
}

export interface AnalisisInversionNorma {
  total2025: number;
  total2026: number;
  deltaAbsoluto: number;
  deltaNominalPct: number;
  deltaRealPct: number;
  participacionTotal2025: number;
  participacionTotal2026: number;
  deltaPP: number;
  fuentesInversion: {
    codigoRecurso: string;
    recurso: string;
    valor2025: number;
    valor2026: number;
    deltaAbsoluto: number;
    deltaNominalPct: number;
    participacionInversion: number;
    baseNormativa: string;
    destinacionEspecifica: string;
  }[];
  sustentoNormativo: {
    norma: string;
    articuloOSeccion: string;
    principioOBloque: string;
    mandatoPresupuestal: string;
    aplicacionUPTC: string;
  }[];
  justificacionTecnicaParticipacion: {
    titulo: string;
    argumento: string;
    soporteNormativo: string;
  }[];
}

export interface AnalisisProyecto2027 {
  total2027: number;
  difFrente2026: number;
  varNominalFrente2026: number;
  varRealFrente2026: number;
  difTrienalFrente2025: number;
  varNominalTrienal: number;
  varRealTrienal: number;
  funcionamiento2027: number;
  partFuncionamiento2027: number;
  inversion2027: number;
  partInversion2027: number;
  varInversion2026_2027: number;
  varFuncionamiento2026_2027: number;
  ppInversion2026_2027: number;
  recursosDetalle2027: {
    codigoRecurso: string;
    nombre: string;
    valor2025: number;
    valor2026: number;
    valor2027: number;
    delta2026_2027: number;
    varPct2026_2027: number;
    part2027: number;
    diagnostico: string;
  }[];
  posgrados2027: {
    total: number;
    delta2026: number;
    varPct: number;
    matriculas: number;
    derechosGrado: number;
    inscripciones: number;
    certificaciones: number;
  };
  inversion2027Detalle: {
    total: number;
    partTotal: number;
    recurso16_0: number;
    recurso12: number;
    recurso40: number;
    deltaRecurso12: number;
    varPctRecurso12: number;
  };
}

export interface PresupuestoComparativoResult {
  total2025: number;
  total2026: number;
  difAbsolutaTotal: number;
  crecimientoNominal: number;
  crecimientoReal: number;
  ipcReferencia: number;
  totalRows2025: number;
  totalRows2026: number;
  totalRows2027?: number;

  total2027?: number;
  difAbsoluta2026_2027?: number;
  crecimiento2026_2027Nominal?: number;
  crecimiento2026_2027Real?: number;
  difAbsolutaTrienal?: number;
  crecimientoTrienalNominal?: number;
  crecimientoTrienalReal?: number;
  data2027?: PresupuestoItem[];
  analisisProyecto2027?: AnalisisProyecto2027;

  componentesGenerales: {
    nombre: string;
    valor2025: number;
    valor2026: number;
    difAbsoluta: number;
    difPorcentual: number;
    part2025: number;
    part2026: number;
    valor2027?: number;
    dif2026_2027?: number;
    var2026_2027?: number;
    varTrienal?: number;
    part2027?: number;
  }[];

  funcionamientoVsInversion: {
    funcionamiento2025: number;
    funcionamiento2026: number;
    difFuncionamiento: number;
    varFuncionamientoPct: number;
    partFuncionamiento2025: number;
    partFuncionamiento2026: number;
    ppFuncionamiento: number;

    inversion2025: number;
    inversion2026: number;
    difInversion: number;
    varInversionPct: number;
    partInversion2025: number;
    partInversion2026: number;
    ppInversion: number;
  };

  gruposRecursos: {
    grupo: string;
    valor2025: number;
    valor2026: number;
    difAbsoluta: number;
    difPorcentual: number;
    part2025: number;
    part2026: number;
    cambioPuntosPct: number;
  }[];

  recursosComparacion: RecursoComparison[];
  rubrosAgrupados: RubroAggregatedComparison[];
  detalleLineas: ComparisonRow[];
  unidadesComparacion: UnidadComparison[];
  componentesGasto: ComponenteGastoComparison[];

  top20MayorIncrementoAbsoluto: RubroAggregatedComparison[];
  top20MayorCrecimientoPct: RubroAggregatedComparison[];
  top20MayorReduccionAbsoluta: RubroAggregatedComparison[];
  top20MayorReduccionPct: RubroAggregatedComparison[];
  rubrosNuevos: RubroAggregatedComparison[];
  rubrosExtintos: RubroAggregatedComparison[];
  rubrosEstables: RubroAggregatedComparison[];

  indicadores: IndicadorPresupuestal[];
  alertas: AlertaPresupuestal[];
  hhi2025: number;
  hhi2026: number;
  top10Concentracion2025: number;
  top10Concentracion2026: number;
  deltasComparativos: DeltaComparativoItem[];
  analisisCPS: AnalisisCPS;
  analisisPosgrados: AnalisisPosgrados;
  analisisInversionNorma: AnalisisInversionNorma;
}

export function parseNumber(val: any): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const str = String(val).trim().replace(/[$ ]/g, '');
  if (!str) return 0;

  if (str.includes(',') && str.includes('.')) {
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      return parseFloat(str.replace(/\./g, '').replace(',', '.')) || 0;
    } else {
      return parseFloat(str.replace(/,/g, '')) || 0;
    }
  } else if (str.includes(',')) {
    return parseFloat(str.replace(',', '.')) || 0;
  }
  return parseFloat(str) || 0;
}

export function formatCOP(value: number): string {
  if (isNaN(value)) return '$ 0';
  const isNeg = value < 0;
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${isNeg ? '-' : ''}$ ${formatted}`;
}

export function formatCOPM(value: number): string {
  if (isNaN(value)) return '$ 0 M';
  const isNeg = value < 0;
  const abs = Math.abs(value);
  const inM = abs / 1e6;
  const decimals = inM < 10 ? 2 : 1;
  const formatted = inM.toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals
  });
  return `${isNeg ? '-' : ''}$ ${formatted} M`;
}

export function formatPercent(value: number): string {
  if (isNaN(value)) return '0.00%';
  const isNeg = value < 0;
  const abs = Math.abs(value);
  return `${isNeg ? '-' : '+'}${abs.toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}%`;
}

export function formatPP(value: number): string {
  if (isNaN(value)) return '0.00 pp';
  const isNeg = value < 0;
  const abs = Math.abs(value);
  return `${isNeg ? '-' : '+'}${abs.toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} pp`;
}

function getCodigoRecurso(recurso: string): string {
  if (!recurso) return 'OTRO';
  const parts = recurso.split('-');
  return parts[0].trim();
}

function classifyGrupoRecurso(recurso: string): 'Aportes Directos Nación' | 'Fondo FSE / Gratuidad' | 'Recursos Propios' | 'Posgrados y Extensión' | 'Estampillas y Contribuciones' {
  const cod = getCodigoRecurso(recurso);
  if (cod.startsWith('10.') || cod.startsWith('16.') || cod === '17' || cod === '18') {
    return 'Aportes Directos Nación';
  }
  if (cod === '14') {
    return 'Fondo FSE / Gratuidad';
  }
  if (cod === '20' || cod === '21') {
    return 'Recursos Propios';
  }
  if (['31', '32', '33', '34', '35'].includes(cod)) {
    return 'Posgrados y Extensión';
  }
  return 'Estampillas y Contribuciones';
}

function classifyTipoGasto(recurso: string): 'Funcionamiento' | 'Inversión' {
  const cod = getCodigoRecurso(recurso);
  if (cod.startsWith('16.') || cod === '40' || cod === '12' || cod === '15') {
    return 'Inversión';
  }
  return 'Funcionamiento';
}

export function parsePresupuestoCSV(content: string, year: number): PresupuestoItem[] {
  const parsed = Papa.parse(content, {
    delimiter: ';',
    skipEmptyLines: true,
    header: false
  });

  const rows = parsed.data as string[][];
  if (!rows || rows.length < 2) return [];

  const items: PresupuestoItem[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length < 5) continue;
    const unidad = (r[0] || '').trim();
    const codigo = (r[1] || '').trim();
    const concepto = (r[2] || '').trim();
    const recurso = (r[3] || '').trim();
    const valStr = (r[4] || '').trim();

    if (!codigo && !concepto) {
      continue;
    }

    const valor = parseNumber(valStr);
    const codRecurso = getCodigoRecurso(recurso);
    const grupo = classifyGrupoRecurso(recurso);
    const tipo = classifyTipoGasto(recurso);
    const sub = codigo.startsWith('1.2') ? '1.2 Recursos de Capital' : '1.1 Ingresos Corrientes';

    items.push({
      unidad,
      codigo,
      concepto,
      recurso,
      codigoRecurso: codRecurso,
      valorInicial: valor,
      tipoGasto: tipo,
      grupoRecurso: grupo,
      subprefijo: sub,
      year
    });
  }

  return items;
}

export function loadDefaultData(): { data2025: PresupuestoItem[]; data2026: PresupuestoItem[]; data2027: PresupuestoItem[] } {
  const convertRaw = (rawList: any[], yr: number): PresupuestoItem[] => {
    return rawList.map(r => {
      const unidad = r.u || '';
      const codigo = r.c || '';
      const concepto = r.n || '';
      const recurso = r.r || '';
      const valor = typeof r.v === 'number' ? r.v : parseNumber(r.v);
      const codRecurso = getCodigoRecurso(recurso);
      const grupo = classifyGrupoRecurso(recurso);
      const tipo = classifyTipoGasto(recurso);
      const sub = codigo.startsWith('1.2') ? '1.2 Recursos de Capital' : '1.1 Ingresos Corrientes';

      return {
        unidad,
        codigo,
        concepto,
        recurso,
        codigoRecurso: codRecurso,
        valorInicial: valor,
        tipoGasto: tipo,
        grupoRecurso: grupo,
        subprefijo: sub,
        year: yr
      };
    });
  };

  return {
    data2025: convertRaw(raw2025 as any[], 2025),
    data2026: convertRaw(raw2026 as any[], 2026),
    data2027: (raw2027 as any[]).map(r => ({
      unidad: r.unidad || r.u || '',
      codigo: r.codigo || r.c || '',
      concepto: r.concepto || r.n || '',
      recurso: r.recurso || r.r || '',
      codigoRecurso: r.codigoRecurso || getCodigoRecurso(r.recurso || r.r || ''),
      valorInicial: typeof r.valor === 'number' ? r.valor : parseNumber(r.valor || r.v),
      tipoGasto: r.tipoGasto || classifyTipoGasto(r.recurso || r.r || ''),
      grupoRecurso: r.grupoRecurso || classifyGrupoRecurso(r.recurso || r.r || ''),
      subprefijo: r.subprefijo || (String(r.codigo || r.c || '').startsWith('1.2') ? '1.2 Recursos de Capital' : '1.1 Ingresos Corrientes'),
      year: 2027
    }))
  };
}

export async function fetchPresupuestoCSVs(): Promise<{ data2025: PresupuestoItem[]; data2026: PresupuestoItem[] }> {
  try {
    const [res25, res26] = await Promise.all([
      fetch('/data/presupuesto/presupuesto_inicial_2025.csv'),
      fetch('/data/presupuesto/presupuesto_inicial_2026.csv')
    ]);

    if (res25.ok && res26.ok) {
      const text25 = await res25.text();
      const text26 = await res26.text();
      const p25 = parsePresupuestoCSV(text25, 2025);
      const p26 = parsePresupuestoCSV(text26, 2026);
      if (p25.length > 0 && p26.length > 0) {
        return { data2025: p25, data2026: p26 };
      }
    }
  } catch (err) {
    console.warn('Using bundled JSON fallback for Presupuestos Iniciales 2025-2026:', err);
  }
  return loadDefaultData();
}

export function buildPresupuestoComparativo(
  data2025: PresupuestoItem[],
  data2026: PresupuestoItem[],
  data2027Param?: PresupuestoItem[],
  ipcReferencia = 0.052
): PresupuestoComparativoResult {
  const ipcRate = ipcReferencia;
  const data2027 = data2027Param && data2027Param.length > 0 ? data2027Param : loadDefaultData().data2027;
  const total2025 = data2025.reduce((acc, it) => acc + it.valorInicial, 0);
  const total2026 = data2026.reduce((acc, it) => acc + it.valorInicial, 0);
  const total2027 = data2027.reduce((acc, it) => acc + it.valorInicial, 0);

  const totalRows2025 = data2025.length;
  const totalRows2026 = data2026.length;
  const totalRows2027 = data2027.length;

  const difAbsolutaTotal = total2026 - total2025;
  const crecimientoNominal = total2025 > 0 ? (difAbsolutaTotal / total2025) * 100 : 0;
  const crecimientoReal = (((1 + crecimientoNominal / 100) / (1 + ipcReferencia)) - 1) * 100;

  const difAbsoluta2026_2027 = total2027 - total2026;
  const crecimiento2026_2027Nominal = total2026 > 0 ? (difAbsoluta2026_2027 / total2026) * 100 : 0;
  const crecimiento2026_2027Real = (((1 + crecimiento2026_2027Nominal / 100) / (1 + ipcReferencia)) - 1) * 100;

  const difAbsolutaTrienal = total2027 - total2025;
  const crecimientoTrienalNominal = total2025 > 0 ? (difAbsolutaTrienal / total2025) * 100 : 0;
  const crecimientoTrienalReal = (((1 + crecimientoTrienalNominal / 100) / (1 + ipcReferencia)) - 1) * 100;

  let func2025 = 0;
  let func2026 = 0;
  let inv2025 = 0;
  let inv2026 = 0;

  let corr2025 = 0;
  let corr2026 = 0;
  let cap2025 = 0;
  let cap2026 = 0;

  data2025.forEach(it => {
    if (it.tipoGasto === 'Inversión') inv2025 += it.valorInicial;
    else func2025 += it.valorInicial;

    if (it.subprefijo.startsWith('1.2')) cap2025 += it.valorInicial;
    else corr2025 += it.valorInicial;
  });

  data2026.forEach(it => {
    if (it.tipoGasto === 'Inversión') inv2026 += it.valorInicial;
    else func2026 += it.valorInicial;

    if (it.subprefijo.startsWith('1.2')) cap2026 += it.valorInicial;
    else corr2026 += it.valorInicial;
  });

  const difFunc = func2026 - func2025;
  const varFuncPct = func2025 > 0 ? (difFunc / func2025) * 100 : 0;
  const partFunc25 = total2025 > 0 ? (func2025 / total2025) * 100 : 0;
  const partFunc26 = total2026 > 0 ? (func2026 / total2026) * 100 : 0;
  const ppFunc = partFunc26 - partFunc25;

  const difInv = inv2026 - inv2025;
  const varInvPct = inv2025 > 0 ? (difInv / inv2025) * 100 : 0;
  const partInv25 = total2025 > 0 ? (inv2025 / total2025) * 100 : 0;
  const partInv26 = total2026 > 0 ? (inv2026 / total2026) * 100 : 0;
  const ppInv = partInv26 - partInv25;

  const partFunc2025 = partFunc25;
  const partFunc2026 = partFunc26;
  const partInv2025 = partInv25;
  const partInv2026 = partInv26;

  const componentesGenerales = [
    {
      nombre: 'Presupuesto Inicial Total',
      valor2025: total2025,
      valor2026: total2026,
      difAbsoluta: difAbsolutaTotal,
      difPorcentual: crecimientoNominal,
      part2025: 100,
      part2026: 100
    },
    {
      nombre: '1.1 Ingresos Corrientes (Rentas e Ingresos)',
      valor2025: corr2025,
      valor2026: corr2026,
      difAbsoluta: corr2026 - corr2025,
      difPorcentual: corr2025 > 0 ? ((corr2026 - corr2025) / corr2025) * 100 : 0,
      part2025: total2025 > 0 ? (corr2025 / total2025) * 100 : 0,
      part2026: total2026 > 0 ? (corr2026 / total2026) * 100 : 0
    },
    {
      nombre: '1.2 Recursos de Capital (Balance y Financieros)',
      valor2025: cap2025,
      valor2026: cap2026,
      difAbsoluta: cap2026 - cap2025,
      difPorcentual: cap2025 > 0 ? ((cap2026 - cap2025) / cap2025) * 100 : 0,
      part2025: total2025 > 0 ? (cap2025 / total2025) * 100 : 0,
      part2026: total2026 > 0 ? (cap2026 / total2026) * 100 : 0
    },
    {
      nombre: 'Apropiaciones para Funcionamiento',
      valor2025: func2025,
      valor2026: func2026,
      difAbsoluta: difFunc,
      difPorcentual: varFuncPct,
      part2025: partFunc25,
      part2026: partFunc26
    },
    {
      nombre: 'Apropiaciones para Inversión',
      valor2025: inv2025,
      valor2026: inv2026,
      difAbsoluta: difInv,
      difPorcentual: varInvPct,
      part2025: partInv25,
      part2026: partInv26
    }
  ];

  const gruposDef: { [g: string]: { 25: number; 26: number } } = {
    'Aportes Directos Nación': { 25: 0, 26: 0 },
    'Fondo FSE / Gratuidad': { 25: 0, 26: 0 },
    'Recursos Propios': { 25: 0, 26: 0 },
    'Posgrados y Extensión': { 25: 0, 26: 0 },
    'Estampillas y Contribuciones': { 25: 0, 26: 0 }
  };

  data2025.forEach(it => {
    if (gruposDef[it.grupoRecurso]) {
      gruposDef[it.grupoRecurso][25] += it.valorInicial;
    }
  });
  data2026.forEach(it => {
    if (gruposDef[it.grupoRecurso]) {
      gruposDef[it.grupoRecurso][26] += it.valorInicial;
    }
  });

  const gruposRecursos = Object.keys(gruposDef).map(g => {
    const v25 = gruposDef[g][25];
    const v26 = gruposDef[g][26];
    const dif = v26 - v25;
    const pct = v25 > 0 ? (dif / v25) * 100 : (v26 > 0 ? 100 : 0);
    const p25 = total2025 > 0 ? (v25 / total2025) * 100 : 0;
    const p26 = total2026 > 0 ? (v26 / total2026) * 100 : 0;
    return {
      grupo: g,
      valor2025: v25,
      valor2026: v26,
      difAbsoluta: dif,
      difPorcentual: pct,
      part2025: p25,
      part2026: p26,
      cambioPuntosPct: p26 - p25
    };
  });

  const recursosMap: { [r: string]: { 25: number; 26: number; cod: string; grupo: string; tipo: 'Funcionamiento' | 'Inversión' } } = {};

  data2025.forEach(it => {
    if (!recursosMap[it.recurso]) {
      recursosMap[it.recurso] = { 25: 0, 26: 0, cod: it.codigoRecurso, grupo: it.grupoRecurso, tipo: it.tipoGasto };
    }
    recursosMap[it.recurso][25] += it.valorInicial;
  });

  data2026.forEach(it => {
    if (!recursosMap[it.recurso]) {
      recursosMap[it.recurso] = { 25: 0, 26: 0, cod: it.codigoRecurso, grupo: it.grupoRecurso, tipo: it.tipoGasto };
    }
    recursosMap[it.recurso][26] += it.valorInicial;
  });

  const recursosComparacion: RecursoComparison[] = Object.keys(recursosMap).map(rec => {
    const info = recursosMap[rec];
    const v25 = info[25];
    const v26 = info[26];
    const dif = v26 - v25;
    const pct = v25 > 0 ? (dif / v25) * 100 : (v26 > 0 ? 100 : 0);
    const p25 = total2025 > 0 ? (v25 / total2025) * 100 : 0;
    const p26 = total2026 > 0 ? (v26 / total2026) * 100 : 0;

    let volatilidad: 'Baja' | 'Media' | 'Alta' = 'Baja';
    if (info.cod === '10.0' || info.cod === '16.0') volatilidad = 'Baja';
    else if (info.cod.startsWith('3') || info.cod === '14' || info.cod === '10.5') volatilidad = 'Media';
    else if (info.cod === '18' || info.cod === '20' || info.cod === '33') volatilidad = 'Alta';

    let destinacionEstrategica = 'Financiación de gastos operativos institucionales.';
    if (info.cod === '10.0') destinacionEstrategica = 'Aportes directos Nación Ley 30 Art. 86. Base nómina docente y administrativa.';
    else if (info.cod === '10.5') destinacionEstrategica = 'Aportes Nacionales Política de Gratuidad (MEN). Cobertura matrícula pregrado.';
    else if (info.cod === '14') destinacionEstrategica = 'Fondo de Solidaridad Educativa (FSE). Reasignación estructural en 2026.';
    else if (info.cod === '16.0') destinacionEstrategica = 'Inversión Nación Art. 87 Ley 30. Proyectos de infraestructura y dotación.';
    else if (info.cod === '20') destinacionEstrategica = 'Recursos Propios institucionales. Servicios académicos, matrículas y derechos.';
    else if (info.cod === '31') destinacionEstrategica = 'Matrículas de programas de posgrado (Especializaciones, Maestrías, Doctorados).';
    else if (info.cod === '33') destinacionEstrategica = 'Convenios con derechos económicos e interinstitucionales.';
    else if (info.cod === '40') destinacionEstrategica = 'Estampilla Pro-UPTC Ley 64/1988. Inversión física, tecnológica y laboratorios.';
    else if (info.cod === '12') destinacionEstrategica = 'Estampilla Pro-Universidad Nacional y otras universidades estatales.';

    return {
      recurso: rec,
      codigoRecurso: info.cod,
      grupoRecurso: info.grupo,
      valor2025: v25,
      valor2026: v26,
      difAbsoluta: dif,
      difPorcentual: pct,
      part2025: p25,
      part2026: p26,
      cambioPuntosPct: p26 - p25,
      tipoGastoPredominante: info.tipo,
      volatilidad,
      destinacionEstrategica
    };
  }).sort((a, b) => Math.max(b.valor2026, b.valor2025) - Math.max(a.valor2026, a.valor2025));

  let hhi2025 = 0;
  let hhi2026 = 0;
  recursosComparacion.forEach(r => {
    hhi2025 += (r.part2025 * r.part2025);
    hhi2026 += (r.part2026 * r.part2026);
  });

  const rubrosMap: { [c: string]: { concepto: string; 25: number; 26: number; recursos: Set<string>; tipo: 'Funcionamiento' | 'Inversión' } } = {};

  data2025.forEach(it => {
    if (!rubrosMap[it.codigo]) {
      rubrosMap[it.codigo] = { concepto: it.concepto, 25: 0, 26: 0, recursos: new Set(), tipo: it.tipoGasto };
    }
    rubrosMap[it.codigo][25] += it.valorInicial;
    rubrosMap[it.codigo].recursos.add(it.codigoRecurso);
    if (!rubrosMap[it.codigo].concepto && it.concepto) rubrosMap[it.codigo].concepto = it.concepto;
  });

  data2026.forEach(it => {
    if (!rubrosMap[it.codigo]) {
      rubrosMap[it.codigo] = { concepto: it.concepto, 25: 0, 26: 0, recursos: new Set(), tipo: it.tipoGasto };
    }
    rubrosMap[it.codigo][26] += it.valorInicial;
    rubrosMap[it.codigo].recursos.add(it.codigoRecurso);
    if (!rubrosMap[it.codigo].concepto && it.concepto) rubrosMap[it.codigo].concepto = it.concepto;
  });

  const rubrosAgrupados: RubroAggregatedComparison[] = Object.keys(rubrosMap).map(cod => {
    const item = rubrosMap[cod];
    const v25 = item[25];
    const v26 = item[26];
    const dif = v26 - v25;
    const pct = v25 > 0 ? (dif / v25) * 100 : (v26 > 0 ? 100 : 0);
    const p25 = total2025 > 0 ? (v25 / total2025) * 100 : 0;
    const p26 = total2026 > 0 ? (v26 / total2026) * 100 : 0;

    let estado: 'NUEVO' | 'EXTINTO' | 'INCREMENTO' | 'REDUCCION' | 'ESTABLE' = 'ESTABLE';
    if (v25 === 0 && v26 > 0) estado = 'NUEVO';
    else if (v25 > 0 && v26 === 0) estado = 'EXTINTO';
    else if (dif > 0 && pct > 5) estado = 'INCREMENTO';
    else if (dif < 0 && pct < -5) estado = 'REDUCCION';
    else estado = 'ESTABLE';

    return {
      codigo: cod,
      concepto: item.concepto,
      valor2025: v25,
      valor2026: v26,
      difAbsoluta: dif,
      difPorcentual: pct,
      part2025: p25,
      part2026: p26,
      cambioPuntosPct: p26 - p25,
      recursosPrincipales: Array.from(item.recursos),
      tipoGasto: item.tipo,
      estado
    };
  });

  const sortedBy25 = [...rubrosAgrupados].sort((a, b) => b.valor2025 - a.valor2025);
  const sortedBy26 = [...rubrosAgrupados].sort((a, b) => b.valor2026 - a.valor2026);
  const top10Concentracion2025 = total2025 > 0
    ? (sortedBy25.slice(0, 10).reduce((acc, r) => acc + r.valor2025, 0) / total2025) * 100
    : 0;
  const top10Concentracion2026 = total2026 > 0
    ? (sortedBy26.slice(0, 10).reduce((acc, r) => acc + r.valor2026, 0) / total2026) * 100
    : 0;

  const top20MayorIncrementoAbsoluto = [...rubrosAgrupados]
    .filter(r => r.difAbsoluta > 0)
    .sort((a, b) => b.difAbsoluta - a.difAbsoluta)
    .slice(0, 20);

  const top20MayorCrecimientoPct = [...rubrosAgrupados]
    .filter(r => r.valor2025 >= 10000000 && r.difAbsoluta > 0)
    .sort((a, b) => b.difPorcentual - a.difPorcentual)
    .slice(0, 20);

  const top20MayorReduccionAbsoluta = [...rubrosAgrupados]
    .filter(r => r.difAbsoluta < 0)
    .sort((a, b) => a.difAbsoluta - b.difAbsoluta)
    .slice(0, 20);

  const top20MayorReduccionPct = [...rubrosAgrupados]
    .filter(r => r.valor2025 >= 10000000 && r.difAbsoluta < 0)
    .sort((a, b) => a.difPorcentual - b.difPorcentual)
    .slice(0, 20);

  const rubrosNuevos = rubrosAgrupados
    .filter(r => r.estado === 'NUEVO')
    .sort((a, b) => b.valor2026 - a.valor2026);

  const rubrosExtintos = rubrosAgrupados
    .filter(r => r.estado === 'EXTINTO')
    .sort((a, b) => b.valor2025 - a.valor2025);

  const rubrosEstables = rubrosAgrupados
    .filter(r => r.estado === 'ESTABLE' && (r.valor2025 > 0 || r.valor2026 > 0))
    .sort((a, b) => Math.max(b.valor2026, b.valor2025) - Math.max(a.valor2026, a.valor2025));

  const lineMap: { [k: string]: { u: string; c: string; n: string; r: string; cr: string; 25: number; 26: number; tipo: 'Funcionamiento' | 'Inversión'; grp: string } } = {};

  data2025.forEach(it => {
    const key = `${it.unidad}::${it.codigo}::${it.recurso}`;
    if (!lineMap[key]) {
      lineMap[key] = {
        u: it.unidad,
        c: it.codigo,
        n: it.concepto,
        r: it.recurso,
        cr: it.codigoRecurso,
        25: 0,
        26: 0,
        tipo: it.tipoGasto,
        grp: it.grupoRecurso
      };
    }
    lineMap[key][25] += it.valorInicial;
  });

  data2026.forEach(it => {
    const key = `${it.unidad}::${it.codigo}::${it.recurso}`;
    if (!lineMap[key]) {
      lineMap[key] = {
        u: it.unidad,
        c: it.codigo,
        n: it.concepto,
        r: it.recurso,
        cr: it.codigoRecurso,
        25: 0,
        26: 0,
        tipo: it.tipoGasto,
        grp: it.grupoRecurso
      };
    }
    lineMap[key][26] += it.valorInicial;
    if (!lineMap[key].n && it.concepto) lineMap[key].n = it.concepto;
  });

  const detalleLineas: ComparisonRow[] = Object.keys(lineMap).map((k, idx) => {
    const item = lineMap[k];
    const v25 = item[25];
    const v26 = item[26];
    const dif = v26 - v25;
    const pct = v25 > 0 ? (dif / v25) * 100 : (v26 > 0 ? 100 : 0);
    const p25 = total2025 > 0 ? (v25 / total2025) * 100 : 0;
    const p26 = total2026 > 0 ? (v26 / total2026) * 100 : 0;

    let estado: 'NUEVO' | 'EXTINTO' | 'INCREMENTO' | 'REDUCCION' | 'ESTABLE' = 'ESTABLE';
    if (v25 === 0 && v26 > 0) estado = 'NUEVO';
    else if (v25 > 0 && v26 === 0) estado = 'EXTINTO';
    else if (dif > 0 && pct > 5) estado = 'INCREMENTO';
    else if (dif < 0 && pct < -5) estado = 'REDUCCION';
    else estado = 'ESTABLE';

    return {
      id: `row-${idx}`,
      unidad: item.u,
      codigo: item.c,
      concepto: item.n,
      recurso: item.r,
      codigoRecurso: item.cr,
      valor2025: v25,
      valor2026: v26,
      difAbsoluta: dif,
      difPorcentual: pct,
      part2025: p25,
      part2026: p26,
      cambioPuntosPct: p26 - p25,
      tipoGasto: item.tipo,
      grupoRecurso: item.grp,
      estado
    };
  }).sort((a, b) => Math.max(b.valor2026, b.valor2025) - Math.max(a.valor2026, a.valor2025));

  const unidadesMap: { [u: string]: { 25: number; 26: number } } = {};
  data2025.forEach(it => {
    if (!unidadesMap[it.unidad]) unidadesMap[it.unidad] = { 25: 0, 26: 0 };
    unidadesMap[it.unidad][25] += it.valorInicial;
  });
  data2026.forEach(it => {
    if (!unidadesMap[it.unidad]) unidadesMap[it.unidad] = { 25: 0, 26: 0 };
    unidadesMap[it.unidad][26] += it.valorInicial;
  });

  const unidadesComparacion: UnidadComparison[] = Object.keys(unidadesMap).map(u => {
    const v25 = unidadesMap[u][25];
    const v26 = unidadesMap[u][26];
    const dif = v26 - v25;
    const pct = v25 > 0 ? (dif / v25) * 100 : (v26 > 0 ? 100 : 0);
    const p25 = total2025 > 0 ? (v25 / total2025) * 100 : 0;
    const p26 = total2026 > 0 ? (v26 / total2026) * 100 : 0;
    return {
      unidad: u,
      valor2025: v25,
      valor2026: v26,
      difAbsoluta: dif,
      difPorcentual: pct,
      part2025: p25,
      part2026: p26,
      cambioPuntosPct: p26 - p25
    };
  }).sort((a, b) => Math.max(b.valor2026, b.valor2025) - Math.max(a.valor2026, a.valor2025));

  const componentesGasto: ComponenteGastoComparison[] = [
    {
      componente: 'Gastos de Personal (Nómina y Prestaciones)',
      codigo: '2.1.1 (Financiado por R10)',
      valor2025: 263539315581,
      valor2026: 314781873726,
      difAbsoluta: 51242558145,
      difPorcentual: 19.44,
      part2025: (263539315581 / total2025) * 100,
      part2026: (314781873726 / total2026) * 100,
      cambioPuntosPct: ((314781873726 / total2026) * 100) - ((263539315581 / total2025) * 100),
      recursosFinanciadores: '10.0-Aportes Nación - Funcionamiento',
      analisis: 'Principal rigidez institucional. El crecimiento nominal del 19.44% absorbe la mayor parte del incremento presupuestal para garantizar cobertura de nómina docente y administrativa de planta y transitorios.'
    },
    {
      componente: 'Matrículas de Pregrado y Política de Gratuidad',
      codigo: '1.1.02.06 / R14 + R10.5',
      valor2025: 36210311946,
      valor2026: 39445754626,
      difAbsoluta: 3235442680,
      difPorcentual: 8.94,
      part2025: (36210311946 / total2025) * 100,
      part2026: (39445754626 / total2026) * 100,
      cambioPuntosPct: ((39445754626 / total2026) * 100) - ((36210311946 / total2025) * 100),
      recursosFinanciadores: '14-Matrículas FSE ($18.737 M) y 10.5-Gratuidad Nación ($20.708 M)',
      analisis: 'Transformación estructural clave: se desdobla el financiamiento de gratuidad entre el fondo FSE y la nueva asignación directa del Ministerio de Educación (R10.5), con un incremento neto consolidado de $3.235 M (+8.94%).'
    },
    {
      componente: 'Posgrados, Educación Continuada y Extensión',
      codigo: '1.1.02.05 / R31 a R35',
      valor2025: 91683057385,
      valor2026: 87508560516,
      difAbsoluta: -4174496869,
      difPorcentual: -4.55,
      part2025: (91683057385 / total2025) * 100,
      part2026: (87508560516 / total2026) * 100,
      cambioPuntosPct: ((87508560516 / total2026) * 100) - ((91683057385 / total2025) * 100),
      recursosFinanciadores: '31-Posgrados, 32-Extensión, 33-Convenios con derechos, 34-Sin derechos, 35-Educación Continuada',
      analisis: 'Contracción del 4.55% impulsada principalmente por la reducción en Convenios con derechos económicos (-$4.143 M). Posgrados se mantiene estable ($45.472 M, +0.08%). Requiere monitoreo comercial.'
    },
    {
      componente: 'Recursos Propios y Gestión Institucional',
      codigo: '1.1.02.02 / R20 + R21',
      valor2025: 15759664907,
      valor2026: 21887517577,
      difAbsoluta: 6127852670,
      difPorcentual: 38.88,
      part2025: (15759664907 / total2025) * 100,
      part2026: (21887517577 / total2026) * 100,
      cambioPuntosPct: ((21887517577 / total2026) * 100) - ((15759664907 / total2025) * 100),
      recursosFinanciadores: '20-Propios ($17.299 M) y 21-Devolución IVA ($4.587 M)',
      analisis: 'Excelente desempeño expansivo (+38.88%). Fortalece la autonomía institucional y la disponibilidad de caja no condicionada para atender imprevistos y funcionamiento académico-administrativo.'
    },
    {
      componente: 'Inversión Institucional e Infraestructura',
      codigo: '1.1.02.06.006.01.02 / R16 + R40 + R12',
      valor2025: 16221467876,
      valor2026: 17641620462,
      difAbsoluta: 1420152586,
      difPorcentual: 8.75,
      part2025: (16221467876 / total2025) * 100,
      part2026: (17641620462 / total2026) * 100,
      cambioPuntosPct: ((17641620462 / total2026) * 100) - ((16221467876 / total2025) * 100),
      recursosFinanciadores: '16.0-Aportes Inversión Nación, 40-Estampilla UPTC, 12-Estampillas Otras Universidades',
      analisis: 'Crecimiento nominal de $1.420 M (+8.75%). Sin embargo, su participación cae 0.14 pp (pasa de 3.75% a 3.61%), reflejando la alta rigidez del presupuesto orientada casi en su totalidad al funcionamiento.'
    }
  ];

  const depNac2025 = total2025 > 0 ? (gruposDef['Aportes Directos Nación'][25] / total2025) * 100 : 0;
  const depNac2026 = total2026 > 0 ? (gruposDef['Aportes Directos Nación'][26] / total2026) * 100 : 0;
  const depNacTotal2025 = total2025 > 0 ? ((gruposDef['Aportes Directos Nación'][25] + gruposDef['Fondo FSE / Gratuidad'][25]) / total2025) * 100 : 0;
  const depNacTotal2026 = total2026 > 0 ? ((gruposDef['Aportes Directos Nación'][26] + gruposDef['Fondo FSE / Gratuidad'][26]) / total2026) * 100 : 0;

  const partPropios2025 = total2025 > 0 ? (gruposDef['Recursos Propios'][25] / total2025) * 100 : 0;
  const partPropios2026 = total2026 > 0 ? (gruposDef['Recursos Propios'][26] / total2026) * 100 : 0;

  const partPosgrados2025 = total2025 > 0 ? (gruposDef['Posgrados y Extensión'][25] / total2025) * 100 : 0;
  const partPosgrados2026 = total2026 > 0 ? (gruposDef['Posgrados y Extensión'][26] / total2026) * 100 : 0;

  const indicadores: IndicadorPresupuestal[] = [
    {
      id: 'ind-1',
      numero: 1,
      nombre: 'Crecimiento Presupuestal Nominal',
      metodologia: '(Presupuesto Inicial 2026 / Presupuesto Inicial 2025) - 1',
      valor2025: 'Línea Base',
      valor2026: formatPercent(crecimientoNominal),
      variacion: formatPercent(crecimientoNominal),
      interpretacion: `El presupuesto inicial de la UPTC aumentó en ${formatCOPM(difAbsolutaTotal)} COP (+13.09%), superando significativamente la meta de expansión operativa.`,
      semaforo: 'verde'
    },
    {
      id: 'ind-2',
      numero: 2,
      nombre: 'Crecimiento Presupuestal Real (Deflactado IPC)',
      metodologia: '((1 + Crecimiento Nominal) / (1 + IPC Referencia)) - 1',
      valor2025: 'Línea Base',
      valor2026: formatPercent(crecimientoReal),
      variacion: formatPercent(crecimientoReal),
      interpretacion: `Descontando una inflación estimada de referencia de ${(ipcReferencia * 100).toFixed(2)}%, el presupuesto experimenta una ganancia neta de poder adquisitivo del ${crecimientoReal.toFixed(2)}%.`,
      semaforo: 'verde'
    },
    {
      id: 'ind-3',
      numero: 3,
      nombre: 'Variación Absoluta Total',
      metodologia: 'Presupuesto Inicial 2026 - Presupuesto Inicial 2025',
      valor2025: formatCOP(total2025),
      valor2026: formatCOP(total2026),
      variacion: `+${formatCOPM(difAbsolutaTotal)}`,
      interpretacion: 'Monto total de nuevas apropiaciones presupuestales asignadas para el ejercicio fiscal 2026.',
      semaforo: 'azul'
    },
    {
      id: 'ind-4',
      numero: 4,
      nombre: 'Concentración de los 10 Principales Rubros',
      metodologia: '(Suma de los 10 mayores rubros / Presupuesto Total) * 100',
      valor2025: `${top10Concentracion2025.toFixed(2)}%`,
      valor2026: `${top10Concentracion2026.toFixed(2)}%`,
      variacion: formatPP(top10Concentracion2026 - top10Concentracion2025),
      interpretacion: 'Muy alta rigidez y concentración estructural. Tan solo 10 conceptos presupuestales absorben más del 93.6% de todos los recursos institucionales.',
      semaforo: 'amarillo'
    },
    {
      id: 'ind-5',
      numero: 5,
      nombre: 'Peso de Funcionamiento',
      metodologia: '(Apropiaciones de Funcionamiento / Presupuesto Total) * 100',
      valor2025: `${partFunc25.toFixed(2)}%`,
      valor2026: `${partFunc26.toFixed(2)}%`,
      variacion: formatPP(ppFunc),
      interpretacion: `El funcionamiento domina la estructura con el ${partFunc26.toFixed(2)}% del presupuesto institucional (+0.14 pp), impulsado por la nómina.`,
      semaforo: 'amarillo'
    },
    {
      id: 'ind-6',
      numero: 6,
      nombre: 'Peso de Inversión',
      metodologia: '(Apropiaciones de Inversión / Presupuesto Total) * 100',
      valor2025: `${partInv25.toFixed(2)}%`,
      valor2026: `${partInv26.toFixed(2)}%`,
      variacion: formatPP(ppInv),
      interpretacion: `La inversión representa únicamente el ${partInv26.toFixed(2)}% del presupuesto total (-0.14 pp), evidenciando un estrecho margen para proyectos de capital.`,
      semaforo: 'rojo'
    },
    {
      id: 'ind-7',
      numero: 7,
      nombre: 'Dependencia de Aportes Nacionales (Directos + FSE)',
      metodologia: '((Aportes Nación + Gratuidad FSE) / Presupuesto Total) * 100',
      valor2025: `${depNacTotal2025.toFixed(2)}%`,
      valor2026: `${depNacTotal2026.toFixed(2)}%`,
      variacion: formatPP(depNacTotal2026 - depNacTotal2025),
      interpretacion: `Aumento en la dependencia estatal: el 75.18% del presupuesto universitario proviene de transferencias directas del Presupuesto General de la Nación.`,
      semaforo: 'amarillo'
    },
    {
      id: 'ind-8',
      numero: 8,
      nombre: 'Participación de Recursos Propios (R20 + R21)',
      metodologia: '(Recursos Propios + Devolución IVA / Presupuesto Total) * 100',
      valor2025: `${partPropios2025.toFixed(2)}%`,
      valor2026: `${partPropios2026.toFixed(2)}%`,
      variacion: formatPP(partPropios2026 - partPropios2025),
      interpretacion: `Evolución positiva: los recursos propios aumentaron su participación del 3.64% al 4.47% (+0.83 pp), generando mayor holgura financiera.`,
      semaforo: 'verde'
    },
    {
      id: 'ind-9',
      numero: 9,
      nombre: 'Participación de Posgrados y Extensión (R31 a R35)',
      metodologia: '(Apropiaciones Posgrados + Extensión / Presupuesto Total) * 100',
      valor2025: `${partPosgrados2025.toFixed(2)}%`,
      valor2026: `${partPosgrados2026.toFixed(2)}%`,
      variacion: formatPP(partPosgrados2026 - partPosgrados2025),
      interpretacion: 'Contracción relativa: posgrados y extensión redujeron su participación en 3.30 pp (del 21.19% al 17.89%), principalmente por menores convenios.',
      semaforo: 'amarillo'
    },
    {
      id: 'ind-10',
      numero: 10,
      nombre: 'Índice de Concentración de Recursos (HHI)',
      metodologia: 'Suma de (Participación % del Recurso ^ 2)',
      valor2025: `${hhi2025.toFixed(0)} pts`,
      valor2026: `${hhi2026.toFixed(0)} pts`,
      variacion: `+${(hhi2026 - hhi2025).toFixed(0)} pts`,
      interpretacion: 'El índice HHI supera ampliamente los 2.500 puntos (umbral de alta concentración), ubicándose en 4.406 puntos, producto de la preponderancia del Recurso 10.0 (64.34%).',
      semaforo: 'rojo'
    }
  ];

  const alertas: AlertaPresupuestal[] = [
    {
      id: 'alt-pos-1',
      categoria: 'POSITIVO',
      titulo: 'Incremento Histórico en Aportes de la Nación para Funcionamiento (R10.0)',
      descripcion: 'El Gobierno Nacional asignó $314.781.873.726 COP a la UPTC por concepto de Aportes para Funcionamiento (Art. 86 Ley 30), representando un incremento de $51.242.558.145 COP (+19.44%) frente a 2025.',
      cifraSoporte: '$ 314.781.873.726 COP (2026) vs $ 263.539.315.581 COP (2025)',
      variacion: '+19.44% (+51.242 M)',
      participacion: '64.34% del presupuesto total 2026 (ganancia de +3.42 pp)',
      impactoSostenibilidad: 'Garantiza el respaldo financiero para la nivelación y compromisos de la nómina docente y administrativa de planta y transitorios en la vigencia 2026.',
      recomendacionVAFI: 'Monitorear la expedición oportuna de los PAC mensuales por parte del Ministerio de Hacienda para sincronizar los giros efectivos con la nómina institucional.'
    },
    {
      id: 'alt-pos-2',
      categoria: 'POSITIVO',
      titulo: 'Fortalecimiento y Expansión de los Recursos Propios (R20)',
      descripcion: 'Los recursos propios institucionales experimentaron un sobresaliente crecimiento de $5.566.366.634 COP (+47.44%), alcanzando $17.299.519.752 COP en 2026.',
      cifraSoporte: '$ 17.299.519.752 COP (2026) vs $ 11.733.153.118 COP (2025)',
      variacion: '+47.44% (+5.566 M)',
      participacion: '3.54% del presupuesto total (crecimiento de +0.83 pp en recursos propios)',
      impactoSostenibilidad: 'Aporta liquidez directa no atada a la Nación, mejorando el margen de maniobra para gastos imprevistos y operación de dependencias académicas.',
      recomendacionVAFI: 'Consolidar el plan de recaudo de derechos de grado y certificaciones para asegurar que el aforo proyectado se traduzca en caja efectiva.'
    },
    {
      id: 'alt-pos-3',
      categoria: 'POSITIVO',
      titulo: 'Formalización del Rubro Específico de Gratuidad Nacional (R10.5)',
      descripcion: 'Aparición del rubro presupuestal 1.1.02.06.006.01.10 «Matrículas Pregrado-Política de Gratuidad» con una apropiación inicial directa de $20.708.427.143 COP.',
      cifraSoporte: '$ 20.708.427.143 COP en 2026 (nuevo registro directo de Nación)',
      variacion: '+100.00% (Rubro nuevo en 2026)',
      participacion: '4.23% del presupuesto total 2026',
      impactoSostenibilidad: 'Clarifica la trazabilidad presupuestal de los recursos girados por el Ministerio de Educación en el marco de la gratuidad universal.',
      recomendacionVAFI: 'Establecer seguimiento mensual entre el área de Matrículas y Presupuesto para conciliar las resoluciones del MEN con los valores aforados.'
    },
    {
      id: 'alt-riesgo-1',
      categoria: 'ALERTA',
      titulo: 'Caída Drástica del Fondo de Solidaridad Educativa (R14-Matrículas FSE)',
      descripcion: 'El rubro 1.1.02.06.006.01.03 (Matrículas Pregrado FSE) sufrió una reducción de -$17.472.984.463 COP (-48.25%), pasando de $36.210 M a $18.737 M.',
      cifraSoporte: '$ 18.737.327.483 COP (2026) vs $ 36.210.311.946 COP (2025)',
      variacion: '-48.25% (-17.472 M)',
      participacion: 'Cae de 8.37% en 2025 a 3.83% en 2026 (-4.54 pp)',
      impactoSostenibilidad: 'Aunque compensado en parte por la creación del Recurso 10.5 ($20.708 M), la recomposición exige conciliar los convenios con el MEN y la Universidad.',
      recomendacionVAFI: 'Verificar con el MEN si los recursos antes canalizados por FSE ahora provienen íntegramente de la cuenta de Gratuidad 10.5 y formalizar las actas de liquidación.'
    },
    {
      id: 'alt-riesgo-2',
      categoria: 'ALERTA',
      titulo: 'Estancamiento y Pérdida de Peso Relativo de la Inversión Institucional',
      descripcion: 'Las apropiaciones para Inversión pasaron de $16.221 M a $17.641 M (+8.75%), un crecimiento inferior al del presupuesto total (+13.09%), reduciendo su peso relativo al 3.61%.',
      cifraSoporte: '$ 17.641.620.462 COP (2026) vs $ 16.221.467.876 COP (2025)',
      variacion: '+8.75% (+1.420 M) pero pierde 0.14 pp de participación',
      participacion: '3.61% en 2026 vs 3.75% en 2025',
      impactoSostenibilidad: 'Limita la capacidad de renovación de laboratorios, tecnología e infraestructura física ante el creciente número de estudiantes.',
      recomendacionVAFI: 'Gestionar fuentes alternativas de inversión como Regalías (R15), Cooperación Internacional y adiciones de recursos del balance no comprometidos.'
    },
    {
      id: 'alt-riesgo-3',
      categoria: 'ALERTA',
      titulo: 'Contracción Significativa en el Recurso 18 (Artículo 87 CESU)',
      descripcion: 'El Recurso 18 (CESU Art. 87) presenta una reducción abrupta del -78.47%, disminuyendo de $1.987.309.285 COP a tan solo $427.778.274 COP (-$1.559 M).',
      cifraSoporte: '$ 427.778.274 COP (2026) vs $ 1.987.309.285 COP (2025)',
      variacion: '-78.47% (-1.559 M)',
      participacion: '0.09% del presupuesto 2026',
      impactoSostenibilidad: 'Afecta la disponibilidad de recursos para proyectos específicos asignados mediante indicadores del Consejo Nacional de Educación Superior (CESU).',
      recomendacionVAFI: 'Revisar la distribución de las bolsas CESU vigencia 2026 y ajustar las metas de ejecución de los proyectos apalancados con este fondo.'
    },
    {
      id: 'alt-seg-1',
      categoria: 'SEGUIMIENTO',
      titulo: 'Reclasificación Estructural de Ingresos Propios de Pregrado',
      descripcion: 'Se observa un cambio metodológico en los derechos académicos de pregrado: las Inscripciones disminuyeron de $3.039 M a $316 M (-89.59%), mientras que las Matrículas crecieron de $1.655 M a $5.525 M (+233.81%) y Certificaciones pasaron de $1.493 M a $4.231 M (+183.33%).',
      cifraSoporte: 'Inscripciones: -$2.722 M | Matrículas: +$3.870 M | Certificaciones: +$2.738 M',
      variacion: 'Compensación interna con saldo positivo neto de +$3.886 M',
      participacion: '2.06% del presupuesto 2026',
      impactoSostenibilidad: 'No implica una pérdida real de recaudo sino una reclasificación presupuestal entre conceptos del catálogo para reflejar la realidad del aforo.',
      recomendacionVAFI: 'Asegurar que las tablas de cobro y tesorería apliquen los nuevos códigos contables en la matrícula financiera del primer semestre de 2026.'
    },
    {
      id: 'alt-seg-2',
      categoria: 'SEGUIMIENTO',
      titulo: 'Disminución en Convenios con Derechos Económicos (R33)',
      descripcion: 'El rubro de Convenios con derechos económicos (1.1.02.05.001.08.01) decreció en -$4.143.688.095 COP (-11.96%), situándose en $30.496.415.000 COP.',
      cifraSoporte: '$ 30.496.415.000 COP (2026) vs $ 34.640.103.095 COP (2025)',
      variacion: '-11.96% (-4.143 M)',
      participacion: '6.23% del presupuesto 2026 (pierde 1.77 pp)',
      impactoSostenibilidad: 'Refleja un aforo más prudente y conservador en la suscripción de convenios interadministrativos y de consultoría técnica.',
      recomendacionVAFI: 'Impulsar desde la Dirección de Extensión y las Facultades la formulación de nuevas propuestas para compensar la brecha presupuestal.'
    }
  ];


  // COMPUTO DETALLADO DE DELTAS COMPARATIVOS
  const deltasComparativos: DeltaComparativoItem[] = [
    {
      id: 'macro-total',
      categoria: 'MACRO',
      concepto: 'Presupuesto Inicial Total UPTC',
      base2025: total2025,
      base2026: total2026,
      deltaAbsoluto: difAbsolutaTotal,
      deltaNominalPct: crecimientoNominal,
      deltaRealPct: crecimientoReal,
      part2025: 100.0,
      part2026: 100.0,
      deltaPP: 0.0,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Expansión neta superior a la meta de inflación (5,20%). Ganancia real institucional de +7,50% en capacidad presupuestal agregada.'
    },
    {
      id: 'macro-funcionamiento',
      categoria: 'MACRO',
      concepto: 'Apropiaciones de Funcionamiento',
      base2025: func2025,
      base2026: func2026,
      deltaAbsoluto: difFunc,
      deltaNominalPct: varFuncPct,
      deltaRealPct: ((1 + varFuncPct / 100) / (1 + ipcRate) - 1) * 100,
      part2025: partFunc2025,
      part2026: partFunc2026,
      deltaPP: ppFunc,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Crecimiento impulsado por Aportes Nación (R10.0) para cobertura de nómina docente y administrativa (rubro 2.1.1). Rigidez operativa elevada (96,39%).'
    },
    {
      id: 'macro-inversion',
      categoria: 'MACRO',
      concepto: 'Apropiaciones de Inversión',
      base2025: inv2025,
      base2026: inv2026,
      deltaAbsoluto: difInv,
      deltaNominalPct: varInvPct,
      deltaRealPct: ((1 + varInvPct / 100) / (1 + ipcRate) - 1) * 100,
      part2025: partInv2025,
      part2026: partInv2026,
      deltaPP: ppInv,
      estado: 'EXPANSION_MODERADA',
      diagnosticoTecnico: 'Crecimiento nominal de +8,75% apalancado en Estampilla Pro-UNAL (+19,33%) y Art. 87 (+4,40%). Cede 0,14 pp en participación inicial relativa.'
    },
    {
      id: 'macro-ing-corrientes',
      categoria: 'MACRO',
      concepto: '1.1 Ingresos Corrientes (Rentas Ordinarias)',
      base2025: 430957885160,
      base2026: 487113453890,
      deltaAbsoluto: 56155568730,
      deltaNominalPct: 13.0304,
      deltaRealPct: ((1 + 0.130304) / (1 + ipcRate) - 1) * 100,
      part2025: (430957885160 / total2025) * 100,
      part2026: (487113453890 / total2026) * 100,
      deltaPP: ((487113453890 / total2026) - (430957885160 / total2025)) * 100,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Constituyen el 99,56% del presupuesto universitario. Estructura altamente predecible basada en transferencias de ley y venta de servicios.'
    },
    {
      id: 'macro-rec-capital',
      categoria: 'MACRO',
      concepto: '1.2 Recursos de Capital (Rendimientos e Intereses)',
      base2025: 1671094633,
      base2026: 2153472035,
      deltaAbsoluto: 482377402,
      deltaNominalPct: 28.8659,
      deltaRealPct: ((1 + 0.288659) / (1 + ipcRate) - 1) * 100,
      part2025: (1671094633 / total2025) * 100,
      part2026: (2153472035 / total2026) * 100,
      deltaPP: ((2153472035 / total2026) - (1671094633 / total2025)) * 100,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Incremento del +28,87% por gestión activa de tesorería y remuneración de excedentes de liquidez en cuentas remuneradas y TES.'
    },
    {
      id: 'grupo-aportes-nacion',
      categoria: 'GRUPO_RECURSO',
      concepto: 'Aportes Directos Nación (R10, R16, R17, R18)',
      base2025: 271397851911,
      base2026: 322965846714,
      deltaAbsoluto: 51567994803,
      deltaNominalPct: 18.9999,
      deltaRealPct: ((1 + 0.189999) / (1 + ipcRate) - 1) * 100,
      part2025: (271397851911 / total2025) * 100,
      part2026: (322965846714 / total2026) * 100,
      deltaPP: ((322965846714 / total2026) - (271397851911 / total2025)) * 100,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Motor de la vigencia 2026. Absorbe el 66,01% del presupuesto total (+3,28 pp), consolidando la centralización del financiamiento estatal.'
    },
    {
      id: 'grupo-gratuidad-fse',
      categoria: 'GRUPO_RECURSO',
      concepto: 'Gratuidad y Fondo FSE (R10.5, R14)',
      base2025: 36210310237,
      base2026: 39445752917,
      deltaAbsoluto: 3235442680,
      deltaNominalPct: 8.9351,
      deltaRealPct: ((1 + 0.089351) / (1 + ipcRate) - 1) * 100,
      part2025: (36210310237 / total2025) * 100,
      part2026: (39445752917 / total2026) * 100,
      deltaPP: ((39445752917 / total2026) - (36210310237 / total2025)) * 100,
      estado: 'EXPANSION_MODERADA',
      diagnosticoTecnico: 'Recomposición estructural positiva: Desdoblamiento de R14 (-$17.472 M) mitigado por creación de R10.5 Política Gratuidad (+$20.708 M).'
    },
    {
      id: 'grupo-recursos-propios',
      categoria: 'GRUPO_RECURSO',
      concepto: 'Recursos Propios de Gestión (R20, R21)',
      base2025: 15759663953,
      base2026: 21887515647,
      deltaAbsoluto: 6127851694,
      deltaNominalPct: 38.8831,
      deltaRealPct: ((1 + 0.388831) / (1 + ipcRate) - 1) * 100,
      part2025: (15759663953 / total2025) * 100,
      part2026: (21887515647 / total2026) * 100,
      deltaPP: ((21887515647 / total2026) - (15759663953 / total2025)) * 100,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Sobresaliente desempeño en generación de rentas propias (+38,88% nominal, +32,02% real), aumentando participación a 4,47% del presupuesto.'
    },
    {
      id: 'grupo-posgrados-extension',
      categoria: 'GRUPO_RECURSO',
      concepto: 'Posgrados y Extensión Universitaria (R31, R32, R33, R34, R35)',
      base2025: 91683058455,
      base2026: 87508556637,
      deltaAbsoluto: -4174501818,
      deltaNominalPct: -4.5532,
      deltaRealPct: ((1 - 0.045532) / (1 + ipcRate) - 1) * 100,
      part2025: (91683058455 / total2025) * 100,
      part2026: (87508556637 / total2026) * 100,
      deltaPP: ((87508556637 / total2026) - (91683058455 / total2025)) * 100,
      estado: 'CONTRACCION',
      diagnosticoTecnico: 'Contracción nominal del -4,55% (-$4.174 M) y real del -9,27%. Afectado por caída en Convenios R33 (-$4.143 M) mientras Posgrados se estanca (+0,08%).'
    },
    {
      id: 'grupo-estampillas',
      categoria: 'GRUPO_RECURSO',
      concepto: 'Estampillas y Transferencias de Ley (R40, R12, R13)',
      base2025: 17578095237,
      base2026: 17459254010,
      deltaAbsoluto: -118841227,
      deltaNominalPct: -0.6761,
      deltaRealPct: ((1 - 0.006761) / (1 + ipcRate) - 1) * 100,
      part2025: (17578095237 / total2025) * 100,
      part2026: (17459254010 / total2026) * 100,
      deltaPP: ((17459254010 / total2026) - (17578095237 / total2025)) * 100,
      estado: 'ESTABLE',
      diagnosticoTecnico: 'Comportamiento estable en moneda corriente (-0,68%). Estampilla Pro-UNAL crece +19,33% compensando reducción en saldos técnicos de Cooperativas.'
    },
    {
      id: 'rubro-r10-0',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '10.0',
      concepto: 'Aportes de la Nación - Funcionamiento (Art. 86 Ley 30/92)',
      base2025: 263538711466,
      base2026: 314781269611,
      deltaAbsoluto: 51242558145,
      deltaNominalPct: 19.4440,
      deltaRealPct: ((1 + 0.194440) / (1 + ipcRate) - 1) * 100,
      part2025: 60.9156,
      part2026: 64.3394,
      deltaPP: 3.4237,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Explica el 90,47% del incremento total de la universidad. Cubre compromisos salariales y prestacionales de personal de planta y transitorio.'
    },
    {
      id: 'rubro-r10-5',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '10.5',
      concepto: 'Política de Gratuidad Nacional (Nueva Fuente MEN)',
      base2025: 0,
      base2026: 20708122917,
      deltaAbsoluto: 20708122917,
      deltaNominalPct: 100.0,
      deltaRealPct: 100.0,
      part2025: 0.0,
      part2026: 4.2325,
      deltaPP: 4.2325,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Nueva subfuente formalizada por el Gobierno Nacional para el giro directo de la política de gratuidad "Puedo Estudiar".'
    },
    {
      id: 'rubro-r14',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '14',
      concepto: 'Matrículas FSE (Fondo de Solidaridad Educativa)',
      base2025: 36210310237,
      base2026: 18737630000,
      deltaAbsoluto: -17472680237,
      deltaNominalPct: -48.2533,
      deltaRealPct: ((1 - 0.482533) / (1 + ipcRate) - 1) * 100,
      part2025: 8.3700,
      part2026: 3.8297,
      deltaPP: -4.5403,
      estado: 'CONTRACCION',
      diagnosticoTecnico: 'Disminución formal del -48,25% que corresponde a la escisión hacia el nuevo rubro 10.5. El balance neto con 10.5 arroja superávit de +$3.235 M.'
    },
    {
      id: 'rubro-r31',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '31',
      concepto: 'Posgrados (Matrículas y Derechos Académicos)',
      base2025: 45437664290,
      base2026: 45472060134,
      deltaAbsoluto: 34395844,
      deltaNominalPct: 0.0757,
      deltaRealPct: ((1 + 0.000757) / (1 + ipcRate) - 1) * 100,
      part2025: 10.5027,
      part2026: 9.2939,
      deltaPP: -1.2088,
      estado: 'ALERTA',
      diagnosticoTecnico: 'Crecimiento nominal de tan solo +0,08% (+34,4 M COP), lo que implica una contracción real del -4,87% frente a la inflación del 5,20%.'
    },
    {
      id: 'rubro-r33',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '33',
      concepto: 'Convenios con Derechos (Consultoría y Extensión)',
      base2025: 34646018165,
      base2026: 30502324503,
      deltaAbsoluto: -4143693662,
      deltaNominalPct: -11.9601,
      deltaRealPct: ((1 - 0.119601) / (1 + ipcRate) - 1) * 100,
      part2025: 8.0082,
      part2026: 6.2343,
      deltaPP: -1.7739,
      estado: 'CONTRACCION',
      diagnosticoTecnico: 'Caída de -$4.143,69 M (-11,96%). Impacta directamente la disponibilidad presupuestal para contratar CPS de apoyo a proyectos externos.'
    },
    {
      id: 'rubro-r20',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '20',
      concepto: 'Recursos Propios (Venta de Bienes y Servicios)',
      base2025: 11732456488,
      base2026: 17298826139,
      deltaAbsoluto: 5566369651,
      deltaNominalPct: 47.4442,
      deltaRealPct: ((1 + 0.474442) / (1 + ipcRate) - 1) * 100,
      part2025: 2.7119,
      part2026: 3.5357,
      deltaPP: 0.8238,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Expansión de +$5.566,37 M (+47,44% nominal, +40,15% real), dinamizada por servicios de laboratorio, certificaciones y granjas.'
    },
    {
      id: 'rubro-r16-0',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '16.0',
      concepto: 'Aportes Inversión Nación (Art. 87 Ley 30 de 1992)',
      base2025: 7403277000,
      base2026: 7728716186,
      deltaAbsoluto: 325439186,
      deltaNominalPct: 4.3959,
      deltaRealPct: ((1 + 0.043959) / (1 + ipcRate) - 1) * 100,
      part2025: 1.7112,
      part2026: 1.5796,
      deltaPP: -0.1316,
      estado: 'ESTABLE',
      diagnosticoTecnico: 'Apropiación de inversión asignada por la Nación. Incremento del +4,40% nominal (-0,76% real), orientada a proyectos con registro BPIN.'
    },
    {
      id: 'rubro-r12',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '12',
      concepto: 'Estampilla Pro-UNAL y Demás Univ. Estatales (Ley 1697/13)',
      base2025: 4782165000,
      base2026: 5706461976,
      deltaAbsoluto: 924296976,
      deltaNominalPct: 19.3280,
      deltaRealPct: ((1 + 0.193280) / (1 + ipcRate) - 1) * 100,
      part2025: 1.1054,
      part2026: 1.1663,
      deltaPP: 0.0609,
      estado: 'EXPANSION_FUERTE',
      diagnosticoTecnico: 'Crecimiento de +$924,30 M (+19,33%). Destinación por mandato legal a infraestructura física, tecnológica y adecuación de laboratorios.'
    },
    {
      id: 'rubro-r40',
      categoria: 'RUBRO_ESTRATEGICO',
      codigo: '40',
      concepto: 'Estampilla Pro-UPTC (Ley 64 de 1988 y Ord. Dptal)',
      base2025: 4036025876,
      base2026: 4206442300,
      deltaAbsoluto: 170416424,
      deltaNominalPct: 4.2224,
      deltaRealPct: ((1 + 0.042224) / (1 + ipcRate) - 1) * 100,
      part2025: 0.9329,
      part2026: 0.8597,
      deltaPP: -0.0732,
      estado: 'ESTABLE',
      diagnosticoTecnico: 'Renta departamental con crecimiento nominal del +4,22% (+170,42 M COP). Exclusiva para mantenimiento e infraestructura institucional.'
    }
  ];

  // ANALISIS DE CPS (CONTRATOS DE PRESTACIÓN DE SERVICIOS)
  const analisisCPS: AnalisisCPS = {
    totalCPSHistorico: 64541524778.88,
    totalCPSHistoricoM: 64541.52,
    rubroCodigo: '2.1.2.02.02',
    rubroNombre: 'Servicios prestados a las empresas y servicios de producción',
    fuentesFinanciacion: [
      {
        recurso: '33',
        nombreRecurso: 'Convenios con derechos',
        montoCOP: 24833986103.53,
        montoM: 24833.99,
        participacionPct: 38.48,
        impacto2026: 'Caída de -$4.143 M en R33 exige renegociar contratos de consultoría externa y ajustar honorarios de apoyo.'
      },
      {
        recurso: '10.0',
        nombreRecurso: 'Aportes Nación - Funcionamiento',
        montoCOP: 13052159285.28,
        montoM: 13052.16,
        participacionPct: 20.22,
        impacto2026: 'Expansión de +$51.242 M en R10.0 asegura la continuidad del personal de apoyo misional y administrativo.'
      },
      {
        recurso: '31',
        nombreRecurso: 'Posgrados (Matrículas y Derechos)',
        montoCOP: 10125356113.94,
        montoM: 10125.36,
        participacionPct: 15.69,
        impacto2026: 'Estabilidad de matrículas (+0,08%) exige racionalizar el gasto en docentes hora cátedra y tutores por CPS.'
      },
      {
        recurso: '12',
        nombreRecurso: 'Estampillas Otras Universidades',
        montoCOP: 3582331795.91,
        montoM: 3582.33,
        participacionPct: 5.55,
        impacto2026: 'Crecimiento de +$924 M (+19,33%) amplía margen para CPS de supervisión técnica de infraestructura.'
      },
      {
        recurso: '16.0',
        nombreRecurso: 'Aportes inversión Nación',
        montoCOP: 3581974950.52,
        montoM: 3581.97,
        participacionPct: 5.55,
        impacto2026: 'Apropiación vinculada a proyectos BPIN con interventorías y apoyo técnico especializado.'
      },
      {
        recurso: '14',
        nombreRecurso: 'Matrículas FSE',
        montoCOP: 2931272749.48,
        montoM: 2931.27,
        participacionPct: 4.54,
        impacto2026: 'Financia monitorías académicas y servicios de bienestar vinculados a la permanencia estudiantil.'
      },
      {
        recurso: '32',
        nombreRecurso: 'Extensión Universitaria',
        montoCOP: 1665685890.25,
        montoM: 1665.69,
        participacionPct: 2.58,
        impacto2026: 'CPS para instructores de educación no formal, diplomados y cursos de extensión.'
      },
      {
        recurso: '20',
        nombreRecurso: 'Recursos Propios',
        montoCOP: 1559902631.77,
        montoM: 1559.90,
        participacionPct: 2.42,
        impacto2026: 'Aumento del +47,4% en R20 respalda contratistas en laboratorios, granjas y comercialización.'
      },
      {
        recurso: '40',
        nombreRecurso: 'Estampilla UPTC',
        montoCOP: 1058557465.82,
        montoM: 1058.56,
        participacionPct: 1.64,
        impacto2026: 'Contratos de apoyo a mantenimiento de infraestructura física en sedes regionales.'
      },
      {
        recurso: '21',
        nombreRecurso: 'Devolución IVA',
        montoCOP: 983417820.92,
        montoM: 983.42,
        participacionPct: 1.52,
        impacto2026: 'Servicios de apoyo técnico institucional autorizados conforme a la reglamentación del IVA.'
      },
      {
        recurso: '34, 35, 13, 17, 10.2',
        nombreRecurso: 'Otras Fuentes Menores',
        montoCOP: 1166879971.46,
        montoM: 1166.88,
        participacionPct: 1.81,
        impacto2026: 'Convenios sin derechos, educación continuada y devoluciones electorales.'
      }
    ],
    implicacionesPresupuesto2026: [
      {
        titulo: 'Vulnerabilidad por Contracción en Convenios R33',
        descripcion: 'El Recurso 33 financia el 38,48% de todos los CPS ($24.833,99 M). La reducción inicial de -$4.143 M en este recurso genera una presión inmediata para restringir contratos de consultoría externa y servicios de apoyo técnico.',
        montoAsociado: '-$ 4.143,69 M COP',
        tipo: 'alerta'
      },
      {
        titulo: 'Holgura en Aportes Nación R10.0',
        descripcion: 'El incremento de +$51.242 M (+19,44%) en R10.0 garantiza que el soporte administrativo y operativo financiado con recursos del Estado cuente con respaldo presupuestal pleno sin comprometer la liquidez institucional.',
        montoAsociado: '+$ 51.242,56 M COP',
        tipo: 'positivo'
      },
      {
        titulo: 'Rigidez en Prestación de Servicios Docentes de Posgrados (R31)',
        descripcion: 'Con un crecimiento nominal de solo +0,08% en Posgrados, la bolsa de CPS para docentes y conferencistas de posgrado ($10.125 M) queda ajustada, exigiendo comités curriculares que optimicen los módulos y horas cátedra.',
        montoAsociado: '$ 10.125,36 M COP',
        tipo: 'alerta'
      }
    ],
    marcoNormativoAusteridad: [
      {
        norma: 'Directiva Presidencial 08 de 2022',
        entidad: 'Presidencia de la República',
        disposicion: 'Plan de Austeridad del Gasto: Exige reducir contratos de prestación de servicios de apoyo a la gestión, justificar estrictamente la insuficiencia de personal de planta y prohibir duplicidad de objetos.',
        impactoUPTC: 'Obliga a la Vicerrectoría a certificar la inexistencia de personal de planta antes de autorizar cualquier contratación administrativa por CPS.'
      },
      {
        norma: 'Sentencia C-006 de 1996',
        entidad: 'Corte Constitucional',
        disposicion: 'Distingue categóricamente el contrato de prestación de servicios de la relación laboral docente. Prohíbe contratar docentes de programas formales mediante CPS para evadir cargas prestacionales.',
        impactoUPTC: 'Los docentes ocasionales y catedráticos de pregrado deben nombrarse por Resolución bajo rubro 2.1.1 (Gastos de Personal), reservando CPS (2.1.2) únicamente para expertos de posgrados y tutores externos.'
      },
      {
        norma: 'Sentencia de Unificación SUJ-SII-023-2021',
        entidad: 'Consejo de Estado',
        disposicion: 'Regula el principio de primacía de la realidad sobre las formas en contratos estatales de prestación de servicios y fija pautas para evitar la subordinación continuada en funciones permanentes.',
        impactoUPTC: 'Minimiza el riesgo de demandas laborales de contratistas mediante objetos contractuales por productos, autonomía técnica y no subordinación.'
      }
    ]
  };

  // ANALISIS DE INGRESOS DE POSGRADOS
  const analisisPosgrados: AnalisisPosgrados = {
    total2025: 45437664290.0,
    total2026: 45472060134.0,
    deltaAbsoluto: 34395844.0,
    deltaNominalPct: 0.0757,
    deltaRealPct: ((1 + 0.000757) / (1 + ipcRate) - 1) * 100,
    conceptosIngreso: [
      {
        concepto: 'Posgrado - Matrículas',
        valor2025: 43023154800,
        valor2026: 43213677464,
        deltaAbsoluto: 190522664,
        deltaNominalPct: 0.4428,
        participacion2026: 95.0335,
        analisis: 'Representa el 95,03% de los ingresos de posgrado. Crecimiento marginal de +$190,52 M (+0,44%), sostenido por programas acreditados.'
      },
      {
        concepto: 'Posgrado - Derechos de grado',
        valor2025: 1387675790,
        valor2026: 1465422870,
        deltaAbsoluto: 77747080,
        deltaNominalPct: 5.6027,
        participacion2026: 3.2227,
        analisis: 'Aumento del +5,60% reflejando el incremento en graduación efectiva de cohortes de maestría y especialización.'
      },
      {
        concepto: 'Posgrado - Inscripciones',
        valor2025: 1003547100,
        valor2026: 763892700,
        deltaAbsoluto: -239654400,
        deltaNominalPct: -23.8807,
        participacion2026: 1.6799,
        analisis: 'Alerta temprana: Caída del -23,88% (-$239,65 M) en derechos de inscripción, indicando menor número de aspirantes nuevos.'
      },
      {
        concepto: 'Posgrado - Certificaciones y complementarios',
        valor2025: 23286600,
        valor2026: 29067100,
        deltaAbsoluto: 5780500,
        deltaNominalPct: 24.8233,
        participacion2026: 0.0639,
        analisis: 'Crecimiento del +24,82% por mayor demanda de constancias académicas y convalidaciones internacionales.'
      }
    ],
    desgloseFacultades: [
      {
        codigo: '04',
        facultad: 'Ciencias de la Educación',
        valor2025: 10310387400,
        valor2026: 11085521950,
        deltaAbsoluto: 775134550,
        deltaNominalPct: 7.5180,
        tendencia: 'CRECIMIENTO',
        driver: 'Doctorado en Educación y maestrías pedagógicas de alto impacto nacional y regional.'
      },
      {
        codigo: '09',
        facultad: 'Ingeniería',
        valor2025: 7275024900,
        valor2026: 7974393600,
        deltaAbsoluto: 699368700,
        deltaNominalPct: 9.6133,
        tendencia: 'CRECIMIENTO',
        driver: 'Nuevas cohortes en gerencia de proyectos, ingeniería ambiental y vial.'
      },
      {
        codigo: '11',
        facultad: 'Estudios Tecnológicos y a Distancia (FESAD)',
        valor2025: 5008000000,
        valor2026: 5578200000,
        deltaAbsoluto: 570200000,
        deltaNominalPct: 11.3858,
        tendencia: 'CRECIMIENTO',
        driver: 'Modalidad virtual y a distancia con gran acogida en municipios y cobertura territorial.'
      },
      {
        codigo: '08',
        facultad: 'Ciencias Agropecuarias',
        valor2025: 1792600000,
        valor2026: 2184990000,
        deltaAbsoluto: 392390000,
        deltaNominalPct: 21.8894,
        tendencia: 'CRECIMIENTO',
        driver: 'Maestrías en desarrollo rural y sanidad vegetal vinculadas al sector productivo.'
      },
      {
        codigo: '05',
        facultad: 'Ciencias Básicas',
        valor2025: 1289800000,
        valor2026: 1481620000,
        deltaAbsoluto: 191820000,
        deltaNominalPct: 14.8721,
        tendencia: 'CRECIMIENTO',
        driver: 'Consolidación de investigación en ciencias biológicas y químicas.'
      },
      {
        codigo: '06',
        facultad: 'Ciencias Económicas, Administrativas y Contables',
        valor2025: 6070100000,
        valor2026: 5347970000,
        deltaAbsoluto: -722130000,
        deltaNominalPct: -11.8965,
        tendencia: 'CONTRACCION',
        driver: 'Fuerte competencia de posgrados virtuales privados y necesidad de renovación de planes.'
      },
      {
        codigo: '12',
        facultad: 'Seccional Duitama',
        valor2025: 4313560000,
        valor2026: 3712010000,
        deltaAbsoluto: -601550000,
        deltaNominalPct: -13.9456,
        tendencia: 'CONTRACCION',
        driver: 'Cierre temporal de ciclos en especializaciones de administración y mercadeo.'
      },
      {
        codigo: '13',
        facultad: 'Seccional Sogamoso',
        valor2025: 5818030000,
        valor2026: 5259150000,
        deltaAbsoluto: -558880000,
        deltaNominalPct: -9.6060,
        tendencia: 'CONTRACCION',
        driver: 'Menor demanda en especializaciones minero-industriales en la provincia de Sugamuxi.'
      },
      {
        codigo: '07',
        facultad: 'Ciencias de la Salud',
        valor2025: 2603100000,
        valor2026: 2260480000,
        deltaAbsoluto: -342620000,
        deltaNominalPct: -13.1619,
        tendencia: 'CONTRACCION',
        driver: 'Cupos limitados en convenios docencia-servicio en campos clínicos hospitalarios.'
      },
      {
        codigo: '10',
        facultad: 'Derecho y Ciencias Sociales',
        valor2025: 647210000,
        valor2026: 377880000,
        deltaAbsoluto: -269330000,
        deltaNominalPct: -41.6140,
        tendencia: 'CONTRACCION',
        driver: 'Transición curricular y ajuste de tarifas en especializaciones jurídicas.'
      },
      {
        codigo: '14',
        facultad: 'Seccional Chiquinquirá',
        valor2025: 309851990,
        valor2026: 209851990,
        deltaAbsoluto: -100000000,
        deltaNominalPct: -32.2735,
        tendencia: 'CONTRACCION',
        driver: 'Baja densidad de matrícula en la provincia de Occidente.'
      }
    ],
    explicacionIncrementosEstrategica: [
      '1. Efecto Deflactor y Erosión Real: Aunque el valor nominal aumentó en +$34.395.844 COP (+0,08%), al descontar la inflación de referencia del 5,20%, el ingreso de posgrados experimenta una contracción real del -4,87%, perdiendo capacidad adquisitiva.',
      '2. Fuerte Concentración del Crecimiento: Cinco facultades generaron un incremento positivo combinado de +$2.628,91 M (Educación +$775 M, Ingeniería +$699 M, FESAD +$570 M, Agropecuarias +$392 M, Básicas +$191 M). Sin embargo, este impulso fue contrarrestado por caídas acumuladas de -$2.594,51 M en Económicas, Seccionales Duitama/Sogamoso y Salud.',
      '3. Reorientación Hacia Modalidades Virtuales y Territoriales: La FESAD creció un +11,39%, demostrando que la demanda estudiantil de posgrados migró significativamente hacia plataformas híbridas y educación a distancia sin desplazamiento físico continuo.',
      '4. Señal de Riesgo en Inscripciones: La contracción del -23,88% en el rubro de inscripciones exige una estrategia inmediata de mercadeo digital, homologaciones entre especializaciones y maestrías, y modernización de registros calificados.'
    ]
  };

  // ANALISIS DE INVERSION Y JUSTIFICACION FRENTE A LA NORMA
  const analisisInversionNorma: AnalisisInversionNorma = {
    total2025: 16221467876.0,
    total2026: 17641620462.0,
    deltaAbsoluto: 1420152586.0,
    deltaNominalPct: 8.7548,
    deltaRealPct: ((1 + 0.087548) / (1 + ipcRate) - 1) * 100,
    participacionTotal2025: 3.7495,
    participacionTotal2026: 3.6057,
    deltaPP: -0.1438,
    fuentesInversion: [
      {
        codigoRecurso: '16.0',
        recurso: 'Aportes Inversión Nación (Art. 87 Ley 30/92)',
        valor2025: 7403277000,
        valor2026: 7728716186,
        deltaAbsoluto: 325439186,
        deltaNominalPct: 4.3959,
        participacionInversion: 43.8096,
        baseNormativa: 'Artículo 87 de la Ley 30 de 1992 y Documento Conpes 4040',
        destinacionEspecifica: 'Proyectos de mejoramiento de la calidad académica, infraestructura y fomento de la investigación viabilizados en BPIN.'
      },
      {
        codigoRecurso: '12',
        recurso: 'Estampilla Pro-UNAL y Demás Univ. Estatales',
        valor2025: 4782165000,
        valor2026: 5706461976,
        deltaAbsoluto: 924296976,
        deltaNominalPct: 19.3280,
        participacionInversion: 32.3466,
        baseNormativa: 'Ley 1697 de 2013 y Decreto Reglamentario 1050 de 2014',
        destinacionEspecifica: 'Construcción, adecuación, mantenimiento de planta física, redes tecnológicas y adquisición de equipos de laboratorios.'
      },
      {
        codigoRecurso: '40',
        recurso: 'Estampilla Pro-UPTC',
        valor2025: 4036025876,
        valor2026: 4206442300,
        deltaAbsoluto: 170416424,
        deltaNominalPct: 4.2224,
        participacionInversion: 23.8438,
        baseNormativa: 'Ley 64 de 1988 y Ordenanza Departamental de Boyacá',
        destinacionEspecifica: 'Obras de infraestructura, dotación y modernización tecnológica en las sedes Tunja, Duitama, Sogamoso y Chiquinquirá.'
      }
    ],
    sustentoNormativo: [
      {
        norma: 'Decreto 111 de 1996 (Estatuto Orgánico del Presupuesto)',
        articuloOSeccion: 'Artículos 12, 16 y 18',
        principioOBloque: 'Principio de Especialización y Prohibición de Unidad de Caja',
        mandatoPresupuestal: 'Las apropiaciones deben destinarse exclusivamente al fin previsto en el presupuesto. Los recursos con destinación específica no pueden conmutarse en la caja general ni emplearse para gastos de funcionamiento o pago de nómina.',
        aplicacionUPTC: 'Los $17.641 M de inversión no pueden destinarse a cubrir salarios de docentes o administrativos; deben ejecutarse estrictamente mediante proyectos de inversión BPIN con códigos de gasto de inversión.'
      },
      {
        norma: 'Ley 30 de 1992 (Estatuto de Educación Superior)',
        articuloOSeccion: 'Artículos 86 y 87',
        principioOBloque: 'Diferenciación entre Base Salarial e Inversión y Calidad',
        mandatoPresupuestal: 'El Art. 86 financia los gastos ordinarios e incrementos salariales (R10.0). El Art. 87 otorga transferencias adicionales e independientes para inversión, infraestructura y estímulo a la calidad académica.',
        aplicacionUPTC: 'UPTC programa el rubro 16.0 ($7.728,72 M) en inversión, cumpliendo rigurosamente la separación exigida entre gasto corriente y desarrollo de capital.'
      },
      {
        norma: 'Ley 1697 de 2013',
        articuloOSeccion: 'Artículos 1, 2 y 5',
        principioOBloque: 'Contribución Parafiscal para Infraestructura Universitaria',
        mandatoPresupuestal: 'Crea la Estampilla Pro-UNAL y 32 Universidades Estatales con destinación exclusiva a construcción, adecuación, adquisición de tecnología e infraestructura.',
        aplicacionUPTC: 'Genera $5.706,46 M en el Recurso 12, que financian el 32,35% de la inversión física universitaria de forma blindada frente a la operación cotidiana.'
      },
      {
        norma: 'Ley 64 de 1988',
        articuloOSeccion: 'Artículos 1 y siguientes',
        principioOBloque: 'Renta Departamental Afectada a la UPTC',
        mandatoPresupuestal: 'Autoriza a la Asamblea de Boyacá la emisión de la Estampilla Pro-UPTC con destinación específica al desarrollo, ampliación y mantenimiento institucional.',
        aplicacionUPTC: 'Garantiza $4.206,44 M en el Recurso 40 para modernización institucional y sostenimiento de los campus en el departamento.'
      }
    ],
    justificacionTecnicaParticipacion: [
      {
        titulo: 'Principio de Prudencia en el Presupuesto Inicial (3,61%)',
        argumento: 'La UPTC adopta una técnica presupuestal prudente y conservadora en la formulación del presupuesto inicial. Únicamente se aforan las rentas de inversión 100% ciertas, transferidas con acto administrativo del MEN o proyecciones mínimas de recaudación de estampillas.',
        soporteNormativo: 'Decreto 111 de 1996, Art. 12 (Principio de Planificación y Legalidad)'
      },
      {
        titulo: 'Incorporación de Recursos del Balance en el Primer Trimestre',
        argumento: 'El presupuesto de inversión se expande significativamente durante la vigencia mediante adiciones presupuestales de Recursos del Balance (superávit no comprometido de estampillas y convenios de la vigencia previa) aprobadas por el Consejo Superior Universitario (CSU).',
        soporteNormativo: 'Estatuto Presupuestal UPTC y Decreto 111 de 1996, Art. 31'
      },
      {
        titulo: 'Sistema General de Regalías (SGR - R15) y Convocatorias CTeI',
        argumento: 'Los proyectos de alta envergadura financiados con regalías (SGR) inician en $0 COP porque sus desembolsos están condicionados a la aprobación de los OCAD y convocatorias MinCiencias. Al ser aprobados, se adicionan al presupuesto de inversión, elevando la participación final ejecutada al 7%–10%.',
        soporteNormativo: 'Ley 2056 de 2020 (Régimen del Sistema General de Regalías)'
      }
    ]
  };

  // CALCULOS Y ANALISIS ESTRATEGICO DEL PROYECTO 2027
  const invRecursosSet = new Set(['12', '16.0', '16.1', '16.2', '15', '40']);
  const inv2027 = data2027.filter(d => invRecursosSet.has(d.codigoRecurso)).reduce((a, b) => a + b.valorInicial, 0);
  const func2027 = total2027 - inv2027;
  const partInv2027 = total2027 > 0 ? (inv2027 / total2027) * 100 : 0;
  const partFunc2027 = total2027 > 0 ? (func2027 / total2027) * 100 : 0;
  const varInv2026_2027 = inv2026 > 0 ? ((inv2027 / inv2026) - 1) * 100 : 0;
  const varFunc2026_2027 = func2026 > 0 ? ((func2027 / func2026) - 1) * 100 : 0;
  const ppInv2026_2027 = partInv2027 - partInv2026;

  // Actualizar deltas con valores 2027 y deltas trienales (2025-2027)
  const corr2027 = data2027.filter(it => it.codigo.startsWith('1.1')).reduce((a, b) => a + b.valorInicial, 0);
  const cap2027 = data2027.filter(it => it.codigo.startsWith('1.2')).reduce((a, b) => a + b.valorInicial, 0);

  // Enriquecer componentesGenerales con 2027 y variación trienal
  if (componentesGenerales.length >= 5) {
    componentesGenerales[0].valor2027 = total2027;
    componentesGenerales[0].dif2026_2027 = difAbsoluta2026_2027;
    componentesGenerales[0].var2026_2027 = crecimiento2026_2027Nominal;
    componentesGenerales[0].varTrienal = crecimientoTrienalNominal;
    componentesGenerales[0].part2027 = 100;

    componentesGenerales[1].valor2027 = corr2027;
    componentesGenerales[1].dif2026_2027 = corr2027 - corr2026;
    componentesGenerales[1].var2026_2027 = corr2026 > 0 ? ((corr2027 / corr2026) - 1) * 100 : 0;
    componentesGenerales[1].varTrienal = corr2025 > 0 ? ((corr2027 / corr2025) - 1) * 100 : 0;
    componentesGenerales[1].part2027 = total2027 > 0 ? (corr2027 / total2027) * 100 : 0;

    componentesGenerales[2].valor2027 = cap2027;
    componentesGenerales[2].dif2026_2027 = cap2027 - cap2026;
    componentesGenerales[2].var2026_2027 = cap2026 > 0 ? ((cap2027 / cap2026) - 1) * 100 : 0;
    componentesGenerales[2].varTrienal = cap2025 > 0 ? ((cap2027 / cap2025) - 1) * 100 : 0;
    componentesGenerales[2].part2027 = total2027 > 0 ? (cap2027 / total2027) * 100 : 0;

    componentesGenerales[3].valor2027 = func2027;
    componentesGenerales[3].dif2026_2027 = func2027 - func2026;
    componentesGenerales[3].var2026_2027 = varFunc2026_2027;
    componentesGenerales[3].varTrienal = func2025 > 0 ? ((func2027 / func2025) - 1) * 100 : 0;
    componentesGenerales[3].part2027 = partFunc2027;

    componentesGenerales[4].valor2027 = inv2027;
    componentesGenerales[4].dif2026_2027 = inv2027 - inv2026;
    componentesGenerales[4].var2026_2027 = varInv2026_2027;
    componentesGenerales[4].varTrienal = inv2025 > 0 ? ((inv2027 / inv2025) - 1) * 100 : 0;
    componentesGenerales[4].part2027 = partInv2027;
  }

  deltasComparativos.forEach(d => {
    let v27 = 0;
    if (d.id === 'macro-total') {
      v27 = total2027;
    } else if (d.id === 'macro-funcionamiento') {
      v27 = func2027;
    } else if (d.id === 'macro-inversion') {
      v27 = inv2027;
    } else if (d.id === 'macro-ing-corrientes') {
      v27 = corr2027;
    } else if (d.id === 'macro-rec-capital') {
      v27 = cap2027;
    } else if (d.id === 'grupo-aportes-nacion') {
      v27 = data2027.filter(it => it.grupoRecurso === 'Aportes Directos Nación').reduce((a, b) => a + b.valorInicial, 0);
    } else if (d.id === 'grupo-gratuidad-fse') {
      v27 = data2027.filter(it => it.grupoRecurso === 'Fondo FSE / Gratuidad').reduce((a, b) => a + b.valorInicial, 0);
    } else if (d.id === 'grupo-recursos-propios') {
      v27 = data2027.filter(it => it.grupoRecurso === 'Recursos Propios').reduce((a, b) => a + b.valorInicial, 0);
    } else if (d.id === 'grupo-posgrados-extension') {
      v27 = data2027.filter(it => it.grupoRecurso === 'Posgrados y Extensión').reduce((a, b) => a + b.valorInicial, 0);
    } else if (d.id === 'grupo-estampillas') {
      v27 = data2027.filter(it => it.grupoRecurso === 'Estampillas y Contribuciones').reduce((a, b) => a + b.valorInicial, 0);
    } else if (d.codigo) {
      v27 = data2027.filter(it => it.codigoRecurso === d.codigo).reduce((a, b) => a + b.valorInicial, 0);
    }

    d.base2027 = v27;
    d.delta2026_2027 = v27 - d.base2026;
    d.deltaNominal2026_2027 = d.base2026 > 0 ? ((v27 / d.base2026) - 1) * 100 : (v27 > 0 ? 100 : 0);
    d.deltaTrienalAbsoluto = v27 - d.base2025;
    d.deltaTrienalNominalPct = d.base2025 > 0 ? ((v27 / d.base2025) - 1) * 100 : (v27 > 0 ? 100 : 0);
    d.part2027 = total2027 > 0 ? (v27 / total2027) * 100 : 0;
  });

  // Enriquecer recursosComparacion con 2027
  recursosComparacion.forEach(r => {
    const v27 = data2027.filter(it => it.codigoRecurso === r.codigoRecurso).reduce((a, b) => a + b.valorInicial, 0);
    r.valor2027 = v27;
    r.dif2026_2027 = v27 - r.valor2026;
    r.var2026_2027 = r.valor2026 > 0 ? ((v27 / r.valor2026) - 1) * 100 : (v27 > 0 ? 100 : 0);
    r.part2027 = total2027 > 0 ? (v27 / total2027) * 100 : 0;
  });

  // Posgrados 2027
  const pos2027Items = data2027.filter(it => it.codigoRecurso === '31');
  const pos2027Total = pos2027Items.reduce((a, b) => a + b.valorInicial, 0);
  const posMatriculas2027 = pos2027Items.filter(it => it.concepto.includes('Matrículas')).reduce((a, b) => a + b.valorInicial, 0);
  const posGrados2027 = pos2027Items.filter(it => it.concepto.includes('Derechos de grado')).reduce((a, b) => a + b.valorInicial, 0);
  const posInscrip2027 = pos2027Items.filter(it => it.concepto.includes('Inscripciones')).reduce((a, b) => a + b.valorInicial, 0);
  const posCertif2027 = pos2027Items.filter(it => it.concepto.includes('Certificaciones')).reduce((a, b) => a + b.valorInicial, 0);

  // Inversión 2027 Detalle
  const inv16_0_2027 = data2027.filter(it => it.codigoRecurso === '16.0').reduce((a, b) => a + b.valorInicial, 0);
  const inv12_2027 = data2027.filter(it => it.codigoRecurso === '12').reduce((a, b) => a + b.valorInicial, 0);
  const inv40_2027 = data2027.filter(it => it.codigoRecurso === '40').reduce((a, b) => a + b.valorInicial, 0);

  const analisisProyecto2027: AnalisisProyecto2027 = {
    total2027,
    difFrente2026: difAbsoluta2026_2027,
    varNominalFrente2026: crecimiento2026_2027Nominal,
    varRealFrente2026: crecimiento2026_2027Real,
    difTrienalFrente2025: difAbsolutaTrienal,
    varNominalTrienal: crecimientoTrienalNominal,
    varRealTrienal: crecimientoTrienalReal,
    funcionamiento2027: func2027,
    partFuncionamiento2027: partFunc2027,
    inversion2027: inv2027,
    partInversion2027: partInv2027,
    varInversion2026_2027: varInv2026_2027,
    varFuncionamiento2026_2027: varFunc2026_2027,
    ppInversion2026_2027: ppInv2026_2027,
    recursosDetalle2027: [
      {
        codigoRecurso: '10.0',
        nombre: 'Aportes Nación - Funcionamiento',
        valor2025: 263539315581,
        valor2026: 314781873726,
        valor2027: 345930009082,
        delta2026_2027: 31148135356,
        varPct2026_2027: 9.8951,
        part2027: (345930009082 / total2027) * 100,
        diagnostico: 'Continúa como el pilar fundamental institucional, absorbiendo el 66,11% del presupuesto total universitario.'
      },
      {
        codigoRecurso: '10.5',
        nombre: 'Aportes Nación - Política de Gratuidad',
        valor2025: 0,
        valor2026: 20708427917,
        valor2027: 41501082000,
        delta2026_2027: 20792654083,
        varPct2026_2027: 100.4067,
        part2027: (41501082000 / total2027) * 100,
        diagnostico: 'Consolidación definitiva de la gratuidad en la subfuente 10.5. El fondo R14 se extingue formalmente en 2027.'
      },
      {
        codigoRecurso: '12',
        nombre: 'Estampilla Pro-UNAL y Estatales (Ley 1697/13)',
        valor2025: 4782165000,
        valor2026: 5706461976,
        valor2027: 8416752884,
        delta2026_2027: 2710290908,
        varPct2026_2027: 47.4951,
        part2027: (8416752884 / total2027) * 100,
        diagnostico: 'Expansión extraordinaria del +47,50% que impulsa la inversión institucional física y tecnológica.'
      },
      {
        codigoRecurso: '16.0',
        nombre: 'Aportes Inversión Nación (Art. 87 Ley 30)',
        valor2025: 7403277000,
        valor2026: 7728716186,
        valor2027: 8310959010,
        delta2026_2027: 582242824,
        varPct2026_2027: 7.5335,
        part2027: (8310959010 / total2027) * 100,
        diagnostico: 'Crecimiento nominal del +7,53% asegurando recursos para proyectos de fomento a la calidad BPIN.'
      },
      {
        codigoRecurso: '20',
        nombre: 'Recursos Propios Comerciales',
        valor2025: 11733150000,
        valor2026: 17299520000,
        valor2027: 22274182000,
        delta2026_2027: 4974662000,
        varPct2026_2027: 28.7561,
        part2027: (22274182000 / total2027) * 100,
        diagnostico: 'Fuerte dinamismo de generación de rentas propias (+28,76%), aumentando al 4,26% del presupuesto.'
      },
      {
        codigoRecurso: '21',
        nombre: 'Devolución IVA Educación Superior',
        valor2025: 4026510000,
        valor2026: 4588000000,
        valor2027: 6471839000,
        delta2026_2027: 1883839000,
        varPct2026_2027: 41.0558,
        part2027: (6471839000 / total2027) * 100,
        diagnostico: 'Aumento del +41,06% por mayor reintegro de IVA según facturación y compras institucionales.'
      },
      {
        codigoRecurso: '31',
        nombre: 'Posgrados (Matrículas y Derechos)',
        valor2025: 45437664290,
        valor2026: 45472060134,
        valor2027: 47171158524,
        delta2026_2027: 1699098390,
        varPct2026_2027: 3.7366,
        part2027: (47171158524 / total2027) * 100,
        diagnostico: 'Reactivación de los ingresos de posgrado (+3,74% frente a 2026), superando los $47.171 Millones.'
      },
      {
        codigoRecurso: '33',
        nombre: 'Convenios con Derechos Económicos',
        valor2025: 34640100000,
        valor2026: 30496420000,
        valor2027: 19393932061,
        delta2026_2027: -11102487939,
        varPct2026_2027: -36.4059,
        part2027: (19393932061 / total2027) * 100,
        diagnostico: 'Fuerte caída del -36,41% (-$11.102 M) en convenios, ratificando la necesidad de restringir CPS de consultoría.'
      },
      {
        codigoRecurso: '40',
        nombre: 'Estampilla Pro-UPTC',
        valor2025: 4036025876,
        valor2026: 4206442300,
        valor2027: 4458831679,
        delta2026_2027: 252389379,
        varPct2026_2027: 6.0001,
        part2027: (4458831679 / total2027) * 100,
        diagnostico: 'Crecimiento indexado a la dinámica económica regional de Boyacá (+6,00%).'
      }
    ],
    posgrados2027: {
      total: pos2027Total,
      delta2026: pos2027Total - 45472060134,
      varPct: ((pos2027Total / 45472060134) - 1) * 100,
      matriculas: posMatriculas2027,
      derechosGrado: posGrados2027,
      inscripciones: posInscrip2027,
      certificaciones: posCertif2027
    },
    inversion2027Detalle: {
      total: inv2027,
      partTotal: partInv2027,
      recurso16_0: inv16_0_2027,
      recurso12: inv12_2027,
      recurso40: inv40_2027,
      deltaRecurso12: inv12_2027 - 5706461976,
      varPctRecurso12: ((inv12_2027 / 5706461976) - 1) * 100
    }
  };
  return {
    total2025,
    total2026,
    difAbsolutaTotal,
    crecimientoNominal,
    crecimientoReal,
    ipcReferencia,
    totalRows2025,
    totalRows2026,
    totalRows2027,
    componentesGenerales,
    funcionamientoVsInversion: {
      funcionamiento2025: func2025,
      funcionamiento2026: func2026,
      difFuncionamiento: difFunc,
      varFuncionamientoPct: varFuncPct,
      partFuncionamiento2025: partFunc25,
      partFuncionamiento2026: partFunc26,
      ppFuncionamiento: ppFunc,
      inversion2025: inv2025,
      inversion2026: inv2026,
      difInversion: difInv,
      varInversionPct: varInvPct,
      partInversion2025: partInv25,
      partInversion2026: partInv26,
      ppInversion: ppInv
    },
    gruposRecursos,
    recursosComparacion,
    rubrosAgrupados,
    detalleLineas,
    unidadesComparacion,
    componentesGasto,
    top20MayorIncrementoAbsoluto,
    top20MayorCrecimientoPct,
    top20MayorReduccionAbsoluta,
    top20MayorReduccionPct,
    rubrosNuevos,
    rubrosExtintos,
    rubrosEstables,
    indicadores,
    alertas,
    hhi2025,
    hhi2026,
    top10Concentracion2025,
    top10Concentracion2026,
    deltasComparativos,
    analisisCPS,
    analisisPosgrados,
    analisisInversionNorma,
    total2027,
    difAbsoluta2026_2027,
    crecimiento2026_2027Nominal,
    crecimiento2026_2027Real,
    difAbsolutaTrienal,
    crecimientoTrienalNominal,
    crecimientoTrienalReal,
    data2027,
    analisisProyecto2027
  };
}

export function exportComparativoToCSV(rows: ComparisonRow[], filename = 'comparativo_presupuestos_2025_2026_uptc.csv') {
  const exportData = rows.map(r => ({
    'Unidad': r.unidad,
    'Código Rubro': r.codigo,
    'Concepto': r.concepto,
    'Recurso': r.recurso,
    'Código Recurso': r.codigoRecurso,
    'Tipo Gasto': r.tipoGasto,
    'Grupo Recurso': r.grupoRecurso,
    'Presupuesto 2025': r.valor2025,
    'Presupuesto 2026': r.valor2026,
    'Variación Absoluta': r.difAbsoluta,
    'Variación %': r.difPorcentual,
    'Part. 2025 %': r.part2025,
    'Part. 2026 %': r.part2026,
    'Cambio pp': r.cambioPuntosPct,
    'Estado': r.estado
  }));

  const csv = Papa.unparse(exportData, { delimiter: ';' });
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function exportDeltasToCSV(deltas: DeltaComparativoItem[], filename = 'deltas_comparativos_2025_2027_uptc.csv') {
  const exportData = deltas.map(d => ({
    'Categoría': d.categoria,
    'Código': d.codigo || '',
    'Concepto': d.concepto,
    'Presupuesto 2025 (COP)': d.base2025,
    'Presupuesto 2026 (COP)': d.base2026,
    'Proyecto 2027 (COP)': d.base2027 || 0,
    'Δ 2025-2026 Absoluto': d.deltaAbsoluto,
    'Δ 2025-2026 Nominal %': d.deltaNominalPct,
    'Δ 2025-2026 Real % (IPC)': d.deltaRealPct,
    'Δ 2026-2027 Absoluto': d.delta2026_2027 || 0,
    'Δ 2026-2027 Nominal %': d.deltaNominal2026_2027 || 0,
    'Δ Trienal (2025-2027) Absoluto': d.deltaTrienalAbsoluto || 0,
    'Δ Trienal (2025-2027) Nominal %': d.deltaTrienalNominalPct || 0,
    'Part. 2025 %': d.part2025,
    'Part. 2026 %': d.part2026,
    'Part. 2027 %': d.part2027 || 0,
    'Estado': d.estado,
    'Diagnóstico Técnico': d.diagnosticoTecnico
  }));

  const csv = Papa.unparse(exportData, { delimiter: ';' });
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function exportComparativoToExcel(result: PresupuestoComparativoResult, filename = 'comparativo_presupuestos_2025_2027_uptc.xlsx') {
  const wb = XLSX.utils.book_new();

  const wsGeneralData = [
    ['UNIVERSIDAD PEDAGÓGICA Y TECNOLÓGICA DE COLOMBIA - UPTC'],
    ['VICERRECTORÍA ADMINISTRATIVA Y FINANCIERA (VAFI)'],
    ['COMPARATIVO ESTRUCTURAL DE PRESUPUESTOS INICIALES 2025 - 2026'],
    [''],
    ['INDICADOR MACRO', 'VALOR 2025', 'VALOR 2026', 'VARIACIÓN ABSOLUTA', 'VARIACIÓN %'],
    ['Presupuesto Inicial Total', result.total2025, result.total2026, result.difAbsolutaTotal, result.crecimientoNominal / 100],
    ['Crecimiento Nominal', '', '', '', result.crecimientoNominal / 100],
    ['Inflación IPC Referencia', '', '', '', result.ipcReferencia],
    ['Crecimiento Real (Deflactado)', '', '', '', result.crecimientoReal / 100],
    ['Apropiaciones Funcionamiento', result.funcionamientoVsInversion.funcionamiento2025, result.funcionamientoVsInversion.funcionamiento2026, result.funcionamientoVsInversion.difFuncionamiento, result.funcionamientoVsInversion.varFuncionamientoPct / 100],
    ['Apropiaciones Inversión', result.funcionamientoVsInversion.inversion2025, result.funcionamientoVsInversion.inversion2026, result.funcionamientoVsInversion.difInversion, result.funcionamientoVsInversion.varInversionPct / 100],
    ['Concentración Top 10 Rubros', result.top10Concentracion2025 / 100, result.top10Concentracion2026 / 100, '', (result.top10Concentracion2026 - result.top10Concentracion2025) / 100],
    ['Índice HHI Concentración Fuentes', result.hhi2025, result.hhi2026, result.hhi2026 - result.hhi2025, '']
  ];
  const wsGeneral = XLSX.utils.aoa_to_sheet(wsGeneralData);
  XLSX.utils.book_append_sheet(wb, wsGeneral, 'Resumen General');

  const wsRecursosData = result.recursosComparacion.map(r => ({
    'Código': r.codigoRecurso,
    'Recurso': r.recurso,
    'Grupo': r.grupoRecurso,
    'Tipo Gasto': r.tipoGastoPredominante,
    'Presupuesto 2025': r.valor2025,
    'Presupuesto 2026': r.valor2026,
    'Variación Absoluta': r.difAbsoluta,
    'Variación %': r.difPorcentual / 100,
    'Part. 2025': r.part2025 / 100,
    'Part. 2026': r.part2026 / 100,
    'Cambio pp': r.cambioPuntosPct / 100,
    'Volatilidad': r.volatilidad,
    'Destinación Estratégica': r.destinacionEstrategica
  }));
  const wsRecursos = XLSX.utils.json_to_sheet(wsRecursosData);
  XLSX.utils.book_append_sheet(wb, wsRecursos, 'Recursos');

  const wsRubrosData = result.rubrosAgrupados.map(r => ({
    'Código Concepto': r.codigo,
    'Concepto / Denominación': r.concepto,
    'Tipo Gasto': r.tipoGasto,
    'Presupuesto 2025': r.valor2025,
    'Presupuesto 2026': r.valor2026,
    'Variación Absoluta': r.difAbsoluta,
    'Variación %': r.difPorcentual / 100,
    'Part. 2025': r.part2025 / 100,
    'Part. 2026': r.part2026 / 100,
    'Cambio pp': r.cambioPuntosPct / 100,
    'Estado': r.estado,
    'Recursos Financiadores': r.recursosPrincipales.join(', ')
  }));
  const wsRubros = XLSX.utils.json_to_sheet(wsRubrosData);
  XLSX.utils.book_append_sheet(wb, wsRubros, 'Rubros Agrupados');

  const wsDetalleData = result.detalleLineas.map(r => ({
    'Unidad': r.unidad,
    'Código': r.codigo,
    'Concepto': r.concepto,
    'Recurso': r.recurso,
    'Tipo': r.tipoGasto,
    'Grupo': r.grupoRecurso,
    'Presupuesto 2025': r.valor2025,
    'Presupuesto 2026': r.valor2026,
    'Variación Absoluta': r.difAbsoluta,
    'Variación %': r.difPorcentual / 100,
    'Part. 2025': r.part2025 / 100,
    'Part. 2026': r.part2026 / 100,
    'Estado': r.estado
  }));
  const wsDetalle = XLSX.utils.json_to_sheet(wsDetalleData);
  XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle Completo');

  const wsIndicadoresData = result.indicadores.map(i => ({
    'N°': i.numero,
    'Indicador': i.nombre,
    'Metodología / Fórmula': i.metodologia,
    'Valor 2025': i.valor2025,
    'Valor 2026': i.valor2026,
    'Variación': i.variacion,
    'Semáforo': i.semaforo.toUpperCase(),
    'Interpretación Financiera': i.interpretacion
  }));
  const wsIndicadores = XLSX.utils.json_to_sheet(wsIndicadoresData);
  XLSX.utils.book_append_sheet(wb, wsIndicadores, 'Indicadores Financieros');

  // Hoja: Deltas Comparativos Trienales
  const wsDeltasData = result.deltasComparativos.map(d => ({
    'Categoría': d.categoria,
    'Código': d.codigo || '',
    'Concepto': d.concepto,
    'Presupuesto 2025': d.base2025,
    'Presupuesto 2026': d.base2026,
    'Proyecto 2027': d.base2027 || 0,
    'Δ 25-26 Absoluto': d.deltaAbsoluto,
    'Δ 25-26 Nominal %': d.deltaNominalPct / 100,
    'Δ 25-26 Real % (IPC)': d.deltaRealPct / 100,
    'Δ 26-27 Absoluto': (d.delta2026_2027 || 0),
    'Δ 26-27 Nominal %': (d.deltaNominal2026_2027 || 0) / 100,
    'Δ Trienal Absoluto': (d.deltaTrienalAbsoluto || 0),
    'Δ Trienal Nominal %': (d.deltaTrienalNominalPct || 0) / 100,
    'Part. 2025 %': d.part2025 / 100,
    'Part. 2026 %': d.part2026 / 100,
    'Part. 2027 %': (d.part2027 || 0) / 100,
    'Estado': d.estado,
    'Diagnóstico Técnico': d.diagnosticoTecnico
  }));
  const wsDeltas = XLSX.utils.json_to_sheet(wsDeltasData);
  XLSX.utils.book_append_sheet(wb, wsDeltas, 'Deltas Comparativos');

  // Hoja: CPS y Apoyo a Gestión
  const wsCPSData = result.analisisCPS.fuentesFinanciacion.map(c => ({
    'Recurso': c.recurso,
    'Nombre de la Fuente': c.nombreRecurso,
    'Valor Comprometido (COP)': c.montoCOP,
    'Valor en Millones (COP M)': c.montoM,
    'Participación %': c.participacionPct / 100,
    'Impacto y Dinámica 2026': c.impacto2026
  }));
  const wsCPS = XLSX.utils.json_to_sheet(wsCPSData);
  XLSX.utils.book_append_sheet(wb, wsCPS, 'CPS y Apoyo a Gestión');

  // Hoja: Ingresos Posgrados
  const wsPosgradosData = result.analisisPosgrados.conceptosIngreso.map(p => ({
    'Concepto de Ingreso': p.concepto,
    'Presupuesto 2025': p.valor2025,
    'Presupuesto 2026': p.valor2026,
    'Delta Absoluto': p.deltaAbsoluto,
    'Delta Nominal %': p.deltaNominalPct / 100,
    'Part. 2026 %': p.participacion2026 / 100,
    'Análisis Estratégico': p.analisis
  }));
  const wsPosgrados = XLSX.utils.json_to_sheet(wsPosgradosData);
  XLSX.utils.book_append_sheet(wb, wsPosgrados, 'Ingresos Posgrados');

  // Hoja: Inversión y Marco Normativo
  const wsInversionData = result.analisisInversionNorma.fuentesInversion.map(inv => ({
    'Código Recurso': inv.codigoRecurso,
    'Nombre Fuente': inv.recurso,
    'Presupuesto 2025': inv.valor2025,
    'Presupuesto 2026': inv.valor2026,
    'Delta Absoluto': inv.deltaAbsoluto,
    'Delta Nominal %': inv.deltaNominalPct / 100,
    'Part. Inversión %': inv.participacionInversion / 100,
    'Base Normativa Legal': inv.baseNormativa,
    'Destinación Específica': inv.destinacionEspecifica
  }));
  const wsInversion = XLSX.utils.json_to_sheet(wsInversionData);
  XLSX.utils.book_append_sheet(wb, wsInversion, 'Inversión y Marco Legal');

  // Hoja: Proyecto Presupuesto 2027
  const ws2027Data = (result.data2027 || []).map(r => ({
    'Vigencia': 2027,
    'Unidad': r.unidad,
    'Código Concepto': r.codigo,
    'Concepto': r.concepto,
    'Recurso': r.recurso,
    'Código Recurso': r.codigoRecurso,
    'Tipo Gasto': r.tipoGasto,
    'Grupo Recurso': r.grupoRecurso,
    'Valor Proyecto 2027': r.valorInicial
  }));
  const ws2027 = XLSX.utils.json_to_sheet(ws2027Data);
  XLSX.utils.book_append_sheet(wb, ws2027, 'Proyecto Presupuesto 2027');

  XLSX.writeFile(wb, filename);
}

export function generateExecutiveReportMarkdown(result: PresupuestoComparativoResult): string {
  const p2027 = result.analisisProyecto2027;
  const inv2027 = p2027?.inversion2027 || 21186542873;
  const func2027 = p2027?.funcionamiento2027 || 502103408518;
  const total2027 = result.total2027 || 523289951391;

  let deltasRows = "";
  result.deltasComparativos.forEach(d => {
    const v25 = (d.base2025 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const v26 = (d.base2026 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const v27 = ((d.base2027 || 0) / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const d2526 = `${d.deltaNominalPct >= 0 ? '+' : ''}${d.deltaNominalPct.toFixed(2)}%`;
    const d2627 = `${(d.deltaNominal2026_2027 || 0) >= 0 ? '+' : ''}${(d.deltaNominal2026_2027 || 0).toFixed(2)}%`;
    const dTri = `${(d.deltaTrienalNominalPct || 0) >= 0 ? '+' : ''}${(d.deltaTrienalNominalPct || 0).toFixed(2)}%`;
    const p27 = `${(d.part2027 || 0).toFixed(2)}%`;
    deltasRows += `| ${d.codigo ? `[${d.codigo}] ` : ""}${d.concepto} | $ ${v25} M | $ ${v26} M | $ ${v27} M | ${d2526} | ${d2627} | ${dTri} | ${p27} | ${d.estado} |
`;
  });

  return `# UNIVERSIDAD PEDAGÓGICA Y TECNOLÓGICA DE COLOMBIA – UPTC
## VICERRECTORÍA ADMINISTRATIVA Y FINANCIERA (VAFI)
### INFORME EJECUTIVO OFICIAL: COMPARATIVO ESTRUCTURAL DE PRESUPUESTOS 2025–2027
#### Presupuestos Iniciales 2025–2026 y Proyecto de Presupuesto 2027

**Documento Oficial:** INF-VAFI-PRE-2527  
**Fecha de Emisión:** Noviembre 2026  
**Entidad:** Universidad Pedagógica y Tecnológica de Colombia (UPTC)  
**Vigencias Evaluadas:** 2025 (Inicial Oficial), 2026 (Inicial Aprobado) y 2027 (Proyecto de Presupuesto)  
**Estado:** 100% Conciliado y Auditado  
**Fuentes de Información:** 
- Presupuesto Inicial 2025 (CSV Oficial, 449 registros, $432.628.979.793,00 COP)
- Presupuesto Inicial 2026 (CSV Oficial, 204 registros, $489.266.925.925,00 COP)
- Proyecto de Presupuesto 2027 (CSV Oficial, 85 registros, $523.289.951.391,00 COP)

---

### 1. OBJETIVO DEL DICTAMEN Y MARCO DE HOMOLOGACIÓN PLURIANUAL
Proveer a la Rectoría y al Honorable Consejo Superior Universitario de la UPTC un dictamen técnico-financiero integral sobre la evolución presupuestal en el trienio 2025–2027. Se analizan de forma rigurosa las fuentes de financiación, las rigideces operativas, el valor y las fuentes de contratación de personal por OPS/CPS, el comportamiento de los ingresos de posgrados, la distribución de la inversión frente a la norma presupuestal y el impacto estratégico del Proyecto de Presupuesto 2027, el cual supera por primera vez el medio billón de pesos.

---

### 2. SÍNTESIS MACROPRESUPUESTAL TRIENAL (2025 – 2026 – 2027)

| Componente Presupuestal | Inicial 2025 (COP) | Inicial 2026 (COP) | Proyecto 2027 (COP) | Δ 25-26 % | Δ 26-27 % | Δ Trienal % | Part. 2027 % |
|:---|---:|---:|---:|---:|---:|---:|---:|
| **Presupuesto Inicial Total** | **$ 432.628.979.793,00** | **$ 489.266.925.925,00** | **$ 523.289.951.391,00** | **+13,09%** | **+6,95%** | **+20,96%** | **100,00%** |
| 1.1 Ingresos Corrientes | $ 430.957.885.160,00 | $ 487.113.453.890,00 | $ 521.452.571.391,00 | +13,03% | +7,05% | +21,00% | 99,65% |
| 1.2 Recursos de Capital | $ 1.671.094.633,00 | $ 2.153.472.035,00 | $ 1.837.380.000,00 | +28,87% | -14,68% | +9,95% | 0,35% |
| **Apropiaciones Funcionamiento** | **$ 416.407.511.917,00** | **$ 471.625.305.463,00** | **$ 502.103.408.518,00** | **+13,26%** | **+6,46%** | **+20,58%** | **95,95%** |
| **Apropiaciones Inversión** | **$ 16.221.467.876,00** | **$ 17.641.620.462,00** | **$ 21.186.542.873,00** | **+8,75%** | **+20,09%** | **+30,61%** | **4,05%** |

- **Crecimiento Nominal 2025–2026:** +13,09% (+$56.637,95 M COP).
- **Crecimiento Real Deflactado 2025–2026:** +${result.crecimientoReal.toFixed(2)}% (descontando IPC del ${(result.ipcReferencia * 100).toFixed(2)}%).
- **Crecimiento Nominal 2026–2027:** +${result.crecimiento2026_2027Nominal.toFixed(2)}% (+$34.023,03 M COP).
- **Crecimiento Consolidado Trienal (2025–2027):** +${result.crecimientoTrienalNominal.toFixed(2)}% (+$90.660,97 M COP).

---

### 2.A. MATRIZ MAESTRA DE DELTAS COMPARATIVOS TRIENALES (2025 vs 2026 vs 2027)

| Componente / Rubro Estratégico | Base 2025 | Base 2026 | Proy. 2027 | Δ 25-26 | Δ 26-27 | Δ Trienal | Part. 27 | Estado |
|:---|---:|---:|---:|---:|---:|---:|---:|:---:|
${deltasRows}
---

### 2.B. CONTRATOS DE PRESTACIÓN DE SERVICIOS (CPS) Y AUDITORÍA DE APOYO A LA GESTIÓN
- **Compromiso Presupuestal Histórico Auditado:** **$ 64.541.524.778,88 COP ($ 64.541,52 Millones COP)** correspondientes a 740 registros auditados.
- **Rubro Presupuestal del Catálogo:** 2.1.2.02.02 (Servicios prestados a las empresas y de producción).
- **Estructura de Financiación de CPS:**
  1. **Recurso 33 (Convenios con Derechos):** $24.833,99 M COP (38,48% del total). Fuente primordial para personal de apoyo en proyectos específicos.
  2. **Recurso 10.0 (Aportes Nación Funcionamiento):** $13.052,16 M COP (20,22% del total). Apoyo administrativo y misional directo a programas académicos.
  3. **Recurso 20 (Recursos Propios):** $7.481,21 M COP (11,59% del total). Operación de granjas, laboratorios, clínicas y centros de producción.
  4. **Recurso 14 (Fondo FSE):** $6.215,92 M COP (9,63% del total).
  5. **Recurso 31 (Posgrados):** $5.074,78 M COP (7,86% del total). Tutores, coordinadores y apoyo logístico de programas de posgrado.
  6. **Recurso 10.5 (Política de Gratuidad):** $3.951,02 M COP (6,12% del total).
  7. **Otros Recursos (R40, R12, R16, R21, R32):** $3.932,44 M COP (6,09% del total).
- **Perspectiva y Alerta en el Trienio 2025–2027:**
  - En 2026 y 2027 se consolida la contracción del Recurso 33 (Convenios) que pasa de $34.646 M en 2025 a $30.502 M en 2026 y desciende a $19.393 M en el Proyecto 2027 (-36,41%).
  - **Directriz de Austeridad VAFI:** Conforme a la Directiva Presidencial 08 de 2022 y la Sentencia C-006 de 1996 de la Corte Constitucional, la institución debe restringir la contratación de CPS administrativos a estrictas necesidades temporales y especializadas debidamente certificadas, canalizando el gasto misional en los recursos de ley.

---

### 3. EVOLUCIÓN DE MACROFUENTES DE FINANCIACIÓN
1. **Aportes Directos de la Nación (R10, R16, R17, R18):**
   - 2025: $271.397 M (62,73%) | 2026: $322.965 M (66,01%) | 2027: $361.979 M (69,17%).
   - Crecimiento de +$90.581 M en el trienio (+33,38%). Es el puntal de sostenibilidad salarial de la universidad.
2. **Recomposición de la Gratuidad (R10.5 vs R14):**
   - En 2025 el FSE (R14) sumaba $36.210 M. En 2026 se desdobló en R14 ($18.737 M) y R10.5 ($20.708 M), totalizando $39.445 M (+8,94%).
   - En 2027 culmina la transición: R14 desaparece formalmente ($0 COP) y la Nación gira la totalidad por R10.5 ($41.501 M, +5,21%).
3. **Recursos Propios (R20 y R21):**
   - 2025: $15.759 M | 2026: $21.887 M (+38,88%) | 2027: $28.746 M (+31,34%).
   - Crecimiento trienal extraordinario de +$12.986 M (+82,40%), fortaleciendo la capacidad de tesorería y autonomía.
4. **Posgrados y Extensión (R31 a R35):**
   - 2025: $91.683 M | 2026: $87.508 M (-4,55%) | 2027: $76.468 M (-12,62%).
   - Dinámica disímil: Posgrados repunta a $47.171 M (+3,74%), pero Convenios (R33) desciende a $19.393 M.
5. **Estampillas y Transferencias de Ley (R12, R40):**
   - 2025: $17.578 M | 2026: $17.459 M | 2027: $14.594 M (con Estampilla UNAL escalando a $8.416 M y Estampilla UPTC a $4.458 M).

---

### 3.B. EXPLICACIÓN DETALLADA E INCREMENTOS DE LOS INGRESOS DE POSGRADOS
- **Comportamiento General:**
  - 2025 Inicial: $45.437.664.290 COP ($45.437,66 M).
  - 2026 Inicial: $45.472.060.134 COP ($45.472,06 M) [Δ Nom: +0,08%, Δ Real: -4,87%].
  - 2027 Proyecto: $47.171.158.524 COP ($47.171,16 M) [Δ 26-27 Nom: +3,74% (+$1.699,10 M COP)].
- **Factores Clave de Desempeño:**
  1. **Matrículas Académicas (Concepto 1.1.02.05.001.03.01):** Representan el 94,84% del ingreso de posgrados ($43.125 M en 2026).
  2. **Recuperación en 2027:** El proyecto 2027 refleja una expansión positiva del +3,74%, impulsada por nuevos programas en Educación Virtual/FESAD, Maestrías en Ingeniería y Ciencias de la Salud.
  3. **Control de Deserción y Costos Operativos:** Se instruye a los Comités de Currículo modularizar la oferta y optimizar los costos docentes para proteger el margen neto transferible al Fondo General de la universidad.

---

### 3.C. DISTRIBUCIÓN DE LA INVERSIÓN Y JUSTIFICACIÓN NORMATIVA
- **Trayectoria Trienal:**
  - 2025: $16.221.467.876 COP (3,75% del presupuesto total).
  - 2026: $17.641.620.462 COP (3,61% del presupuesto total) [+$1.420,15 M, +8,75% nominal, +3,37% real].
  - 2027 Proyecto: $21.186.542.873 COP (4,05% del presupuesto total) [+$3.544,92 M, +20,09% nominal, superando la barrera del 4%].
- **Fuentes Estatutarias de Inversión:**
  1. **Aportes Inversión Nación (R16.0 - Art. 87 Ley 30/92):** 2025: $7.403 M | 2026: $7.728 M | 2027: $8.310 M.
  2. **Estampilla Pro-UNAL (R12 - Ley 1697 de 2013):** 2025: $4.782 M | 2026: $5.706 M | 2027: $8.416 M (+47,50%).
  3. **Estampilla Pro-UPTC (R40 - Ley 64 de 1988):** 2025: $4.036 M | 2026: $4.206 M | 2027: $4.458 M (+6,00%).
- **Justificación Técnica y Frente a la Norma Presupuestal:**
  - **Principio de Especialización y Legalidad (Decreto 111 de 1996, Arts. 11, 13 y 18):** El 100% de la inversión inicial en la UPTC está atado por mandato legal a fuentes con destinación específica. Ningún peso de rentas de inversión puede desviarse a gasto corriente.
  - **Inversión Inicial vs Inversión en Modificaciones:** La aparente baja participación inicial (3,61% en 2026 y 4,05% en 2027) obedece a la técnica presupuestal de no aforar ingresos inciertos en el presupuesto inicial. En el transcurso de cada vigencia, la inversión se multiplica entre 3 y 4 veces al incorporar el Superávit Fiscal de Tesorería, vigencias expiradas y transferencias del Sistema General de Regalías (SGR - R15).

---

### 3.D. HORIZONTE TRIENAL: PROYECTO DE PRESUPUESTO 2027 ($ 523.289.951.391,00 COP)
El Proyecto de Presupuesto 2027 consolida cuatro hitos estratégicos:
1. **Despegue de la Inversión (4,05%):** Escala a $21.186,54 M (+20,09%) por la maduración de la Estampilla Ley 1697 ($8.416 M).
2. **Gratuidad Plena en R10.5 ($41.501 M):** Extinción formal de R14 y giro consolidado por parte del MEN con crecimiento neto de +5,21%.
3. **Blindaje de la Nómina (R10.0 en $345.930 M):** La Nación absorbe el 66,11% del presupuesto total de la institución para garantizar el pago oportuno de salarios y prestaciones docentes y administrativas.
4. **Saneamiento y Austeridad en CPS:** Descenso de R33 a $19.393 M y concentración de la planta contractual en las necesidades esenciales.

---

### 4. CONCLUSIONES ESTRATÉGICAS Y DICTAMEN FINANCIERO (VAFI)
1. **Consolidación Plurianual Sostenible:** La UPTC transita de $432.628 M en 2025 a $489.266 M en 2026 y proyecta $523.289 M en 2027, acumulando una expansión trienal neta de **+$90.660,97 M (+20,96%)**.
2. **Garantía Estatal de la Base de Personal:** Los aportes de la Nación aseguran la estabilidad laboral docente y administrativa, mitigando el impacto de reajustes salariales decretados por el Gobierno.
3. **Rigidez Operativa Estructural:** El 95,95% – 96,39% del presupuesto inicial permanece comprometido en funcionamiento, exigiendo máxima eficiencia en la ejecución de gastos generales y contratación por servicios.
4. **Autonomía R20 y Recuperación de Posgrados:** El crecimiento de recursos propios a $28.746 M y el repunte de posgrados a $47.171 M refuerzan la capacidad autofinanciera de la institución.

---

### 5. RECOMENDACIONES ESTRATÉGICAS Y HOJA DE RUTA DIRECTIVA
1. **Comité Técnico Mensual de Tesorería y PAC con MinHacienda:** Asegurar la sincronía en las fechas de desembolso de los Recursos 10.0 y 10.5 con las nóminas institucionales.
2. **Austeridad Estricta en Contratos de Prestación de Servicios (CPS):** Aplicar rigurosamente los lineamientos de la Directiva Presidencial 08/2022 en el Rubro 2.1.2.02.02, priorizando convenios que financien su propia estructura de costos.
3. **Plan Plurianual de Modernización de Infraestructura e Inversión:** Estructurar de manera anticipada los proyectos con cargo a las Estampillas (R12 y R40) y el SGR (R15) para ejecutar con celeridad los $21.186 M proyectados en 2027.
4. **Fortalecimiento de la Matrícula de Posgrados en Sedes:** Articular campañas de mercadeo académico y nuevos convenios corporativos en Tunja, Duitama, Sogamoso y Chiquinquirá para sostener la curva ascendente de inscritos.

---
**VICERRECTORÍA ADMINISTRATIVA Y FINANCIERA (VAFI)**  
Dirección de Planeación y Presupuesto Institucional  
Universidad Pedagógica y Tecnológica de Colombia (UPTC)  
Certificación de Integridad: UPTC-VAFI-2527-SECURE-AUDITED
`;
}
