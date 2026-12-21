# CENTAVITO_AI.md — Arquitectura Cognitiva, Herramientas y Costos de Centavito 2.0

## 1. Evolución de Chatbot a Copiloto Financiero Institucional
Centavito 2.0 opera desde un cajón contextual global (`CentavitoGlobalDrawer.tsx`) accesible desde cualquier pantalla de VAFI, con conciencia del módulo activo, vigencia, fecha de corte y rol del usuario.

## 2. Catálogo de 18 Herramientas Determinísticas Tipadas
Implementadas en `src/lib/centavito2CognitiveEngine.ts`:
1. `getIngresos(recurso?)`
2. `getGastos(recurso?)`
3. `getPresupuesto()`
4. `getTesoreria()`
5. `getFlujoCaja(escenario?)`
6. `getRecursos(codigo?)`
7. `getProyecciones()`
8. `compararVigencias()`
9. `analizarVariaciones()`
10. `calcularIndicadores()`
11. `proyectarCierreFiscal(escenario?)`
12. `estimarCuentasPorPagar()`
13. `estimarReservas()`
14. `detectarRiesgosFinancieros()`
15. `simularEscenario(ajusteRecaudoPct?, ajusteNominaPct?)`
16. `generarInforme(tipo?)`
17. `generarGrafico(tema?)`
18. `consultarNormatividad(consulta)`

## 3. Base Normativa RAG Verificada (Tratada como Datos)
Incluye 7 corpus documentales indexados (`UPTC_NORMATIVE_RAG_DOCS`): Constitución Política y Ley 30 de 1992 (Sentencia C-220/1997), Estatuto Presupuestal UPTC (Acuerdo 119/1997), Acuerdo 060 de 2017 (Convenios), Ley 2307 de 2023 (Gratuidad R10.5), Ley 2056 de 2020 (SGR R15), Regla R31 Posgrados (40% VAF) y Acuerdo 015 de 2009 (Cátedra), y Proyecto de Acuerdo CSU Diciembre 2026 / Proyecto Presupuesto 2027 Art. 9 (etiquetado explícitamente como `PROYECTO_EN_TRAMITE`).

## 4. Protocolo Obligatorio de Respuesta (9 Partes)
Cada respuesta financiera entrega: (1) Respuesta ejecutiva, (2) Datos utilizados con etiqueta epistémica (`DATO_VERIFICADO`, `CALCULO_DETERMINISTICO`, `PROYECCION_ESTADISTICA`, `ESCENARIO_HIPOTETICO`, `INTERPRETACION_TECNICA`, `NO_DISPONIBLE`), (3) Fecha de corte, (4) Fuente de información, (5) Análisis técnico, (6) Interpretación, (7) Riesgos identificados, (8) Recomendaciones y (9) Supuestos y limitaciones.

## 5. Navegador Inteligente y Análisis Seguro de Archivos
- **Acciones permitidas (solo lectura):** navegación a cualquier módulo de VAFI y exportación de Excel con fórmulas, Word 19 secciones y Oficio Complementario del Derecho de Petición. Ninguna acción modifica ni elimina datos financieros.
- **Inspección segura de archivos:** acepta únicamente `.csv`, `.txt` y `.json` de hasta 2 MB, tratados estrictamente como datos locales sin envío a servidores externos ni ejecución de código.

## 6. Estimación de Costos de IA (Antes vs Después)

| Escenario de Operación (1.000 consultas/mes) | Tokens Entrada / Consulta | Tokens Totales/Mes (Entrada) | Costo Estimado/Mes (Ref. Flash \$0,10/1M in, \$0,40/1M out) |
|---|---:|---:|---:|
| **Antes (CSV crudos 960 KB en `server.ts`)** | ~240.000 tokens | ~240.000.000 tokens | **~\$24,20 USD / mes** (y alta latencia/timeout) |
| **Después — Modo Determinístico Local (default)** | 0 tokens externos | 0 tokens externos | **\$0,00 USD / mes** (< 5 ms latencia) |
| **Después — Modo Híbrido con Índice Compacto (~2,8 KB) + Caché 5 min** | ~850 tokens | ~850.000 tokens (sin caché) | **~\$0,15 – \$0,25 USD / mes** (**>99% reducción de costo**) |
