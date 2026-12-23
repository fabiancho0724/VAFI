# CHANGELOG — VAFI / CENTAVITO AI 4.0

## [4.2.0] — VAFI NEXT GENERATION (Portada Institucional, Financial Intelligence Core y Modo Claro WCAG 2.2 AA)
*Rama: `vafi-god-mode-upgrade`.*

### Añadido
- **Nueva Portada `VAFI — Financial Intelligence Platform` (`src/screens/CoverScreen.tsx`):** transformación completa de la portada institucional con encabezado adaptativo, menús desplegables funcionales, buscador global `Cmd/Ctrl + K` (`CommandPalette`), centro de notificaciones conectado a alertas reales, selector de tema **Claro / Oscuro / Automático (SO)** y menú móvil.
- **Financial Intelligence Core (`src/components/cover/FinancialIntelligenceCore.tsx`):** sustituye la imagen financiera estática genérica (`/financial_hero.png`) por un núcleo financiero interactivo conectado a los 22 recursos reales de `Resumen Hoy.csv` (sin UNISALUD), con cambio de vigencia (`2026 Corte Dic` / `2027 Proyecto`), filtro por recurso, gauge circular, cadena presupuestal y vista tabular accesible.
- **Centro de Control de Indicadores Financieros y Componentes Reutilizables (`src/components/cover/CoverPrimitives.tsx`, `src/lib/coverDataService.ts`):** 7 tarjetas KPI interactivas diferenciando Aforo, Recaudo, Compromisos, Pagos, CxP, Disponible Hoy y Caja Teórica (remitiendo explícitamente a **Caja HOY** para saldo bancario de 85 cuentas), panel exploratorio de impulsores, ecosistema filtrable de los 23 módulos reales, **Centavito Insights** con 6 hallazgos proactivos clasificados (*Hecho / Inferencia / Proyección*) y sección **Transparencia y Calidad de Datos**.
- **Centavito 4.0 Protagonista en Portada (`src/components/cover/CoverCentavitoHero.tsx`):** avatar animado original (`CentavitoAvatar`), barra de consulta conectada mediante carga diferida al motor de 50 herramientas, 8 consultas sugeridas, micrófono y voz femenina estrictamente *opt-in*, historial de sesión y navegación contextual.
- **Sistema de Temas Sin Parpadeo (`src/lib/theme.ts`, `index.html`, `src/index.css`):** script anti-FOUC en `index.html`, `lang="es"`, fuentes `Plus Jakarta Sans` / `Inter` / `JetBrains Mono`, sincronización en `App.tsx` y `Topnav.tsx`, y cobertura auditada del 100% de fondos oscuros, gradientes, textos, formularios y tooltips Recharts en modo claro.
- **Documentación y Pruebas QA:** reporte completo en `VAFI_NEXTGEN_PORTADA_DOCUMENTACION_Y_AUDITORIA.md` y 5 nuevas pruebas automatizadas (`test_57`–`test_61`, total **61/61 PASS**).

### Corregido
- **Vista Multivigencia (`src/screens/MultiYearProjectionScreen.tsx`):** corregido error en tiempo de ejecución `Can't find variable: React` causado por `<React.Fragment>` sin importación default de `React`.

## [4.1.0] — VAFI POSGRADOS 360° (Laboratorio de Simulación e Inteligencia Financiera)
*Rama: `vafi-god-mode-upgrade`.*

### Añadido
- **Nuevo módulo principal `Simulador de Posgrados` (`#simulador-posgrados`):** integrado en `App.tsx`, `Sidebar.tsx`, `Topnav.tsx` y `CentavitoGlobalDrawer.tsx` preservando intacto el módulo previo `PosgradosScreen.tsx`.
- **Motor Financiero Auditable (`src/lib/posgrados360/financialEngine.ts`):** VBCI (`0,90 × PVI` y Matriz 2026 + convergencia bienal Especializaciones), VCAP ponderado (`20/20/30/30`, límites `[0,80 ; 2,50]`, baremo 1–5 y alerta de cobertura de costos), Simulador Individual de Matrícula con las 9 excepciones académicas y fraccionamiento 60/40, IAEP con normalización y piso mínimo IPC (ref. 2022 `6,228%` y 2026 `8,011%`), Sostenibilidad R31 con Costeo ABC sin doble conteo (`45,5%` vs `54,5%`), Punto de Equilibrio por Créditos con semáforo, y Evaluación Financiera VAN 2027–2030 separando Estrés Estático vs Costeo Dinámico ABC (TIR honesta "No aplicable" cuando `I₀ = $0`).
- **Motor Estadístico y Optimización (`src/lib/posgrados360/analyticsEngine.ts`):** Análisis observacional puro (`<10`, `10–15`, `>15`), Contrafactual histórico (4 magnitudes, 4 cr terminación, tope configurable 15 cr, prorrateo doble programa, FHP jerárquico), Elasticidad (`ε = -1,19`) con curvas precio-demanda/recaudo, Monte Carlo de **20.000 iteraciones** consolidando cada año antes de percentiles, Proyección Multivigencia 1–20 años (nominal/real, SMLMV vs Créditos vs Transición), Optimizador multivariable con Frontera de Pareto, 12 escenarios preconfigurados y diagrama Tornado.
- **ETL, Gobernanza y Reportes (`dataPipeline.ts`, `reportExporter.ts`):** importación CSV/XLSX/JSON con anonimización automática de estudiantes, reporte de calidad, rollback en 1 clic, 3 plantillas descargables, RBAC de 5 roles, registro inmutable de corridas y generación de informes de 16 secciones para 7 audiencias UPTC (PDF, Excel multi-hoja, CSV, JSON).
- **Integración Centavito IA:** añadidas 12 herramientas determinísticas especializadas de Posgrados 360° en `centavito2CognitiveEngine.ts` (catálogo total ampliado a 50 herramientas).
- **Tablero Ejecutivo (`DashboardScreen.tsx`):** restauración transversal de valores iniciales 2026 de Ingresos (`$489.266,9 M`) y Gastos (`$488.993,0 M` vía `src/data/gastosInicial2026.json`).
- **Pruebas y Documentación:** 7 nuevas pruebas (`test_50`–`test_56`, total 56/56 PASS incluyendo los 5 casos exactos de referencia) y 4 documentos técnicos completos de Posgrados 360°.

