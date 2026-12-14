# 05 — DIAGNÓSTICO COMPARATIVO DE FUENTES, METODOLOGÍA, FÓRMULAS Y REGISTRO DE VALIDACIONES (CIERRE 2026)

## 1. Diagnóstico Comparativo de Fuentes CSV
- **Ingresos:** `historico/Ingresos consolidados.csv` (MacRoman, oct–nov) → `Ingresos consolidados(1).csv` (UTF-8 BOM, `Valor aforo`, `oct`, `nov`, `dic`; vigencia `2026` como metadato). **Diferencia en Oct y Nov: `$0,00` (continuidad exacta).** 1 fila UNISALUD excluida y documentada (línea 117, `$0,00`).
- **Gastos:** `historico/Gastos Mensuales.csv` (MacRoman, oct–nov + fila total 1967) → `Gastos Mensuales(1).csv` (UTF-8 BOM, `Valor apropiacion`, `sep`, `oct`, `nov`, `dic`; fila total eliminada en origen). **Diferencia en Oct y Nov: `$0,00` (continuidad exacta).** 0 filas UNISALUD.

## 2. Explicación Forense de la Diferencia de $480.000.000,00
La diferencia exacta de $480.000.000,00 entre la apropiación total de gastos ($585.003.318.802,95) y el aforo total de ingresos ($584.523.318.802,95) NO corresponde a un déficit presupuestal de la vigencia ordinaria 2026. De los 22 recursos analizados, 21 están equilibrados al centavo ($0,00 de diferencia). El 100% de la diferencia se explica en el Recurso 15 (Sistema General de Regalías — SGR), donde la unidad 'PRESUPUESTO - SGR' (línea 262 de Gastos Mensuales(1).csv, código 2.3.3.04.05.002) registra una apropiación bienal de $480.000.000,00 sin contrapartida de aforo anual en Ingresos consolidados(1).csv (cuyo rubro SGR 1.1.02.06.002.01.03.00 figura en $0,00). Excluyendo PRESUPUESTO - SGR, el presupuesto anual 2026 está equilibrado exactamente en $584.523.318.802,95.

## 3. Fórmulas Exactas Implementadas (Decimal / Centavos Enteros)
- **Diferencial mensual:** `Ingresos reportados − Gastos reportados`
- **Reaforo potencial efectivo (Situación A):** `max(0, Recaudo efectivo acumulado − Aforo vigente)`
- **Reaforo potencial proyectado (Situación B):** `max(0, Recaudo total proyectado − Aforo vigente)`
- **Gastos de personal pendientes dic (anti-doble conteo):** `max(0, $76.000.000.000,00 − $69.967.700,00) = $75.930.032.300,00`
- **Disponibilidad compatible:** `Saldo efectivo tesorería − Recursos incompatibles (R12, R15, R16.*, R34, R40) − Afectaciones verificadas`
- **Cobertura inmediata:** `(Disponibilidad compatible / Obligaciones exigibles compatibles) × 100`
- **Brecha de liquidez:** `max(0, Obligaciones exigibles + Reserva mínima − Recursos disponibles compatibles)`
- **Recursos del balance (1.2.10.*):** `$27.956.627.235,76` aislados para impedir doble conteo con saldos iniciales bancarios.

## 4. Registro de Validaciones y Limitaciones (Auditoría de 9 Agentes)
| Agente | Estado | Hallazgo |
|---|---|---|
| 1. Agente de Ingeniería de Datos | Validado | CSV actualizados cargados en UTF-8 BOM (Ingresos: 259 filas válidas, 1 fila UNISALUD en $0 excluida; Gastos: 1965 filas válidas, 0 UNISALUD). Continuidad exacta ($0,00 diff) en Oct y Nov frente a versión anterior. |
| 2. Agente Presupuestal | Validado con observaciones | 21 de 22 recursos equilibrados al centavo; brecha exacta de $480,00 M explicada 100% por PRESUPUESTO - SGR (R15). Identificados 2 recursos con exceso 4T sobre aforo (R18: $44,26 M; R16.2: $10,68 M) y 27 filas con apropiación negativa en R32/R35. Falta ejecución acumulada anual Ene–Sep. |
| 3. Agente Financiero | Validado con observaciones | Proyección de cierre estructurada sin inventar recaudos ni asumir ejecución automática del 100%. Recursos del balance ($27.956,63 M) aislados para evitar doble conteo. |
| 4. Agente de Nómina | Validado | Parámetro $76.000,00 M fijado como constante prioritaria en los 3 escenarios; descontados $69,97 M ejecutados en dic (saldo pendiente exacto: $75.930,03 M). 100% de apropiación 2.1.1 ($363.198,74 M) en 15 fuentes compatibles y $0 en restringidos. |
| 5. Agente de Tesorería | Pendiente de conciliación | Incorporadas referencias reportadas (Global 30-nov: $139.484,7 M; Propios/Func 30-nov: $88.864,8 M), pero falta estado oficial de bancos por recurso/cuenta y confirmación documental de exclusión UNISALUD. |
| 6. Agente Normativo | Validado con observaciones | Restricciones de R12, R15, R16.*, R34 y R40 bloqueadas para nómina. El Proyecto de Acuerdo CSU de facultades al Rector figura como 'Pendiente de acto administrativo definitivo'. |
| 7. Agente Estadístico | Validado | Proyección determinística con jerarquía de 5 niveles; cero extrapolaciones estadísticas indebidas sobre 3–4 observaciones mensuales. Parámetro $76.000 M no sustituido por promedios históricos. |
| 8. Agente Auditor | Validado con observaciones | Identidades aritméticas verificadas al centavo con Decimal contra los 15 controles de la Sección 4. Certificación automática definitiva de suficiencia condicionada hasta cargar ejecución acumulada anual, conciliación bancaria oficial por recurso y cuentas por pagar no laborales. |
| 9. Agente Director Financiero (CFO) | Suficiencia Condicionada a Soportes Pendientes | La referencia de recursos propios y funcionamiento al 30-nov ($88.864,8 M) cubre 117.04% del saldo pendiente de nómina diciembre ($75.930,0 M), con margen preliminar de $12.934,8 M antes de otras obligaciones contractuales de funcionamiento. La certificación definitiva de suficiencia integral queda condicionada a conciliar extractos bancarios por fuente, verificar cuentas por pagar 2.1.2/2.3 y confirmar el acto administrativo del CSU. |
