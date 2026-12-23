# VAFI NEXT GENERATION — Documentación del Sistema Visual, Arquitectura de Portada y Reporte de Auditoría

**Institución:** Universidad Pedagógica y Tecnológica de Colombia (UPTC) — Vicerrectoría Administrativa y Financiera  
**Versión:** `4.2.0` (`VAFI — Financial Intelligence Platform`)  
**Rama de desarrollo:** `vafi-god-mode-upgrade`  

---

## 1. Resumen Ejecutivo y Comparación Antes vs. Después

| Dimensión | Portada anterior (v3.0) | Nueva portada VAFI Next Generation (v4.2) |
|---|---|---|
| **Visual principal del Hero** | Imagen estática genérica (`/financial_hero.png`) con cifras en dólares y textos en inglés (`Revenue Growth $1,450.3K`). | **Financial Intelligence Core** interactivo conectado a los 22 recursos reales de `Resumen Hoy.csv`, con cambio de vigencia (`2026 Corte Dic` / `2027 Proyecto`), filtro por recurso, gauge circular, cadena presupuestal y vista tabular accesible. |
| **Identidad y logotipo** | Escudo blanco de la UPTC invisible sobre encabezado blanco en modo claro. | Escudo protegido dentro de insignia institucional `.vafi-brand-badge` con contraste verificado en modo claro y oscuro, acompañado de identidad **VAFI — Financial Intelligence Platform**. |
| **Navegación del encabezado** | 5 enlaces planos sin buscador ni notificaciones. | Header compacto y persistente con menús desplegables funcionales (*Inteligencia y Caja*, *Presupuesto y Proyecciones*, *Posgrados 360°*), buscador global `Cmd/Ctrl + K` (`CommandPalette`), centro de notificaciones conectado a alertas reales, selector de tema **Claro / Oscuro / Auto (SO)** y menú móvil. |
| **Indicadores financieros** | 4 tarjetas estáticas en una sola fila sin definición ni diferenciación conceptual. | **Centro de Control de Indicadores** con 7 tarjetas interactivas (`Aforo Vigente`, `Recaudo Efectivo`, `Compromisos`, `Pagos Efectivos`, `Cuentas por Pagar`, `Disponible Hoy`, `Caja Teórica`), sparklines, barras de progreso y panel exploratorio con los 5 recursos impulsores y enlace directo a **Caja HOY** (85 cuentas bancarias). |
| **Ecosistema de módulos** | Lista plana de 17 tarjetas sin filtros ni métricas contextuales. | Ecosistema Bento filtrable por dominio y búsqueda instantánea cubriendo los **23 módulos reales** (incluyendo **Posgrados 360°**), estado de disponibilidad e indicadores destacados. |
| **Centavito IA en portada** | Cuadro estático de demostración de texto (referenciaba Centavito 2.0 / 18 herramientas). | **Centavito 4.0 Protagonista Interactivo** con avatar animado original (`CentavitoAvatar`, 9 estados), barra de consulta en vivo conectada al motor determinístico de **50 herramientas** (carga diferida), 8 consultas sugeridas, micrófono y lectura por voz femenina estrictamente *opt-in*, historial de sesión y navegación contextual. |
| **Inteligencia proactiva** | Inexistente en portada. | **Centavito Insights** con 6 hallazgos automáticos verificables y filtro epistémico (*Hecho observado*, *Inferencia analítica*, *Escenario proyectado*), cada uno con sus 6 campos obligatorios. |
| **Transparencia y lenguaje** | Usaba expresiones absolutas (*"verificado al peso"*, *"en tiempo real"*). | Sección **Transparencia, Procedencia y Calidad de Datos** con 3 validaciones aritméticas, exclusión explícita de UNISALUD, frecuencia de actualización periódica por archivos CSV, botón de recarga y manejo de error/reintento. |
| **Temas (Claro / Oscuro / Auto)** | Parpadeo al cargar (sin bootstrap en `index.html`) y paneles internos oscuros con texto oscuro en modo claro. | Script anti-FOUC en `index.html`, soporte `light / dark / system`, cobertura auditada del 100% de fondos oscuros y textos claros (`test_58`). |

---

## 2. Sistema de Diseño y Componentes Reutilizables

