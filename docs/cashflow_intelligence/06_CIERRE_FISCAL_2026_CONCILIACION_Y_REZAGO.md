# Informe Técnico de Flujo de Caja, Rezago Presupuestal y Cierre Fiscal 2026 — UPTC (VAFI)

**Generado:** 2026-12-15T11:19:51 | **Estado de auditoría:** `VALIDADO_PROVISIONAL_PENDIENTE_CONCILIACION_BANCARIA_Y_GOOBI`

## 1. Portada Institucional

Universidad Pedagógica y Tecnológica de Colombia — UPTC — Vicerrectoría Administrativa y Financiera — VAFI. Informe Técnico de Flujo de Caja, Rezago Presupuestal y Cierre de la Vigencia Fiscal 2026. Corte efectivo: Corte parcial diciembre 2026 (pendiente confirmación exacta de día y certificación bancaria). Estado de auditoría (Agente 09): VALIDADO_PROVISIONAL_PENDIENTE_CONCILIACION_BANCARIA_Y_GOOBI.

## 2. Resumen Ejecutivo

Con base en la conciliación de las tres fuentes presupuestales (Resumen Hoy, Ingresos Flujo y Gastos Flujo, excluyendo UNISALUD), la UPTC registra al corte un recaudo acumulado de $565.247,6 M (96,76% del aforo), compromisos por $483.753,7 M y pagos por $428.512,7 M, generando una caja presupuestal teórica de $136.734,9 M y compromisos pendientes de pago/ejecución por $55.241,0 M. En el escenario Base de cierre al 31 de diciembre —incorporando la estimación de nómina de $76.000,0 M sin doble conteo—, la Universidad alcanzaría un recaudo total de $575.949,5 M, pagos acumulados de $530.896,7 M, caja presupuestal proyectada de $45.052,8 M y un rezago total estimado de $34.068,2 M (CxP estimadas $19.651,0 M + Reservas potenciales $14.417,2 M), dejando una disponibilidad agregada post-rezago de $10.984,6 M (y de $2.474,6 M en escenario Conservador).

## 3. Objeto y Alcance

Integrar, conciliar y proyectar el cierre financiero de la vigencia 2026 al 31 de diciembre mediante la arquitectura multiagente de 9 agentes especializados y 15 validaciones automáticas, determinando recaudo de cierre, compromisos, obligaciones, pagos, caja teórica, Cuentas por Pagar, Reservas Presupuestales, disponibilidad neta post-rezago y potencial de Recursos del Balance 2027, excluyendo UNISALUD y sin financiar obligaciones 2026 con recursos 2027.

## 4. Fuentes de Información y Calidad de Datos

Se procesaron tres fuentes primarias con aritmética exacta Decimal: (1) Resumen Hoy.csv (22 recursos, excluyendo fila total y fila vacía; Recaudo $565.247,6 M, Aforo $584.147,1 M, Compromisos $483.753,7 M, Pagos $428.512,7 M); (2) Ingresos Flujo(1).csv (260 filas Ene–Dic 2026, excluyendo 1 registro de 03 - UNISALUD por $4,55 M); y (3) Gastos Flujo(1).csv (1.965 filas Ene–Dic 2026, clasificados 2.1.1 a 2.3).

## 5. Conciliación entre Archivos Fuente

Sin forzar equilibrio artificial, se explican cuantitativamente las cuatro diferencias: (a) $480,0 M entre Apropiación Gastos y Aforo Detallado = 100% PRESUPUESTO - SGR (R15); (b) $376,2 M entre Aforo Detallado y Resumen Hoy = R31 (+$25,73 M) y R33 (+$350,52 M); (c) $27.926,3 M entre Total recaudo Resumen Hoy y suma mensual = Recursos del Balance 1.2.10.* ($27.956,6 M) más reclasificación cruzada R32 ↔ R33 (~$8.760 M); y (d) $406,1 M (0,08%) entre Gastos mensuales y Compromisos Resumen Hoy, confirmando que los movimientos mensuales de gastos corresponden a compromisos presupuestales y NO a pagos efectivos.

