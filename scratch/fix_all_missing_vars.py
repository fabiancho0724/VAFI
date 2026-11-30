file_path = "src/lib/presupuestoComparativoEngine.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add top-level 2027 totals and macro variables in buildPresupuestoComparativo
target_top = """export function buildPresupuestoComparativo(
  data2025: PresupuestoItem[],
  data2026: PresupuestoItem[],
  data2027Param?: PresupuestoItem[],
  ipcReferencia = 0.052
): PresupuestoComparativoResult {
  const ipcRate = ipcReferencia;
  const data2027 = data2027Param && data2027Param.length > 0 ? data2027Param : loadDefaultData().data2027;
  const total2025 = data2025.reduce((acc, it) => acc + it.valorInicial, 0);
  const total2026 = data2026.reduce((acc, it) => acc + it.valorInicial, 0);
  const difAbsolutaTotal = total2026 - total2025;
  const crecimientoNominal = total2025 > 0 ? (difAbsolutaTotal / total2025) * 100 : 0;
  const crecimientoReal = (((1 + crecimientoNominal / 100) / (1 + ipcReferencia)) - 1) * 100;"""

replacement_top = """export function buildPresupuestoComparativo(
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

  const difAbsolutaTotal = total2026 - total2025;
  const crecimientoNominal = total2025 > 0 ? (difAbsolutaTotal / total2025) * 100 : 0;
  const crecimientoReal = (((1 + crecimientoNominal / 100) / (1 + ipcReferencia)) - 1) * 100;

  const difAbsoluta2026_2027 = total2027 - total2026;
  const crecimiento2026_2027Nominal = total2026 > 0 ? (difAbsoluta2026_2027 / total2026) * 100 : 0;
  const crecimiento2026_2027Real = (((1 + crecimiento2026_2027Nominal / 100) / (1 + ipcReferencia)) - 1) * 100;

  const difAbsolutaTrienal = total2027 - total2025;
  const crecimientoTrienalNominal = total2025 > 0 ? (difAbsolutaTrienal / total2025) * 100 : 0;
  const crecimientoTrienalReal = (((1 + crecimientoTrienalNominal / 100) / (1 + ipcReferencia)) - 1) * 100;"""

if target_top in content:
    content = content.replace(target_top, replacement_top)
    print("Added 2027 macro totals at function top")
else:
    print("Could not find target_top")

# 2. Add aliases for partFunc2025, partFunc2026, partInv2025, partInv2026
target_parts = """  const difInv = inv2026 - inv2025;
  const varInvPct = inv2025 > 0 ? (difInv / inv2025) * 100 : 0;
  const partInv25 = total2025 > 0 ? (inv2025 / total2025) * 100 : 0;
  const partInv26 = total2026 > 0 ? (inv2026 / total2026) * 100 : 0;
  const ppInv = partInv26 - partInv25;"""

replacement_parts = """  const difInv = inv2026 - inv2025;
  const varInvPct = inv2025 > 0 ? (difInv / inv2025) * 100 : 0;
  const partInv25 = total2025 > 0 ? (inv2025 / total2025) * 100 : 0;
  const partInv26 = total2026 > 0 ? (inv2026 / total2026) * 100 : 0;
  const ppInv = partInv26 - partInv25;

  const partFunc2025 = partFunc25;
  const partFunc2026 = partFunc26;
  const partInv2025 = partInv25;
  const partInv2026 = partInv26;"""

if target_parts in content:
    content = content.replace(target_parts, replacement_parts)
    print("Added partFunc/partInv aliases")
else:
    print("Could not find target_parts")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Saved engine fixes")
