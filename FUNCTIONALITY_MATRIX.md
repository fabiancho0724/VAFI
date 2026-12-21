# FUNCTIONALITY_MATRIX.md — Matriz Completa de Rutas y Módulos (VAFI 3.0)

**Cobertura verificada:** `24 / 24` rutas activas en `src/App.tsx` (`0` rutas rotas, verificado en `test_35`).

| # | Ruta (`#hash`) | Pantalla / Componente | Grupo en Navegación | Estado Funcional | Exportación / Acciones Clave |
|---|---|---|---|---|---|
| 1 | `cover` | `CoverScreen.tsx` | Portada | **Verificado** | KPIs en vivo `Resumen Hoy.csv`, 17 accesos a módulos, demo real R32, toggle tema |
| 2 | `dashboard` | `DashboardScreen.tsx` | Ejecutivo & Caja | **Verificado** | 8 `KpiCard`, cross-filtering 4D, Evolución mensual, Waterfall, Heatmap, `DataTable` 22 recursos (CSV/XLSX), Drill-down 3 niveles, 2.1.1 Ene–Dic |
| 3 | `inteligencia-caja` | `CashFlowIntelligenceScreen.tsx` | Ejecutivo & Caja | **Verificado** | Motor Cierre Fiscal 2026 (Secciones A–H), simulador 14 parámetros, 15 validaciones, carga CSV en vivo |
| 4 | `caja-hoy` | `CajaHoyScreen.tsx` | Ejecutivo & Caja | **Verificado** | Conciliación presupuestal y 85 cuentas bancarias, detalle ejecutivo y fuentes |
| 5 | `cashflow` | `CashFlowScreen.tsx` | Ejecutivo & Caja | **Verificado** | Flujo de caja histórico y tesorería mensual |
| 6 | `tesoreria` | `CashFlowScreen.tsx` (`tab=tesoreria`) | Ejecutivo & Caja | **Verificado** | Vista directa de conciliación de tesorería |
| 7 | `informe-flujo-caja` | `CashFlowIntelligenceScreen.tsx` (`tab=t13_informe`) | Ejecutivo & Caja | **Verificado** | Informe Institucional + Complemento Derecho de Petición (16 numerales, Numeral 11) |
| 8 | `presupuesto` | `BudgetScreen.tsx` | Presupuesto & Proyección | **Verificado** | Consulta presupuestal de ingresos, apropiaciones y rubros |
| 9 | `presupuesto-comparativo` | `PresupuestoComparativoScreen.tsx` | Presupuesto & Proyección | **Verificado** | Comparativo 2025–2026–Proyecto 2027 (`$523.290 M` sin UNISALUD), carga CSV y exportación |
| 10 | `predictive` | `PredictiveScreen.tsx` | Presupuesto & Proyección | **Verificado** | Proyecciones econométricas, R10.5 Gratuidad, R20 y escenarios |
| 11 | `multiyear` | `MultiYearProjectionScreen.tsx` | Presupuesto & Proyección | **Verificado (Ruta restaurada)** | Proyección multivigencia 1–20 años con indexadores IPC e ICES DANE (sin XSS) |
| 12 | `poa` | `PoaScreen.tsx` | Presupuesto & Proyección | **Verificado** | Plan Operativo Anual 2026, filtros multi-criterio y disponibilidad |
| 13 | `historical` | `HistoricalScreen.tsx` | Presupuesto & Proyección | **Verificado** | Series históricas de ingresos y gastos |
| 14 | `nomina` | `NominaScreen.tsx` | Personal & Académico | **Verificado** | Liquidaciones de nómina y desagregación 2.1.1 |
| 15 | `posgrados` | `PosgradosScreen.tsx` | Personal & Académico | **Verificado** | Sensibilidad Recurso 31 (Regla 40% VAFI), programas y VAN |
| 16 | `catedra` | `HorasCatedraScreen.tsx` | Personal & Académico | **Verificado** | Simulador escalafón Acuerdo 015 de 2009 y costos docentes |
| 17 | `budget` | `ProgramCostingScreen.tsx` | Personal & Académico | **Verificado** | Costeo de programas académicos y punto de equilibrio |
| 18 | `informe-gerencial` | `ExecutiveReportScreen.tsx` | Informes & Planeación | **Verificado** | Informe ejecutivo imprimible para Consejo Superior |
| 19 | `insights` | `InsightsScreen.tsx` | Informes & Planeación | **Verificado (Reconstruido)** | 6 alertas proactivas reales, serie 2026 vs 2027, exportación CSV |
| 20 | `reports` | `ExportReportScreen.tsx` | Informes & Planeación | **Verificado** | Generación y exportación de reportes consolidados |
| 21 | `calendar` | `CalendarScreen.tsx` | Informes & Planeación | **Verificado (Reconstruido)** | Calendario fiscal interactivo 2026–2027, vista Mes/Lista y exportación `.ICS` |
| 22 | `assistant` | `AssistantScreen.tsx` | Copiloto & Admin | **Verificado** | Vista completa de Centavito IA |
| 23 | `repository` | `RepositoryScreen.tsx` | Copiloto & Admin | **Verificado** | Integración Google Drive (`drive.readonly` mínimo privilegio) |
| 24 | `settings` | `SettingsScreen.tsx` | Copiloto & Admin | **Verificado** | Carga CSV, fecha de corte, perfil local, diagnóstico real de fuentes y Observabilidad IA |