## 6. Estado Presupuestal y Financiero al Corte Actual

Al corte de Resumen Hoy.csv: Aforo vigente $584.147,1 M, Recaudo acumulado $565.247,6 M (96,76%), Compromisos $483.753,7 M, Pagos $428.512,7 M, Compromisos pendientes de pago/ejecución (C−P) $55.241,0 M (columna original 'Cuentas por Pagar'), Caja presupuestal teórica (Rec−Pag) $136.734,9 M y Disponibilidad tras compromisos (Rec−Comp) $81.493,8 M.

## 7. Comportamiento Histórico Enero–Noviembre y Diciembre Parcial

Los meses enero–noviembre se registran como serie histórica ejecutada; diciembre es un mes parcialmente ejecutado ($1.323,4 M en 43 registros de ingresos y $2.208,2 M en 137 registros de gastos, incluidos $70,0 M en 2.1.1). Todas las proyecciones aplican Cierre = Acumulado al corte + Proyección pendiente sin doble contabilización.

## 8. Proyección de Ingresos al Cierre (Backtesting Ene–Nov)

El Agente 08 evaluó retrospectivamente 5 modelos estadísticos acotados por recurso (MA3, Mediana, WMA, SES, Lineal acotada) excluyendo Recursos del Balance. En escenario Base se proyecta un recaudo pendiente en diciembre de $10.701,9 M, para un recaudo total al cierre de $575.949,5 M (98.6% del aforo vigente).

## 9. Reaforos y Modificaciones Presupuestales (Proyecto de Acuerdo CSU)

Se identifican 9 recursos con recaudo superior al aforo en Resumen Hoy.csv, sumando un exceso materializado de $11.512,9 M y un reaforo potencial al cierre de $13.542,4 M (incluyendo R16.2 con aforo $0). El Proyecto de Acuerdo ante el CSU facultaría al Rector durante diciembre de 2026 para formalizar traslados, adiciones y reducciones; se mantiene como pendiente de acto administrativo definitivo y se aclara que no crea nuevo efectivo bancario.

## 10. Proyección de Compromisos y Gastos al Cierre

Los compromisos adicionales proyectados en diciembre ascienden a $81.211,2 M (nómina neta + contratación y funcionamiento no-nómina acotados por apropiación disponible), llevando el cierre de compromisos a $564.964,9 M (96.72%).

## 11. Análisis de Nómina y Obligaciones Laborales de Diciembre

Se fija el parámetro institucional de nómina de diciembre en $76.000,0 M. Descontando $70,0 M ya registrados en diciembre (2.1.1), el saldo pendiente neto es $75.930,0 M. La apropiación disponible del grupo 2.1.1 es $73.852,8 M, determinando una necesidad de modificación presupuestal 2.1.1 de $2.077,3 M. Los recursos de inversión (R12, R15, R16.*, R40) aportan $0 a nómina; la cobertura de caja compatible es 152.29%.

## 12. Proyección de Pagos y Flujo de Caja de Diciembre

Los pagos pendientes estimados de diciembre ascienden a $102.384,0 M, para un acumulado anual de pagos de $530.896,7 M (90.88%). La caja presupuestal teórica pasa de $136.734,9 M al corte a $45.052,8 M al 31 de diciembre (de la cual $28.004,4 M tiene destinación restringida). Se incluye programación semanal simulada sujeta a fechas exactas de Tesorería.

## 13. Proyección de Cuentas por Pagar, Reservas y Rezago Presupuestal

Provisional hasta reporte oficial de obligaciones GOOBI: el rezago total proyectado (C_cierre − P_cierre) asciende a $34.068,2 M, compuesto por Cuentas por Pagar estimadas (O − P) de $19.651,0 M y Reservas Presupuestales potenciales (C − O) de $14.417,2 M. La identidad C ≥ O ≥ P se cumple al centavo en las 22 fuentes y el consolidado.

