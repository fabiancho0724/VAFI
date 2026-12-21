# ACCESSIBILITY_REPORT.md — Informe de Accesibilidad (Objetivo WCAG 2.2 AA)

**Fecha:** 21 de diciembre de 2026  
**Estándar objetivo:** W3C WCAG 2.2 Nivel AA  
**Validación automatizada:** `test_36`, `test_37`, `test_40` (verificadas en `test_vafi_cashflow_intelligence.py`).

---

## 1. Controles de Accesibilidad Implementados en VAFI 3.0

| Criterio WCAG 2.2 AA | Implementación en VAFI 3.0 | Evidencia en Código |
|---|---|---|
| **2.4.1 Omitir bloques (Bypass Blocks)** | Enlace `.skip-link` («Saltar al contenido principal») apuntando a `<main id="vafi-main-content" tabIndex={-1}>`. | `src/components/Layout.tsx`, `src/index.css` |
| **2.4.7 Foco visible (Focus Visible)** | Regla global `:where(button, a, input, select, textarea, [tabindex]):focus-visible` con contorno de `2px solid var(--vafi-focus)` y `outline-offset: 2px`. | `src/index.css` |
| **2.1.1 Teclado (Keyboard)** | Tarjetas de módulos en `CoverScreen` migradas de `<div onClick>` a `<button type="button">`; atajos `⌘K`/`Ctrl+K` (buscador), `Alt+C` (Centavito) y `Esc` (cierre de modales, pantalla completa, drawer móvil y Centavito). | `CoverScreen.tsx`, `Topnav.tsx`, `Layout.tsx`, `ChartContainer.tsx`, `CentavitoGlobalDrawer.tsx` |
| **1.4.1 Uso del color (Use of Color)** | Todos los estados financieros en `KpiCard` y `DataTable` combinan color semántico + icono + etiqueta textual (`Déficit Disp.`, `Reaforo Req.`, `Equilibrado`). | `src/components/ui/KpiCard.tsx`, `DashboardScreen.tsx` |
| **1.4.3 Contraste mínimo (Contrast)** | Tokens diferenciados para Modo Oscuro y Modo Claro (`#b45309`, `#047857`, `#be123c`, `#0369a1`, `#0f172a` sobre `#ffffff`/`#f1f5f9`), eliminando texto blanco/amarillo claro ilegible en modo claro. | `src/index.css` |
| **1.1.1 Alternativas textuales / Datos** | `ChartContainer` incorpora botón de alternancia **Gráfico ↔ Tabla Accesible** (`<table>` semántica con `<thead>`, `<th>` y valores tabulares) para todos los gráficos del Tablero e Insights. | `src/components/ui/ChartContainer.tsx` |
| **4.1.2 Nombre, rol y valor (ARIA)** | `aria-label` en botones de iconos, `aria-current="page"` en ítem activo del `Sidebar`, `aria-sort` en encabezados ordenables de `DataTable`, `role="dialog"` + `aria-modal="true"` en modales/Centavito, `role="status"` / `role="alert"` en `StateView`. | `Sidebar.tsx`, `DataTable.tsx`, `StateView.tsx`, `CentavitoGlobalDrawer.tsx` |
| **2.3.3 Movimiento reducido** | `@media (prefers-reduced-motion: reduce)` desactiva transiciones y animaciones no esenciales respetando la configuración del sistema operativo. | `src/index.css` |

---

## 2. Verificaciones Pendientes en Navegador Real

- Ejecutar auditoría **axe-core / Lighthouse Accessibility** sobre la URL de preview de Vercel en modo claro y modo oscuro para confirmar puntaje ≥ 95 y validar contraste puntual en pantallas heredadas (`PosgradosScreen`, `CajaHoyScreen`, `HorasCatedraScreen`).
