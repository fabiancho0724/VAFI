# CHANGELOG.md — Registro de Cambios VAFI

## [4.2.0 / VAFI 3.0 — Visual & Functional God Mode] — 2026-12-21 (Rama `vafi-god-mode-upgrade`)

### Tablero Ejecutivo e Integridad Financiera
- **Reconstrucción completa del Tablero (`src/screens/DashboardScreen.tsx`):** migrado desde CSVs obsoletos de octubre (que duplicaban la fila de totales) hacia las **3 fuentes oficiales de Diciembre 2026** (`Resumen Hoy.csv`, `Ingresos Flujo(1).csv`, `Gastos Flujo(1).csv`, excluyendo `03 - UNISALUD`) + `presupuestoInicial2026.json`.
- **Cifras conciliadas al peso:** Aforo `$584.147,1 M`, Recaudo `$565.247,6 M` (`96,8%`), Apropiación `$585.003,3 M`, Compromiso `$483.753,7 M`, Pago Efectivo `$428.512,7 M`, Pendientes `C−P` `$55.241,0 M`, Disponible Hoy `$81.493,8 M`, Caja Teórica `$136.734,9 M`, Recursos del Balance `$27.956,6 M`.
- **Centro BI interactivo:** 8 `KpiCard` clicables, cross-filtering global de 4 dimensiones (Macro-Categoría, 22 Recursos, Unidad Ejecutora, Mes), Evolución Mensual con toggles de series, Cascada Presupuestal (Waterfall), Mapa de Calor Mensual (Heatmap), `DataTable` interactiva de 22 recursos (búsqueda, orden, columnas configurables, exportación CSV/Excel), drill-down jerárquico 3 niveles, gráfico de conceptos CCP reactivado y Gastos de Personal `2.1.1` Ene–Dic 2026.

### Sistema de Diseño, Modo Claro y Accesibilidad (WCAG 2.2 AA)
- **Design Tokens (`src/index.css`):** paleta semántica financiera (`--vafi-positive`, `--vafi-negative`, `--vafi-warning`, `--vafi-info`, `--vafi-ai`, `--vafi-gold`), `.num-tabular`, cobertura completa de `html[data-theme="light"]`, `:focus-visible`, `@media (prefers-reduced-motion: reduce)` y `.skip-link`.
- **UI Kit reutilizable (`src/components/ui/`):** creados `KpiCard.tsx`, `ChartContainer.tsx` (alternancia Gráfico/Tabla accesible, exportación CSV/PNG y Pantalla Completa), `DataTable.tsx` (CSV + Excel) y `StateView.tsx` (loading/empty/error/stale/restricted).

### Navegación, Rutas y Eliminación de 100 % de Controles Inertes
- **Enrutamiento (`src/App.tsx`):** habilitadas las `24` rutas completas (incorporadas `multiyear` e `insights` en `React.lazy`), sincronización con hash de URL, historial del navegador y `document.title`.
- **Navegación moderna (`Sidebar.tsx`, `Topnav.tsx`, `Layout.tsx`):** 5 grupos lógicos, pin persistente en escritorio, drawer off-canvas en móviles (`< 768px`), breadcrumbs, buscador global `⌘K` y atajo `Alt+C` para Centavito.
- **Portada (`CoverScreen.tsx`):** reemplazo de cifras estáticas de agosto y ejemplo ficticio R32 por carga ligera en vivo de `Resumen Hoy.csv` (Dic 2026), tarjetas `<button>` accesibles y toggle de tema.
- **Calendario Fiscal (`CalendarScreen.tsx`), Insights (`InsightsScreen.tsx`) y Configuración (`SettingsScreen.tsx`):** reparados los `10` botones inertes detectados en auditoría, eliminados datos ficticios 2024 y simulación SIAF, añadida exportación `.ICS` y CSV, perfil persistente y diagnóstico real de fuentes/API.
- **Mapeo de recursos (`src/lib/resourceMapper.ts`):** añadidos explícitamente `10.3`, `15`, `16.1` y `16.2`.

### Copiloto Centavito 2.0 Contextual
- **`CentavitoGlobalDrawer.tsx`:** sugerencias contextuales dinámicas por módulo activo, botones de Copiar respuesta, Exportar análisis `.md`, Regenerar, Limpiar conversación, panel expandible (`max-w-xl`/`max-w-3xl`), `role="dialog"` y cierre por `Esc`.

### Pruebas y Documentación VAFI 3.0
- **Suite QA ampliada a 40 pruebas (`40/40 OK` en `0,506 s`):** verifican `0` rutas rotas, `0` botones muertos (`506/506`), `0` enlaces `href="#"`, `0` datos ficticios 2024 y `0` regresiones financieras.
- **Documentación generada:** `VISUAL_AUDIT.md`, `DESIGN_SYSTEM.md`, `FUNCTIONALITY_MATRIX.md`, `BUTTON_AUDIT.md`, `CHARTS_DOCUMENTATION.md`, `RESPONSIVE_REPORT.md`, `ACCESSIBILITY_REPORT.md`, `QA_REPORT.md`, `PERFORMANCE_REPORT.md` y `CHANGELOG.md`.

---

## [4.1.0-god-mode] — 2026-12-21 (Rama `vafi-god-mode-upgrade`)

### Seguridad y Gobernanza
- **Eliminación de XSS (`src/screens/MultiYearProjectionScreen.tsx`):** reemplazado `dangerouslySetInnerHTML` por renderizado seguro de componentes React.
- **Mínimo privilegio OAuth y privacidad (`src/lib/auth.ts`):** cambiado alcance Google Drive a `drive.readonly` y eliminada exposición de `email`/`uid` en logs y excepciones de Firestore.
- **Endurecimiento de `server.ts`:** cabeceras HTTP de seguridad, rate-limiter (30 req/min por IP en `/api/chat`), límite JSON `2mb`, detector anti-prompt-injection, caché TTL 5 min, enrutamiento inteligente Gemini Flash/Lite y endpoints `/api/health` y `/api/ai/telemetry`.
- **Reducción >99,7% de tokens en servidor:** índice financiero compacto (~2,8 KB) alimentado desde el motor auditado de Cierre Fiscal 2026.

### Motor Financiero Centralizado e Integridad Presupuestal
- **Motor de verdad única (`src/lib/vafiFinancialTruthEngine.ts`):** 15 dimensiones financieras, 6 validaciones transversales (`XM-01`–`XM-06`) y 6 alertas proactivas.
- **Complemento Derecho de Petición (Oficio 2 dic 2026):** `derechoPeticionComplementEngine.ts`, `DerechoPeticionComplementoPanel.tsx` y `derecho_peticion_2dic_exporter.py`.

### Centavito 2.0 — Copiloto Cognitivo, Voz y Observabilidad
- 18 herramientas determinísticas tipadas, RAG normativo UPTC, memoria controlada, voz STT/TTS `es-CO` y panel de observabilidad en `SettingsScreen.tsx`.
