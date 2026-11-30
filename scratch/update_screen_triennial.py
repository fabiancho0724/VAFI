import re

file_path = "src/screens/PresupuestoComparativoScreen.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Dependency array for result
old_use_memo = """  const result: PresupuestoComparativoResult = useMemo(() => {
    return buildPresupuestoComparativo(data2025, data2026, data2027, ipcRate);
  }, [data2025, data2026, ipcRate]);"""

new_use_memo = """  const result: PresupuestoComparativoResult = useMemo(() => {
    return buildPresupuestoComparativo(data2025, data2026, data2027, ipcRate);
  }, [data2025, data2026, data2027, ipcRate]);"""

content = content.replace(old_use_memo, new_use_memo)

# 2. Update print document title
content = content.replace(
    "document.title = 'Informe_Comparativo_Presupuestos_UPTC_2025_2026';",
    "document.title = 'Informe_Comparativo_Presupuestos_UPTC_2025_2027';"
)

# 3. Update dataReportMacroFuentes to include 2027
old_macro_fuentes = """  const dataReportMacroFuentes = useMemo(() => {
    return result.gruposRecursos.map(g => ({
      name: g.grupo.replace(' y Contribuciones', '').replace(' / Gratuidad', ''),
      '2025': g.valor2025 / 1e6,
      '2026': g.valor2026 / 1e6,
      dif: g.difAbsoluta / 1e6
    }));
  }, [result]);"""

new_macro_fuentes = """  const dataReportMacroFuentes = useMemo(() => {
    return result.gruposRecursos.map(g => {
      const v27 = (data2027 || []).filter(it => it.grupoRecurso === g.grupo).reduce((a, b) => a + b.valorInicial, 0);
      return {
        name: g.grupo.replace(' y Contribuciones', '').replace(' / Gratuidad', ''),
        '2025': g.valor2025 / 1e6,
        '2026': g.valor2026 / 1e6,
        '2027 (Proyecto)': v27 / 1e6,
        dif: g.difAbsoluta / 1e6
      };
    });
  }, [result, data2027]);"""

content = content.replace(old_macro_fuentes, new_macro_fuentes)

# 4. Header Title and Subtitle
content = content.replace(
    "Comparativo Estructural de Presupuestos Iniciales 2025–2026",
    "Comparativo Estructural de Presupuestos 2025–2027"
)

content = content.replace(
    "Herramienta estratégica de análisis presupuestal institucional. Compara integralmente las apropiaciones iniciales\n              aprobadas por concepto, recurso y componente de gasto, identificando rigideces, variaciones nominales y reales, y transformaciones estructurales.",
    "Herramienta estratégica de análisis presupuestal institucional. Compara integralmente las apropiaciones iniciales aprobadas (2025–2026) y el Proyecto de Presupuesto 2027 por concepto, recurso y componente de gasto, identificando rigideces, variaciones nominales y reales, y transformaciones plurianuales."
)

# 5. Header stats: Add Filas 2027
old_stats = """            <span>Filas 2026: <strong className="text-white">{result.totalRows2026}</strong></span>
            <span>•</span>
            <span>Total Homologado: <strong className="text-emerald-400">{result.rubrosAgrupados.length} conceptos</strong></span>"""

new_stats = """            <span>Filas 2026: <strong className="text-white">{result.totalRows2026}</strong></span>
            <span>•</span>
            <span>Filas 2027 (Proy): <strong className="text-blue-400">{data2027.length}</strong></span>
            <span>•</span>
            <span>Total Homologado: <strong className="text-emerald-400">{result.rubrosAgrupados.length} conceptos</strong></span>"""

content = content.replace(old_stats, new_stats)

# 6. Informe header metadata
content = content.replace("Doc Ref:</strong> INF-VAFI-PRE-2526", "Doc Ref:</strong> INF-VAFI-PRE-2527")
content = content.replace("Vigencias:</strong> 2025 vs 2026 (Iniciales)", "Vigencias:</strong> 2025, 2026 (Iniciales) y 2027 (Proyecto)")
content = content.replace("Hash de Validación: UPTC-VAFI-2526-SECURE-AUDITED", "Hash de Validación: UPTC-VAFI-2527-SECURE-AUDITED")

# 7. Informe Title
content = content.replace(
    "Comparativo Estructural de los Presupuestos Iniciales 2025–2026",
    "Comparativo Estructural de Presupuestos 2025–2027: Iniciales 2025–2026 y Proyecto 2027"
)

# 8. Section 1 text in Informe
old_sec1 = """                Este dictamen tiene como propósito proveer a la Rectoría y al Honorable Consejo Superior Universitario de la UPTC
                un análisis riguroso y cuantitativo sobre la asignación del Presupuesto Inicial de Ingresos y Fuentes 2026 frente a la vigencia 2025.
                Se integraron los dos archivos oficiales sin alteración alguna: <strong>449 líneas en 2025 ($432.628.979.793 COP)</strong> y <strong>204 líneas en 2026 ($489.266.925.925 COP)</strong>.
                La homologación se efectuó por códigos presupuestales del catálogo público y grupos de recursos institucionales, aislando el efecto de la inflación para determinar el crecimiento real del poder de compra institucional."""

new_sec1 = """                Este dictamen tiene como propósito proveer a la Rectoría y al Honorable Consejo Superior Universitario de la UPTC
                un análisis riguroso, cuantitativo y plurianual sobre la evolución presupuestal institucional en el trienio 2025–2027.
                Se integraron y auditaron los tres archivos oficiales sin alteración alguna: <strong>Presupuesto Inicial 2025 (449 líneas por $432.628.979.793,00 COP)</strong>,
                <strong>Presupuesto Inicial 2026 (204 líneas por $489.266.925.925,00 COP)</strong> y el <strong>Proyecto de Presupuesto 2027 (85 líneas por $523.289.951.391,00 COP)</strong>.
                La homologación se efectuó por códigos presupuestales normalizados y grupos de recursos institucionales, aislando el efecto inflacionario para calibrar la evolución real del poder de compra institucional."""

content = content.replace(old_sec1, new_sec1)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Applied first batch of screen updates")