### Paleta cromática (`src/index.css`)
- **Modo oscuro:** fondo principal `#080C14`, contenedores `#101827` / `#172132`, amarillo institucional `#FFC400`, texto `#F8FAFC` / `#94A3B8`, verde `#10B981`, azul `#38BDF8`, rojo `#EF4444`.
- **Modo claro:** fondo `#F5F7FA`, superficies `#FFFFFF` / `#F8FAFC`, texto `#101828` / `#475569`, amarillo institucional `#FFC400` con dorado de texto `#A66A00` / `#B45309`, bordes `rgba(15, 23, 42, 0.14)`.
- **Tipografía:** `Plus Jakarta Sans` (display), `Inter` (interfaz), `JetBrains Mono` con `font-variant-numeric: tabular-nums` (cifras y códigos).

### Catálogo de componentes creados
- [`src/lib/theme.ts`](file:///Users/fabiancely/Documents/Programacion/VAFI/src/lib/theme.ts): gestor centralizado de temas `light | dark | system` con escucha de `prefers-color-scheme`.
- [`src/lib/coverDataService.ts`](file:///Users/fabiancely/Documents/Programacion/VAFI/src/lib/coverDataService.ts): servicio de carga y validación de los 22 recursos de `Resumen Hoy.csv`, controles de calidad y generador de los 6 hallazgos proactivos.
- [`src/components/cover/CoverPrimitives.tsx`](file:///Users/fabiancely/Documents/Programacion/VAFI/src/components/cover/CoverPrimitives.tsx): `FinancialStatusBadge`, `FinancialSparkline`, `FinancialMetricCard`, `InteractiveModuleCard`, `InsightCard`, `DataSourceStatus`, `ThemeSwitcher`, `CommandPalette`.
- [`src/components/cover/FinancialIntelligenceCore.tsx`](file:///Users/fabiancely/Documents/Programacion/VAFI/src/components/cover/FinancialIntelligenceCore.tsx): núcleo financiero interactivo.
- [`src/components/cover/CoverCentavitoHero.tsx`](file:///Users/fabiancely/Documents/Programacion/VAFI/src/components/cover/CoverCentavitoHero.tsx): asistente conversacional Centavito 4.0 integrado con carga diferida del motor cognitivo y servicio de voz.
- [`src/screens/CoverScreen.tsx`](file:///Users/fabiancely/Documents/Programacion/VAFI/src/screens/CoverScreen.tsx): portada institucional completa.

---

## 3. Resultados de Pruebas, Rendimiento y Accesibilidad

- **Suite automatizada QA (`test_01` a `test_61`):** **61/61 pruebas aprobadas en `0,715 s`** (`0` rutas rotas en `test_35`, `0` botones muertos ni enlaces `href="#"` en `test_36`, `0` importaciones faltantes de `React` en `test_57`, **100% cobertura de modo claro** en `test_58`, verificación integral de portada y 22 recursos en `test_59`–`test_61`).
- **Compilación de producción (`esbuild` JSX automático + minificación):**
  - Bundle cliente: `232 ms`, `0` errores. Entrada inicial `main.js`: **`326,6 KB` raw / `96,5 KB` gzip** (motor cognitivo de 50 herramientas y servicio de voz cargados de forma diferida al interactuar, sin penalizar la carga inicial).
  - Bundle servidor (`server.ts`): `1 ms`, `22,3 KB`, `0` errores.
- **Accesibilidad (WCAG 2.2 AA):** `lang="es"` en `index.html`, enlace `skip-link`, foco visible `:focus-visible`, etiquetas `aria-label` / `aria-expanded` / `aria-pressed` / `role="tablist"` / `role="radiogroup"` / `role="dialog"`, vista tabular alternativa en `FinancialIntelligenceCore`, estados semánticos con ícono + texto (nunca solo color), respeto estricto de `prefers-reduced-motion`, micrófono y audio desactivados por defecto.

---

## 4. Registro de Limitaciones Pendientes

1. **Medición real de Lighthouse (LCP/INP/CLS) y capturas en navegador en vivo:** El entorno de ejecución actual es un sandbox sin servidor Chromium/Node global; las métricas reales de Core Web Vitals y la revisión visual en resoluciones `375 / 390 / 768 / 1024 / 1440 / 1920 px` deben ejecutarse tras iniciar `npm run dev` o `npm run preview` en el entorno local o en el preview de Vercel.
2. **Saldo bancario en portada:** Por gobernanza de fuentes, la portada expone `Caja Teórica` y `Disponible Hoy` desde `Resumen Hoy.csv` y remite expresamente al módulo **Caja HOY** para conciliar los extractos de las 85 cuentas bancarias.
3. **Autenticación y perfil de usuario en encabezado:** El acceso público a la portada muestra exclusivamente agregados presupuestales institucionales autorizados; el flujo OAuth con Google Drive permanece encapsulado en el módulo `Repositorio` (`drive.readonly`).
