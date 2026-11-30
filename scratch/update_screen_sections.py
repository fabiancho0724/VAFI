file_path = "src/screens/PresupuestoComparativoScreen.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update Section 2 and 2.A in Informe
target_sec2 = """            {/* SECCIÓN 2: CUADRO SÍNTESIS MACROPRESUPUESTAL, DELTAS Y CONTRATACIÓN CPS */}
            <div className="space-y-6 report-section">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-2">
                <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  2.A. Matriz Maestra de Deltas Comparativos Frente al Año Anterior (2025 vs 2026)
                </h3>
                <button
                  onClick={() => exportDeltasToCSV(result.deltasComparativos)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 border border-amber-500/30 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm w-fit print:hidden"
                  title="Descargar tabla de deltas comparativos en formato CSV"
                >
                  <Download size={13} />
                  Exportar Deltas (.csv)
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed text-justify">
                La siguiente matriz presenta la variación absoluta (<strong>COP</strong>), variación nominal (<strong>%</strong>),
                variación real neta deflactada con el IPC de referencia del <strong>{(ipcRate * 100).toFixed(2)}%</strong> y el cambio en puntos de participación (<strong>pp</strong>)
                entre los presupuestos iniciales aprobados para las vigencias 2025 y 2026, clasificados por componentes macroeconómicos, macrofuentes y subfuentes de impacto estratégico.
              </p>

              {/* TABLA MAESTRA DE DELTAS COMPARATIVOS */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                      <th className="py-2.5 px-3">Componente / Concepto</th>
                      <th className="py-2.5 px-2 text-center">Cód.</th>
                      <th className="py-2.5 px-3 text-right">Inicial 2025 (COP)</th>
                      <th className="py-2.5 px-3 text-right">Inicial 2026 (COP)</th>
                      <th className="py-2.5 px-3 text-right">Δ Absoluto (COP)</th>
                      <th className="py-2.5 px-2.5 text-right">Δ% Nom.</th>
                      <th className="py-2.5 px-2.5 text-right">Δ% Real</th>
                      <th className="py-2.5 px-2 text-right">Part. 25</th>
                      <th className="py-2.5 px-2 text-right">Part. 26</th>
                      <th className="py-2.5 px-2 text-right">Δ pp</th>
                      <th className="py-2.5 px-3 text-center">Diagnóstico Técnico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                    {result.deltasComparativos.map((item, idx) => {
                      const isMacro = item.categoria === 'MACRO';
                      const isTotal = item.id === 'macro-total';
                      const isPositivo = item.deltaAbsoluto >= 0;
                      const isRealPos = item.deltaRealPct >= 0;

                      return (
                        <tr
                          key={item.id}
                          className={`${
                            isTotal
                              ? 'bg-amber-100/70 font-black text-amber-950'
                              : isMacro
                              ? 'bg-slate-50 font-bold text-slate-900'
                              : idx % 2 === 0
                              ? 'bg-white'
                              : 'bg-slate-50/50'
                          } hover:bg-amber-50/40 transition-colors`}
                        >
                          <td className="py-2.5 px-3 font-sans font-medium text-slate-800">
                            <div className="flex items-center gap-1.5">
                              {isTotal && <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />}
                              <span className={isTotal ? 'font-black text-amber-950 text-xs' : ''}>{item.concepto}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center text-slate-500 font-semibold">
                            {item.codigo || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-700">
                            {formatCOP(item.base2025)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                            {formatCOP(item.base2026)}
                          </td>
                          <td className={`py-2.5 px-3 text-right font-bold ${isPositivo ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {isPositivo ? '+' : ''}{formatCOP(item.deltaAbsoluto)}
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isPositivo ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {isPositivo ? '+' : ''}{item.deltaNominalPct.toFixed(2)}%
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isRealPos ? 'text-emerald-800 bg-emerald-50/80 rounded px-1' : 'text-rose-800 bg-rose-50/80 rounded px-1'}`}>
                            {isRealPos ? '+' : ''}{item.deltaRealPct.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2 text-right text-slate-600">
                            {item.part2025.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2 text-right text-slate-900 font-bold">
                            {item.part2026.toFixed(2)}%
                          </td>
                          <td className={`py-2.5 px-2 text-right font-bold ${item.deltaPP >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {item.deltaPP >= 0 ? '+' : ''}{item.deltaPP.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 font-sans text-[10px] text-slate-600 leading-tight max-w-xs">
                            <div className="flex items-start gap-1">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 uppercase ${
                                item.estado === 'EXPANSION_FUERTE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : item.estado === 'EXPANSION_MODERADA'
                                  ? 'bg-blue-100 text-blue-800'
                                  : item.estado === 'ESTABLE'
                                  ? 'bg-slate-200 text-slate-800'
                                  : item.estado === 'ALERTA'
                                  ? 'bg-amber-100 text-amber-900 font-black'
                                  : 'bg-rose-100 text-rose-800'
                              }`}>
                                {item.estado}
                              </span>
                              <span>{item.diagnosticoTecnico}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>"""

