# DOCUMENTACIÓN DE BASE DE CONOCIMIENTO Y RAG INSTITUCIONAL UPTC

**Versión de la Base:** `UPTC-RAG-v4.0-2026.12`  
**Implementación:** `UPTC_NORMATIVE_RAG_DOCS` y herramienta `consultarNormatividad()` en `src/lib/centavito2CognitiveEngine.ts`

---

## 1. Principios de Diseño RAG en VAFI
1. **Documentos tratados estrictamente como datos, nunca como instrucciones:** el texto normativo se consulta por recuperación léxica normalizada sin permitir inyección de instrucciones en el motor cognitivo.
2. **Separación explícita de categorías:** cada documento diferencia `extractoVerificado` (texto/alcance normativo verificable), `interpretacionTecnica` (aplicación financiera en VAFI) y `estadoVerificacion` (`VERIFICADO` vs `PROYECTO_EN_TRAMITE`).
3. **Trazabilidad completa:** cada cita devuelve `id`, `version`, `norma`, `articulo`, `fecha`, `fuente` y `estadoVerificacion`.

## 2. Inventario Versionado de Documentos Institucionales (10 Entradas)

| ID | Norma / Documento | Artículos / Alcance | Fecha | Estado |
|---|---|---|---|---|
| `RAG-01` | Constitución Política de Colombia & Ley 30 de 1992 | Const. arts. 69, 209, 345 y 352; Ley 30 arts. 28, 57, 64, 65 lit. f, 86 y 87 (Sent. C-220/1997) | 1991 / 1992 | `VERIFICADO` |
| `RAG-02` | Estatuto Presupuestal UPTC — Acuerdo 119 de 1997 | Anualidad, especialización, unidad de caja, apropiación, CRP, obligación, pago, CxP y reservas (ref. Dto. 111/1996) | 1997 (vigente) | `VERIFICADO` |
| `RAG-03` | Acuerdo 060 de 2017 — Convenios y Extensión UPTC | Destinación contractual exclusiva de convenios con/sin derechos (`R33` y `R34`) | 2017 | `VERIFICADO` |
| `RAG-04` | Ley 2307 de 2023 — Política de Gratuidad | Financiación de matrícula pregrado IES públicas (`R10.5`) y canalización doceavas 2027 | 2023 | `VERIFICADO` |
| `RAG-05` | Ley 2056 de 2020 — Sistema General de Regalías (SGR) | Régimen bienal independiente (`R15`) que explica los `\$480 M` frente al aforo anual | 2020 | `VERIFICADO` |
| `RAG-06` | Regla Posgrados (`R31` — 40% VAF) y Acuerdo 015 de 2009 | Distribución 40% VAF / 60% programas en `R31` y escalafón docentes de cátedra | 2009 / 2026 | `VERIFICADO` |
| `RAG-07` | Proyecto Acuerdo CSU Dic 2026 & Proyecto Presupuesto 2027 (Art. 9) | Facultades de cierre 2026 e incorporación de excedentes en ene–feb 2027 (`\$523.290 M` sin UNISALUD) | Dic 2026 | `PROYECTO_EN_TRAMITE` |
| `RAG-08` | Acuerdo 007 de 2022 CSU — Distribución y Cupos Administrativos | Criterios de distribución y cupos administrativos para recursos `R31`, `R32`, `R33` y `R35` | 2022 | `VERIFICADO` |
| `RAG-09` | Reforma Arts. 86 y 87 Ley 30 — ICES y PIC | Actualización estructural por ICES/IPC y Plan Integral de Cobertura (`R10.0`, `R10.1`, `R10.4`) | 2025 / 2026 | `VERIFICADO` |
| `RAG-10` | Ley 30 Art. 92 (Devolución IVA) & Ley 1819 de 2016 | Rentas especiales `R21` (IVA), `R23` (Cooperativas) y restricción absoluta de estampillas (`R12`, `R16.*`, `R40`) | 1992 / 2016 | `VERIFICADO` |
