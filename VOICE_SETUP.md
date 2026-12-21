# VOICE_SETUP.md — Manual de Configuración y Operación de Centavito Voice

## 1. Arquitectura Implementada (Nivel 1 — Web Speech API Nativa)
Centavito Voice (`src/lib/centavitoVoiceService.ts`) utiliza las capacidades nativas del navegador:
- **STT (Speech-to-Text):** `SpeechRecognition` / `webkitSpeechRecognition` configurado en español colombiano (`es-CO`) con transcripción provisional en tiempo real (`interimResults = true`).
- **TTS (Text-to-Speech):** `window.speechSynthesis` con selección automática priorizada de voces en español (`es-CO` → `es-419`/`es-MX` → `es-ES`), control de velocidad (`0.85x` a `1.35x`), botón de silencio e interrupción inmediata (`speechSynthesis.cancel()`).

## 2. Garantías de Privacidad y Control del Usuario
1. **Cero activación automática:** el micrófono nunca se enciende al abrir la aplicación ni al abrir el cajón de Centavito; requiere clic explícito del usuario en el botón de micrófono.
2. **Sin grabación en segundo plano:** la sesión STT es de turno único (`continuous = false`) y se detiene automáticamente al finalizar la frase o al cerrar el cajón.
3. **Cero servicios externos de audio no autorizados:** no se envían grabaciones a proveedores de terceros no aprobados.
4. **Modo 100% textual:** el usuario puede alternar en un clic a **Solo texto** o silenciar la lectura en cualquier momento.

## 3. Compatibilidad de Navegadores y Requisito HTTPS
- **Chrome / Edge / Safari moderno (desktop y móvil):** soporte completo de STT y TTS en contextos seguros (`https://vafi.vercel.app` o `http://localhost`).
- **Firefox / navegadores sin `SpeechRecognition`:** detección automática (`detectVoiceCapabilities()`); el botón de micrófono se deshabilita con mensaje informativo y el sistema opera con normalidad en modo textual + TTS.
- **Cabecera de permisos en servidor (`server.ts`):** `Permissions-Policy: camera=(), geolocation=(), microphone=(self)` habilita el micrófono únicamente para el propio origen VAFI.

## 4. Hoja de Ruta Opcional (Niveles 2 y 3 — Requieren Autorización)
- **Nivel 2 (STT/TTS gestionado en nube):** Google Cloud Speech-to-Text / Text-to-Speech (`es-CO-Standard` / Neural2). Requiere aprobación de presupuesto y contrato de tratamiento de datos institucional.
- **Nivel 3 (Audio bidireccional en tiempo real):** Gemini Live API sobre WebSockets autenticados. Recomendado únicamente si la demanda ejecutiva de sesiones continuas por voz justifica el costo operativo.