## 14. Análisis de Liquidez y Cobertura por Fuente (22 Recursos)

La cobertura institucional de pagos es 108.49%, cobertura de nómina 152.29% y cobertura del rezago 132.24%. Sin embargo, al evaluar de forma aislada las 22 fuentes (sin compensación cruzada ilegal), se detectan 6 fuentes con alerta de disponibilidad negativa (brecha aislada $11.719,6 M), destacándose al corte R10.5 Gratuidad, R16.0 Inversión y R34 Convenios sin derechos (Acuerdo 060 de 2017).

## 15. Escenarios de Cierre y Pruebas de Estrés

Disponibilidad neta post-rezago por escenario: Conservador $2.474,6 M, Base $10.984,6 M, Favorable $16.088,7 M. En las 8 pruebas de estrés (-5% a -20% recaudo pendiente, +5%/+10% nómina, +15% inversión, +15 pp causación), no se aplazan pagos exigibles para maquillar liquidez y se cuantifican los márgenes de absorción por fuente.

## 16. Riesgos Financieros, Presupuestales y Normativos

Atención focalizada en las 6 fuentes con déficit al corte o al cierre (10.5, 13, 16.0, 33, 34, 35), que suman una brecha aislada de $11.719,6 M y NO deben compensarse con excedentes de fuentes incompatibles. | Incorporación formal de los reaforos materializados ($11.512,86 M en 9 recursos) y traslados requeridos una vez el Honorable Consejo Superior Universitario expida el acto administrativo definitivo. | Validación de la composición exacta entre Cuentas por Pagar (O − P) y Reservas Presupuestales (C − O) mediante el reporte oficial de obligaciones causadas de GOOBI. | Conciliación bancaria oficial de Tesorería por cuenta y fuente para certificar la caja presupuestal teórica ($136.734,87 M) frente a extractos bancarios reales ($139.484,67 M reportados al 30-nov). | No comprometer ni pagar obligaciones de la vigencia 2026 con cargo a recursos ordinarios de la vigencia fiscal 2027.

## 17. Conclusión Financiera Objetiva

Dictamen: SUFICIENCIA AGREGADA CONDICIONADA CON ALERTAS FOCALIZADAS POR FUENTE. Con base en la conciliación de las tres fuentes presupuestales (Resumen Hoy, Ingresos Flujo y Gastos Flujo, excluyendo UNISALUD), la UPTC registra al corte un recaudo acumulado de $565.247,6 M (96,76% del aforo), compromisos por $483.753,7 M y pagos por $428.512,7 M, generando una caja presupuestal teórica de $136.734,9 M y compromisos pendientes de pago/ejecución por $55.241,0 M. En el escenario Base de cierre al 31 de diciembre —incorporando la estimación de nómina de $76.000,0 M sin doble conteo—, la Universidad alcanzaría un recaudo total de $575.949,5 M, pagos acumulados de $530.896,7 M, caja presupuestal proyectada de $45.052,8 M y un rezago total estimado de $34.068,2 M (CxP estimadas $19.651,0 M + Reservas potenciales $14.417,2 M), dejando una disponibilidad agregada post-rezago de $10.984,6 M (y de $2.474,6 M en escenario Conservador).

## 18. Recomendaciones Estratégicas y Recursos del Balance 2027 (Provisional)

Sin compensar déficits entre fuentes, los recursos con disponibilidad neta positiva post-rezago suman potencialmente $22.704,3 M susceptibles de evaluación como Recursos del Balance 2027 (estado provisional hasta cierre oficial). Se recomienda: (1) formalizar el acuerdo CSU para cubrir el ajuste de apropiación 2.1.1 ($2.077,3 M); (2) extraer el reporte de obligaciones causadas de GOOBI; (3) conciliar la caja teórica contra extractos bancarios oficiales; (4) gestionar giros de Gratuidad (R10.5) e inversión (R16.0) y restringir compromisos de convenios (R33/R34) a recaudo efectivo.

