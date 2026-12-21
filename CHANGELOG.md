# CHANGELOG.md — Registro de Cambios VAFI GOD MODE

## [4.1.0-god-mode] — 2026-12-21 (Rama `vafi-god-mode-upgrade`)

### Seguridad y Gobernanza
- **Eliminación de XSS (`src/screens/MultiYearProjectionScreen.tsx`):** reemplazado `dangerouslySetInnerHTML` por renderizado seguro de componentes React.
- **Mínimo privilegio OAuth y privacidad (`src/lib/auth.ts`):** cambiado alcance Google Drive a `drive.readonly` y eliminada exposición de `email`/`uid` en logs y excepciones de Firestore.
- **Endurecimiento de `server.ts`:** añadidas cabeceras HTTP de seguridad, rate-limiter (30 req/min por IP en `/api/chat`), límite JSON `2mb`, detector anti-prompt-injection, caché TTL 5 min, enrutamiento inteligente Gemini Flash/Lite y endpoints `/api/health` y `/api/ai/telemetry`.
- **Reducción >99,7% de tokens en servidor:** eliminada inyección de 960 KB de CSV crudos por consulta; sustituida por índice financiero compacto (~2,8 KB) alimentado desde el motor auditado de Cierre Fiscal 2026.

### Motor Financiero Centralizado e Integridad Presupuestal
- **Nuevo motor de verdad única (`src/lib/vafiFinancialTruthEngine.ts`):** centraliza las 15 dimensiones financieras, 6 validaciones transversales entre módulos (`XM-01`–`XM-06`) y 6 alertas financieras proactivas con evidencia, magnitud y recomendación técnica.
- **Corrección de catálogo de recursos (`server.ts` y `src/lib/centavitoEngine.ts`):** homologados `R31` (Posgrados), `R33` (Convenios con derechos), `R20` (Recursos Propios), `R16.0` (Aportes Inversión), `R12` (Estampillas Otras Universidades) y `R21` (Devolución IVA) con `Resumen Hoy.csv`.
- **Complemento Derecho de Petición (Oficio 2 dic 2026):** añadidos `derechoPeticionComplementEngine.ts`, `DerechoPeticionComplementoPanel.tsx` y `derecho_peticion_2dic_exporter.py` respondiendo los 16 numerales (con foco en Numerales 5, 10 y 11, Comprobante 3550 sin doble conteo e incidencia Art. 9 Presupuesto 2027).

### Centavito 2.0 — Copiloto Cognitivo, Voz y Observabilidad
- **Arquitectura cognitiva (`src/lib/centavito2CognitiveEngine.ts`):** 18 herramientas determinísticas tipadas, base normativa RAG de 7 cuerpos normativos UPTC, memoria conversacional configurable y eliminable, protocolo de respuesta de 9 partes con etiquetas epistémicas, navegador de acciones seguras (solo lectura) e inspector seguro de archivos (`.csv`/`.txt`/`.json` ≤ 2 MB).
- **Centavito Voice (`src/lib/centavitoVoiceService.ts`):** STT/TTS nativo `es-CO` mediante Web Speech API sin activación automática del micrófono, con transcripción en vivo, silencio, interrupción, control de velocidad, selector de voz en español y modo solo texto.
- **Cajón global contextual (`src/components/centavito/CentavitoGlobalDrawer.tsx`):** accesible desde todas las pantallas de VAFI con KPIs, tablas, gráficos Recharts y alertas interactivas.
- **Panel administrativo de IA (`src/components/centavito/CentavitoAdminObservabilityPanel.tsx`):** integrado en `SettingsScreen.tsx` (Tab 5) con métricas de consultas, latencia, tokens ahorrados, costos, bloqueos de seguridad y switches de configuración.

### Rendimiento y UX/UI
- **Code-splitting total (`src/App.tsx` y `vite.config.ts`):** 20 pantallas en `React.lazy` + `Suspense` y `manualChunks` → reducción del chunk inicial de **6,96 MB a 214,2 KB (-97,0% minificado; -94,8% gzip)** en 37 chunks diferidos.
- **Modernización `Topnav.tsx` e `index.css`:** búsqueda global funcional sobre módulos y recursos, fecha de corte actualizada, toggle Modo Oscuro/Claro accesible y botón rápido a Centavito 2.0.

### Pruebas y Documentación
- **Pruebas automatizadas:** ampliada suite a **34 pruebas unitarias** (`34/34 OK` en `0,736 s`).
- **Documentación entregada:** `AUDIT_REPORT.md`, `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `CENTAVITO_AI.md`, `VOICE_SETUP.md`, `SECURITY_REPORT.md`, `PERFORMANCE_REPORT.md`, `TEST_REPORT.md` y `CHANGELOG.md`.
