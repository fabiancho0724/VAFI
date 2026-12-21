# INFORME DE RENDIMIENTO Y OPTIMIZACIÓN — CENTAVITO AI 4.0

**Herramienta de medición:** `esbuild` (`--bundle --splitting --format=esm --minify`) y telemetría determinística de ejecución.

---

## 1. Impacto en Tamaño de Bundle (Antes vs Después)

| Artefacto | VAFI 3.0 (Antes) | VAFI 3.0 + Centavito AI 4.0 (Después) | Variación | Evaluación |
|---|---|---|---|---|
| `main.js` (sin comprimir) | `223.4 KB` | `251.8 KB` | `+28.4 KB` | Incluye Avatar 3D Canvas2D+SVG y modo compacto flotante sin cargar Three.js (`~600 KB` ahorrados) |
| `main.js` (**gzip**) | `67.7 KB` | **`78.3 KB`** | `+10.6 KB` | Excelente (<100 KB gzip en entrada inicial) |
| `AssistantScreen` (lazy chunk) | — | **`24.0 KB`** | Lazy-loaded | Carga bajo demanda únicamente al abrir Modo Inmersivo |
| `CentavitoGlobalDrawer` (lazy chunk) | Lazy-loaded | Lazy-loaded | 0 KB al inicio | Carga únicamente al pulsar Centavito o `Alt+C` |
| `server.ts` compilado (`.mjs`) | `14.8 KB` | **`22.3 KB`** | `+7.5 KB` | Incluye `/api/tts` (5 proveedores), `/api/ai/status` y `validateOrigin` |
| Tiempo de compilación SPA (`esbuild`) | `~200 ms` | **`180 ms`** | Óptimo | Cero errores TypeScript/JSX |

## 2. Optimizaciones de Latencia, CPU y Costos
1. **Latencia determinística sub-10 ms:** las 38 herramientas financieras, el backtesting walk-forward y la simulación Monte Carlo (`N = 1.000`) se ejecutan localmente en cliente en pocos milisegundos con **\$0 costo externo de tokens**.
2. **Caché contextual (TTL 3 min cliente / 5 min servidor):** evita recomputar consultas repetidas en el mismo módulo y vigencia (`CACHE_CONTEXTUAL`, latencia `1 ms`).
3. **Chunking oracional para TTS (`splitIntoSpeechChunks`):** reduce drásticamente el tiempo al primer audio (TTFA) y permite barge-in instantáneo en el primer límite de paquete/oración.
4. **Ahorro energético del Avatar 3D:** pasa automáticamente a estado `sleep` tras 90 segundos de inactividad, detiene `requestAnimationFrame` al desmontar y desactiva animación continua cuando `prefers-reduced-motion: reduce` o `static_2d` está activo.
5. **Contexto compacto en servidor:** mantiene la optimización de índice estructurado (`~3 KB` vs `960 KB` de CSV crudos, >99% ahorro de tokens cuando se activa LLM híbrido).
