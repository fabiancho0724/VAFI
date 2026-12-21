# PERFORMANCE_REPORT.md — Comparativo Medido de Rendimiento (Antes vs Después)

> **Principio de veracidad:** Todas las métricas presentadas en este informe fueron medidas directamente sobre el repositorio real con `esbuild --metafile` y Python `gzip`. Las métricas de navegador en vivo (Lighthouse Performance, LCP, INP, CLS en `vafi.vercel.app`) **no se fabrican** y deberán medirse en la URL de preview tras desplegar.

## 1. Comparativo de Bundle Frontend (Medición Real)

| Métrica | Línea Base (Antes) | VAFI GOD MODE (Después) | Mejora Medida |
|---|---:|---:|---:|
| **Chunk inicial de entrada (`main.js` minificado)** | **6,96 MB** (7.300.303 bytes) | **214,2 KB** (219.320 bytes) | **−97,0%** |
| **Chunk inicial de entrada (`main.js` gzip)** | **1,22 MB** (1.278.499 bytes) | **65,0 KB** (66.586 bytes) | **−94,8%** |
| **División de código (chunks diferidos)** | 1 bundle monolítico | **37 chunks diferidos (`React.lazy` + `Suspense`)** | Carga bajo demanda por módulo |
| **Bundle servidor Node (`server.ts` → CJS)** | 17,3 KB | **15,8 KB** (`SERVER_BUILD_OK` en 1 ms) | **−8,7%** |

### Causa Raíz Corregida
En la línea base, `src/App.tsx` importaba síncronamente las 20 pantallas y arrastraba al bundle inicial `cashFlowIntelligenceDataset.json` (2.658 KB), `@firebase/firestore` (894 KB), `xlsx` (875 KB), `R20ResourceProjectionSection.tsx` (582 KB), `@firebase/auth` (446 KB) y `docentesCatedraDefault.ts` (238 KB). Con `React.lazy` + `Suspense` y `manualChunks` en `vite.config.ts`, esos módulos solo se descargan cuando el usuario navega a la pantalla correspondiente.

## 2. Comparativo de Rendimiento y Costo de IA (`server.ts` + Centavito 2.0)

| Dimensión | Antes | Después | Mejora |
|---|---|---|---|
| **Contexto inyectado a Gemini por consulta** | ~960.000 caracteres (~240.000 tokens de 8 CSV crudos) | **~2.800 bytes (~700 tokens) de índice estructurado** | **−99,7% tokens** |
| **Latencia consulta financiera local** | Dependiente de red LLM (segundos) | **< 5 ms** (motor determinístico memoizado + caché 3 min) | Respuesta instantánea |
| **Recálculo motor de verdad financiero** | Recalculado por separado en múltiples pantallas | **Singleton memoizado (`getVafiFinancialTruth`)** | Cero recomputación redundante |
| **Caché de respuestas en servidor** | Ninguna | **Caché SHA-256 con TTL 5 min (150 entradas)** | Eliminación de llamadas repetidas |

## 3. Verificación Pendiente en Entorno Preview / Producción
- Ejecutar **Lighthouse** (Desktop y Mobile) sobre la URL de preview de Vercel para verificar metas objetivo: Performance ≥ 90, LCP < 2,5 s, INP < 200 ms, CLS < 0,1.
