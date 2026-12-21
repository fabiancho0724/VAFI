# CHARTS_DOCUMENTATION.md — Documentación de Visualizaciones Financieras (VAFI 3.0)

**Librería estandarizada:** `Recharts 3.8` (sin duplicar librerías gráficas; máxima estabilidad y compatibilidad con el stack React 19 + Vite 6).  
**Total de visualizaciones en la plataforma:** `160` gráficos en `30` archivos, más `ChartContainer` reutilizable con tabla accesible, exportación CSV/PNG y pantalla completa.

---

## 1. Visualizaciones Especializadas del Tablero Ejecutivo (`DashboardScreen.tsx`)

| Gráfico | Tipo | Pregunta Financiera que Responde | Interactividad Implementada | Fuente Verificada |
|---|---|---|---|---|
| **Evolución Mensual Ingresos vs. Compromisos** | `ComposedChart` (Barras + Línea + `ReferenceLine`) | ¿Cómo evoluciona la estacionalidad mensual de ingresos y compromisos y cuál es la brecha mensual? | Activación/desactivación de series (`Ingresos`, `Compromisos`, `Brecha`), clic en mes para cross-filtering global, línea de promedio mensual Ene–Nov, vista Tabla, CSV, PNG y Pantalla Completa | `Ingresos Flujo(1).csv` & `Gastos Flujo(1).csv` |
| **Cascada de Equilibrio Presupuestal (Waterfall)** | `BarChart` apilado con base transparente | ¿Cómo se pasa del Aforo (`$584.147,1M`) al Recaudo (`$565.247,6M`), Disponible Hoy (`$81.493,8M`) y Caja Teórica (`$136.734,9M`)? | Tooltips enriquecidos con signo financiero exacto, vista Tabla, CSV, PNG y Pantalla Completa | `Resumen Hoy.csv` |
| **Mapa de Calor Mensual (Heatmap)** | Grid semántico responsivo 13 columnas | ¿En qué meses se concentran los picos de recaudo (oct/nov) y compromisos (ene `$88,7B`)? | Intensidad proporcional real por magnitud, clic en cualquier celda/mes para filtrar todo el Tablero | `Ingresos Flujo(1).csv` & `Gastos Flujo(1).csv` |
| **Participación por Macro-Categoría** | `PieChart` (Donut interactivo) | ¿Qué peso tiene cada macro-fuente en el recaudo total? | Clic en segmento despliega panel lateral con desglose de recursos y clic en recurso aplica cross-filtering; Tabla, CSV, PNG, Fullscreen | `Resumen Hoy.csv` |
| **Ejecución de Conceptos de Gasto (CCP)** | `ComposedChart` (Apropiación vs. Compromiso + `%` Ejecución) | ¿Cuáles rubros concentran el mayor compromiso y cuál es su porcentaje de ejecución sobre la apropiación? | Filtro por grupo CCP (`2.1.1`..`2.3`), selector `Top 5 / Top 10 / Todos`, Tabla, CSV, PNG y Pantalla Completa | `Gastos Flujo(1).csv` |
| **Gastos de Personal (`2.1.1`)** | Barras horizontales comparativas | ¿Cómo se distribuyen los compromisos laborales entre planta permanente y personal temporal mes a mes? | Filtro multimensual Ene–Dic 2026 sincronizado con el filtro global de recurso y unidad | `Gastos Flujo(1).csv` |

---

## 2. Visualizaciones en Módulos Especializados

- **Inteligencia de Caja (`CierreFiscal2026Charts.tsx`, `YearEndSufficiencyCharts.tsx`, `InstitutionalReportCharts.tsx`):** `31` gráficos de escenarios de cierre, rezago CxP/Reservas, 9 recursos con reaforo, alertas de déficit (`R10.5`, `R16.0`, `R34`) y nómina diciembre.
- **Posgrados R31 (`PosgradosScreen.tsx`):** `26` gráficos de sensibilidad de la regla 40% VAFI, matrículas por facultad y evaluación VAN.
- **Caja Hoy (`CajaHoyScreen.tsx` y subcomponentes):** `24` gráficos de saldos bancarios, evolución mensual y cobertura de obligaciones.
- **Proyecciones y Comparativo (`R20ResourceProjectionSection.tsx`, `PresupuestoComparativoScreen.tsx`, `MultiYearProjectionScreen.tsx`):** `26` gráficos de modelos econométricos, comparativo 2025–2027 y bandas multivigencia.
- **Insights (`InsightsScreen.tsx`):** `2` gráficos en `ChartContainer` (serie mensual 2026 real y comparativo Escenarios 2026 vs. Proyecto 2027).

---

## 3. Reglas de Integridad Visual Aplicadas

- Cero gráficos 3D que distorsionen proporciones.
- Diferenciación explícita entre **ejecución efectiva al corte** y **proyecciones de cierre**.
- Todos los gráficos adaptan grillas, ejes y tooltips en modo claro y oscuro mediante tokens `--vafi-tooltip-*` y overrides `.recharts-*`.
