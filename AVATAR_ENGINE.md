# CENTAVITO AVATAR 4.0 — MOTOR DE PERSONAJE ANIMADO ORIGINAL Y LIP SYNC

**Componente:** `src/components/centavito/CentavitoAvatar.tsx`  
**Integración:** `Layout.tsx` (Compacto), `CentavitoGlobalDrawer.tsx` (Copiloto), `AssistantScreen.tsx` (Inmersivo) y `CentavitoAdminObservabilityPanel.tsx` (Vista previa en vivo).

---

## 1. Identidad Visual Original (UPTC)
El personaje **Centavito** es una creación visual original inspirada en una **moneda dorada metálica futurista y un copiloto robótico financiero**, alineada con la paleta institucional de la UPTC:
- **Cuerpo metálico 3D procedural:** gradiente radial dorado (`#FFF6C2 → #FFCC29 → #D18F00 → #6E4600`) con bisel numismático estriado e iluminación especular dinámica.
- **Visor cristalino oscuro:** marco dorado con reflejo superior, ojos digitales expresivos con parpadeo orgánico, cejas semánticas según estado y antena/cresta neural luminosa.
- **Cero activos propietarios copiados y cero peso muerto:** construido con Canvas2D HiDPI (`devicePixelRatio <= 2`) y respaldo SVG 2D puro, evitando añadir ~600 KB de dependencias WebGL/Three.js al bundle inicial.

## 2. Máquina de 9 Estados Reales Conectados al Ciclo Cognitivo

| Estado (`CentavitoAvatarState`) | Color Acento | Expresión y Animación Real | Disparador en Centavito 4.0 |
|---|---|---|---|
| `idle` (Reposo) | Dorado `#FFCC29` | Flotación suave, parpadeo natural, sonrisa serena | Estado inicial o tras completar respuesta neutra |
| `listening` (Escuchando) | Esmeralda `#10B981` | Halo reactivo + boca tipo onda modulada por micrófono | Reconocimiento STT activo (`onMicLevel`) |
| `understanding` (Comprendiendo) | Violeta `#A78BFA` | Cejas concentradas + arco orbital giratorio | Transcripción final recibida antes de ejecutar |
| `analyzing` (Analizando datos) | Azul cielo `#38BDF8` | Escaneo ocular horizontal + 3 arcos de datos rotando | Ejecución de herramientas / inspección de archivo |
| `speaking` (Hablando) | Dorado `#FFCC29` | Ecualizador labial de 5 barras sincronizado a `audioAmplitude` | Reproducción TTS neuronal o Web Speech activa |
| `positive` (Resultado favorable) | Esmeralda `#10B981` | Ojos en arco alegre + sonrisa cálida | Balance positivo, simulación favorable o archivo válido |
| `alert` (Alerta financiera) | Ámbar `#F59E0B` | Cejas enfocadas + halo de atención financiera | Déficits aislados (`R10.5`/`R16.0`/`R34`), brecha 2.1.1, concentración HHI alta |
| `error` (Error / Seguridad) | Rosa `#F43F5E` | Expresión neutra con halo de alerta para reintento | Error de micrófono o bloqueo anti-prompt-injection |
| `sleep` (Inactividad) | Gris `#64748B` | Párpados semicerrados, velocidad 0.25x, sin partícula orbital | Tras 90 segundos continuos sin interacción |

## 3. Accesibilidad, Rendimiento y Degradación Elegante
- **Detección automática de `prefers-reduced-motion: reduce`:** cambia automáticamente a `CentavitoStatic2DSvg` (cero bucle `requestAnimationFrame`).
- **Selector manual en Panel Admin IA:** el usuario puede escoger entre `full` (Canvas2D + Lip Sync), `reduced` (movimiento atenuado) y `static_2d` (SVG ligero de mínimo consumo energético).
- **Atributos accesibles:** `role="img"` con `aria-label` descriptivo dinámico del estado actual.
