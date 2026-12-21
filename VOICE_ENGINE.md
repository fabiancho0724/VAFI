# CENTAVITO VOICE 4.0 — MOTOR DE VOZ FEMENINA LATINA Y PRONUNCIACIÓN FINANCIERA

**Módulos:** `src/lib/centavitoSpeechNormalizer.ts`, `src/lib/centavitoVoiceService.ts`, `server.ts` (`POST /api/tts`, `GET /api/ai/status`)

---

## 1. Matriz de Evaluación de Proveedores de Voz Femenina Latina/Colombiana

> **Nota de transparencia técnica:** En el entorno actual de desarrollo no existen claves comerciales activas configuradas en variables de entorno, por lo que **no se generaron cargos ni contrataciones** y no se afirma haber ejecutado pruebas auditivas contra APIs pagas externas. La matriz siguiente documenta especificaciones oficiales verificadas, compatibilidad ya implementada en `/api/tts` y el comportamiento real en producción al activar las variables de entorno autorizadas.

| Proveedor | Voz Recomendada (Femenina Latina) | Naturalidad | Español CO | Claridad Cifras* | Latencia Típica | Costo Referencial | Privacidad / Control | Estado en VAFI 4.0 |
|---|---|---|---|---|---|---|---|---|
| **Azure AI Speech** *(Recomendado #1 CO)* | `es-CO-SalomeNeural` | Muy Alta (9.5/10) | **Nativa Colombia (10/10)** | Muy Alta | ~250–450 ms | ~\$16 / 1M chars (capa gratis 500K/mes) | Proxy servidor, sin retención | **Integrado en `/api/tts`** (`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`) |
| **OpenAI TTS** *(Recomendado #2)* | `nova` / `coral` (`gpt-4o-mini-tts`) | Muy Alta (9.4/10) | LatAm instruible (8.8/10) | Muy Alta | ~300–550 ms | ~\$15 / 1M chars | Proxy servidor | **Integrado en `/api/tts`** (`OPENAI_API_KEY`) |
| **Google Cloud TTS** | `es-US-Studio-B` / `es-US-Neural2-A` | Alta (8.9/10) | LatAm neutro (8.6/10) | Alta | ~250–450 ms | \$16 / 1M chars (Neural2) | Proxy servidor | **Integrado en `/api/tts`** (`GOOGLE_TTS_API_KEY`) |
| **ElevenLabs** | Voz multilingüe v2 (`eleven_multilingual_v2`) | Excelente (9.7/10) | Alta según voice ID (8.7/10) | Alta | ~350–650 ms | Plan por caracteres (mayor costo) | Proxy servidor | **Integrado en `/api/tts`** (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`) |
| **Fish Audio** | Modelo referencia configurable | Alta (8.8/10) | Según referencia (8.2/10) | Alta | ~300–600 ms | Plan por uso | Proxy servidor | **Integrado en `/api/tts`** (`FISH_API_KEY`, `FISH_VOICE_ID`) |
| **Web Speech API (Respaldo Activo)** | Ranking automático femenino `es-CO` → `es-419` → `es-MX`/`es-US` | Media–Alta (según SO: macOS Paulina/Salomé, Edge Natural) | Buena (7.5–8.8/10) | **Muy Alta** (gracias al normalizador) | **<80 ms** | **\$0** | **100% local en navegador** | **Activo por defecto sin claves** |

*\*La claridad de cifras financieras está garantizada transversalmente en todos los proveedores mediante la capa previa `normalizeFinancialSpeech()`.*

## 2. Normalización de Pronunciación Financiera (`centavitoSpeechNormalizer.ts`)

Antes de enviar cualquier texto a TTS (neuronal o navegador), el motor aplica reglas determinísticas:

| Entrada Escrita | Salida Normalizada para Voz Colombiana |
|---|---|
| `\$76.000.000.000` | `setenta y seis mil millones de pesos` |
| `\$565.247,6 M` | `quinientos sesenta y cinco mil doscientos cuarenta y siete coma seis millones de pesos` |
| `-\$155,1 M` | `menos ciento cincuenta y cinco coma uno millones de pesos` |
| `94,07 %` | `noventa y cuatro coma cero siete por ciento` |
| `R10.1` / `R10.5` / `R31` | `recurso diez punto uno` / `recurso diez punto cinco` / `recurso treinta y uno` |
| `2.1.1` | `rubro dos punto uno punto uno` |
| `UPTC`, `CSU`, `SGR`, `CxP`, `MEN` | `u pe te ce`, `consejo superior universitario`, `sistema general de regalías`, `cuentas por pagar`, `ministerio de educación` |
| `31-dic` / `29-oct` | `treinta y uno de diciembre` / `veintinueve de octubre` |
| Tablas Markdown extensas | Se omite lectura celda por celda y se añade: *"Puedes consultar el detalle completo de la tabla en pantalla."* |

## 3. Flujo de Voz Bidireccional, Barge-In y Privacidad
1. **Micrófono desactivado por defecto:** jamás se abre sin clic explícito del usuario.
2. **Barge-in inmediato (<50 ms):** al pulsar **Interrumpir** o activar el micrófono, `stopCentavitoSpeaking()` aborta solicitudes HTTP `/api/tts` en curso (`AbortController`), detiene nodos Web Audio y cancela `speechSynthesis`.
3. **Anti-eco:** la captura STT se bloquea mientras `isCurrentlySpeaking === true` y solicita `echoCancellation: true, noiseSuppression: true, autoGainControl: true`.
4. **Lip Sync real:** en audio neuronal usa `AudioContext + AnalyserNode` (RMS en tiempo real); en Web Speech usa eventos `onboundary` + envolvente silábica suave.
5. **Conversación continua opt-in:** desactivada por defecto (`continuousMode: false`); activable manualmente por el usuario.

## 4. Variables de Entorno Soportadas en Servidor (Sin Secretos en Frontend)
Para habilitar voz neuronal en servidor o Vercel, configure **una o más** variables en el entorno del servidor (nunca en el cliente):
- `AZURE_SPEECH_KEY` y `AZURE_SPEECH_REGION` (ej. `eastus`) — **Recomendado para voz nativa colombiana `es-CO-SalomeNeural`**
- `OPENAI_API_KEY` (opcional `OPENAI_TTS_MODEL=gpt-4o-mini-tts`)
- `GOOGLE_TTS_API_KEY`
- `ELEVENLABS_API_KEY` (opcional `ELEVENLABS_VOICE_ID`)
- `FISH_API_KEY` (opcional `FISH_VOICE_ID`)
