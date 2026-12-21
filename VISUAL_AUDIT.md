# VISUAL_AUDIT.md — Auditoría Visual y Funcional Integral (VAFI 3.0)

**Fecha de auditoría:** 21 de diciembre de 2026  
**Entidad:** Universidad Pedagógica y Tecnológica de Colombia (UPTC) — Vicerrectoría Administrativa y Financiera (VAFI)  
**Rama segura / punto de recuperación:** Rama `vafi-god-mode-upgrade` (commit base `9196043`; recuperación intacta en `main` commit `2cb2d43`)  
**Alcance inspeccionado:** 92 archivos TypeScript/TSX (`60` `.tsx`, `32` `.ts`), `24` rutas, `506` controles `<button>`, `160` gráficos Recharts y `166` tablas.

---

## 1. Resumen Ejecutivo de Hallazgos Corregidos

1. **Integridad de datos en Tablero y Portada (P0):** El Tablero (`DashboardScreen.tsx`) consumía CSVs obsoletos de octubre con doble conteo por fila de totales; la Portada (`CoverScreen.tsx`) mostraba cifras estáticas de agosto (`$387.794 M`) y un ejemplo ficticio de `R32-Extensión` (`$87.508,6 M`). Ambos fueron migrados a las **3 fuentes oficiales de Diciembre 2026** (`Resumen Hoy.csv`, `Ingresos Flujo(1).csv`, `Gastos Flujo(1).csv`, excl. UNISALUD).
2. **Rutas rotas eliminadas (P0):** `CoverScreen` enlazaba `multiyear` sin ruta en `App.tsx`, e `InsightsScreen` no estaba enrutada. Se habilitaron las `24` rutas completas con sincronización de URL hash (`#dashboard`, `#inteligencia-caja`, etc.), historial del navegador y `document.title`.
3. **100 % de controles activos (P0):** Se eliminaron los `10` botones inertes detectados (`5` en `CalendarScreen`, `4` en `InsightsScreen`, `1` en `SettingsScreen`) y se reemplazó la simulación estática de conexión SIAF (`Hoy 08:00 AM`) por un diagnóstico real de endpoints y fuentes CSV.
4. **Sistema de diseño y Modo Claro completo (P1):** Se centralizaron los tokens institucionales UPTC y semánticos financieros en `src/index.css` con cobertura integral de `html[data-theme="light"]`, `:focus-visible`, `@media (prefers-reduced-motion: reduce)` y `.skip-link`.
5. **Navegación moderna y responsive (P1):** Menú lateral agrupado en 5 categorías con estado fijable persistido y drawer off-canvas en móviles (`< 768px`), liberando 100 % del ancho en teléfonos (`390px`), además de breadcrumbs y buscador global `⌘K`.

---

## 2. Matriz de Auditoría Visual y Funcional (Obligatoria)

