# 01. Diagnóstico Forense de la Información, Puente de Conciliación y Registro de Limitaciones
**Sistema:** VAFI Cash Flow Intelligence System — UPTC  
**Fecha de corte documental:** 30 de noviembre de 2026 (Vigencia 2026)  
**Responsable de etapa:** Agente 1 (Ingeniería y Calidad de Datos) & Agente 10 (Auditoría y Control Financiero)

---

## 1. Diagnóstico Estructural de los Archivos Suministrados

| Dimensión | Archivo 1: `Ingresos consolidados.csv` | Archivo 2: `Gastos Mensuales.csv` |
|---|---|---|
| **Codificación detectada** | `mac_roman` (Mac OS Roman) | `mac_roman` (Mac OS Roman) |
| **Delimitador** | Punto y coma (`;`) | Punto y coma (`;`) |
| **Columnas** | 7 (`Vigencia;Unidad;Codigo;Recurso;Concepto;Valor oct;Valor nov`) | 8 (`Vigencia;Unidad;Seccion;Código concepto;Código recurso;Concepto;Valor oct;Valor nov`) |
| **Filas brutas (sin encabezado)** | 260 | 1.966 |
| **Filas vacías** | 0 | 0 |
| **Filas totalizadoras excluidas** | 0 | **1 (línea 1.967)** `;;;;;;$39,864,134,263.25;$57,926,381,561.59` |
| **Registros válidos depurados** | **260** | **1.965** |
| **Registros con valores negativos** | 1 (`-$5.455.989.166,50` en Rec. 14, nov) | 18 (reversiones/ajustes conservados con trazabilidad) |
| **Duplicados exactos con valor ≠ 0** | 0 | 2 grupos (conservados y marcados para verificación ERP) |
| **Recursos únicos** | 22 (`10.0` a `40`) | 21 (no presenta `16.2`) |
| **Unidades únicas** | 15 (incluye `03 - UNISALUD` con `$0,00`) | 15 (incluye `PRESUPUESTO - SGR` con `$60 M`, ausente en Ingresos) |

---

## 2. Puente de Conciliación contra Controles de la Sección 18

### A. Ingresos consolidados.csv
| Mes | Suma Bruta CSV | Exclusión Filas Totalizadoras | Suma Depurada Válida | Control Referencia Sec. 18 | Diferencia | Estado |
|---|---:|---:|---:|---:|---:|---|
| **Octubre 2026** | $57.962.976.182,07 | $0,00 | **$57.962.976.182,07** | $57.962.976.182,07 | **$0,00** | Validado |
| **Noviembre 2026** | $58.686.016.433,97 | $0,00 | **$58.686.016.433,97** | $58.686.016.433,97 | **$0,00** | Validado |

### B. Gastos Mensuales.csv
| Mes | Suma Bruta (incl. línea 1.967) | Exclusión Fila Totalizadora L1967 | Suma Depurada Válida | Control Referencia Sec. 18 | Diferencia | Estado |
|---|---:|---:|---:|---:|---:|---|
| **Octubre 2026** | $79.728.268.526,50 | -$39.864.134.263,25 | **$39.864.134.263,25** | $39.864.134.263,25 | **$0,00** | Validado |
| **Noviembre 2026** | $115.852.763.123,18 | -$57.926.381.561,59 | **$57.926.381.561,59** | $57.926.381.561,59 | **$0,00** | Validado |

> **Hallazgo Crítico de ETL:** La línea 1.967 de `Gastos Mensuales.csv` contiene una fila de total sin llaves presupuestales y formateada en estilo anglosajón (`$39,864,134,263.25`). Si no se excluye mediante regla determinística, duplica exactamente el total de gastos de la Universidad (`+$97.790,5 M`).

---

## 3. Hallazgos de Calidad (Conservados sin Eliminación Silenciosa)

1. **Ajuste negativo relevante en Ingresos:** Línea 17, Recurso `14`, código `1.1.02.06.006.06.02` (`Politica Gratuidad`), noviembre = `-$5.455.989.166,50`. Se compensa parcialmente contra `1.1.02.06.006.01.03 Matrículas Pregrado FSE` (`+$16.471.636.079,50`), dejando un neto en Recurso 14 de `$11.015.646.913,00`. Requiere soporte contable de reclasificación.
2. **18 registros negativos en Gastos:** Corresponden a reversiones/ajustes presupuestales (p. ej., Recurso `34` código `2.1.2.02.01.004` revierte en noviembre exactamente `-$24.066.917,00` registrados en octubre; Recurso `12` código `2.3.2.02.02.008` registra `-$12.226.667,00` en octubre).
3. **2 duplicados exactos con valor distinto de cero en Gastos:**
   - `06 - CIENCIAS ECONOMICAS` | Rec. `31` | `2.1.2.02.02.009.00` | `$5.250.000,00` (oct) / `$0,00` (nov) — 2 filas idénticas.
   - `02 - INVESTIGACION Y EXTENSION` | Rec. `34` | `2.1.3.08.02` (`Apoyo socieconómico a estudiantes`) | `$11.572.000,00` (oct) / `$11.572.000,00` (nov) — 2 filas idénticas.
   - *Acción:* Se conservan y marcan como `Validado con observaciones` porque en el ERP institucional distintas subcuentas/proyectos comparten el mismo código presupuestal.

---

## 4. Registro Oficial de Limitaciones

| ID | Limitación | Impacto Analítico | Mitigación Implementada en el Sistema |
|---|---|---|---|
| **LIM-01** | **Ausencia de estado de bancos y saldos iniciales** | Impide calcular saldo final bancario real y disponibilidad operativa neta. | El Agente 7 declara disponibilidad como **«No determinada»** y prohíbe asumir saldo inicial = `$0`. |
| **LIM-02** | **Naturaleza presupuestal no confirmada como caja efectiva** | Los ingresos reportados pueden ser reconocimientos; los gastos pueden ser compromisos u obligaciones y no giros bancarios. | Se separa explícitamente *Diferencial Financiero Presupuestal* de *Flujo Neto de Efectivo*. |
| **LIM-03** | **Solo 2 observaciones temporales (octubre y noviembre 2026)** | Impide estimar estacionalidad empírica, volatilidad estadística o modelos ARIMA/SARIMA/Prophet. | El Agente 4 bloquea modelos econométricos y etiqueta toda proyección como **Simulada**. |
| **LIM-04** | **Sin cuentas por pagar, reservas presupuestales ni cronogramas de vencimiento** | Impide ejecutar optimización LP/MILP diaria sobre vencimientos exactos. | Se entrega jerarquía normativa de priorización (Agente 11) y simulador parametrizable de diciembre 2026. |
| **LIM-05** | **Asimetría de unidades entre fuentes** | `03 - UNISALUD` solo existe en Ingresos; `PRESUPUESTO - SGR` solo en Gastos. | El Módulo 4 alerta cobertura incompleta y ofrece filtro para incluir/excluir UNISALUD y SGR. |
| **LIM-06** | **4 recursos pendientes de validación documental** | Recursos `10.3`, `14`, `16.1` y `16.2` sin acto administrativo cargado. | Clasificados preventivamente como restringidos y marcados `Pendiente de validación institucional`. |
