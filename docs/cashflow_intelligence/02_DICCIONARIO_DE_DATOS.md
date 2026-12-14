# 02. Diccionario de Datos y Catálogo Maestro Normativo
**Sistema:** VAFI Cash Flow Intelligence System — UPTC  
**Vigencia:** 2026

---

## 1. Estructura Longitudinal Depurada (`Flujo_Caja_Longitudinal_Depurado_2026.csv`)

| Campo | Tipo | Ejemplo | Regla de Integridad |
|---|---|---|---|
| `Vigencia` | `string` | `"2026"` | Año fiscal; conservado como texto. |
| `Mes` | `string` | `"Octubre"` / `"Noviembre"` | Generado dinámicamente al detectar cualquier columna `Valor <mes>` (extensible a `dic`, `ene`, etc.). |
| `Tipo de movimiento` | `enum` | `"INGRESO"` \| `"GASTO"` | Identifica la naturaleza del reporte origen. |
| `Unidad` | `string` | `"01 - ADMINISTRATIVA Y FINANCIERA"` | Unidad presupuestal normalizada. |
| `Sección` | `string` | `"FACULTAD INGENIERIA"` | Presente en Gastos; en Ingresos se etiqueta `"NO APLICA (INGRESOS)"`. |
| `Código presupuestal` | `string` | `"2.1.1.01.01.001.01.01"` | **Conservado estrictamente como texto** para evitar pérdida de ceros o truncamiento numérico. |
| `Recurso` | `string` | `"10.0"`, `"10.1"`, `"10.2"` | **Conservado estrictamente como texto** preservando diferencias decimales (`10.0 ≠ 10.1 ≠ 10.2`). |
| `Concepto` | `string` | `"Sueldo básico administrativos"` | Decodificado desde MacRoman a UTF-8 y saneado contra inyección de fórmulas CSV (`=`, `+`, `@`). |
| `Valor` | `Decimal(18,2)` / `int cents` | `45956164345.00` | Precisión exacta al centavo (Python `Decimal` / TypeScript centavos enteros). Admite valores negativos. |
| `Es negativo` | `boolean` | `"SI"` \| `"NO"` | Marca ajustes contables/reversiones conservados. |
| `Duplicado potencial` | `boolean` | `"SI"` \| `"NO"` | Marca filas exactamente idénticas con valor ≠ 0 para auditoría en ERP. |
| `Estado validación` | `enum` | `"Validado"` \| `"Validado con observaciones"` | Asignado automáticamente por el Agente 1 y verificado por el Agente 10. |
| `Archivo origen` / `Línea origen` | `string` / `int` | `"Gastos Mensuales.csv"` / `173` | Garantiza trazabilidad completa (*drill-down*) hasta la línea exacta del CSV original. |

---

## 2. Catálogo Maestro de Recursos y Matriz de Compatibilidad (Agente 3)

| Código | Clasificación Preliminar | Contrastación CSV | Macrogrupo | Restringido | Estado Verificación | Fundamento Normativo |
|---|---|---|---|---|---|---|
| `10.0` | Aportes Nación – Funcionamiento | Aportes para Funcionamiento | Transferencias Nacionales | No | Validado | Const. Art. 69; Ley 30/1992 Arts. 84-86; Est. Presupuestal UPTC |
| `10.1` | PIC Convencional | Aportes PIC Convencional | Transferencias Nacionales | Sí | Validado con observaciones | Ley 30/1992; lineamientos MEN PIC |
| `10.2` | PIC Territorial | Aportes PIC Territorial | Transferencias Nacionales | Sí | Validado con observaciones | Ley 30/1992; lineamientos MEN cobertura territorial |
| `10.3` | Pendiente de validación institucional | Aportes Procesos fortalecimiento a la gestión | Transferencias Nacionales | Sí | **Pendiente validación** | Requiere cargar resolución MEN 2026 |
| `10.5` | Política de Gratuidad | Matrículas Pregrado - Política de Gratuidad | Transferencias Nacionales | Sí | Validado con observaciones | Ley 2307 de 2023 y reglamentación vigente |
| `12` | Estampilla otras universidades | Estampilla Pro-UNAL y demás IES estatales | Inversión | Sí | Validado | Ley 1697 de 2013 |
| `13` | Excedentes de cooperativas | Excedentes Cooperativas Art. 142 Ley 1819/2016 | Destinación Específica | Sí | Validado con observaciones | Ley 1819 de 2016 Art. 142 |
| `14` | Pendiente de validación institucional | Matrículas Pregrado FSE / Política Gratuidad | Transferencias Nacionales | Sí | **Pendiente validación** | Requiere soporte normativo y contable (ajuste -$5.456 M) |
| `15` | Sistema General de Regalías | Asignaciones SGR / Extensión SGR | Inversión | Sí | Validado | Const. Art. 361; Ley 2056 de 2020 |
| `16.0` | Aportes de inversión | Aportes para Inversión y Rendimientos | Inversión | Sí | Validado | Ley 30/1992; Estatuto Presupuestal UPTC |
| `16.1` | Recursos de inversión – por validar | Inversión PFB Plan de Fomento al Bienestar | Inversión | Sí | **Pendiente validación** | Pendiente verificación resolución MEN PFB |
| `16.2` | Recursos de inversión – por validar | Inversión PFC Plan de Fomento a la Calidad | Inversión | Sí | **Pendiente validación** | Pendiente verificación resolución MEN PFC |
| `17` | Devolución descuento electoral | Devolución descuento por votación | Transferencias Nacionales | No | Validado | Ley 403 de 1997 |
| `18` | Artículo 87 – CESU | Artículo 87 CESU | Transferencias Nacionales | Sí | Validado | Ley 30 de 1992 Art. 87 |
| `20` | Recursos propios | Matrículas, inscripciones, grados, rendimientos | Recursos Propios | No | Validado | Const. Art. 69; Ley 30/1992; Est. General UPTC |
| `21` | Devolución IVA | Devolución IVA – IES | Transferencias Nacionales | No | Validado con observaciones | Estatuto Tributario Art. 92 |
| `31` | Posgrados | Matrículas, derechos de grado e inscripciones | Fondos Especiales | Sí | Validado con observaciones | Estatuto General UPTC y Acuerdos CSU Fondos Especiales |
| `32` | Extensión | Extensión y servicios técnicos/agropecuarios | Fondos Especiales | Sí | Validado con observaciones | Reglamento de Extensión UPTC |
| `33` | Convenios con derechos | Convenios con derechos económicos / Inv. | Convenios | Sí | Validado | Estatuto de Contratación UPTC y cláusulas contractuales |
| `34` | Convenios sin derechos | Convenios sin derechos / ICETEX Ac. 001/2019 | Convenios | Sí | Validado | Estatuto de Contratación UPTC / Acuerdo 001 de 2019 |
| `35` | Educación continuada | Educación continuada | Fondos Especiales | Sí | Validado con observaciones | Reglamentación interna Educación Continuada UPTC |
| `40` | Estampilla Pro UPTC | Estampilla Pro-UPTC | Inversión | Sí | Validado | Leyes autorizadoras Estampilla Pro-UPTC |