| Módulo | Componente | Funcionalidad esperada | Estado inicial | Problema detectado | Solución aplicada | Prueba realizada | Estado final |
|---|---|---|---|---|---|---|---|
| **Enrutamiento** | `src/App.tsx` | Resolver 100 % de módulos con lazy loading e historial | Parcial | Faltaban rutas `multiyear` e `insights`; sin sincronización de hash/título | Agregados `MultiYearProjectionScreen` e `InsightsScreen` en `React.lazy`, `VALID_SCREENS`, sync hash y `document.title` | `test_33`, `test_35` + bundle `esbuild` (40 chunks) | **RESUELTO** |
| **Portada** | `src/screens/CoverScreen.tsx` | Mostrar KPIs reales, módulos accesibles y demo verídica | Defectuoso | Cifras estáticas de agosto (`$387.794M`), ejemplo ficticio R32 (`$87.508,6M`), tarjetas `<div onClick>` | Carga ligera en vivo de `Resumen Hoy.csv`, cifras reales Dic 2026 (`$565.247,6M`), tarjetas `<button>` y toggle tema | `test_35`, `test_36`, `test_39` + `main.js` 223,4 KB | **RESUELTO** |
| **Tablero Ejecutivo** | `src/screens/DashboardScreen.tsx` | Centro BI con KPIs interactivos, drill-down, cross-filtering y tablas | Crítico | CSVs oct con doble conteo (`$1.009.567M`), gráfico operaciones vacío (`[]`), nómina solo hasta ago | Reescritura sobre 3 fuentes Dic 2026, 8 `KpiCard`, Waterfall, Evolución mensual, Heatmap, `DataTable` 22 recursos y 2.1.1 Ene–Dic | `test_36`, `test_38` + conciliación Python al peso | **RESUELTO** |
| **Sistema de Diseño** | `src/index.css` y `src/components/ui/*` | Tokens centralizados, modo claro/oscuro y primitives BI | Incompleto | Modo claro dejaba fondos oscuros/textos ilegibles; sin `reduced-motion`, sin UI kit reutilizable | Tokens `--vafi-*`, cobertura total `data-theme="light"`, `KpiCard`, `ChartContainer`, `DataTable`, `StateView` | `test_37` + verificación CSS/bundle | **RESUELTO** |
| **Navegación** | `Sidebar.tsx`, `Topnav.tsx`, `Layout.tsx` | Menú agrupado, móvil off-canvas, breadcrumbs y `⌘K` | Básico | Sidebar ocupaba 80px fijos en móvil; 18 iconos planos sin grupos; sin breadcrumbs ni `skip-link` | 5 grupos lógicos, pin persistente, drawer móvil `<768px`, breadcrumbs, `⌘K`, `Alt+C` y `.skip-link` | `test_35`, `test_36`, `test_37` | **RESUELTO** |
| **Calendario Fiscal** | `src/screens/CalendarScreen.tsx` | Calendario fiscal UPTC interactivo 2026–2027 | Inoperante | 5 botones sin `onClick` y datos estáticos de «Mayo 2024» | Navegación mensual real, vista Mes/Lista, hitos 2026–2027 con enlaces a módulos y exportación `.ICS` | `test_36`, `test_39` | **RESUELTO** |
| **Insights IA** | `src/screens/InsightsScreen.tsx` | Alertas proactivas reales y comparación de horizontes | Inoperante | 4 botones sin `onClick` y serie ficticia de «Cierre 2024» | Conectado a `getVafiFinancialTruth()`, 6 alertas reales, selector Corto/Mediano plazo y exportación CSV | `test_35`, `test_36`, `test_39` | **RESUELTO** |
| **Configuración** | `src/screens/SettingsScreen.tsx` | Preferencias de perfil y diagnóstico real de fuentes | Parcial / Mock | Botón «Sincronizar Ahora» inerte y texto simulado «Conectado • Hoy 08:00 AM» | Perfil persistido en `localStorage`, diagnóstico real `HEAD` a las 3 fuentes + `/api/health` y aviso transparente ERP | `test_36`, `test_39` | **RESUELTO** |
| **Copiloto IA** | `CentavitoGlobalDrawer.tsx` | Asistente contextual con exportación y accesibilidad | Bueno | Sugerencias fijas no dependían del módulo; sin copiar/exportar/regenerar ni `role="dialog"` | `getContextualPrompts(screen)`, Copiar, Exportar `.md`, Regenerar, Limpiar, ancho expandible y `Escape` | `test_36`, `test_40` | **RESUELTO** |
| **Mapeo Recursos** | `src/lib/resourceMapper.ts` | Clasificar los 22 recursos oficiales UPTC | Parcial | Faltaban códigos explícitos `10.3`, `15`, `16.1`, `16.2` | Incorporados en `getRecursoEquivalence` y `getMacroCategoriaRecurso` | `test_21`–`test_26` + bundle | **RESUELTO** |

---

## 3. Riesgos Pendientes y Verificación en Vivo Recomendada

- **Capturas y Lighthouse en navegador real:** En este entorno sandbox no está expuesto `node`/`Playwright`, por lo cual las pruebas de layout visual en navegador (1920/1440/1280/1024/768/390 px) y Lighthouse deben ejecutarse localmente o en la URL de preview de Vercel antes de fusionar a `main`.
- **Integración ERP SIAF/SIIF directa:** Documentada explícitamente en `SettingsScreen` como dependiente de credenciales institucionales y gateway VPN (sin simular conexiones ficticias).
