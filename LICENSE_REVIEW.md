# REVISIÓN DE LICENCIAS Y CUMPLIMIENTO LEGAL — CENTAVITO AI 4.0

**Fecha de auditoría:** Diciembre 2026  
**Alcance:** Repositorio de referencia externo (`ethanplusai/jarvis`, commit `16e37bd801eb797798e02540665f8b3804b0fe14`) y dependencias directas de VAFI.

---

## 1. Análisis de Licencia de JARVIS (`ethanplusai/jarvis`)
- **Titular:** Copyright (c) 2026 Ethan Rogers.
- **Tipo de licencia:** Licencia personalizada **No Comercial (Personal y Educativo Únicamente)**.
- **Restricciones clave identificadas en `LICENSE`:**
  1. Prohíbe uso comercial, monetización o despliegue como servicio alojado (SaaS/institucional con restricciones) sin licencia comercial explícita de `ethanplus.ai`.
  2. Exige conservación del aviso de copyright y de licencia para cualquier copia o porción sustancial del software.

## 2. Estrategia de Cumplimiento Legal Adoptada (Clean-Room Engineering)
Para proteger integralmente a la **Universidad Pedagógica y Tecnológica de Colombia (UPTC)** frente a cualquier riesgo de propiedad intelectual:

1. **Cero líneas de código copiadas de JARVIS:** ningún archivo `.py`, `.ts`, `.css`, prompt o recurso gráfico de `ethanplusai/jarvis` fue copiado ni incorporado al repositorio de VAFI.
2. **Implementación 100% original en TypeScript/React:** todos los nuevos módulos (`centavitoSpeechNormalizer.ts`, `centavitoVoiceService.ts`, `CentavitoAvatar.tsx`, `centavitoStatsEngine.ts`, mejoras de `centavito2CognitiveEngine.ts` y `server.ts`) fueron redactados desde cero con arquitectura e identidad propias de VAFI-UPTC.
3. **Personaje 3D 100% original:** el avatar **Centavito** (moneda dorada metálica futurista UPTC) está renderizado de forma procedural en Canvas2D/SVG sin modelos GLTF/GLB ni activos de terceros.
4. **Reconocimiento transparente de inspiración arquitectónica:** se documenta en `JARVIS_INTEGRATION_AUDIT.md` la revisión comparativa de conceptos públicos de ingeniería (barge-in, chunking oracional, análisis RMS Web Audio y validación de `Origin`).

## 3. Verificación de Dependencias del Proyecto VAFI
No se instalaron dependencias npm nuevas ni librerías con licencias copyleft restrictivas (GPL/AGPL) durante la implementación de Centavito AI 4.0. Todas las capacidades nuevas se construyeron sobre las librerías ya auditadas en `package.json` (React 19, Recharts, Lucide, Express, `@google/genai`) y APIs estándar del navegador (Web Audio API, Web Speech API, Canvas2D, SVG).
