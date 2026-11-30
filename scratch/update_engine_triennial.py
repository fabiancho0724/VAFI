import re

file_path = "src/lib/presupuestoComparativoEngine.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update DeltaComparativoItem interface
old_interface = """export interface DeltaComparativoItem {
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
  part2027?: number;
}"""

new_interface = """export interface DeltaComparativoItem {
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
}"""

if old_interface in content:
    content = content.replace(old_interface, new_interface)
    print("Updated DeltaComparativoItem interface")
else:
    print("Could not find old_interface")

# 2. Update deltas population in buildPresupuestoComparativo
old_pop = """  // Actualizar deltas con valores 2027
  deltasComparativos.forEach(d => {
    if (d.id === 'macro-total') {
      d.base2027 = total2027;
      d.delta2026_2027 = difAbsoluta2026_2027;
      d.deltaNominal2026_2027 = crecimiento2026_2027Nominal;
      d.part2027 = 100.0;
    } else if (d.id === 'macro-funcionamiento') {
      d.base2027 = func2027;
      d.delta2026_2027 = func2027 - func2026;
      d.deltaNominal2026_2027 = varFunc2026_2027;
      d.part2027 = partFunc2027;
    } else if (d.id === 'macro-inversion') {
      d.base2027 = inv2027;
      d.delta2026_2027 = inv2027 - inv2026;
      d.deltaNominal2026_2027 = varInv2026_2027;
      d.part2027 = partInv2027;
    } else if (d.codigo) {
      const v27 = data2027.filter(it => it.codigoRecurso === d.codigo).reduce((a, b) => a + b.valorInicial, 0);
      d.base2027 = v27;
      d.delta2026_2027 = v27 - d.base2026;
      d.deltaNominal2026_2027 = d.base2026 > 0 ? ((v27 / d.base2026) - 1) * 100 : (v27 > 0 ? 100 : 0);
      d.part2027 = total2027 > 0 ? (v27 / total2027) * 100 : 0;
    }
  });"""

new_pop = """  // Actualizar deltas con valores 2027 y deltas trienales (2025-2027)
  const corr2027 = data2027.filter(it => it.codigo.startsWith('1.1')).reduce((a, b) => a + b.valorInicial, 0);
  const cap2027 = data2027.filter(it => it.codigo.startsWith('1.2')).reduce((a, b) => a + b.valorInicial, 0);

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
  });"""

if old_pop in content:
    content = content.replace(old_pop, new_pop)
    print("Updated deltas population logic")
else:
    print("Could not find old_pop")

# 3. Update exportDeltasToCSV
old_csv_fn = """export function exportDeltasToCSV(deltas: DeltaComparativoItem[], filename = 'deltas_comparativos_2025_2026_uptc.csv') {
  const exportData = deltas.map(d => ({
    'Categoría': d.categoria,
    'Código': d.codigo || '',
    'Concepto': d.concepto,
    'Presupuesto 2025': d.base2025,
    'Presupuesto 2026': d.base2026,
    'Delta Absoluto': d.deltaAbsoluto,
    'Delta Nominal %': d.deltaNominalPct,
    'Delta Real % (IPC)': d.deltaRealPct,
    'Part. 2025 %': d.part2025,
    'Part. 2026 %': d.part2026,
    'Cambio pp': d.deltaPP,
    'Estado': d.estado,
    'Diagnóstico Técnico': d.diagnosticoTecnico
  }));"""

new_csv_fn = """export function exportDeltasToCSV(deltas: DeltaComparativoItem[], filename = 'deltas_comparativos_2025_2027_uptc.csv') {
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
  }));"""

if old_csv_fn in content:
    content = content.replace(old_csv_fn, new_csv_fn)
    print("Updated exportDeltasToCSV")
else:
    print("Could not find old_csv_fn")

# 4. Update exportComparativoToExcel default filename and deltas sheet
content = content.replace(
    "filename = 'comparativo_presupuestos_2025_2026_uptc.xlsx'",
    "filename = 'comparativo_presupuestos_2025_2027_uptc.xlsx'"
)

old_excel_deltas = """  // Hoja: Deltas Comparativos
  const wsDeltasData = result.deltasComparativos.map(d => ({
    'Categoría': d.categoria,
    'Código': d.codigo || '',
    'Concepto': d.concepto,
    'Presupuesto 2025': d.base2025,
    'Presupuesto 2026': d.base2026,
    'Delta Absoluto': d.deltaAbsoluto,
    'Delta Nominal %': d.deltaNominalPct / 100,
    'Delta Real % (IPC)': d.deltaRealPct / 100,
    'Part. 2025 %': d.part2025 / 100,
    'Part. 2026 %': d.part2026 / 100,
    'Cambio pp': d.deltaPP / 100,
    'Estado': d.estado,
    'Diagnóstico Técnico': d.diagnosticoTecnico
  }));"""

new_excel_deltas = """  // Hoja: Deltas Comparativos Trienales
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
  }));"""

if old_excel_deltas in content:
    content = content.replace(old_excel_deltas, new_excel_deltas)
    print("Updated exportComparativoToExcel wsDeltasData")
else:
    print("Could not find old_excel_deltas")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Saved engine updates successfully")