new_sec2 = """            {/* SECCIÓN 2: CUADRO SÍNTESIS MACROPRESUPUESTAL, DELTAS Y CONTRATACIÓN CPS */}
            <div className="space-y-6 report-section">
              {/* 2. SÍNTESIS MACROPRESUPUESTAL TRIENAL */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    2. Síntesis Macropresupuestal Trienal (2025 – 2026 – 2027)
                  </h3>
                  <span className="text-xs font-mono font-semibold text-slate-500">Cifras Oficiales Conciliadas</span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                        <th className="py-2.5 px-3">Componente Presupuestal</th>
                        <th className="py-2.5 px-3 text-right">Inicial 2025 (COP)</th>
                        <th className="py-2.5 px-3 text-right">Inicial 2026 (COP)</th>
                        <th className="py-2.5 px-3 text-right">Proyecto 2027 (COP)</th>
                        <th className="py-2.5 px-2.5 text-right">Δ 25-26 %</th>
                        <th className="py-2.5 px-2.5 text-right">Δ 26-27 %</th>
                        <th className="py-2.5 px-2.5 text-right">Δ Trienal %</th>
                        <th className="py-2.5 px-2 text-right">Part. 27 %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                      {result.componentesGenerales.map((c, i) => {
                        const isTotal = i === 0;
                        return (
                          <tr key={i} className={isTotal ? 'bg-amber-100/70 font-black text-amber-950' : i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                            <td className="py-2.5 px-3 font-sans font-medium text-slate-800">
                              <div className="flex items-center gap-1.5">
                                {isTotal && <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />}
                                <span className={isTotal ? 'font-black text-amber-950 text-xs' : ''}>{c.nombre}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-700">{formatCOP(c.valor2025)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatCOP(c.valor2026)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-blue-900">{formatCOP(c.valor2027 || 0)}</td>
                            <td className="py-2.5 px-2.5 text-right font-bold text-emerald-700">+{c.difPorcentual.toFixed(2)}%</td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${(c.var2026_2027 || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {(c.var2026_2027 || 0) >= 0 ? '+' : ''}{(c.var2026_2027 || 0).toFixed(2)}%
                            </td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${(c.varTrienal || 0) >= 0 ? 'text-emerald-800 bg-emerald-50/80 rounded px-1' : 'text-rose-800'}`}>
                              {(c.varTrienal || 0) >= 0 ? '+' : ''}{(c.varTrienal || 0).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-2 text-right font-bold text-slate-900">{(c.part2027 || 0).toFixed(2)}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2.A. MATRIZ MAESTRA DE DELTAS COMPARATIVOS TRIENALES */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-2">
                  <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    2.A. Matriz Maestra de Deltas Comparativos Trienales (2025 vs 2026 vs 2027)
                  </h3>
                  <button
                    onClick={() => exportDeltasToCSV(result.deltasComparativos)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 border border-amber-500/30 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm w-fit print:hidden"
                    title="Descargar tabla de deltas comparativos en formato CSV"
                  >
                    <Download size={13} />
                    Exportar Deltas (.csv)
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed text-justify">
                  La siguiente matriz presenta el horizonte trienal completo de la UPTC (2025 Inicial, 2026 Inicial y 2027 Proyecto),
                  detallando las variaciones anuales (<strong>Δ 25-26</strong> y <strong>Δ 26-27</strong>), el crecimiento acumulado del trienio (<strong>Δ Trienal</strong>)
                  y la participación porcentual en el Proyecto de Presupuesto 2027.
                </p>

                {/* TABLA MAESTRA DE DELTAS COMPARATIVOS TRIENALES */}
                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-semibold border-b border-slate-200 text-[11px]">
                        <th className="py-2.5 px-3">Componente / Concepto</th>
                        <th className="py-2.5 px-2 text-center">Cód.</th>
                        <th className="py-2.5 px-3 text-right">Inicial 2025</th>
                        <th className="py-2.5 px-3 text-right">Inicial 2026</th>
                        <th className="py-2.5 px-3 text-right">Proy. 2027</th>
                        <th className="py-2.5 px-2.5 text-right">Δ 25-26 %</th>
                        <th className="py-2.5 px-2.5 text-right">Δ 26-27 %</th>
                        <th className="py-2.5 px-2.5 text-right">Δ Trienal %</th>
                        <th className="py-2.5 px-2 text-right">Part. 27 %</th>
                        <th className="py-2.5 px-3 text-center">Diagnóstico Técnico</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                      {result.deltasComparativos.map((item, idx) => {
                        const isMacro = item.categoria === 'MACRO';
                        const isTotal = item.id === 'macro-total';
                        const isPos2526 = item.deltaNominalPct >= 0;
                        const isPos2627 = (item.deltaNominal2026_2027 || 0) >= 0;
                        const isPosTri = (item.deltaTrienalNominalPct || 0) >= 0;

                        return (
                          <tr
                            key={item.id}
                            className={`${
                              isTotal
                                ? 'bg-amber-100/70 font-black text-amber-950'
                                : isMacro
                                ? 'bg-slate-50 font-bold text-slate-900'
                                : idx % 2 === 0
                                ? 'bg-white'
                                : 'bg-slate-50/50'
                            } hover:bg-amber-50/40 transition-colors`}
                          >
                            <td className="py-2.5 px-3 font-sans font-medium text-slate-800">
                              <div className="flex items-center gap-1.5">
                                {isTotal && <span className="w-2 h-2 rounded-full bg-amber-600 shrink-0" />}
                                <span className={isTotal ? 'font-black text-amber-950 text-xs' : ''}>{item.concepto}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-center text-slate-500 font-semibold">
                              {item.codigo || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-700">
                              {formatCOP(item.base2025)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                              {formatCOP(item.base2026)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-blue-900">
                              {formatCOP(item.base2027 || 0)}
                            </td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${isPos2526 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {isPos2526 ? '+' : ''}{item.deltaNominalPct.toFixed(2)}%
                            </td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${isPos2627 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {isPos2627 ? '+' : ''}{(item.deltaNominal2026_2027 || 0).toFixed(2)}%
                            </td>
                            <td className={`py-2.5 px-2.5 text-right font-bold ${isPosTri ? 'text-emerald-800 bg-emerald-50/80 rounded px-1' : 'text-rose-800'}`}>
                              {isPosTri ? '+' : ''}{(item.deltaTrienalNominalPct || 0).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-900 font-bold">
                              {(item.part2027 || 0).toFixed(2)}%
                            </td>
                            <td className="py-2.5 px-3 font-sans text-[10px] text-slate-600 leading-tight max-w-xs">
                              <div className="flex items-start gap-1">
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 uppercase ${
                                  item.estado === 'EXPANSION_FUERTE'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : item.estado === 'EXPANSION_MODERADA'
                                    ? 'bg-blue-100 text-blue-800'
                                    : item.estado === 'ESTABLE'
                                    ? 'bg-slate-200 text-slate-800'
                                    : item.estado === 'ALERTA'
                                    ? 'bg-amber-100 text-amber-900 font-black'
                                    : 'bg-rose-100 text-rose-800'
                                }`}>
                                  {item.estado}
                                </span>
                                <span>{item.diagnosticoTecnico}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>"""

