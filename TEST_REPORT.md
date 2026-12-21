# TEST_REPORT.md — Resultados Verificados de Pruebas Automatizadas

**Fecha de ejecución:** 21 de diciembre de 2026  
**Suite ejecutada:** `.venv/bin/python -m unittest vafi_cashflow_intelligence.test_vafi_cashflow_intelligence -v`  
**Resultado global:** **34 / 34 pruebas aprobadas (100% PASS) en 0,736 s — 0 fallos, 0 errores, 0 regresiones.**

---

## 1. Cobertura por Bloque Funcional

| Bloque de Pruebas | Tests | Estado | Cobertura Verificada |
|---|---:|---|---|
| **ETL, Parser COP y Motor Base (`TestVafiCashFlowIntelligence`)** | `test_01` – `test_13` (13) | **13/13 OK** | Formato COP/negativos, controles exactos, exclusión de subtotales, preservación códigos texto (`10.0`, `10.1`, `16.0`), divisiones por cero, saldo bancario nunca asumido en cero, columnas futuras automáticas, guardrail ARIMA, exclusión UNISALUD e integridad 29-oct. |
| **Suficiencia y Serie 12 Meses (`TestYearEndSufficiency2026`)** | `test_14` – `test_20` (7) | **7/7 OK** | Serie Ene–Dic, brecha SGR `$480 M`, nómina `$76.000 M` sin doble conteo (`$69,97 M`), brecha `2.1.1` (`$2.077,3 M`), reaforos, tabla Q4 y entregables PDF/DOCX/XLSX. |
| **Cierre Fiscal 3 Fuentes & Rezago (`TestCierreFiscal3Fuentes2026`)** | `test_21` – `test_26` (6) | **6/6 OK** | Controles `Resumen Hoy.csv` (22 recursos, fila total excluida), 4 puentes de conciliación (`$480 M`, `$376,24 M`, `$27.956,6 M`, `$406,14 M`), 9 recursos reaforo (`$11.512,9 M`), alertas `R10.5`/`R16.0`/`R34`, identidades `C ≥ O ≥ P` y `Rezago = CxP + Reservas = C − P`, 15 validaciones automáticas (0 fallos bloqueantes) y entregables 19 secciones. |
| **VAFI GOD MODE: Seguridad, Escenarios Límite y Derecho de Petición (`TestVafiGodModeAuditAndSecurity`)** | `test_27` – `test_34` (8) | **8/8 OK** | Rechazo limpio de CSV incompleto (`test_27`), bordes nulo/vacío/negativo COP (`test_28`), conciliación Numeral 11 sin duplicar Comprobante 3550 (`test_29`), endurecimiento `server.ts` sin CSV crudos (`test_30`), eliminación de XSS y alcance `drive.readonly` (`test_31`), verificación de las 18 herramientas + RAG + Voz en Centavito 2.0 (`test_32`), verificación de code-splitting `React.lazy` en `App.tsx` (`test_33`) y entregables Oficio 2-dic (`test_34`). |

---

## 2. Verificación de Compilación y Empaquetado (Frontend + Servidor)
- **Frontend SPA con Code Splitting (`esbuild src/main.tsx --bundle --splitting --minify`):** `0` errores, `0` advertencias; `main.js` = `214,2 KB` minificado (`65,0 KB` gzip) + `37` chunks diferidos.
- **Servidor Express (`esbuild server.ts --bundle --platform=node --format=cjs`):** `SERVER_BUILD_OK` (`15,8 KB`, 0 errores).
- **Nota de entorno sandbox:** el binario global `node` no se encuentra expuesto en `PATH` del sandbox (solo el binario nativo ARM64 `esbuild` y Python `.venv`), por lo cual se recomienda ejecutar adicionalmente `npm run lint` (`tsc --noEmit`) y `npm run build` (`vite build`) en la máquina local/CI de Vercel antes de fusionar a `main`.
