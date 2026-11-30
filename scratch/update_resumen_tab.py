file_path = "src/screens/PresupuestoComparativoScreen.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update dataChartComparacionGeneral
old_chart_data = """  const dataChartComparacionGeneral = useMemo(() => [
    {
      name: 'Presupuesto Total',
      '2025': result.total2025 / 1e6,
      '2026': result.total2026 / 1e6
    },
    {
      name: 'Funcionamiento',
      '2025': result.funcionamientoVsInversion.funcionamiento2025 / 1e6,
      '2026': result.funcionamientoVsInversion.funcionamiento2026 / 1e6
    },
    {
      name: 'Inversión',
      '2025': result.funcionamientoVsInversion.inversion2025 / 1e6,
      '2026': result.funcionamientoVsInversion.inversion2026 / 1e6
    }
  ], [result]);"""

new_chart_data = """  const dataChartComparacionGeneral = useMemo(() => [
    {
      name: 'Presupuesto Total',
      '2025': result.total2025 / 1e6,
      '2026': result.total2026 / 1e6,
      '2027 (Proyecto)': (result.total2027 || 0) / 1e6
    },
    {
      name: 'Funcionamiento',
      '2025': result.funcionamientoVsInversion.funcionamiento2025 / 1e6,
      '2026': result.funcionamientoVsInversion.funcionamiento2026 / 1e6,
      '2027 (Proyecto)': (result.analisisProyecto2027?.funcionamiento2027 || 0) / 1e6
    },
    {
      name: 'Inversión',
      '2025': result.funcionamientoVsInversion.inversion2025 / 1e6,
      '2026': result.funcionamientoVsInversion.inversion2026 / 1e6,
      '2027 (Proyecto)': (result.analisisProyecto2027?.inversion2027 || 0) / 1e6
    }
  ], [result]);"""

content = content.replace(old_chart_data, new_chart_data)

# 2. Add Bar to Chart in Resumen tab
old_resumen_chart_bars = """                    <Bar dataKey="2025" fill="#64748b" name="Inicial 2025" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="2026" fill="#FFCC29" name="Inicial 2026" radius={[6, 6, 0, 0]} />"""

new_resumen_chart_bars = """                    <Bar dataKey="2025" fill="#64748b" name="Inicial 2025" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="2026" fill="#FFCC29" name="Inicial 2026" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="2027 (Proyecto)" fill="#38bdf8" name="Proyecto 2027" radius={[6, 6, 0, 0]} />"""

content = content.replace(old_resumen_chart_bars, new_resumen_chart_bars)

# 3. Update table in Resumen tab
old_resumen_table = """            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-slate-300">
                    <th className="py-3 px-4 font-semibold">Componente Presupuestal</th>
                    <th className="py-3 px-4 font-semibold text-right">Inicial 2025 (COP)</th>
                    <th className="py-3 px-4 font-semibold text-right">Inicial 2026 (COP)</th>
                    <th className="py-3 px-4 font-semibold text-right">Variación Absoluta</th>
                    <th className="py-3 px-4 font-semibold text-right">Variación %</th>
                    <th className="py-3 px-4 font-semibold text-right">Part. 2025</th>
                    <th className="py-3 px-4 font-semibold text-right">Part. 2026</th>
                    <th className="py-3 px-4 font-semibold text-right">Cambio pp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {result.componentesGenerales.map((c, i) => (
                    <tr key={i} className={`hover:bg-white/5 transition-colors ${i === 0 ? 'bg-amber-500/10 font-bold' : ''}`}>
                      <td className="py-3 px-4 flex items-center gap-2 text-slate-200">
                        {i === 0 && <span className="w-2 h-2 rounded-full bg-amber-400" />}
                        {c.nombre}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300">{formatCOP(c.valor2025)}</td>
                      <td className="py-3 px-4 text-right font-mono text-amber-300 font-semibold">{formatCOP(c.valor2026)}</td>
                      <td className={`py-3 px-4 text-right font-mono font-medium ${c.difAbsoluta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {c.difAbsoluta >= 0 ? '+' : ''}{formatCOP(c.difAbsoluta)}
                      </td>
                      <td className={`py-3 px-4 text-right font-mono font-bold ${c.difPorcentual >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPercent(c.difPorcentual)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-400">{c.part2025.toFixed(2)}%</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-200 font-semibold">{c.part2026.toFixed(2)}%</td>
                      <td className={`py-3 px-4 text-right font-mono font-medium ${c.part2026 - c.part2025 >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPP(c.part2026 - c.part2025)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>"""

new_resumen_table = """            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-slate-300">
                    <th className="py-3 px-3 font-semibold">Componente Presupuestal</th>
                    <th className="py-3 px-3 font-semibold text-right">Inicial 2025</th>
                    <th className="py-3 px-3 font-semibold text-right">Inicial 2026</th>
                    <th className="py-3 px-3 font-semibold text-right">Proyecto 2027</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Δ 25-26 %</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Δ 26-27 %</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Δ Trienal %</th>
                    <th className="py-3 px-2.5 font-semibold text-right">Part. 27 %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-xs">
                  {result.componentesGenerales.map((c, i) => (
                    <tr key={i} className={`hover:bg-white/5 transition-colors ${i === 0 ? 'bg-amber-500/10 font-bold' : ''}`}>
                      <td className="py-3 px-3 font-sans flex items-center gap-2 text-slate-200">
                        {i === 0 && <span className="w-2 h-2 rounded-full bg-amber-400" />}
                        {c.nombre}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-300">{formatCOP(c.valor2025)}</td>
                      <td className="py-3 px-3 text-right text-amber-300 font-semibold">{formatCOP(c.valor2026)}</td>
                      <td className="py-3 px-3 text-right text-blue-300 font-bold">{formatCOP(c.valor2027 || 0)}</td>
                      <td className="py-3 px-2.5 text-right font-bold text-emerald-400">+{c.difPorcentual.toFixed(2)}%</td>
                      <td className={`py-3 px-2.5 text-right font-bold ${(c.var2026_2027 || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {(c.var2026_2027 || 0) >= 0 ? '+' : ''}{(c.var2026_2027 || 0).toFixed(2)}%
                      </td>
                      <td className={`py-3 px-2.5 text-right font-bold ${(c.varTrienal || 0) >= 0 ? 'text-emerald-300 bg-emerald-500/10 rounded px-1' : 'text-rose-400'}`}>
                        {(c.varTrienal || 0) >= 0 ? '+' : ''}{(c.varTrienal || 0).toFixed(2)}%
                      </td>
                      <td className="py-3 px-2.5 text-right text-white font-bold">{(c.part2027 || 0).toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>"""

content = content.replace(old_resumen_table, new_resumen_table)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated resumen tab successfully")
