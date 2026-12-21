# AUDITORÍA DE SEGURIDAD, PRIVACIDAD Y GOBERNANZA — CENTAVITO AI 4.0

**Alcance:** `server.ts`, `src/lib/centavito2CognitiveEngine.ts`, `src/lib/centavitoVoiceService.ts`, `src/screens/AssistantScreen.tsx`, `src/components/centavito/*`

---

## 1. Hallazgos Corregidos Durante la Evolución a 4.0

| ID | Hallazgo Detectado | Severidad | Remediación Aplicada | Verificación |
|---|---|---|---|---|
| `SEC-01` | `AssistantScreen.tsx` legado guardaba `CENTAVITO_GEMINI_API_KEY` en `localStorage` y enviaba `apiKey` en el body de `/api/chat` | **CRÍTICA** | Eliminado totalmente el almacenamiento y envío de claves desde el navegador; `server.ts` lee credenciales exclusivamente de `process.env` | `test_45`, `test_46` |
| `SEC-02` | Ausencia de validación de cabecera `Origin` en rutas IA | **ALTA** | Implementado middleware `validateOrigin` en `server.ts` sobre `/api/chat` y `/api/tts` (mismo host, `localhost`, `vafi.vercel.app` o `ALLOWED_ORIGINS`) | `test_45` |
| `SEC-03` | Riesgo de persistencia accidental de credenciales o PII en memoria del copiloto | **ALTA** | Implementado `scrubSensitiveText()` antes de persistir memoria y aislamiento por `userScope` | `test_44` |
| `SEC-04` | Riesgo de herencia de ejecución shell/AppleScript desde arquitectura JARVIS | **CRÍTICA** | Cero importaciones de `child_process`, `execSync`, `spawn`, `osascript` o ejecución de terminal; verificado automáticamente en suite QA | `test_45` |

## 2. Controles de Seguridad Activos
1. **Protección de Secretos:** todas las claves (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `AZURE_SPEECH_KEY`, `GOOGLE_TTS_API_KEY`, `ELEVENLABS_API_KEY`, `FISH_API_KEY`) existen únicamente en el servidor. `/api/ai/status` expone solo banderas booleanas (`true`/`false`).
2. **Anti-Prompt-Injection en doble capa:** validación en cliente (`isPromptInjectionAttempt`) y en servidor (`detectPromptInjection`) con bloqueo seguro y registro en telemetría.
3. **Permisos de Micrófono y Voz:** cabecera `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`; micrófono desactivado por defecto y conversación continua estrictamente opt-in (`continuousMode: false`).
4. **Rate Limiting y Payload Cap:** máximo 30 solicitudes/minuto por IP en `/api/chat` y `/api/tts`, límite JSON `2mb`, texto TTS limitado a 650 caracteres y carga de archivos cliente restringida a `.csv`, `.txt`, `.json` ≤ 2 MB en modo solo lectura.
5. **Seguridad XSS y HTML:** cero `dangerouslySetInnerHTML` en todo `src/` (`test_31`).
6. **Herramientas de Solo Lectura:** las 38 herramientas de Centavito nunca alteran datos presupuestales oficiales ni ejecutan transacciones financieras.
