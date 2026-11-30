file_path = "src/lib/presupuestoComparativoEngine.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update interface
old_iface = """  componentesGenerales: {
    nombre: string;
    valor2025: number;
    valor2026: number;
    difAbsoluta: number;
    difPorcentual: number;
    part2025: number;
    part2026: number;
  }[];"""

new_iface = """  componentesGenerales: {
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
  }[];"""

content = content.replace(old_iface, new_iface)

# 2. Add populating code around line 1980
target_snippet = """  // Actualizar deltas con valores 2027 y deltas trienales (2025-2027)
  const corr2027 = data2027.filter(it => it.codigo.startsWith('1.1')).reduce((a, b) => a + b.valorInicial, 0);
  const cap2027 = data2027.filter(it => it.codigo.startsWith('1.2')).reduce((a, b) => a + b.valorInicial, 0);"""

replacement = """  // Actualizar deltas con valores 2027 y deltas trienales (2025-2027)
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
  }"""

content = content.replace(target_snippet, replacement)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated componentesGenerales in engine successfully")