## [4.0.0] — CENTAVITO AI 4.0 (JARVIS Financial Intelligence Edition)
*Rama: `vafi-god-mode-upgrade` (pendiente de revisión y autorización para despliegue a `main`).*

### Añadido
- **Normalizador de Pronunciación Financiera Colombiana (`src/lib/centavitoSpeechNormalizer.ts`):** convierte cifras COP completas, millones, porcentajes con ceros decimales, códigos de recurso (`R10.1`, `R10.5`, `R31`), rubros CCP (`2.1.1`), siglas institucionales (`UPTC`, `CSU`, `SGR`, `CxP`, `MEN`) y fechas a español natural; resume tablas extensas y divide en fragmentos oracionales para baja latencia.
- **Motor Vocal Femenino Multi-Proveedor (`src/lib/centavitoVoiceService.ts`):** integración con `/api/tts` neuronal + respaldo automático con ranking de voces femeninas `es-CO`/`LatAm` en Web Speech API, análisis de amplitud Web Audio `AnalyserNode` para Lip Sync, barge-in inmediato, anti-eco, conversación continua opt-in, control de volumen/velocidad y repetición de última respuesta.
- **Personaje Original Centavito 3D (`src/components/centavito/CentavitoAvatar.tsx`):** avatar original de moneda dorada futurista UPTC con máquina de 9 estados reales (`idle`, `listening`, `understanding`, `analyzing`, `speaking`, `positive`, `alert`, `error`, `sleep`), sincronización labial reactiva al audio, soporte automático `prefers-reduced-motion` y modo SVG 2D ligero.
- **Motor Estadístico y Econométrico (`src/lib/centavitoStatsEngine.ts`):** estadística descriptiva completa, correlación de Pearson y regresión OLS, backtesting temporal walk-forward sin fuga de datos futuros (`SMA_3`, `SES_035`, `HOLT_ETS` con `MAE`/`RMSE`/`WAPE`), simulación Monte Carlo reproducible (`N=1.000`, semilla fija `Mulberry32`), anomalías Z-score, índice HHI de concentración de ingresos y simulador de sensibilidad de Posgrados (`R31`, regla 40% VAF / 60% Programas).
- **Arquitectura Cognitiva de 5 Capas y 38 Herramientas (`src/lib/centavito2CognitiveEngine.ts`):** ampliación de 18 a 38 herramientas determinísticas tipadas (`CENTAVITO_TOOL_CATALOG`), RAG normativo versionado `UPTC-RAG-v4.0-2026.12` (10 documentos incluyendo Acuerdo 007/2022, Reforma Art. 86 Ley 30/ICES y Ley 30 Art. 92 IVA), memoria multinivel aislada por usuario con edición/fijado/eliminación y sanitización PII/secretos, y generación de borradores de Concepto Técnico Financiero.
- **Orquestador Seguro y Proxy TTS en Servidor (`server.ts`):** nuevos endpoints `POST /api/tts` (Azure `es-CO-SalomeNeural`, OpenAI TTS, Google Cloud TTS, ElevenLabs, Fish Audio con fallback limpio) y `GET /api/ai/status`, más validación `validateOrigin`.
- **Integración 3 Modos UX:** Modo Compacto flotante con opción de ocultar (`src/components/Layout.tsx`), Modo Copiloto mejorado (`src/components/centavito/CentavitoGlobalDrawer.tsx`) y Modo Inmersivo completo (`src/screens/AssistantScreen.tsx`).
- **Panel Administrativo IA Avanzado (`src/components/centavito/CentavitoAdminObservabilityPanel.tsx`):** prueba de voz financiera en vivo con vista previa del Avatar 3D, selector de proveedor/voz/velocidad/volumen/personalidad/detalle/animación e inventario filtrable de las 38 herramientas.
- **Pruebas Automatizadas y Documentación:** 8 nuevas pruebas (`test_41`–`test_48`, total 48/48 PASS) y 12 documentos técnicos obligatorios.

### Cambiado y Corregido
- **Seguridad crítica en `AssistantScreen.tsx` y `server.ts`:** eliminada la lectura/almacenamiento de `CENTAVITO_GEMINI_API_KEY` en `localStorage` y el parámetro `clientApiKey` en `/api/chat`; todos los secretos permanecen exclusivamente en el servidor.
- **Unificación de Fuente Única de Verdad en `AssistantScreen.tsx`:** reemplazados datos históricos obsoletos de bienvenida por el motor conciliado de diciembre 2026 (`vafiFinancialTruthEngine.ts`).
- **Importación corregida en `centavito2CognitiveEngine.ts`:** añadido `DEFAULT_DP_COMPLEMENT_PARAMS` en importación para exportación directa del Oficio de Derecho de Petición.
