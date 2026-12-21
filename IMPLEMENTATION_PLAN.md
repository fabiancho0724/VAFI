# IMPLEMENTATION_PLAN.md — Plan de Implementación, Despliegue y Reversión (VAFI GOD MODE)

## 1. Ejecución por Fases (0 a 9)

| Fase | Alcance | Estado | Evidencia Principal |
|---|---|---|---|
| **Fase 0** | Inventario, diagnóstico, rama de respaldo y línea base de bundle | **COMPLETADA** | Rama `vafi-god-mode-upgrade`, baseline `6.96 MB` minificado (`1.22 MB` gzip). |
| **Fase 1** | Corrección de errores críticos P0/P1 (XSS, PII, Drive scope, catálogo R10–R40, token bloat en `server.ts`) | **COMPLETADA** | `server.ts`, `src/lib/auth.ts`, `MultiYearProjectionScreen.tsx`, `centavitoEngine.ts`. |
| **Fase 2** | Optimización de arquitectura y división de código | **COMPLETADA** | `src/App.tsx` (`React.lazy` + `Suspense`), `vite.config.ts` (`manualChunks`). |
| **Fase 3** | Motor financiero centralizado (Fuente Única de Verdad + validación transversal + alertas) | **COMPLETADA** | `src/lib/vafiFinancialTruthEngine.ts`, `cierreFiscal2026Engine.ts`, `derechoPeticionComplementEngine.ts`. |
| **Fase 4** | Evolución cognitiva de Centavito 2.0 (18 herramientas tipadas, RAG normativo, memoria controlada, protocolo 9 partes) | **COMPLETADA** | `src/lib/centavito2CognitiveEngine.ts`. |
| **Fase 5** | Centavito Voice (STT/TTS `es-CO`), widgets dinámicos y análisis seguro de archivos | **COMPLETADA** | `src/lib/centavitoVoiceService.ts`, `src/components/centavito/CentavitoGlobalDrawer.tsx`. |
| **Fase 6** | Modernización UX/UI (búsqueda global funcional, modo oscuro/claro, acceso global a Centavito) | **COMPLETADA** | `src/components/Topnav.tsx`, `src/components/Layout.tsx`, `src/index.css`. |
| **Fase 7** | Optimización de rendimiento y costos IA (`-97,0%` bundle inicial, `-99,7%` tokens por consulta servidor) | **COMPLETADA** | Mediciones reales en `PERFORMANCE_REPORT.md`. |
| **Fase 8** | Seguridad, panel de observabilidad IA y 34 pruebas automatizadas | **COMPLETADA** | `CentavitoAdminObservabilityPanel.tsx`, `test_vafi_cashflow_intelligence.py` (`34/34 OK`). |
| **Fase 9** | Documentación integral (9 entregables) y preparación de despliegue | **COMPLETADA** | Todos los `.md` generados en raíz del repositorio. |

---

## 2. Plan de Despliegue Controlado (Requiere Autorización)

> **Política:** No se ha ejecutado despliegue automático a producción (`vafi.vercel.app`).

1. **Revisión de cambios en rama `vafi-god-mode-upgrade`:**
   ```bash
   git status
   git diff --stat main
   ```
2. **Validación en entorno local / preview con Node.js:**
   ```bash
   npm run lint
   npm run build
   .venv/bin/python -m unittest vafi_cashflow_intelligence.test_vafi_cashflow_intelligence -v
   ```
3. **Configuración de secretos en Vercel (sin exponer en repositorio):**
   - Verificar `GEMINI_API_KEY` únicamente como variable de entorno del servidor en Vercel / entorno Node (nunca con prefijo `VITE_`).
4. **Despliegue en Preview primero:** abrir Pull Request `vafi-god-mode-upgrade` → `main` y validar la URL de preview de Vercel (incluyendo Lighthouse real y prueba de micrófono HTTPS).
5. **Promoción a producción:** solo tras aprobación explícita de VAFI.

---

## 3. Plan de Reversión Segura (Rollback)

Si se detecta cualquier incidencia tras promoción:
- **Reversión inmediata en Vercel:** promover el deployment previo estable desde el panel de Vercel (tiempo estimado < 60 segundos).
- **Reversión en Git:**
  ```bash
  git checkout main
  # O revertir el commit de merge sin reescribir historia:
  git revert -m 1 <merge_commit_sha>
  ```
- **Preservación de datos:** los archivos CSV originales en `public/data/cashflow_intelligence/` no fueron alterados destructivamente; toda capa procesada es reproducible ejecutando `cierre_fiscal_19_exporter.py`.

---

## 4. Riesgos y Asuntos Pendientes para Decisión Institucional
1. **Conciliación bancaria oficial y reporte de obligaciones GOOBI:** necesarios para convertir las estimaciones provisionales de CxP (`$19.651,0 M`) y Reservas (`$14.417,2 M`) en cifras certificadas.
2. **Acto administrativo definitivo del CSU:** indispensable antes de marcar como aprobados los reaforos (`$11.512,9 M`) y la delegación de cierre 2026.
3. **Endurecimiento de `DRAFT_firestore.rules`:** corregir regla `allow get` en `/users/{userId}` antes de desplegar reglas a Firebase producción.
4. **Limpieza opcional de 36 archivos temporales en raíz** (`test*.js`, `*.png` de depuración antigua) tras confirmación del propietario del repositorio.
