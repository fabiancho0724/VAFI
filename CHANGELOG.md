# CHANGELOG — VAFI / CENTAVITO AI 4.0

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
