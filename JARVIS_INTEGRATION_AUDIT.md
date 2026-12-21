# AUDITORÍA COMPARATIVA E INTEGRACIÓN DE PATRONES — JARVIS → CENTAVITO AI 4.0

**Repositorio analizado:** `https://github.com/ethanplusai/jarvis.git`  
**Commit exacto auditado:** `16e37bd801eb797798e02540665f8b3804b0fe14` (Tag `v2.0.0`, PR #35)  
**Directorio aislado de inspección:** fuera del repositorio VAFI (solo lectura; cero scripts o instaladores ejecutados).

---

## 1. Matriz Comparativa de Arquitecturas

| Componente JARVIS | Función en JARVIS | Decisión en VAFI Centavito 4.0 | Motivo Técnico / Seguridad / Licencia |
|---|---|---|---|
| `LICENSE` | Licencia No-Comercial personalizada (solo personal/educativo) | **Cero copiado de código fuente** | Implementación 100% original (clean-room) en TypeScript/React para evitar infracción de licencia |
| `frontend/src/orb.ts` | Orbe 3D Three.js reactivo a estados y audio `AnalyserNode` | **Patrón adaptado en diseño original** (`CentavitoAvatar.tsx`) | Se diseñó un personaje original (moneda dorada futurista UPTC) en Canvas2D HiDPI + SVG 2D ligero; ahorra ~600 KB de Three.js y ofrece 9 estados + Lip Sync |
| `frontend/src/voice.ts` | Interrupción barge-in, monitor RMS `getUserMedia`, control de eco | **Patrón adaptado en original** (`centavitoVoiceService.ts`) | Implementado con `AbortController`, Web Audio `AnalyserNode`, eco-shield y degradación elegante |
| `speech.py` | Segmentación por oraciones y cola ordenada de audio | **Patrón adaptado en original** (`splitIntoSpeechChunks`) | Permite baja latencia en primer audio y cancelación inmediata al interrumpir |
| `tts.py` | Síntesis vía Fish Audio con medición de latencia | **Evolucionado multi-proveedor** (`server.ts` `/api/tts`) | Soporta Azure (`es-CO-SalomeNeural`), OpenAI TTS, Google Cloud TTS, ElevenLabs y Fish Audio + respaldo universal Web Speech API femenino (JARVIS queda mudo sin clave) |
| `web_auth.py` | Validación estricta de `Origin` y bloqueo de abuso | **Patrón adaptado en original** (`validateOrigin` en `server.ts`) | Protege `/api/chat` y `/api/tts` contra invocaciones cross-origin no autorizadas |
| `jarvis_memory.py` | Memoria estructurada en índice ligero | **Evolucionado a 5 niveles** (`centavito2CognitiveEngine.ts`) | Memoria aislada por usuario, editable, fijable, eliminable, con tope de retención y sanitización PII/secretos |
| `jarvis_home/CLAUDE.md` | Personalidad concisa para voz + disciplina de herramientas | **Principios adaptados a UPTC** | Personalidad colombiana profesional/cálida, cero lectura robótica de tablas y respuestas trazables |
| `brain.py` | Ejecuta `claude -p --dangerously-skip-permissions` | **RECHAZADO (Riesgo Crítico)** | Prohibido invocar subprocesos shell o permisos irrestrictos en una plataforma financiera pública |
| `actions.py` / `screen.py` / `dialog.py` | AppleScript, capturas y control de escritorio macOS | **RECHAZADO (Incompatible/Inseguro)** | Inaplicable en aplicación web multiusuario desplegada en Vercel |
| `server.py` (WebSocket daemon persistente) | Servidor Python stateful local en puerto fijo | **RECHAZADO para producción serverless** | Sustituido por endpoints REST stateless (`/api/tts`, `/api/chat`, `/api/ai/status`) compatibles con Vercel y Express |
| `jarvis_mcp.py` | Herramientas locales de escritorio/archivos | **Sustituido por 38 herramientas financieras tipadas** | Catálogo `CENTAVITO_TOOL_CATALOG` de solo lectura sobre la Fuente Única de Verdad UPTC |

## 2. Conclusión de la Auditoría
La inspección de JARVIS permitió transferir a VAFI sus mejores principios de experiencia conversacional (baja latencia por chunking oracional, barge-in instantáneo, visualización reactiva por amplitud de audio, protección de `Origin` y disciplina de reporte real de herramientas), eliminando todos los vectores incompatibles con una aplicación web financiera estatal (licencia restrictiva, ejecución de terminal, dependencia de macOS y estado persistente incompatible con serverless).
