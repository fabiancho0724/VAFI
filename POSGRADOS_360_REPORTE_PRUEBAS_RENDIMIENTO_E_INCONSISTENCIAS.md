# REPORTE DE PRUEBAS, RENDIMIENTO, INCONSISTENCIAS Y SUPUESTOS — VAFI POSGRADOS 360°

## 1. Reporte de Pruebas Automatizadas (56 / 56 PASS)
Suite ejecutada: `vafi_cashflow_intelligence/test_vafi_cashflow_intelligence.py` (**100 % aprobada, 0 errores, 0 regresiones en módulos preexistentes**).

### Verificación Exacta de los 5 Casos de Referencia (`test_50`)

| Caso | Entrada | Valor Esperado | Resultado Verificado | Estado |
|---|---|---:|---:|:---:|
| **Caso 1** | Maestría presencial, `VBCI = \$630.000`, `CP=C=E=P=1`, `12 cr` | `VCAP = \$630.000` / `\$7.560.000` | `\$630.000` / `\$7.560.000` | **EXACTO** |
| **Caso 2** | Especialización virtual, `VBCI = \$315.000`, factores `= 0,80` | `VCAP = \$252.000` | `\$252.000` | **EXACTO** |
| **Caso 3** | Doctorado presencial, `VBCI = \$900.000`, factores `= 2,50` | `VCAP = \$2.250.000` | `\$2.250.000` | **EXACTO** |
| **Caso 4** | IAEP Estabilidad 2022 (`5,62/2,80/10,07`; `70/10/20`) y Volatilidad 2026 (`5,10/7,36/23`; `75/10/15`) | `6,228 %` y `8,011 %` | `6,228 %` y `8,011 %` | **EXACTO** |
| **Caso 5** | VAN 2027–2030 al `8 % E.A.` con flujos redondeados (`\$8.459,3M`, `\$8.621,6M`, `\$8.864,2M`, `\$9.194,9M`) | `\$29.019.531.303` | `\$29.019.531.303` | **EXACTO** |

### Regresión y Calidad Funcional
- `test_35`: **0 rutas rotas** (25/25 pantallas válidas en `App.tsx`, `Sidebar.tsx`, `Topnav.tsx`).
- `test_36`: **0 botones muertos** y **0 enlaces `href="#"`** en todo `src/`.
- `test_51`–`test_56`: verifican motores `financialEngine.ts`, `analyticsEngine.ts`, `dataPipeline.ts`, `reportExporter.ts`, las 12 herramientas en `centavito2CognitiveEngine.ts` y la existencia de todos los entregables documentales.

## 2. Reporte de Rendimiento
- **Compilación SPA (`esbuild`):** `278 ms`, cero errores TypeScript/JSX.
- **Impacto en carga inicial (`main.js`):** `252,3 KB` (**`78,5 KB` gzip**, incremento de apenas `+0,2 KB` gzip frente a la versión previa) gracias a `React.lazy` en `Posgrados360Screen.tsx` (chunk propio de `133 KB` cargado solo al abrir el laboratorio).
- **Motor Monte Carlo (20.000 iteraciones):** vectorizado sobre `Float64Array` con ejecución típica **< 40 ms** en navegador moderno y envoltura asíncrona cancelable (`runPosgradosMonteCarloAsync`) para mantener fluidez de interfaz.

## 3. Reporte de Inconsistencias Documentales Detectadas y Conciliadas
1. **VAN Escenarios Pesimista y Optimista (Estático vs Costeo Dinámico ABC):**
   - La tabla preliminar de estrés estático reporta VAN Pesimista `-\$5.283.052.396` (al asumir que todos los egresos suben `+10 %` aunque caigan los ingresos `-15 %`) y Optimista `+\$63.322.219.559`.
   - La Tabla 1 reconciliada del Documento Técnico bajo Costeo Dinámico ABC corrige este efecto (la deducción central del `45,5 %` y los costos variables del `14 %` se contraen cuando baja el recaudo), obteniendo VAN Pesimista `+\$15.082.247.935` (`RCCO = 1,135x`) y Optimista `+\$42.956.920.581` (`RCCO = 1,335x`).
   - **Solución implementada:** la Pestaña 6 ofrece ambos modos explícitamente separados (`Costeo Dinámico ABC` y `Estrés Estático`) para transparencia total ante el Consejo Superior.
2. **Diferencia por redondeo en VAN Base 2027–2030:**
   - Flujos anuales aproximados redondeados (Caso 5): `\$29.019.531.303`.
   - Flujos exactos Tabla 2 del Documento Técnico: `\$29.019.584.258` (vs `\$29.019.583.582` en tabla resumen; diferencia de `\$676` / `\$52.279` atribuible exclusivamente al redondeo de cifras intermedias).
3. **Armonización de población estudiantil:**
   - `5.170` = corte semestral 2026-1; `3.557` = filas agregadas en `Resumen Posgrados.csv` (117 combinaciones programa-sede-modalidad, `FHP = 70,72 %`); `6.897` / `6.945` = base anual histórica de 107 programas; `7.143` = matrículas semestrales acumuladas modeladas para Monte Carlo 2027.
4. **Disponibilidad de microdatos SIRA:**
   - El archivo local `Resumen Posgrados.csv` es un agregado por programa/sede/cuotas y **no contiene créditos inscritos por estudiante**. El laboratorio advierte explícitamente esta limitación y provee importación ETL (`CSV`/`XLSX`/`JSON`) con plantilla SIRA para reemplazar el perfil agregado en cuanto DTICS/SIRA suministren el archivo anonimizado.

## 4. Registro de Supuestos Metodológicos Adicionales (Exploratorios)
Todos los supuestos siguientes se etiquetan como **editables / exploratorios** y no como normas aprobadas:
- **Especificación isoelástica de demanda:** `D_nueva = D_base × (P_nuevo / P_base)^ε` (extensión metodológica configurable; no implica causalidad determinística demostrada).
- **Parámetros estocásticos de dispersión en Monte Carlo:** `σ_elasticidad = 0,22` acotada en `[-2,5 ; -0,2]`, `σ_demanda_lognormal = 0,085`, correlación intersemestral `ρ = 0,35` y volatilidad de costos `4,0 %`.
- **Desglose porcentual interno de las 8 actividades ABC:** plantilla referencial sumando 100 % de los costos directos (`60 %` fijos / `40 %` variables), parametrizable con contabilidad de costos por facultad.
- **Escenarios exploratorios 2, 5, 7, 8, 9, 11 y 12:** hipótesis de planeación claramente marcadas con etiqueta `EXPLORATORIO` frente a los escenarios `DOCUMENTAL`.
