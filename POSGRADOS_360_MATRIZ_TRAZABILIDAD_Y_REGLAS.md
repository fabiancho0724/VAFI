# MATRIZ DE TRAZABILIDAD DOCUMENTAL Y REGLAS DE NEGOCIO — VAFI POSGRADOS 360°

## 1. Matriz de Trazabilidad (Documento Técnico → Plataforma VAFI)

| Requisito / Sección del Documento Técnico | Implementación en Código | Ubicación en UI | Estado |
|---|---|---|---|
| **Sec. 5.1 / Fig. 10 — VBCI = 0,90 × PVI y Matriz 2026** | `calculateVBCI`, `recalculatePVI`, `DEFAULT_VBCI_MATRIX_2026` (`financialEngine.ts`) | Pestaña 2 (Matriz clickable + PVI) | **Verificado** |
| **Sec. 5.2–5.4 / Ec. 3–5 — VCAP (20/20/30/30), límites [0,80;2,50], baremo 1–5** | `calculateVCAP`, `mapRubricScoreToFactor`, `MARKET_BENCHMARKS_2026` | Pestaña 2 (Sliders, Radar, Cascada, Mercado) | **Verificado** |
| **Sec. 6 / Sec. 7.1–7.4 — Matrícula individual, mín. 7 cr, indivisibilidad y 9 excepciones** | `simulateTuition`, `ACADEMIC_EXCEPTION_META` (`financialEngine.ts`) | Pestaña 2 (Simulador individual + 60/40) | **Verificado** |
| **Sec. 7 / Sec. 6.5 — IAEP normalizado, piso IPC, ref. 2022 y 2026** | `calculateIAEP`, `projectVbciByIaep`, `IAEP_REFERENCE_SCENARIOS` | Pestaña 4 (IAEP + proyección 5 años) | **Verificado** |
| **Sec. 8 — ETL CSV/XLSX/JSON, anonimización, calidad y rollback** | `loadInstitutionalPosgradosSources`, `importExternalPosgradosFile`, `downloadImportTemplateCSV` | Pestaña 7 (ETL + Calidad + Plantillas) | **Verificado** |
| **Sec. 9 / Sec. 8.2 — Análisis observacional puro (<10, 10–15, >15)** | `analyzeObservationalCredits` (`analyticsEngine.ts`) | Pestaña 3 (Bloque Observacional) | **Verificado** |
| **Sec. 10 — Contrafactual (4 cr terminación, tope 15 cr, prorrateo, FHP, 4 magnitudes)** | `runCounterfactualCollection` (`analyticsEngine.ts`) | Pestaña 3 (Motor Contrafactual) | **Verificado** |
| **Sec. 11 / Sec. 8.3 — Comparador SMLMV vs Créditos** | `DOCUMENTARY_SMLMV_VS_CREDITS_107` + `runCounterfactualCollection` | Pestaña 3 y Pestaña 6 | **Verificado** |
| **Sec. 12 / Sec. 8.4 — Elasticidad ε = -1,19 y curvas precio-demanda/recaudo** | `estimateDemand`, `generateElasticityCurves` | Pestaña 4 (Curvas + Alerta) | **Verificado** |
| **Sec. 13 / Sec. 8.4 — Monte Carlo 20.000 iter. consolidando año antes de percentiles** | `runPosgradosMonteCarlo`, `runPosgradosMonteCarloAsync` | Pestaña 5 (Histograma + CDF + Benchmark) | **Verificado** |
| **Sec. 14 / Sec. 8.5 — Sostenibilidad R31 (45,5%, 35% 60/40 ABC, sin doble conteo)** | `evaluateR31Sustainability` (`financialEngine.ts`) | Pestaña 6 (R31 ABC) | **Verificado** |
| **Sec. 15 / Sec. 7.3 — Punto de equilibrio por créditos + semáforos** | `calculateCreditBreakEven` (`financialEngine.ts`) | Pestaña 6 (Equilibrio + Semáforo) | **Verificado** |
| **Sec. 16 / Sec. 8.6–8.7 — Multivigencia 2027–2036 (1–20a, nominal/real, transición)** | `projectMultiYearPosgrados` (`analyticsEngine.ts`) | Pestaña 6 (Área SMLMV vs Créd. vs Trans.) | **Verificado** |
| **Sec. 17 / Sec. 8.5 — VAN 2027–2030 al 8% E.A. (Estático vs ABC, TIR No aplicable)** | `calculateFinancialNPV`, `buildNpvStressComparison` | Pestaña 6 (VAN + Caso 5) | **Verificado** |
| **Sec. 18 — Optimizador multivariable y Frontera de Pareto** | `optimizeTuitionPolicy` (`analyticsEngine.ts`) | Pestaña 5 (Scatter Pareto + Recomendación) | **Verificado** |
| **Sec. 19 — Laboratorio de 12 escenarios + comparador 5 + Tornado** | `PRESET_SCENARIOS_12`, `runTornadoSensitivity`, `saveCustomScenario` | Pestaña 1 | **Verificado** |
| **Sec. 20 — Integración Centavito IA (12 herramientas Posgrados)** | `centavito2CognitiveEngine.ts` (50 herramientas totales) | Pestaña 8 + Drawer global + Inmersivo | **Verificado** |
| **Sec. 22–23 — Informes 16 secciones (7 audiencias, 4 formatos) y RBAC/Auditoría** | `reportExporter.ts`, `ROLE_PERMISSIONS`, `appendAuditRun` | Pestaña 7 y Pestaña 8 | **Verificado** |

## 2. Matriz Resumida de Reglas de Negocio Innegociables
1. **Límites VCAP:** ningún programa puede liquidar por debajo de `0,80 × VBCI` ni por encima de `2,50 × VBCI`; si el costo directo supera el VCAP, se emite alerta de inviabilidad sin alterar silenciosamente la tarifa.
2. **Piso IAEP:** `IAEP_aplicable = max(IAEP_calculado, IPC)` con pesos no negativos normalizados a 100 %.
3. **Indivisibilidad y mínimo ordinario:** mínimo 7 créditos en matrícula ordinaria; excepciones de 4 créditos (radicación/evaluación/prórroga TG), 2 créditos (solo sustentación/requisitos), cobro único de TG (previene doble cobro) y tarifa del 50 % del VCAP para tesis/pasantías/estancias doctorales acreditadas.
4. **Separación simulación histórica vs norma oficial:** el tope de 15 créditos y la imputación de 4 créditos por terminación rigen exclusivamente en el motor contrafactual histórico, nunca como restricción académica oficial.
5. **Cero doble conteo en R31:** la deducción central del `45,5 %` ya engloba el `40 %` de administración, `5 %` de investigación y `0,5 %` específico.
6. **Consolidación estocástica correcta:** en Monte Carlo, `Anual(i) = S1(i) + S2(i)` se calcula por iteración antes de obtener `P5`, `P50`, `P95` y probabilidades.
7. **TIR honesta:** cuando `I₀ = $0` y no existe cambio de signo en los flujos, se reporta **"No aplicable"** con explicación técnica, jamás una TIR artificial de `0 %`.
