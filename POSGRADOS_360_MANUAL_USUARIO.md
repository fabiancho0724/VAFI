# MANUAL DE USUARIO — VAFI POSGRADOS 360° (UPTC)

## 1. Acceso y Roles de Gobernanza
1. En el menú lateral de VAFI, abra **Personal & Académico → Simulador de Posgrados** (o use el buscador global `⌘K` / `Ctrl+K` escribiendo *"Posgrados 360"* o *"VBCI"*).
2. En la esquina superior derecha puede verificar o seleccionar el perfil operativo (RBAC):
   - **Administrador:** habilita edición de parámetros estructurales (PVI/VBCI), importación ETL, guardado de escenarios, exportación y auditoría.
   - **Analista financiero / Editor de programas:** importa archivos, guarda escenarios y exporta informes (parámetros estructurales bloqueados).
   - **Auditor:** consulta completa, exportación y revisión del registro inmutable de corridas.
   - **Usuario de consulta:** simulación exploratoria y descarga de informes sin alteración de escenarios guardados.

## 2. Guía por Pestañas (8 Secciones Integradas)
1. **Pestaña 1 — Resumen & Escenarios:** seleccione cualquiera de los 12 escenarios preconfigurados (diferenciando `DOCUMENTAL` vs `EXPLORATORIO`), marque hasta **5 escenarios** para compararlos simultáneamente, revise el diagrama **Tornado** de sensibilidad del R31 y guarde sus propios escenarios.
2. **Pestaña 2 — VBCI / VCAP & Matrícula:**
   - Haga clic en cualquier celda de la **Matriz VBCI 2026** (Nivel × Modalidad) para actualizar el valor base. En Especializaciones puede activar la **Convergencia Bienal** (`×1,12` en 2027 / `×1,06` en 2028).
   - Ajuste `CP (20%)`, `C (20%)`, `E (30%)` y `P (30%)` con deslizadores, valores numéricos o botones del **baremo 1–5**. Revise el gráfico **Radar**, la **Cascada VBCI→VCAP** y el **Posicionamiento vs Mercado**.
   - En el **Simulador Individual de Matrícula**, seleccione programa, créditos y cualquiera de las **9 excepciones académicas** (incluyendo tarifa doctoral 50%, 4 créditos TG, 2 créditos sustentación y prevención de doble cobro). Active o desactive el fraccionamiento **60% / 40%**.
3. **Pestaña 3 — Histórico & SMLMV vs Créditos:** revise la evolución 2020–2026, el **Análisis Observacional puro** (`<10`, `10–15`, `>15` créditos sin topes ni mínimos), el **Motor Contrafactual** de 4 magnitudes (con tope metodológico configurable de 15 créditos y 4 créditos de terminación) y el comparativo SMLMV vs Créditos.
4. **Pestaña 4 — IAEP & Elasticidad:** pruebe los escenarios de referencia **Estabilidad 2022 (`6,228%`)** y **Volatilidad 2026 (`8,011%`)**, ajuste pesos normalizados y verifique la alerta automática del **piso mínimo del IPC**. En la derecha evalúe curvas **Precio–Demanda** y **Precio–Recaudo** bajo `ε = -1,19`.
5. **Pestaña 5 — Monte Carlo & Pareto:** configure iteraciones (`20.000` por defecto), semilla, volatilidad y correlación, pulse **Ejecutar 20.000 Iteraciones** (con barra de progreso y botón cancelar) y contraste los percentiles `P5–P95` y el riesgo de incumplimiento frente al benchmark 2027 (`\$41.000 M`). Debajo explore la **Frontera de Pareto** eligiendo el objetivo institucional.
6. **Pestaña 6 — R31, Equilibrio, 2036 & VAN:** analice el costeo **ABC** del Fondo R31 (`45,5%` deducción central + `35%` costos directos `60/40`), calcule **créditos de equilibrio** con semáforo, proyecte de **1 a 20 años** en valores **nominales o reales** y compare el **VAN 2027–2030** en modo **Costeo Dinámico ABC** vs **Estrés Estático**.
7. **Pestaña 7 — Datos ETL & Gobernanza:** descargue plantillas CSV, cargue archivos `.csv`, `.xlsx` o `.json` con anonimización automática de estudiantes, revise el puntaje de calidad y revierta con **Rollback** si es necesario; consulte el historial de corridas auditadas.
8. **Pestaña 8 — Centavito IA & Informes:** realice preguntas en lenguaje natural (con opción de lectura por voz femenina colombiana) y exporte informes de 16 secciones adaptados a **7 audiencias institucionales** en **PDF, Excel (.xlsx), CSV o JSON**.
