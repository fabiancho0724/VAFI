# DESIGN_SYSTEM.md — Sistema de Diseño Institucional VAFI 3.0 (UPTC)

## 1. Filosofía e Identidad Visual

VAFI 3.0 combina la identidad institucional de la **Universidad Pedagógica y Tecnológica de Colombia (UPTC)** (dorado institucional y estructura sobria) con principios de **Business Intelligence financiero empresarial**: alta legibilidad numérica (`tabular-nums`), jerarquía clara, densidad controlada y adaptación completa a modo oscuro y modo claro con meta **WCAG 2.2 AA**.

---

## 2. Design Tokens Centralizados (`src/index.css`)

### 2.1. Paleta Cromática y Semántica Financiera

| Token CSS | Modo Oscuro | Modo Claro | Uso Semántico Obligatorio |
|---|---|---|---|
| `--vafi-gold` | `#ffcc29` | `#d97706` | Acento institucional UPTC, foco activo, recaudo destacado |
| `--vafi-positive` | `#4ade80` | `#047857` | Comportamiento financiero favorable verificado (cobertura, superávit conciliado) |
| `--vafi-negative` | `#fb7185` | `#be123c` | Riesgo crítico, déficit de disponibilidad por fuente (`R10.5`, `R16.0`, `R34`) |
| `--vafi-warning` | `#fbbf24` | `#b45309` | Advertencias operativas, reaforos pendientes de aprobación CSU, rezago |
| `--vafi-info` | `#38bdf8` | `#0369a1` | Información presupuestal base, comparaciones, apropiaciones y pagos |
| `--vafi-ai` | `#a78bfa` | `#6d28d9` | Centavito 2.0, proyecciones estadísticas y recursos del balance |
| `--vafi-neutral` | `#94a3b8` | `#475569` | Datos históricos, metadatos secundarios y referencias |

> **Regla de accesibilidad semántica:** Ningún estado financiero depende exclusivamente del color; todos los indicadores combinan **etiqueta textual + icono + magnitud numérica**.

### 2.2. Tipografía y Numeración Financiera
- **Principal / Display:** `Inter`, `system-ui`, `sans-serif`.
- **Numérica y Metadatos:** `JetBrains Mono`, `ui-monospace`, acompañada de `.num-tabular` (`font-variant-numeric: tabular-nums`) para alineación vertical en tablas y tarjetas KPI.

### 2.3. Radios, Superficies, Sombras y Movimiento
- Tarjetas: `.glass-card` (`border-radius: 20px–28px`, sombra `--vafi-shadow-card`, borde `--vafi-border`).
- Controles: `0.75rem` (`rounded-xl`), foco global visible `:focus-visible` (`2px solid var(--vafi-focus)`, `outline-offset: 2px`).
- Movimiento reducido: `@media (prefers-reduced-motion: reduce)` reduce duraciones a `0.01ms` automáticamente.

---

## 3. Catálogo de Componentes Reutilizables (`src/components/ui/`)

| Componente | Archivo | Capacidades Incluidas |
|---|---|---|
| **`KpiCard`** | `src/components/ui/KpiCard.tsx` | Valor principal, unidad monetaria, barra de progreso opcional, etiqueta semántica con icono, fuente/corte, estado activo y clic interactivo (drill-down o navegación). |
| **`ChartContainer`** | `src/components/ui/ChartContainer.tsx` | Cabecera con pregunta financiera, fuente/corte, **alternancia Gráfico ↔ Tabla Accesible**, exportación **CSV (UTF-8 BOM)**, exportación **PNG HD (SVG→Canvas)** y **Pantalla Completa** con cierre `Esc`. |
| **`DataTable`** | `src/components/ui/DataTable.tsx` | Búsqueda instantánea, ordenamiento asc/desc (`aria-sort`), selector de columnas visibles, encabezados y totales dinámicos fijos, paginación, clic en fila para cross-filtering y exportación **CSV + Excel (.xlsx)**. |
| **`StateView`** | `src/components/ui/StateView.tsx` | Estados estandarizados: `loading` (skeleton shimmer `.vafi-skeleton`), `empty`, `error` (con acción de reintento), `stale` (datos desactualizados) y `restricted` (permisos). |
