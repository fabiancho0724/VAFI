# CENTAVITO AI 4.0 — ARQUITECTURA COGNITIVA Y DE SISTEMA

**Plataforma:** VAFI (Vicerrectoría Administrativa y Financiera — Universidad Pedagógica y Tecnológica de Colombia, UPTC)  
**Edición:** CENTAVITO AI 4.0 — JARVIS Financial Intelligence Edition  
**Rama de desarrollo:** `vafi-god-mode-upgrade`  
**Fuente Única de Verdad:** `src/lib/vafiFinancialTruthEngine.ts` (Corte diciembre 2026, 22 recursos oficiales, excl. Unidad 03 UNISALUD)

---

## 1. Arquitectura de 5 Capas con Contratos Tipados

Centavito 4.0 abandona el patrón monolítico y se estructura en cinco capas desacopladas con contratos TypeScript explícitos definidos en `src/lib/centavito2CognitiveEngine.ts`:

```mermaid
flowchart TD
    A["1. CAPA DE PERCEPCIÓN<br/>Texto · Voz STT es-CO · Archivos CSV/JSON/TXT · Módulo Activo · Filtros · Rol"] --> B["2. CAPA DE RAZONAMIENTO<br/>Anti-Prompt-Injection · Clasificador de Intención · Plan de Herramientas · Nivel de Detalle"]
    B --> C["3. CAPA DE CONOCIMIENTO<br/>Fuente Única de Verdad VAFI · RAG Normativo v4.0 (10 docs) · Memoria 5 Niveles"]
    B --> D["4. CAPA DE EJECUCIÓN<br/>38 Herramientas Determinísticas · Motor Estadístico/Econométrico · Monte Carlo · Sensibilidad R31"]
    C --> D
    D --> E["5. CAPA DE COMUNICACIÓN<br/>Protocolo 9 Partes · Etiquetado Epistémico · Normalizador Voz CO · Avatar 3D 9 Estados · Widgets · Exportación"]
```

### Contratos Principales
- **`PerceptionLayerInput`**: encapsula consulta cruda, consulta normalizada, indicador `fromVoice`, contexto activo (`currentScreen`, `vigencia`, `fechaCorte`, `recursoActivo`, `unidadActiva`, `userRole`), código de recurso detectado (`R10.5`, `R31`, etc.) y porcentaje detectado para simulaciones.
- **`ReasoningLayerPlan`**: determina una de 15 intenciones institucionales (`derecho_peticion`, `monte_carlo`, `estadistica_series`, `sensibilidad_r31`, `simulacion_estres`, `rezago_cxp_reservas`, `normatividad_rag`, `reaforo_csu`, `nomina_211`, `equilibrio_tesoreria`, `riesgos_auditoria`, `comparacion_2027`, `concepto_borrador`, `recurso_puntual`, `cierre_consolidado`), tono, nivel de detalle y lista de herramientas a invocar.
- **`ExecutionLayerTrace`**: registra cada herramienta invocada, estado (`OK` | `SKIPPED`) y duración en milisegundos.
- **`CentavitoProtocol9Response`**: contrato de salida con las 9 partes obligatorias (Respuesta Ejecutiva, Datos Utilizados con etiqueta epistémica, Fecha de Corte, Fuente, Análisis Técnico, Interpretación, Riesgos, Recomendaciones, Supuestos y Limitaciones), más `speechSummary`, `suggestedAvatarState`, `widgets`, `navActions` y `suggestedFollowUps`.

## 2. Integración en 3 Modos dentro de VAFI

| Modo | Componente | Propósito | Control del Usuario |
|---|---|---|---|
| **Compacto** | `src/components/Layout.tsx` | Avatar flotante animado (`size="compact"`) en esquina inferior derecha en todos los módulos | Expandir a Copiloto (`Alt+C`), saltar a Inmersivo, u ocultar completamente para nunca obstruir gráficos o tablas |
| **Copiloto** | `src/components/centavito/CentavitoGlobalDrawer.tsx` | Panel lateral deslizable (`max-w-xl` / `max-w-3xl`) con conciencia del módulo activo, voz femenina, Avatar 3D (`size="copilot"`), widgets y memoria editable | Redimensionar, cambiar a Inmersivo, silenciar, interrumpir (barge-in), repetir, modo continuo opt-in |
| **Inmersivo** | `src/screens/AssistantScreen.tsx` | Estudio analítico de pantalla completa con Avatar 3D (`size="immersive"`, 164px), 8 laboratorios rápidos, simulador deslizante R31, traza de herramientas y exportación de sesión | Control total de voz, detalle (`ejecutivo`/`estandar`/`exhaustivo`), exportación `.md` y acceso al Panel Admin IA |

## 3. Reglas de Integridad Financiera UPTC Preservadas
- **Ningún cálculo monetario queda delegado a alucinaciones LLM:** todas las cifras provienen de funciones determinísticas sobre `getVafiFinancialTruth()`.
- **Separación estricta de conceptos:** Aforo ≠ Recaudo; Apropiación ≠ Efectivo; Compromiso ≠ Obligación ≠ Pago; Saldo Bancario Tabla 2 (`$139.541,3 M`) ≠ Base Líquida Habilitada (`$88.865,8 M`) ≠ Excedente libre Art. 9.
- **Compatibilidad jurídica:** fuentes de inversión (`R12`, `R15`, `R16.*`, `R40`) y convenios (`R33`, `R34`) aportan `$0` a nómina central. Unidad `03 - UNISALUD` excluida en todos los consolidados.
