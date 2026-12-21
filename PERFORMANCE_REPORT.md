# PERFORMANCE_REPORT.md — Comparativo Medido de Rendimiento (VAFI 3.0)

> **Principio de veracidad:** Todas las métricas presentadas fueron medidas directamente sobre el repositorio real con `esbuild` nativo ARM64 y Python `gzip`. Las métricas de navegador en vivo (Lighthouse Performance, LCP, INP, CLS en `vafi.vercel.app`) **no se fabrican** y deberán medirse en la URL de preview tras desplegar.

## 1. Comparativo de Bundle Frontend y Servidor (Medición Real)

| Métrica | Línea Base Original | VAFI 4.1 (God Mode) | **VAFI 3.0 (Visual & Functional)** | Variación vs. Línea Base |
|---|---:|---:|---:|---:|
| **Chunk inicial (`main.js` minificado)** | **6,96 MB** (7.300.303 B) | 214,2 KB (219.320 B) | **223,4 KB** (228.782 B) | **−96,8%** |
| **Chunk inicial (`main.js` gzip)** | **1,22 MB** (1.278.499 B) | 65,0 KB (66.586 B) | **67,7 KB** (69.292 B) | **−94,5%** |
| **Chunks diferidos (`React.lazy`)** | 1 bundle monolítico | 37 chunks | **40 chunks diferidos** (incluye `multiyear`, `insights`, UI kit) | Carga bajo demanda por ruta |
| **Bundle servidor Node (`server.cjs`)** | 17,3 KB | 15,8 KB | **15,8 KB** (16.225 B) | **−8,7%** |

### Optimización Clave Aplicada en VAFI 3.0
- **`CoverScreen.tsx` desacoplado del dataset de 2,7 MB:** En lugar de importar síncronamente `cashFlowIntelligenceDataset.json` en la portada, `CoverScreen.tsx` consulta de forma asíncrona y ligera `Resumen Hoy.csv` (`3,9 KB`) con constantes conciliadas de respaldo, manteniendo `main.js` en **67,7 KB gzip** incluso tras añadir los nuevos controles y pantallas.
- **Reutilización sin duplicar dependencias:** Todas las visualizaciones nuevas (Waterfall, Evolución Mensual, Heatmap, `DataTable` con Excel) utilizan las librerías ya instaladas (`recharts`, `xlsx`, `papaparse`, `lucide-react`), agregando **0 dependencias nuevas** a `package.json`.
- **Memoización sistemática:** `useMemo` en todos los agregados de `DashboardScreen` (KPIs, serie mensual, Waterfall, 22 recursos, 5 grupos CCP, conceptos y 2.1.1) y `DataTable` (búsqueda + ordenamiento + paginación).

## 2. Verificación Pendiente en Preview / Producción
- Medir **Lighthouse** (Desktop y Mobile) en URL de preview de Vercel para validar metas objetivo: Performance ≥ 90, LCP < 2,5 s, INP < 200 ms, CLS < 0,1.
