# BUTTON_AUDIT.md — Auditoría Integral de Botones y Controles Interactivos

**Resultado automatizado (`test_36_zero_dead_buttons_and_zero_dead_hash_links`):**
- **Total de botones `<button>` auditados en `src/**/*.tsx`:** `506`
- **Botones sin evento asociado (`onClick`, `onMouseDown`, `type="submit"`):** **`0` (100 % funcionales)**
- **Enlaces muertos (`href="#"` sin acción):** **`0`**
- **Handlers vacíos (`onClick={() => {}}`):** **`0`**

---

## 1. Inventario de Botones Inertes Detectados en Auditoría Inicial y Corregidos

| # | Archivo | Línea inicial | Control detectado | Problema inicial | Corrección aplicada | Estado |
|---|---|---|---|---|---|---|
| 1 | `src/screens/CalendarScreen.tsx` | L20 | `<ChevronLeft />` (Mes anterior) | Sin `onClick` ni `aria-label` | Conectado a `goPrevMonth()` con `aria-label="Mes anterior"` | **ACTIVO** |
| 2 | `src/screens/CalendarScreen.tsx` | L21 | `<ChevronRight />` (Mes siguiente) | Sin `onClick` ni `aria-label` | Conectado a `goNextMonth()` con `aria-label="Mes siguiente"` | **ACTIVO** |
| 3 | `src/screens/CalendarScreen.tsx` | L25 | Pestaña `Mes` | Sin `onClick` ni estado | Conectado a `setViewMode('month')` | **ACTIVO** |
| 4 | `src/screens/CalendarScreen.tsx` | L26 | Pestaña `Semana` | Sin `onClick` ni estado | Reemplazado por vista funcional `Lista (8)` conectada a `setViewMode('list')` | **ACTIVO** |
| 5 | `src/screens/CalendarScreen.tsx` | L104 | `Generar Alerta Automática →` | Sin `onClick` | Conectado a `onNavigate('inteligencia-caja')` + botón real `Exportar .ICS` | **ACTIVO** |
| 6 | `src/screens/InsightsScreen.tsx` | L31 | `Exportar Datos` | Sin `onClick` | Conectado a `handleExportAlertsCSV()` (descarga CSV UTF-8 BOM real) | **ACTIVO** |
| 7 | `src/screens/InsightsScreen.tsx` | L35 | `Nuevo Modelo` | Sin `onClick` | Reemplazado por `Abrir Simulador Cierre 2026` conectado a `onNavigate('inteligencia-caja')` | **ACTIVO** |
| 8 | `src/screens/InsightsScreen.tsx` | L87 | `Proyecciones a Corto Plazo` | Sin `onClick` | Conectado a `setHorizon('corto')` (serie mensual real 2026) | **ACTIVO** |
| 9 | `src/screens/InsightsScreen.tsx` | L88 | `Proyecciones a Largo Plazo` | Sin `onClick` | Conectado a `setHorizon('mediano')` (escenarios Cierre 2026 vs Proyecto 2027) | **ACTIVO** |
| 10 | `src/screens/SettingsScreen.tsx` | L453 | `Sincronizar Ahora` (Tab 4 SIAF) | Sin `onClick` y estado simulado | Reemplazado por `Verificar Fuentes Ahora` conectado a `handleRunSourceDiagnostic()` (verifica `/api/health` y las 3 fuentes CSV reales) | **ACTIVO** |
| 11 | `src/screens/DashboardScreen.tsx` | L459 (pre-actualización) | Botón icono `<Filter />` en cabecera | Sin `onClick` | Reemplazado por accesos reales `Cierre Fiscal 2026`, `Proyecto 2027` y `Restablecer filtros` | **ACTIVO** |

---

## 2. Nuevos Controles Interactivos Incorporados en VAFI 3.0

- **Navegación (`Sidebar` y `Topnav`):** Pin/Contraer sidebar (`vafi_sidebarPinned`), Menú hamburguesa móvil, Breadcrumbs interactivos, Buscador global `⌘K`, Toggle Claro/Oscuro (`vafi_theme`) y acceso `Alt+C` a Centavito.
- **Tablero (`DashboardScreen`):** 8 `KpiCard` clicables, 4 selectores de cross-filtering global, breadcrumb de drill-down multinivel, toggles de series en Evolución Mensual, clic en meses del Heatmap y filas de la `DataTable`, exportación CSV/Excel/PNG y vista pantalla completa/tabla accesible en `ChartContainer`.
- **Centavito (`CentavitoGlobalDrawer`):** Sugerencias contextuales por módulo, Copiar respuesta, Exportar análisis `.md`, Regenerar respuesta, Limpiar conversación y expandir ancho del panel.