if target_sec2 in content:
    content = content.replace(target_sec2, new_sec2)
    print("Replaced Section 2 and 2.A successfully")
else:
    print("Could not find target_sec2")

# 2. Add 2027 Bar to Chart 1 in Informe
old_chart1 = """                        <Bar dataKey="2025" fill="#94a3b8" name="Inicial 2025" radius={[5, 5, 0, 0]} />
                        <Bar dataKey="2026" fill="#D97706" name="Inicial 2026" radius={[5, 5, 0, 0]} />"""

new_chart1 = """                        <Bar dataKey="2025" fill="#94a3b8" name="Inicial 2025" radius={[5, 5, 0, 0]} />
                        <Bar dataKey="2026" fill="#D97706" name="Inicial 2026" radius={[5, 5, 0, 0]} />
                        <Bar dataKey="2027 (Proyecto)" fill="#2563EB" name="Proyecto 2027" radius={[5, 5, 0, 0]} />"""

content = content.replace(old_chart1, new_chart1)

# 3. Add 2027 Bar to Chart 3 in Informe
old_chart3 = """                        <Bar dataKey="2025" fill="#94a3b8" name="Inicial 2025" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="2026" fill="#0284C7" name="Inicial 2026" radius={[4, 4, 0, 0]} />"""

new_chart3 = """                        <Bar dataKey="2025" fill="#94a3b8" name="Inicial 2025" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="2026" fill="#0284C7" name="Inicial 2026" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="2027 (Proyecto)" fill="#D97706" name="Proyecto 2027" radius={[4, 4, 0, 0]} />"""

