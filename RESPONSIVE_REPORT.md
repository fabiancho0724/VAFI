# RESPONSIVE_REPORT.md — Reporte de Diseño Adaptativo (VAFI 3.0)

**Fecha:** 21 de diciembre de 2026  
**Breakpoints cubiertos:** `390 px` (móvil), `768 px` (tablet), `1024 px` (portátil compacto), `1280 px` (MacBook), `1440 px` y `1920 px` (escritorio).

---

## 1. Mejoras Estructurales de Responsividad Implementadas

| Componente | Problema previo en pantallas pequeñas | Solución aplicada en VAFI 3.0 |
|---|---|---|
| **`Sidebar.tsx` + `Layout.tsx`** | Barra lateral fija `w-20` (`80px`) permanente en teléfonos (`390px`), reduciendo el contenido útil a `310px` y dependiendo de hover (inusable en pantallas táctiles). | Menú off-canvas en `< 768px` (`-translate-x-full` por defecto) activado mediante botón hamburguesa en `Topnav`, con backdrop oscuro y cierre por clic externo o `Esc`. Contenido usa `pl-0 md:pl-20` (o `md:pl-64` si está fijado). |
| **`Topnav.tsx`** | Barra fija `left-20` en móvil, sin botón de menú y con búsqueda ocultando controles. | `left-0 md:left-20` (o `md:left-64`), botón hamburguesa visible en `< md`, breadcrumbs adaptativos (`hidden sm:flex` / grupo `hidden xl:inline`), píldora de corte con truncado seguro y controles compactos táctiles. |
| **`DashboardScreen.tsx`** | Grillas densas sin soporte adecuado de scroll en mapas/tablas. | KPIs en `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`, filtros cross-filtering en `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`, gráficos en `grid-cols-1 xl:grid-cols-12`, Heatmap y `DataTable` encapsulados en contenedores `overflow-x-auto` con encabezados fijos. |
| **`CentavitoGlobalDrawer.tsx`** | Panel fijo `max-w-xl`. | `w-full max-w-xl` (o `max-w-3xl` expandible en escritorio `sm+`) con controles adaptados y área de chat scrollable independiente. |
| **`CalendarScreen.tsx` / `CoverScreen.tsx`** | Celdas rígidas o grillas de 5 columnas estrechas. | Grillas progresivas `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` y vista alternativa `Lista` en el calendario para lectura cómoda en móviles `390px`. |

---

## 2. Verificación por Resolución Objetivo

| Resolución | Layout Navegación | Grid KPIs / Tarjetas | Tablas y Gráficos | Estado Estructural |
|---|---|---|---|---|
| **1920 px** | Sidebar fijable (`256px`) o colapsado (`80px`) + `max-w-7xl` centrado | 4 columnas KPIs + gráficos `7/5` | Lectura completa sin scroll horizontal | **Verificado en código** |
| **1440 px** | Sidebar + Topnav con breadcrumbs completos y buscador `⌘K` | 4 columnas KPIs + gráficos `7/5` | Lectura completa | **Verificado en código** |
| **1280 px** | Sidebar colapsable (`80px`) + Topnav completo | 4 columnas KPIs (`xl:grid-cols-4`) | Contenedores fluidos `ResponsiveContainer` | **Verificado en código** |
| **1024 px** | Sidebar (`80px`) + buscador `lg:block` | 2 columnas KPIs (`sm:grid-cols-2`) | Apilamiento limpio de gráficos | **Verificado en código** |
| **768 px** | Sidebar colapsable + breadcrumbs | 2 columnas KPIs + 2 columnas filtros | Scroll horizontal controlado en tablas | **Verificado en código** |
| **390 px** | Drawer móvil off-canvas (`w-72`) + `pl-0` contenido a ancho completo | 1 columna KPIs y tarjetas | Contenedor `overflow-x-auto` + vista `Lista` en calendario | **Verificado en código** |

> **Nota transparente de entorno:** Las pruebas en navegador real (capturas automatizadas Playwright en `1920/1440/1280/1024/768/390 px`) no pueden ejecutarse en este contenedor sandbox porque `node`/Chromium no están expuestos; deben correrse en la máquina local o pipeline CI de Vercel tras `npm run build`.