## 19. Anexos de Trazabilidad y Auditoría (9 Agentes y 15 Validaciones)

Auditoría automatizada Agente 09: 10/15 reglas aprobadas, 5 observaciones provisionales, 0 fallos bloqueantes.

## Matriz de Auditoría — 15 Validaciones Automáticas (Agente 09)

| ID | Regla | Estado | Evidencia |
|---|---|---|---|
| VAL-01 | Compromisos ≥ Obligaciones ≥ Pagos (C ≥ O ≥ P) | **APROBADO** | Consolidado: C=$564.964,9 M ≥ O=$550.547,7 M ≥ P=$530.896,7 M. |
| VAL-02 | Compromisos proyectados vs Apropiación definitiva | **OBSERVACION** | Recursos que requieren modificación presupuestal (CSU pendiente): 10.0, 14, 32, 35. |
| VAL-03 | Identidad del rezago: Rezago = CxP + Reservas = C − P | **APROBADO** | Rezago=$34.068,2 M | CxP+Res=$34.068,2 M | Δ=0.00 COP. |
| VAL-04 | Identidad de caja: Saldo final = Saldo inicial + Entradas − Salidas | **APROBADO** | Caja cierre=$45.052,8 M vs calculada=$45.052,8 M (Δ=2.00 COP). |
| VAL-05 | No duplicidad de movimientos parciales de diciembre | **APROBADO** | Nómina dic CSV ($70,0 M) descontada del parámetro total ($76.000,0 M); neto pendiente = $75.930,0 M. |
| VAL-06 | Suma de 22 recursos = Consolidado (fila total CSV excluida) | **APROBADO** | Las 22 filas de recurso suman exactamente el consolidado sin duplicar la línea 24 de Resumen Hoy.csv. |
| VAL-07 | Conciliación cuantitativa entre los 3 CSV originales | **OBSERVACION** | Diferencias documentadas sin maquillaje: $480 M (SGR), $376,24 M (R31/R33), $27.926 M (Balance + R32/R33), $406,14 M (Compromisos). |
| VAL-08 | Recursos del balance excluidos de proyección recurrente | **APROBADO** | Los $27.956,63 M de rubros 1.2.10.* (ya en Total recaudo de Resumen Hoy) se excluyen de la extrapolación mensual. |
| VAL-09 | Compatibilidad jurídica: recursos de inversión excluidos de nómina | **APROBADO** | Nómina asignada a recursos de inversión (R12, R15, R16.*, R40) = $0,00. |
| VAL-10 | Exclusión verificada y conciliada de UNISALUD | **APROBADO** | Excluido 1 registro de '03 - UNISALUD' por $4.554.705,00 (agosto, R31). |
| VAL-11 | Prohibición de financiar obligaciones 2026 con recursos 2027 | **APROBADO** | El modelo cierra exclusivamente con recursos de la vigencia 2026; cualquier brecha se reporta explícitamente. |
| VAL-12 | Separación entre ejecutado, proyectado y estimación provisional | **OBSERVACION** | CxP/Reservas y programación semanal etiquetadas como provisionales hasta reporte GOOBI y certificación bancaria. |
| VAL-13 | Verificación de estado de facultades CSU y reaforos | **OBSERVACION** | Estado CSU: Pendiente acto administrativo CSU. Reaforos materializados ($11.512,86 M) no se asumen incorporados automáticamente. |
| VAL-14 | Disponibilidad neta post-rezago = Caja cierre − Rezago = Recaudo − Compromisos | **APROBADO** | Disponibilidad neta post-rezago = $10.984,6 M (Δ=0.00 COP). |
| VAL-15 | Sin compensación automática de fuentes deficitarias | **OBSERVACION** | Fuentes con déficit aislado sin subsidio cruzado: 10.5, 13, 16.0, 33, 34, 35 (brecha agregada $11.719,6 M). |