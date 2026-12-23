# DOCUMENTACIÓN TÉCNICA — VAFI POSGRADOS 360°
## Laboratorio de Simulación e Inteligencia Financiera de Posgrados (UPTC)

**Versión del modelo:** `POSGRADOS-360-v1.0-2026`  
**Ruta del aplicativo:** `#simulador-posgrados` (Menú lateral → *Personal & Académico* → **Simulador de Posgrados**)  
**Documento Fuente:** `Documentos_Posgrados_2026/producto_4_documento_tecnico_reconstruido.md` (*Documento Técnico Acuerdo Financiero de Posgrados UPTC*).

---

## 1. Arquitectura de Software y Separación de Capas

El módulo fue integrado sin alterar ni degradar ninguna vista existente (incluido el módulo histórico `PosgradosScreen.tsx` en `#posgrados`):

| Archivo | Responsabilidad | Naturaleza |
|---|---|---|
| `src/lib/posgrados360/financialEngine.ts` | Motores determinísticos: `VBCI`, `PVI`, `VCAP` + baremo 1–5, `simulateTuition` (9 excepciones académicas + 60/40), `IAEP`, `R31 ABC`, `Punto de Equilibrio por Créditos`, `VAN` estático vs dinámico ABC | TypeScript puro, sin dependencias UI |
| `src/lib/posgrados360/analyticsEngine.ts` | Análisis observacional puro, motor contrafactual (4 cr terminación, tope 15 cr, prorrateo doble programa, FHP jerárquico), elasticidad (`ε = -1,19`), Monte Carlo 20.000 iter. (`Mulberry32`), Multivigencia 1–20 años, Optimizador Pareto, 12 escenarios y Tornado | TypeScript puro vectorizado (`Float64Array`) |
| `src/lib/posgrados360/dataPipeline.ts` | Carga institucional (`Resumen Posgrados.csv`, `Resumen Posgrados ingresos.csv`), ETL multi-formato (`CSV`, `XLSX`, `JSON`), anonimización determinística de IDs estudiantiles, reporte de calidad, plantillas descargables, rollback, RBAC y log de auditoría | Cliente seguro solo lectura |
| `src/lib/posgrados360/reportExporter.ts` | Generador de informes de 16 secciones para 7 órganos directivos UPTC en formatos PDF imprimible, Excel multi-hoja (`.xlsx`), CSV y JSON reproducible | `xlsx` + Blob |
| `src/components/posgrados360/ValuationAndTuitionTab.tsx` | Interfaz de Valoración VBCI/VCAP (Radar, Cascada, Mercado) y Simulador Individual de Matrícula | React + Recharts |
| `src/components/posgrados360/RiskAndOptimizationTab.tsx` | Interfaz de Monte Carlo 20.000 iter. (progreso y cancelación), Optimización Pareto, R31 ABC, Equilibrio por Créditos, Multivigencia 2027–2036 y VAN | React + Recharts |
| `src/screens/Posgrados360Screen.tsx` | Orquestador principal de 8 pestañas (cubriendo las 17 áreas funcionales), 9 KPIs reactivos, comparador de 5 escenarios, ETL y Centavito Posgrados | `React.lazy` (133 KB chunk) |
| `src/lib/centavito2CognitiveEngine.ts` | 12 herramientas determinísticas de Posgrados 360° conectadas a Centavito IA (catálogo ampliado a 50 herramientas) | Solo lectura sobre parámetros |

## 2. Esquema de Almacenamiento y Persistencia
- **Cero sobrescritura de registros oficiales:** los archivos en `/public/data/` permanecen inmutables.
- **Almacenamiento controlado en navegador (`localStorage`, sin PII ni credenciales):**
  - `vafi_posgrados360_audit_log_v1`: hasta 60 registros de corridas auditadas (`runId`, `timestamp`, `userRole`, `modelVersion`, `dataVersion`, `cutoffDate`, `moduleAction`, `seed`, `parametersSummary`, `resultSummary`).
  - `vafi_posgrados360_saved_scenarios_v1`: hasta 20 escenarios personalizados con parámetros completos y KPIs de resumen.
- **Privacidad estudiantil:** `anonymizeStudentId()` convierte cualquier identificador/cédula importada al formato pseudonimizado `EST-XXXXXXXX` (hash FNV-1a de 32 bits) antes de poblar vistas previas o cálculos.

## 3. Plantillas de Importación ETL Disponibles
Descargables directamente desde **Pestaña 7 — Datos ETL & Gobernanza**:
1. `plantilla_academica_sira_posgrados_vafi.csv` (SIRA: estudiante anonimizado, SNIES, programa, facultad, sede, nivel, modalidad, cohorte, período, créditos plan/inscritos/pendientes, estado académico, bruta, recaudo).
2. `plantilla_financiera_r31_posgrados_vafi.csv` (R31: programa, vigencia, bruta, descuentos, becas, neta, recaudo, inscripciones, costos docentes/fijos/variables, compromisos, obligaciones, pagos).
3. `plantilla_macroeconomica_iaep_vafi.csv` (Macro: vigencia, IPC %, ICES %, Δ SMLMV %, pesos y tasa de descuento).
