# CATÁLOGO DE 38 HERRAMIENTAS FINANCIERAS, ESTADÍSTICAS Y ECONOMÉTRICAS

**Módulos:** `src/lib/centavito2CognitiveEngine.ts` (`createCentavitoToolset`, `CENTAVITO_TOOL_CATALOG`) y `src/lib/centavitoStatsEngine.ts`  
**Naturaleza:** 100% tipadas, determinísticas y de **solo lectura** (cero ejecución de código arbitrario, cero mutación silenciosa de datos oficiales).

---

## 1. Inventario Completo de Herramientas (38)

### A. Consultas Financieras Institucionales (7)
1. `getIngresos(recurso?)` — Aforo, recaudo acumulado, recaudo pendiente diciembre y proyección de cierre.
2. `getGastos(recurso?)` — Apropiación detallada, compromisos, pagos y parámetro de nómina diciembre.
3. `getPresupuesto()` — Aforo 2026, apropiación con/sin SGR (`$480 M`) y Proyecto 2027 sin UNISALUD (`$523.290 M`).
4. `getTesoreria()` — Serie bancaria oficial (29-oct, 31-oct, 30-nov, Tabla 2 `$139.541,3 M`), base habilitada (`$88.865,8 M`) y Comprobante 3550 (`$15.701,0 M`).
5. `getFlujoCaja(escenario)` — KPIs completos para `conservador`, `base` o `favorable`.
6. `getRecursos(codigo?)` — Ficha individual o consolidada de los 22 recursos oficiales UPTC.
7. `consultarUnidadEjecutora(codigo)` — Desglose institucional y regla de exclusión de Unidad `03 - UNISALUD`.

### B. Cálculos Presupuestales, Tesorería y Auditoría (14)
8. `compararVigencias()` — Comparación estructural 2026 vs Proyecto 2027 (Art. 9).
9. `analizarVariaciones()` — Conciliación de las 4 diferencias entre las 3 fuentes CSV y variación bancaria.
10. `calcularIndicadores()` — Ejecución de ingresos, compromisos, pagos, cobertura de nómina y rezago.
11. `estimarCuentasPorPagar()` — Cuentas por Pagar provisionales (`O − P`) diferenciadas por grupo.
12. `estimarReservas()` — Reservas Presupuestales potenciales (`C − O`) verificando `C ≥ O ≥ P`.
13. `detectarRiesgosFinancieros()` — Alertas proactivas P0/P1, fuentes en déficit aislado y 15 validaciones automáticas.
14. `calcularPorcentajeRecaudo(recurso?)` — Porcentaje exacto `Recaudo / Aforo` con protección de denominador cero.
15. `calcularEjecucionPresupuestal()` — Ratios `Compromisos/Apropiación`, `Pagos/Compromisos` y `Pagos/Apropiación`.
16. `calcularVariacionAbsoluta(actual, base)` — Variación monetaria exacta.
17. `calcularVariacionPorcentual(actual, base)` — Variación porcentual segura (retorna `null` si base es 0).
18. `analizarLiquidez()` — Desglose de bancos globales menos convenios (`$22.575,4 M`), inversión (`$28.055,9 M`) y DECEVAL (`$44,2 M`).
19. `analizarEquilibrioPresupuestal()` — Verificación de equilibrio Ingresos vs Gastos explicando `$480 M` SGR R15.
20. `identificarNecesidadReaforo()` — Los 9 recursos con exceso de recaudo materializado (`+$11.512,9 M`).
21. `conciliarPresupuestoTesoreria()` — Puente entre Caja Bancaria Tabla 2 (`$139.541,3 M`) y Caja Teórica (`$136.734,9 M`).
22. `proyectarNomina()` — Nómina diciembre (`$76.000 M` prudencial vs `$74.870,7 M` Tabla 1), descuento CSV 2.1.1 sin doble conteo y brecha `$2.077,3 M`.

### C. Estadística Descriptiva, Inferencial y Econometría (6)
23. `getProyecciones()` — Backtesting por recurso y potencial de Recursos del Balance 2027.
24. `calcularCrecimientoCompuesto(inicial, final, periodos)` — CAGR exacto (%).
25. `detectarDesviaciones()` — Top-5 recursos rezagados y Top-5 con sobre-recaudo frente al aforo.
26. `detectarAnomalias()` — Detección Z-score (`|z| >= 1.45`) sobre la serie mensual de ingresos y pagos.
27. `analizarConcentracionIngresos()` — Índice Herfindahl-Hirschman (`HHI`), clasificación (`BAJA`/`MODERADA`/`ALTA`) y participación Top-3 / Top-5.
28. `calcularEstadisticaDescriptiva()` — Media, mediana, P25/P75/P90, desviación estándar, CV, Pearson `r`, OLS `R²` y **backtesting temporal walk-forward sin fuga futura** comparando `SMA_3`, `SES_035` y `HOLT_ETS` por `MAE`, `RMSE` y `WAPE`.

### D. Simulación y Sensibilidad (5)
29. `proyectarCierreFiscal(escenario)` — Cierre integral al 31-dic por escenario.
30. `simularEscenario(ajusteRecaudoPct, ajusteNominaPct)` — Choques what-if sobre recaudo pendiente y nómina dic.
31. `simularSensibilidadR31(shockRecaudoPct, cuotaVafPct=40)` — Simulador paramétrico de Posgrados (R31) respetando la regla institucional 40% VAF / 60% Programas.
32. `analizarEscenarios()` — Matriz comparativa Conservador vs Base vs Favorable y amplitud de rangos.
33. `ejecutarMonteCarlo(trials=1000)` — Simulación Monte Carlo determinística con semilla fija (`Mulberry32`, semilla `20261231`, 1.000 iteraciones) generando `P10`, `P25`, `P50`, `P75`, `P90`, probabilidad de balance post-rezago positivo e histograma.

### E. Normativa y Comunicación Ejecutiva (5)
34. `consultarNormatividad(consulta)` — Recuperación RAG sobre 10 documentos normativos UPTC (`UPTC-RAG-v4.0-2026.12`).
35. `generarInforme(tipo)` — Catálogo de exportaciones oficiales (PDF, Word 19 secciones, Oficio DP, Excel fórmulas).
36. `generarGrafico(tema)` — Series estructuradas para Recharts (`escenarios`, `rezago`, `reaforos`, `mensual`, `concentracion`).
37. `generarTabla(tema)` — Tablas verificadas listas para UI y exportación.
38. `generarConceptoFinanciero(asunto)` — Genera borrador de Concepto Técnico Financiero en Markdown marcado explícitamente como **BORRADOR SUJETO A VALIDACIÓN INSTITUCIONAL**.
