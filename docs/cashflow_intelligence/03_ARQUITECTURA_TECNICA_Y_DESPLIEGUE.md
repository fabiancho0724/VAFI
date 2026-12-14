# 03. Arquitectura del Sistema, Documentación Técnica e Instalación/Despliegue
**Sistema:** VAFI Cash Flow Intelligence System — UPTC  
**Plataforma anfitriona:** VAFI (React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Recharts + Express/Vercel)  
**Motor analítico paralelo:** Python 3.14 (`Decimal`, `ReportLab`, `XlsxWriter`, `unittest`)

---

## 1. Decisiones Técnicas Adoptadas

1. **Integración nativa en VAFI (Sección 15):** Se conservó integralmente el diseño institucional dark-gold de VAFI (`#09090b`, `#ffcc29`, `#38bdf8`), el `ErrorBoundary`, el menú lateral (`Sidebar.tsx`), la barra superior (`Topnav.tsx`) y la portada (`CoverScreen.tsx`), incorporando el nuevo módulo **`Inteligencia de Caja` (`inteligencia-caja`)** sin afectar ninguna pantalla existente.
2. **Arquitectura modular honesta de 13 agentes (Sección 17):** En lugar de simular falsamente conversaciones entre LLMs, los 13 roles (Agente 0 CFO + Agentes 1 a 12) están implementados como **módulos determinísticos separados con responsabilidades, validaciones cruzadas y dependencias estrictas** en `vafi_cashflow_intelligence/` (Python) y espejados en `src/lib/cashFlowIntelligenceEngine.ts` + `src/lib/centavitoCashFlowCopilot.ts` (TypeScript).
3. **Precisión monetaria exacta:**
   - En Python: todos los cálculos se realizan con `decimal.Decimal` cuantizado a 2 decimales (`ROUND_HALF_UP`).
   - En TypeScript/Navegador: todos los montos se procesan en **centavos enteros (`cents: number`)** evitando deriva de punto flotante IEEE-754.
4. **Copiloto CENTAVITO sin alucinación numérica (Sección 13):** El copiloto consulta exclusivamente el estado determinístico calculado en memoria y responde siempre con los 8 campos auditables obligatorios.
5. **Seguridad y saneamiento de CSV:** Protección contra inyección de fórmulas (`=`, `+`, `@`), detección de codificación sin pérdida de tildes, y sin exposición de endpoints públicos no autorizados.

---

## 2. Mapa de Archivos Entregados

### A. Motor Determinístico Python (13 Agentes + Pruebas)
- `vafi_cashflow_intelligence/models.py` — Estructuras, controles Sección 18 y aritmética `Decimal`.
- `vafi_cashflow_intelligence/agent01_etl_quality.py` — ETL, detección MacRoman/UTF-8/cp1252, exclusión totalizadoras, puente de conciliación.
- `vafi_cashflow_intelligence/agent02_financial_intelligence.py` — Indicadores financieros, HHI, dependencia y rigidez.
- `vafi_cashflow_intelligence/agent03_normative_budget.py` — Catálogo maestro de 22 recursos y matriz normativa.
- `vafi_cashflow_intelligence/agent04_data_science.py` — Estadística descriptiva, descomposición de variaciones y guardrail anti-ARIMA (`n=2`).
- `vafi_cashflow_intelligence/agent05_income_specialist.py` — Taxonomía de ingresos y control anti-doble conteo `1.2.10.*`.
- `vafi_cashflow_intelligence/agent06_expense_specialist.py` — Clasificación `2.1.1`–`2.3`, desglose nómina y exigibilidad laboral.
- `vafi_cashflow_intelligence/agent07_treasury_reconciliation.py` — Conciliación bancaria y disponibilidad en 6 niveles.
- `vafi_cashflow_intelligence/agent08_financial_projection.py` — Simulador Dic 2026 (16 parámetros), 3 escenarios 12 meses y 14 pruebas de estrés.
- `vafi_cashflow_intelligence/agent09_risk_management.py` — Matriz de 12 riesgos financieros.
- `vafi_cashflow_intelligence/agent10_audit_control.py` — Auditoría independiente y compuerta de publicación.
- `vafi_cashflow_intelligence/agent11_optimization.py` — Optimización asesora de pagos y reserva mínima.
- `vafi_cashflow_intelligence/agent12_executive_reports.py` — Motor de argumentos (10 secciones), PDF (ReportLab), Excel con fórmulas (XlsxWriter) y CSV.
- `vafi_cashflow_intelligence/agent00_cfo_director.py` — Orquestador de las 10 fases de validación cruzada.
- `vafi_cashflow_intelligence/test_vafi_cashflow_intelligence.py` — Suite de 12 pruebas unitarias automatizadas.

### B. Integración Frontend VAFI (React + TypeScript)
- `src/data/cashFlowIntelligenceDataset.json` — Dataset longitudinal validado (4.450 registros en centavos enteros).
- `src/lib/cashFlowIntelligenceEngine.ts` — Motor TS completo + parser CSV MacRoman/UTF-8 en navegador + exportadores.
- `src/lib/centavitoCashFlowCopilot.ts` — Copiloto Financiero determinístico CENTAVITO.
- `src/screens/CashFlowIntelligenceScreen.tsx` — Dashboard interactivo de 9 módulos + filtros sincronizados.
- `src/components/cashflow_intelligence/DrillDownModal.tsx` — Trazabilidad hasta línea exacta del CSV.
- `src/components/cashflow_intelligence/ProjectionAndStressPanel.tsx` — Módulo 6 (Simulador Dic 2026, escenarios 12m y 14 pruebas de estrés).
- `src/components/cashflow_intelligence/RisksTreasuryQualityPanels.tsx` — Módulos 7, 8 y 9.
- `src/components/cashflow_intelligence/CentavitoCopilotAndReportsPanel.tsx` — Copiloto CENTAVITO, exportaciones y motor de argumentos.

### C. Informes y Salidas Oficiales Generadas (`reports/cashflow_intelligence/`)
- `Informe_Ejecutivo_Flujo_Caja_UPTC_2026.pdf`
- `VAFI_Flujo_Caja_Inteligencia_2026.xlsx` *(con fórmulas Excel activas)*
- `Flujo_Caja_Longitudinal_Depurado_2026.csv`
- `Informe_Integral_CFO_UPTC_2026.md`
- `vafi_cashflow_intelligence_bundle.json`

---

## 3. Instrucciones de Instalación, Ejecución y Despliegue

### Ejecutar el Pipeline Python y Generar PDF / Excel / CSV / Auditoría
```bash
cd /Users/fabiancely/Documents/Programacion/VAFI
.venv/bin/python -m vafi_cashflow_intelligence.agent00_cfo_director
```

### Ejecutar la Suite de Pruebas Automatizadas (12 Pruebas)
```bash
cd /Users/fabiancely/Documents/Programacion/VAFI
.venv/bin/python -m unittest vafi_cashflow_intelligence/test_vafi_cashflow_intelligence.py -v
```

### Compilar y Desplegar la Plataforma Web VAFI (Vercel)
```bash
cd /Users/fabiancely/Documents/Programacion/VAFI
npm install
npm run build
git add .
git commit -m "feat(vafi): implementar VAFI Cash Flow Intelligence System (13 agentes, 9 módulos, simulador y CENTAVITO)"
git push origin main
```
Vercel compilará automáticamente la rama `main` y publicará la vista **Inteligencia de Caja** en `vafi.vercel.app`.
