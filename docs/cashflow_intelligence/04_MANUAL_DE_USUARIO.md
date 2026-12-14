# 04. Manual de Usuario — VAFI Cash Flow Intelligence System (UPTC)
**Audiencia:** Rectoría, Vicerrectoría Administrativa y Financiera (VAFI), Departamento de Tesorería, Departamento de Presupuesto, Dirección de Planeación, Consejo Superior Universitario (CSU) y Organismos de Control.

---

## 1. Acceso al Módulo
1. Ingrese a la plataforma VAFI (`vafi.vercel.app` o servidor local).
2. Desde la portada haga clic en **«Inteligencia Caja»** (o en la barra lateral izquierda seleccione el ícono de **Inteligencia de Caja**).

## 2. Uso de Filtros Dinámicos Sincronizados
- Haga clic en **«Filtros Dinámicos»** en la parte superior derecha.
- Puede filtrar simultáneamente por **Vigencia, Mes, Unidad, Recurso, Sección, Destinación, Tipo de Gasto, Tipo de Ingreso, Estado de Validación, Código presupuestal y Concepto**.
- Active la casilla **«Excluir UNISALUD y Fondos Independientes (SGR)»** para aislar el presupuesto universitario general de fondos con régimen independiente.
- Todos los KPIs, gráficos, tablas, el simulador y las respuestas de **CENTAVITO** se actualizan de manera sincronizada.

## 3. Recorrido por los 9 Módulos y CENTAVITO
1. **Módulo 1 — Resumen Ejecutivo:** Presenta los indicadores macro, la advertencia obligatoria de separación de perspectivas (Presupuestal vs Efectivo vs Tesorería), el comparativo mensual y el gráfico de cascada que explica la compresión del diferencial entre octubre y noviembre.
2. **Módulo 2 — Flujo Mensual:** Tabla comparativa mensual con **botón «Ver CSV» (Drill-Down)** para auditar línea por línea, más la descomposición exacta de los conceptos que explican la variación octubre–noviembre.
3. **Módulo 3 — Por Recurso:** Muestra las 22 fuentes **sin compensación cruzada automática**, sus restricciones normativas, alertas y brechas negativas. Haga clic en **«CSV»** en cualquier fila para auditar los registros exactos de ese recurso.
4. **Módulo 4 — Por Unidad:** Presenta el balance por facultad/seccional/unidad e identifica diferencias de cobertura entre archivos (UNISALUD / SGR).
5. **Módulo 5 — Nómina y Obligaciones Laborales:** Desglosa el código `2.1.1`, las fuentes que financian la nómina y los 15 principales conceptos laborales inaplazables.
6. **Módulo 6 — Proyección y Simulación:**
   - Ajuste cualquiera de los **16 parámetros de Diciembre 2026** (incluyendo el saldo inicial bancario real; si se deja vacío el sistema mantiene «No determinado»).
   - Alterne entre los escenarios **Conservador, Base y Favorable** para observar Dic 2026, Ene 2027, Q1 2027 y el horizonte móvil de 12 meses.
   - Revise la batería de **14 pruebas determinísticas de estrés**.
7. **Módulo 7 — Riesgos Financieros:** Mapa de calor 5×5, indicadores de concentración HHI, alertas de compatibilidad normativa (Agente 3), jerarquía de priorización (Agente 11) y Matriz de 12 Riesgos.
8. **Módulo 8 — Conciliación de Tesorería:** Ingrese el saldo inicial bancario, saldo del extracto y partidas restringidas/comprometidas para calcular automáticamente la diferencia de conciliación y los **6 niveles de disponibilidad**.
9. **Módulo 9 — Calidad y Auditoría:** Revise el puente de conciliación contra los controles de la Sección 18, la auditoría independiente (Agente 10), el registro de limitaciones y cargue **nuevos archivos CSV con meses futuros (`Valor dic`, `Valor ene`, etc.)** sin modificar código.
10. **Copiloto CENTAVITO e Informes:** Haga clic en cualquiera de las 10 preguntas de referencia o escriba su propia consulta. Exporte en un clic a **Excel (`.xlsx`)**, **CSV depurado**, **PDF (impresión ejecutiva)** o informes técnicos en Markdown.
