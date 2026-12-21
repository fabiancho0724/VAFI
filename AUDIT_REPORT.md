# AUDIT_REPORT.md — Auditoría Integral VAFI GOD MODE (UPTC)

**Fecha de auditoría:** 21 de diciembre de 2026  
**Rama de trabajo segura:** `vafi-god-mode-upgrade` (punto de recuperación intacto en `main` commit `2cb2d43`)  
**Stack real identificado:** React 19 + TypeScript 5.8 + Vite 6.2 + Tailwind CSS 4 + Recharts 3.8 + SheetJS (`xlsx`) + Firebase 12.13 + Express 4.21 (`server.ts`) + `@google/genai` 1.29 + Motor Analítico Python 3 (`.venv`, `Decimal`, ReportLab, python-docx, XlsxWriter).

---

## 1. Inventario de Hallazgos Clasificados (P0 – P4) y Estado de Corrección

| ID | Criticidad | Módulo / Archivo | Hallazgo Detectado | Estado |
|---|---|---|---|---|
| **AUD-01** | **P0** | `server.ts` | Carga indiscriminada de hasta 960 KB (~240.000 tokens) de 8 CSV crudos en `systemInstruction` en cada solicitud a `/api/chat`. | **CORREGIDO** — Reemplazado por índice estructurado compacto (~2,8 KB, >99,7% reducción de tokens). |
| **AUD-02** | **P0** | `server.ts` y `src/lib/centavitoEngine.ts` | Desalineación grave del catálogo de recursos UPTC (`R31`, `R33`, `R20`, `R16.0`, `R12`, `R21` intercambiados) y cifras obsoletas de agosto ($43.370 M / $2.200 M) frente a `Resumen Hoy.csv`. | **CORREGIDO** — Homologado al 100% con `Resumen Hoy.csv` y Estatuto UPTC; creada fuente única de verdad (`vafiFinancialTruthEngine.ts`). |
| **AUD-03** | **P0** | `src/App.tsx` y `vite.config.ts` | Importación síncrona de las 20 pantallas y datasets JSON (2,6 MB + 6,4 MB), generando un bundle inicial de **6,96 MB minificado (1,22 MB gzip)**. | **CORREGIDO** — `React.lazy` + `Suspense` en todas las rutas y `manualChunks` en Vite: bundle inicial reducido a **214,2 KB minificado (65,0 KB gzip, -97,0%)**. |
| **AUD-04** | **P1** | `server.ts` | Ausencia de cabeceras de seguridad HTTP, sin rate-limiting en `/api/chat`, límite de payload excesivo (20 MB), sin detector de prompt injection y exposición de `error.message` interno. | **CORREGIDO** — Endurecimiento HTTP, rate limiter 30 req/min por IP, límite 2 MB, filtro anti-prompt-injection y respuestas de error sanitizadas. |
| **AUD-05** | **P1** | `src/screens/MultiYearProjectionScreen.tsx` | Uso de `dangerouslySetInnerHTML` en línea 951 para negrillas Markdown (vector XSS). | **CORREGIDO** — Reemplazado por renderizado React seguro sin HTML inyectado. |
| **AUD-06** | **P1** | `src/lib/auth.ts` | Alcance OAuth excesivo (`drive` completo lectura/escritura) y registro de PII (`email`, `uid`) en consola/errores Firestore. | **CORREGIDO** — Restringido a `drive.readonly` y eliminada exposición de PII en logs y excepciones. |
| **AUD-07** | **P1** | `src/components/Topnav.tsx` | Búsqueda global sin controlador (UI inoperante) y fecha de corte por defecto desactualizada (`31 de Agosto de 2026`). | **CORREGIDO** — Búsqueda global funcional sobre módulos y recursos, fecha de corte actualizada, toggle Modo Oscuro/Claro y botón rápido a Centavito 2.0. |
| **AUD-08** | **P1** | `DRAFT_firestore.rules` | Regla `allow get: if isSignedIn() && isValidId(userId)` permite lectura transversal de perfiles de otros usuarios (IDOR). | **DOCUMENTADO (PENDIENTE)** — Ver `SECURITY_REPORT.md`; requiere autorización y revisión mediante especialista antes de despliegue a producción Firestore. |
| **AUD-09** | **P2** | Raíz del repositorio | 36 archivos temporales de prueba (`test*.js`, `cell_*.png`, `row_*.png`) en la raíz del repositorio. | **DOCUMENTADO** — Conservados para no alterar historial previo sin autorización de limpieza; listados para archivado en fase de despliegue. |
| **AUD-10** | **P2** | `src/screens/ExecutiveReportScreen.tsx:180` | Uso de `element.innerHTML` en ventana de impresión local. | **DOCUMENTADO** — Riesgo bajo al operar únicamente sobre DOM propio para impresión, pero se recomienda migrar a `@media print` nativo. |
| **AUD-11** | **P3** | `src/data/historicalGastos.json` (6,4 MB) | Dataset histórico estático voluminoso cargado en la pantalla `HistoricalScreen` (ahora diferido por code-splitting). | **MITIGADO** — Aislado en chunk diferido; oportunidad P4 de paginación/compresión desde API. |
| **AUD-12** | **P4** | Ecosistema IA | Evolución de Centavito hacia copiloto contextual con 18 herramientas determinísticas, RAG normativo, Voz STT/TTS, widgets dinámicos y panel de observabilidad. | **IMPLEMENTADO** — Centavito 2.0 activo globalmente desde `Layout.tsx` y administrable en `SettingsScreen.tsx`. |

---

## 2. Conciliación Financiera Transversal Verificada (3 Fuentes CSV)
- **Controles `Resumen Hoy.csv` (22 recursos, fila consolidada excluida):** Recaudo `$565.247,6 M`, Aforo `$584.147,1 M`, Compromisos `$483.753,7 M`, Pagos `$428.512,7 M`, Compromisos pendientes (`C−P`) `$55.241,0 M`, Caja teórica (`Rec−Pag`) `$136.734,9 M`.
- **Diferencias explicadas sin maquillaje:** `$480,0 M` (100% `PRESUPUESTO - SGR` R15), `$376,24 M` (`R31` + `R33`), `$27.926,3 M` ex-UNISALUD (`Recursos del Balance 1.2.10.*` `$27.956,6 M` + reclasificación `R32 ↔ R33`), `$406,14 M` (`Gastos Flujo(1).csv` = compromisos, no pagos).
- **UNISALUD excluido y conciliado:** 1 registro (`03 - UNISALUD`, `$4.554.705,00` en agosto, R31).
- **Derecho de Petición (Oficio 2 dic 2026, Numeral 11):** Conciliación neta de 4 componentes sin duplicar Comprobante 3550 (`$15.701,04 M`) = `+$10.483,57 M` (caja exigible diciembre) / `+$7.488,74 M` (integral con aportes enero 2027).
