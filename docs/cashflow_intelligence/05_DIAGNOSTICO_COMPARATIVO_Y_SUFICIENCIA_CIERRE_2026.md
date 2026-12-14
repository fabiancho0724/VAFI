# DIAGNÓSTICO INTEGRAL ENE–DIC 2026, REAFOROS Y SUFICIENCIA FINANCIERA — VAFI UPTC

## 1. Resumen de Cifras Verificadas (Precisión Decimal)
- **Aforo vigente total (ex-UNISALUD):** $584.523.318.802,95 (incluye $27.956,6 M de recursos del balance).
- **Recaudo acumulado Ene–Dic:** $537.321.297.466,96 (**91.92%** total; **96.54%** sobre ingresos corrientes ex-balance).
- **Apropiación vigente total:** $585.003.318.802,95 (diferencia de $480.000.000,00 = 100% `PRESUPUESTO - SGR`, Recurso 15).
- **Gastos acumulados Ene–Dic:** $484.159.861.549,24 (**82.76%**; saldo de apropiación $100.843,5 M).
- **Exclusión documentada UNISALUD:** Línea 117 de `Ingresos Flujo.csv` (`03 - UNISALUD`, R31, **$4.554.705,00** en agosto).
- **Personal 2.1.1 diciembre:** Parámetro VAFI $76.000.000.000,00 − $69.967.700,00 registrados = **$75.930.032.300,00** pendientes. Saldo apropiación 2.1.1 = **$73.852.761.178,80** → brecha presupuestal exacta en 2.1.1 de **$2.077.271.121,20**.
- **Reaforos materializados anuales (7 recursos):** **$17.655.282.930,73** ($17.429,7 M en fuentes compatibles: R32, R14, R10.0, R18) + **103 rubros con aforo $0** ($67.899,8 M).
- **Cobertura de nómina (Sección 12):** Inmediata **117.04%** | Con ingresos confirmados **117.04%**.

## 2. Verificación Forense de la Naturaleza de los Gastos
En enero de 2026 Gastos Flujo.csv registra $88.736,3 M, concentrando $72.239,3 M en 2.1.2 (44,6% de su apropiación anual) y $10.658,8 M en 2.3, mientras nómina 2.1.1 fue $5.793,7 M. Este patrón demuestra constitución temprana de compromisos/contratos anuales y NO exclusivamente pagos bancarios efectivos en enero. En consecuencia, el flujo derivado de los CSV se clasifica como aproximación presupuestal y no sustituye un estado certificado de pagos de Tesorería.

## 3. Auditoría Multiagente (9 Agentes)
| Agente | Estado | Hallazgo |
|---|---|---|
| 1. Agente de Ingeniería de Datos | Validado | CSV Ene–Dic 2026 cargados en UTF-8 BOM (Ingresos Flujo.csv: 259 filas válidas, 1 fila UNISALUD excluida con $4.554.705,00 en agosto; Gastos Flujo.csv: 1965 filas válidas). 12/12 meses conciliados al centavo ($0,00 diff) y continuidad exacta en Sep, Oct, Nov y Dic frente a versión anterior. |
| 2. Agente Presupuestal | Validado con observaciones | 21/22 recursos equilibrados al centavo; brecha de $480,00 M explicada 100% por PRESUPUESTO - SGR (R15). Con serie anual Ene–Dic se verifican 7 recursos con reaforo materializado por $17.655,3 M ($17.429,7 M en fuentes compatibles) y 103 rubros con aforo $0 y recaudo positivo ($67.899,8 M). |
| 3. Agente Financiero | Validado con observaciones | Recaudo anual Ene–Dic: $537.321,3 M (91.92% del aforo total; 96.54% sin recursos del balance de $27.956,6 M). Gastos anuales Ene–Dic: $484.159,9 M (82.76%). Diferencial presupuestal acumulado: $53.161,4 M. |
| 4. Agente de Nómina | Validado con observaciones | Parámetro $76.000,00 M fijado como constante prioritaria (pendiente neto dic: $75.930,0 M). Ejecución anual 2.1.1: $289.346,0 M / $363.198,7 M (79,67%), dejando saldo de apropiación de $73.852,8 M → brecha presupuestal exacta en 2.1.1 de $2.077,3 M, cubrible presupuestalmente con reaforo materializado de R10.0 ($2.331,1 M) vía Acuerdo CSU. |
| 5. Agente de Tesorería | Pendiente de conciliación | Referencias incorporadas (29-oct: $112.487,0 M; 31-oct: $129.880,0 M; 30-nov: $139.484,7 M; Propios/Func 30-nov: $88.864,8 M). El pico de enero en 2.1.2 ($72.239 M) confirma que los gastos CSV reflejan compromisos/obligaciones y no solo pagos bancarios. Falta extracto oficial bancario por recurso y confirmación documental ex-UNISALUD. |
| 6. Agente Normativo | Validado con observaciones | Restricciones de R12, R15, R16.*, R34 y R40 bloqueadas para nómina. Proyecto de Acuerdo CSU de facultades al Rector en diciembre figura como 'Pendiente de acto administrativo definitivo'. |
| 7. Agente Estadístico | Validado | Serie mensual completa Ene–Dic reconstruida con clasificación de 5 niveles de certeza para ingresos de diciembre; parámetro $76.000 M de nómina preservado sin extrapolación estadística. |
| 8. Agente Auditor | Validado con observaciones | Identidades aritméticas verificadas al centavo con Decimal sobre los 12 meses. Certificación definitiva condicionada a conciliación bancaria oficial por fuente, cuentas por pagar 2.1.2/2.3 y acto CSU. |
| 9. Agente Director Financiero (CFO) | Suficiencia Condicionada a Soportes Pendientes | Cobertura inmediata de nómina (Propios/Func 30-nov $88.864,8 M vs $75.930,0 M): 117.04% (margen $12.934,8 M antes de otras obligaciones). Cobertura con ingresos confirmados: 117.04%. En el plano presupuestal, la brecha de apropiación en 2.1.1 ($2.077,3 M) requiere formalizar el Acuerdo CSU usando los reaforos ya materializados. |