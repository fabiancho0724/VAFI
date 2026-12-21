# ARQUITECTURA DE MEMORIA MULTINIVEL — CENTAVITO AI 4.0

**Implementación:** `src/lib/centavito2CognitiveEngine.ts`, `src/lib/centavitoVoiceService.ts`, `src/components/centavito/CentavitoGlobalDrawer.tsx`

---

## 1. Modelo de 5 Niveles de Memoria

| Nivel | Nombre | Almacenamiento | Alcance y Retención | Control del Usuario |
|---|---|---|---|---|
| **Nivel 1** | **Memoria Inmediata** | Estado React (`responses[]`) en memoria RAM | Turnos activos de la conversación actual | Botón **Limpiar conversación** en Copiloto e Inmersivo |
| **Nivel 2** | **Memoria de Sesión** | `sessionStorage` (`vafi_centavito_session_ctx_v4`) | Módulo activo, vigencia, fecha de corte, recurso y unidad en la pestaña actual (expira al cerrar sesión) | Se reinicia al limpiar memoria o cerrar navegador |
| **Nivel 3** | **Memoria Semántica Institucional** | `UPTC_NORMATIVE_RAG_DOCS` (`UPTC-RAG-v4.0-2026.12`) + `vafiFinancialTruthEngine.ts` | Base verificada versionada de 10 normas y 22 recursos | Activable/desactivable desde Panel Admin IA (`enableRag`) |
| **Nivel 4** | **Memoria Histórica de Análisis** | `localStorage` aislado por usuario (`vafi_centavito_memory_v4_<userScope>`) | Hasta `maxMemoryItems` (default 30, rango 5–50) con versión `mem-v4` | Ver historial, re-ejecutar, **fijar (`pinned`)**, editar nota, **eliminar registro individual** o **borrar toda la memoria** |
| **Nivel 5** | **Memoria de Preferencias** | `localStorage` (`vafi_centavito_config_v4` y `vafi_centavito_voice_prefs_v4`) | Voz, velocidad, volumen, tono de personalidad, nivel de detalle y nivel de animación del avatar | Configurable y restaurable a defaults con un clic en Panel Admin IA |

## 2. Privacidad, Aislamiento y Exclusión de Secretos
- **Aislamiento por usuario (`getCurrentUserScope()`):** particiona el historial por identificador normalizado del perfil activo (`vafi_userProfile`), evitando mezcla entre sesiones de distintos usuarios en el mismo equipo.
- **Filtro obligatorio `scrubSensitiveText()`:** antes de guardar cualquier registro o nota en memoria histórica, sustituye automáticamente posibles claves API (`AIza...`, `sk-...`, `gsk_...`, `ghp_...`), correos electrónicos y números de cédula por marcadores neutros (`[CREDENCIAL_OMITIDA]`, `[CORREO_OMITIDO]`, `[ID_OMITIDO]`).
- **Desactivación total:** si `cfg.enableMemory === false`, no se persiste ninguna entrada nueva en `localStorage`.