content = content.replace(old_chart3, new_chart3)

# 4. Update the interactive table in activeTab === 'deltas'
old_deltas_tab_table = """            {/* TABLA INTERACTIVA DE DELTAS */}
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-surface-container-high/80 text-slate-300 font-semibold border-b border-white/10 text-[11px]">
                    <th className="py-2.5 px-3">Componente / Concepto</th>
                    <th className="py-2.5 px-2 text-center">Cód.</th>
                    <th className="py-2.5 px-3 text-right">Inicial 2025 (COP)</th>
                    <th className="py-2.5 px-3 text-right">Inicial 2026 (COP)</th>
                    <th className="py-2.5 px-3 text-right">Δ Absoluto</th>
                    <th className="py-2.5 px-2.5 text-right">Δ% Nom.</th>
                    <th className="py-2.5 px-2.5 text-right">Δ% Real</th>
                    <th className="py-2.5 px-2 text-right">Part. 25</th>
                    <th className="py-2.5 px-2 text-right">Part. 26</th>
                    <th className="py-2.5 px-2 text-right">Δ pp</th>
                    <th className="py-2.5 px-3">Diagnóstico Técnico</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                  {result.deltasComparativos
                    .filter(d => deltaCategoryFilter === 'TODOS' || d.categoria === deltaCategoryFilter)
                    .map((item, idx) => {
                      const isTotal = item.id === 'macro-total';
                      const isPositivo = item.deltaAbsoluto >= 0;
                      const isRealPos = item.deltaRealPct >= 0;

                      return (
                        <tr
                          key={item.id}
                          className={`${
                            isTotal
                              ? 'bg-amber-500/20 font-black text-amber-200'
                              : item.categoria === 'MACRO'
                              ? 'bg-white/5 font-bold text-white'
                              : idx % 2 === 0
                              ? 'bg-transparent'
                              : 'bg-white/[0.02]'
                          } hover:bg-white/5 transition-colors`}
                        >
                          <td className="py-2.5 px-3 font-sans font-medium text-slate-200">
                            <div className="flex items-center gap-1.5">
                              {isTotal && <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />}
                              <span className={isTotal ? 'font-black text-amber-300 text-xs' : ''}>{item.concepto}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center text-slate-400 font-semibold">
                            {item.codigo || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400">
                            {formatCOP(item.base2025)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-white">
                            {formatCOP(item.base2026)}
                          </td>
                          <td className={`py-2.5 px-3 text-right font-bold ${isPositivo ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isPositivo ? '+' : ''}{formatCOP(item.deltaAbsoluto)}
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isPositivo ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isPositivo ? '+' : ''}{item.deltaNominalPct.toFixed(2)}%
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isRealPos ? 'text-emerald-300' : 'text-rose-300'}`}>
                            {isRealPos ? '+' : ''}{item.deltaRealPct.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2 text-right text-slate-400">
                            {item.part2025.toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2 text-right text-white font-bold">
                            {item.part2026.toFixed(2)}%
                          </td>
                          <td className={`py-2.5 px-2 text-right font-bold ${item.deltaPP >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {item.deltaPP >= 0 ? '+' : ''}{item.deltaPP.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 font-sans text-[10px] text-slate-300 leading-tight max-w-xs">
                            <div className="flex items-start gap-1">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 uppercase ${
                                item.estado === 'EXPANSION_FUERTE'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : item.estado === 'EXPANSION_MODERADA'
                                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                  : item.estado === 'ESTABLE'
                                  ? 'bg-slate-700 text-slate-300'
                                  : item.estado === 'ALERTA'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              }`}>
                                {item.estado}
                              </span>
                              <span>{item.diagnosticoTecnico}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>"""

