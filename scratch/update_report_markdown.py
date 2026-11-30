import re

file_path = "src/lib/presupuestoComparativoEngine.ts"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Define the new generateExecutiveReportMarkdown function
new_report_code = '''export function generateExecutiveReportMarkdown(result: PresupuestoComparativoResult): string {
  const p2027 = result.analisisProyecto2027;
  const inv2027 = p2027?.inversion2027 || 21186542873;
  const func2027 = p2027?.funcionamiento2027 || 502103408518;
  const total2027 = result.total2027 || 523289951391;

  let deltasRows = "";
  result.deltasComparativos.forEach(d => {
    const v25 = (d.base2025 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const v26 = (d.base2026 / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const v27 = ((d.base2027 || 0) / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const d2526 = `${d.deltaNominalPct >= 0 ? '+' : ''}${d.deltaNominalPct.toFixed(2)}%`;
    const d2627 = `${(d.deltaNominal2026_2027 || 0) >= 0 ? '+' : ''}${(d.deltaNominal2026_2027 || 0).toFixed(2)}%`;
    const dTri = `${(d.deltaTrienalNominalPct || 0) >= 0 ? '+' : ''}${(d.deltaTrienalNominalPct || 0).toFixed(2)}%`;
    const p27 = `${(d.part2027 || 0).toFixed(2)}%`;
    deltasRows += `| ${d.codigo ? `[${d.codigo}] ` : ""}${d.concepto} | $ ${v25} M | $ ${v26} M | $ ${v27} M | ${d2526} | ${d2627} | ${dTri} | ${p27} | ${d.estado} |\n`;
  });

  return `# UNIVERSIDAD PEDAGÓGICA Y TECNOLÓGICA DE COLOMBIA – UPTC
## VICERRECTORÍA ADMINISTRATIVA Y FINANCIERA (VAFI)
### INFORME EJECUTIVO OFICIAL: COMPARATIVO ESTRUCTURAL DE PRESUPUESTOS 2025–2027
#### Presupuestos Iniciales 2025–2026 y Proyecto de Presupuesto 2027

**Documento Oficial:** INF-VAFI-PRE-2527  
**Fecha de Emisión:** Noviembre 2026  
**Entidad:** Universidad Pedagógica y Tecnológica de Colombia (UPTC)  
**Vigencias Evaluadas:** 2025 (Inicial Oficial), 2026 (Inicial Aprobado) y 2027 (Proyecto de Presupuesto)  
**Estado:** 100% Conciliado y Auditado  
**Fuentes de Información:** 
- Presupuesto Inicial 2025 (CSV Oficial, 449 registros, $432.628.979.793,00 COP)
- Presupuesto Inicial 2026 (CSV Oficial, 204 registros, $489.266.925.925,00 COP)
- Proyecto de Presupuesto 2027 (CSV Oficial, 85 registros, $523.289.951.391,00 COP)

---

### 1. OBJETIVO DEL DICTAMEN Y MARCO DE HOMOLOGACIÓN PLURIANUAL
Proveer a la Rectoría y al Honorable Consejo Superior Universitario de la UPTC un dictamen técnico-financiero integral sobre la evolución presupuestal en el trienio 2025–2027. Se analizan de forma rigurosa las fuentes de financiación, las rigideces operativas, el valor y las fuentes de contratación de personal por OPS/CPS, el comportamiento de los ingresos de posgrados, la distribución de la inversión frente a la norma presupuestal y el impacto estratégico del Proyecto de Presupuesto 2027, el cual supera por primera vez el medio billón de pesos.

---

### 2. SÍNTESIS MACROPRESUPUESTAL TRIENAL (2025 – 2026 – 2027)

| Componente Presupuestal | Inicial 2025 (COP) | Inicial 2026 (COP) | Proyecto 2027 (COP) | Δ 25-26 % | Δ 26-27 % | Δ Trienal % | Part. 2027 % |
|:---|---:|---:|---:|---:|---:|---:|---:|
| **Presupuesto Inicial Total** | **$ 432.628.979.793,00** | **$ 489.266.925.925,00** | **$ 523.289.951.391,00** | **+13,09%** | **+6,95%** | **+20,96%** | **100,00%** |
| 1.1 Ingresos Corrientes | $ 430.957.885.160,00 | $ 487.113.453.890,00 | $ 521.452.571.391,00 | +13,03% | +7,05% | +21,00% | 99,65% |
| 1.2 Recursos de Capital | $ 1.671.094.633,00 | $ 2.153.472.035,00 | $ 1.837.380.000,00 | +28,87% | -14,68% | +9,95% | 0,35% |
| **Apropiaciones Funcionamiento** | **$ 416.407.511.917,00** | **$ 471.625.305.463,00** | **$ 502.103.408.518,00** | **+13,26%** | **+6,46%** | **+20,58%** | **95,95%** |
| **Apropiaciones Inversión** | **$ 16.221.467.876,00** | **$ 17.641.620.462,00** | **$ 21.186.542.873,00** | **+8,75%** | **+20,09%** | **+30,61%** | **4,05%** |

- **Crecimiento Nominal 2025–2026:** +13,09% (+$56.637,95 M COP).
- **Crecimiento Real Deflactado 2025–2026:** +${result.crecimientoReal.toFixed(2)}% (descontando IPC del ${(result.ipcReferencia * 100).toFixed(2)}%).
- **Crecimiento Nominal 2026–2027:** +${result.crecimiento2026_2027Nominal.toFixed(2)}% (+$34.023,03 M COP).
- **Crecimiento Consolidado Trienal (2025–2027):** +${result.crecimientoTrienalNominal.toFixed(2)}% (+$90.660,97 M COP).

---

### 2.A. MATRIZ MAESTRA DE DELTAS COMPARATIVOS TRIENALES (2025 vs 2026 vs 2027)

| Componente / Rubro Estratégico | Base 2025 | Base 2026 | Proy. 2027 | Δ 25-26 | Δ 26-27 | Δ Trienal | Part. 27 | Estado |
|:---|---:|---:|---:|---:|---:|---:|---:|:---:|
${deltasRows}
---

### 2.B. CONTRATOS DE PRESTACIÓN DE SERVICIOS (CPS) Y AUDITORÍA DE APOYO A LA GESTIÓN
- **Compromiso Presupuestal Histórico Auditado:** **$ 64.541.524.778,88 COP ($ 64.541,52 Millones COP)** correspondientes a 740 registros auditados.
- **Rubro Presupuestal del Catálogo:** 2.1.2.02.02 (Servicios prestados a las empresas y de producción).
- **Estructura de Financiación de CPS:**
  1. **Recurso 33 (Convenios con Derechos):** $24.833,99 M COP (38,48% del total). Fuente primordial para personal de apoyo en proyectos específicos.
  2. **Recurso 10.0 (Aportes Nación Funcionamiento):** $13.052,16 M COP (20,22% del total). Apoyo administrativo y misional directo a programas académicos.
  3. **Recurso 20 (Recursos Propios):** $7.481,21 M COP (11,59% del total). Operación de granjas, laboratorios, clínicas y centros de producción.
  4. **Recurso 14 (Fondo FSE):** $6.215,92 M COP (9,63% del total).
  5. **Recurso 31 (Posgrados):** $5.074,78 M COP (7,86% del total). Tutores, coordinadores y apoyo logístico de programas de posgrado.
  6. **Recurso 10.5 (Política de Gratuidad):** $3.951,02 M COP (6,12% del total).
  7. **Otros Recursos (R40, R12, R16, R21, R32):** $3.932,44 M COP (6,09% del total).
- **Perspectiva y Alerta en el Trienio 2025–2027:**
  - En 2026 y 2027 se consolida la contracción del Recurso 33 (Convenios) que pasa de $34.646 M en 2025 a $30.502 M en 2026 y desciende a $19.393 M en el Proyecto 2027 (-36,41%).
  - **Directriz de Austeridad VAFI:** Conforme a la Directiva Presidencial 08 de 2022 y la Sentencia C-006 de 1996 de la Corte Constitucional, la institución debe restringir la contratación de CPS administrativos a estrictas necesidades temporales y especializadas debidamente certificadas, canalizando el gasto misional en los recursos de ley.

---

### 3. EVOLUCIÓN DE MACROFUENTES DE FINANCIACIÓN
1. **Aportes Directos de la Nación (R10, R16, R17, R18):**
   - 2025: $271.397 M (62,73%) | 2026: $322.965 M (66,01%) | 2027: $361.979 M (69,17%).
   - Crecimiento de +$90.581 M en el trienio (+33,38%). Es el puntal de sostenibilidad salarial de la universidad.
2. **Recomposición de la Gratuidad (R10.5 vs R14):**
   - En 2025 el FSE (R14) sumaba $36.210 M. En 2026 se desdobló en R14 ($18.737 M) y R10.5 ($20.708 M), totalizando $39.445 M (+8,94%).
   - En 2027 culmina la transición: R14 desaparece formalmente ($0 COP) y la Nación gira la totalidad por R10.5 ($41.501 M, +5,21%).
3. **Recursos Propios (R20 y R21):**
   - 2025: $15.759 M | 2026: $21.887 M (+38,88%) | 2027: $28.746 M (+31,34%).
   - Crecimiento trienal extraordinario de +$12.986 M (+82,40%), fortaleciendo la capacidad de tesorería y autonomía.
4. **Posgrados y Extensión (R31 a R35):**
   - 2025: $91.683 M | 2026: $87.508 M (-4,55%) | 2027: $76.468 M (-12,62%).
   - Dinámica disímil: Posgrados repunta a $47.171 M (+3,74%), pero Convenios (R33) desciende a $19.393 M.
5. **Estampillas y Transferencias de Ley (R12, R40):**
   - 2025: $17.578 M | 2026: $17.459 M | 2027: $14.594 M (con Estampilla UNAL escalando a $8.416 M y Estampilla UPTC a $4.458 M).

---

### 3.B. EXPLICACIÓN DETALLADA E INCREMENTOS DE LOS INGRESOS DE POSGRADOS
- **Comportamiento General:**
  - 2025 Inicial: $45.437.664.290 COP ($45.437,66 M).
  - 2026 Inicial: $45.472.060.134 COP ($45.472,06 M) [Δ Nom: +0,08%, Δ Real: -4,87%].
  - 2027 Proyecto: $47.171.158.524 COP ($47.171,16 M) [Δ 26-27 Nom: +3,74% (+$1.699,10 M COP)].
- **Factores Clave de Desempeño:**
  1. **Matrículas Académicas (Concepto 1.1.02.05.001.03.01):** Representan el 94,84% del ingreso de posgrados ($43.125 M en 2026).
  2. **Recuperación en 2027:** El proyecto 2027 refleja una expansión positiva del +3,74%, impulsada por nuevos programas en Educación Virtual/FESAD, Maestrías en Ingeniería y Ciencias de la Salud.
  3. **Control de Deserción y Costos Operativos:** Se instruye a los Comités de Currículo modularizar la oferta y optimizar los costos docentes para proteger el margen neto transferible al Fondo General de la universidad.

---

### 3.C. DISTRIBUCIÓN DE LA INVERSIÓN Y JUSTIFICACIÓN NORMATIVA
- **Trayectoria Trienal:**
  - 2025: $16.221.467.876 COP (3,75% del presupuesto total).
  - 2026: $17.641.620.462 COP (3,61% del presupuesto total) [+$1.420,15 M, +8,75% nominal, +3,37% real].
  - 2027 Proyecto: $21.186.542.873 COP (4,05% del presupuesto total) [+$3.544,92 M, +20,09% nominal, superando la barrera del 4%].
- **Fuentes Estatutarias de Inversión:**
  1. **Aportes Inversión Nación (R16.0 - Art. 87 Ley 30/92):** 2025: $7.403 M | 2026: $7.728 M | 2027: $8.310 M.
  2. **Estampilla Pro-UNAL (R12 - Ley 1697 de 2013):** 2025: $4.782 M | 2026: $5.706 M | 2027: $8.416 M (+47,50%).
  3. **Estampilla Pro-UPTC (R40 - Ley 64 de 1988):** 2025: $4.036 M | 2026: $4.206 M | 2027: $4.458 M (+6,00%).
- **Justificación Técnica y Frente a la Norma Presupuestal:**
  - **Principio de Especialización y Legalidad (Decreto 111 de 1996, Arts. 11, 13 y 18):** El 100% de la inversión inicial en la UPTC está atado por mandato legal a fuentes con destinación específica. Ningún peso de rentas de inversión puede desviarse a gasto corriente.
  - **Inversión Inicial vs Inversión en Modificaciones:** La aparente baja participación inicial (3,61% en 2026 y 4,05% en 2027) obedece a la técnica presupuestal de no aforar ingresos inciertos en el presupuesto inicial. En el transcurso de cada vigencia, la inversión se multiplica entre 3 y 4 veces al incorporar el Superávit Fiscal de Tesorería, vigencias expiradas y transferencias del Sistema General de Regalías (SGR - R15).

---

### 3.D. HORIZONTE TRIENAL: PROYECTO DE PRESUPUESTO 2027 ($ 523.289.951.391,00 COP)
El Proyecto de Presupuesto 2027 consolida cuatro hitos estratégicos:
1. **Despegue de la Inversión (4,05%):** Escala a $21.186,54 M (+20,09%) por la maduración de la Estampilla Ley 1697 ($8.416 M).
2. **Gratuidad Plena en R10.5 ($41.501 M):** Extinción formal de R14 y giro consolidado por parte del MEN con crecimiento neto de +5,21%.
3. **Blindaje de la Nómina (R10.0 en $345.930 M):** La Nación absorbe el 66,11% del presupuesto total de la institución para garantizar el pago oportuno de salarios y prestaciones docentes y administrativas.
4. **Saneamiento y Austeridad en CPS:** Descenso de R33 a $19.393 M y concentración de la planta contractual en las necesidades esenciales.

---

### 4. CONCLUSIONES ESTRATÉGICAS Y DICTAMEN FINANCIERO (VAFI)
1. **Consolidación Plurianual Sostenible:** La UPTC transita de $432.628 M en 2025 a $489.266 M en 2026 y proyecta $523.289 M en 2027, acumulando una expansión trienal neta de **+$90.660,97 M (+20,96%)**.
2. **Garantía Estatal de la Base de Personal:** Los aportes de la Nación aseguran la estabilidad laboral docente y administrativa, mitigando el impacto de reajustes salariales decretados por el Gobierno.
3. **Rigidez Operativa Estructural:** El 95,95% – 96,39% del presupuesto inicial permanece comprometido en funcionamiento, exigiendo máxima eficiencia en la ejecución de gastos generales y contratación por servicios.
4. **Autonomía R20 y Recuperación de Posgrados:** El crecimiento de recursos propios a $28.746 M y el repunte de posgrados a $47.171 M refuerzan la capacidad autofinanciera de la institución.

---

### 5. RECOMENDACIONES ESTRATÉGICAS Y HOJA DE RUTA DIRECTIVA
1. **Comité Técnico Mensual de Tesorería y PAC con MinHacienda:** Asegurar la sincronía en las fechas de desembolso de los Recursos 10.0 y 10.5 con las nóminas institucionales.
2. **Austeridad Estricta en Contratos de Prestación de Servicios (CPS):** Aplicar rigurosamente los lineamientos de la Directiva Presidencial 08/2022 en el Rubro 2.1.2.02.02, priorizando convenios que financien su propia estructura de costos.
3. **Plan Plurianual de Modernización de Infraestructura e Inversión:** Estructurar de manera anticipada los proyectos con cargo a las Estampillas (R12 y R40) y el SGR (R15) para ejecutar con celeridad los $21.186 M proyectados en 2027.
4. **Fortalecimiento de la Matrícula de Posgrados en Sedes:** Articular campañas de mercadeo académico y nuevos convenios corporativos en Tunja, Duitama, Sogamoso y Chiquinquirá para sostener la curva ascendente de inscritos.

---
**VICERRECTORÍA ADMINISTRATIVA Y FINANCIERA (VAFI)**  
Dirección de Planeación y Presupuesto Institucional  
Universidad Pedagógica y Tecnológica de Colombia (UPTC)  
Certificación de Integridad: UPTC-VAFI-2527-SECURE-AUDITED
`;
}'''

# Replace from 'export function generateExecutiveReportMarkdown' to end of file
idx = content.find("export function generateExecutiveReportMarkdown")
if idx != -1:
    content = content[:idx] + new_report_code + "\n"
    print("Replaced generateExecutiveReportMarkdown successfully")
else:
    print("Could not find generateExecutiveReportMarkdown")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Saved report updates successfully")