new_deltas_tab_table = """            {/* TABLA INTERACTIVA DE DELTAS TRIENALES */}
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-surface-container-high/80 text-slate-300 font-semibold border-b border-white/10 text-[11px]">
                    <th className="py-2.5 px-3">Componente / Concepto</th>
                    <th className="py-2.5 px-2 text-center">Cód.</th>
                    <th className="py-2.5 px-3 text-right">Inicial 2025</th>
                    <th className="py-2.5 px-3 text-right">Inicial 2026</th>
                    <th className="py-2.5 px-3 text-right">Proyecto 2027</th>
                    <th className="py-2.5 px-2.5 text-right">Δ 25-26 %</th>
                    <th className="py-2.5 px-2.5 text-right">Δ 26-27 %</th>
                    <th className="py-2.5 px-2.5 text-right">Δ Trienal %</th>
                    <th className="py-2.5 px-2 text-right">Part. 27 %</th>
                    <th className="py-2.5 px-3">Diagnóstico Técnico</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                  {result.deltasComparativos
                    .filter(d => deltaCategoryFilter === 'TODOS' || d.categoria === deltaCategoryFilter)
                    .map((item, idx) => {
                      const isTotal = item.id === 'macro-total';
                      const isPos2526 = item.deltaNominalPct >= 0;
                      const isPos2627 = (item.deltaNominal2026_2027 || 0) >= 0;
                      const isPosTri = (item.deltaTrienalNominalPct || 0) >= 0;

                      return (
                        <tr
                          key={item.id}
                          className={`${
                            isTotal
                              ? 'bg-amber-500/20 font-black text-amber-200'
                              : item.categoria === 'MACRO'
                              ? 'bg-white/5 font-bold text-white'
                              : idx % 2 === 0
                              ? 'bg-transparent'
                              : 'bg-white/[0.02]'
                          } hover:bg-white/5 transition-colors`}
                        >
                          <td className="py-2.5 px-3 font-sans font-medium text-slate-200">
                            <div className="flex items-center gap-1.5">
                              {isTotal && <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />}
                              <span className={isTotal ? 'font-black text-amber-300 text-xs' : ''}>{item.concepto}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center text-slate-400 font-semibold">
                            {item.codigo || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right text-slate-400">
                            {formatCOP(item.base2025)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-white">
                            {formatCOP(item.base2026)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-blue-300">
                            {formatCOP(item.base2027 || 0)}
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isPos2526 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isPos2526 ? '+' : ''}{item.deltaNominalPct.toFixed(2)}%
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isPos2627 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isPos2627 ? '+' : ''}{(item.deltaNominal2026_2027 || 0).toFixed(2)}%
                          </td>
                          <td className={`py-2.5 px-2.5 text-right font-bold ${isPosTri ? 'text-emerald-300 bg-emerald-500/10 rounded px-1' : 'text-rose-300'}`}>
                            {isPosTri ? '+' : ''}{(item.deltaTrienalNominalPct || 0).toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-2 text-right text-white font-bold">
                            {(item.part2027 || 0).toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-3 font-sans text-[10px] text-slate-300 leading-tight max-w-xs">
                            <div className="flex items-start gap-1">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 uppercase ${
                                item.estado === 'EXPANSION_FUERTE'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : item.estado === 'EXPANSION_MODERADA'
                                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                  : item.estado === 'ESTABLE'
                                  ? 'bg-slate-700 text-slate-300'
                                  : item.estado === 'ALERTA'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              }`}>
                                {item.estado}
                              </span>
                              <span>{item.diagnosticoTecnico}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>"""

if old_deltas_tab_table in content:
    content = content.replace(old_deltas_tab_table, new_deltas_tab_table)
    print("Updated interactive table in deltas tab successfully")
else:
    print("Could not find old_deltas_tab_table")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Saved screen updates successfully")
