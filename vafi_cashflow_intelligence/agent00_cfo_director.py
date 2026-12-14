"""AGENTE 0. DIRECTOR FINANCIERO (CFO) — Orquestación del Protocolo de Validación Cruzada (10 Fases)."""
from __future__ import annotations

import json
from decimal import Decimal
from pathlib import Path
from typing import Any, Dict, Optional

from .agent01_etl_quality import Agent01ETLQuality
from .agent02_financial_intelligence import Agent02FinancialIntelligence
from .agent03_normative_budget import Agent03NormativeBudget
from .agent04_data_science import Agent04DataScience
from .agent05_income_specialist import Agent05IncomeSpecialist
from .agent06_expense_specialist import Agent06ExpenseSpecialist
from .agent07_treasury_reconciliation import Agent07TreasuryReconciliation
from .agent08_financial_projection import Agent08FinancialProjection, December2026Params
from .agent09_risk_management import Agent09RiskManagement
from .agent10_audit_control import Agent10AuditControl
from .agent11_optimization import Agent11Optimization
from .agent12_executive_reports import Agent12ExecutiveReports
from .models import ZERO, q2


class Agent00CFODirector:
    """
    Agente 0: Director Financiero — CFO.
    Ejecuta estrictamente las 10 fases del Protocolo de Validación Cruzada como módulos separados
    y verificables (sin simulación falsa multiagente y sin alterar cifras matemáticas).
    """

    def __init__(self):
        self.agent01 = Agent01ETLQuality()
        self.agent02 = Agent02FinancialIntelligence()
        self.agent03 = Agent03NormativeBudget()
        self.agent04 = Agent04DataScience()
        self.agent05 = Agent05IncomeSpecialist()
        self.agent06 = Agent06ExpenseSpecialist()
        self.agent07 = Agent07TreasuryReconciliation()
        self.agent08 = Agent08FinancialProjection()
        self.agent09 = Agent09RiskManagement()
        self.agent10 = Agent10AuditControl()
        self.agent11 = Agent11Optimization()
        self.agent12 = Agent12ExecutiveReports()

    def run_pipeline(
        self,
        ingresos_csv: str | Path,
        gastos_csv: str | Path,
        dec_params: Optional[December2026Params] = None,
        saldo_inicial_bancario: Optional[Decimal] = None,
        saldo_final_bancario_extracto: Optional[Decimal] = None,
        export_dir: Optional[str | Path] = None,
    ) -> Dict[str, Any]:
        # FASE 1: Ingeniería de datos y diagnóstico (Agente 1)
        ing_records, diag_ing = self.agent01.process_file(ingresos_csv, "INGRESO")
        gas_records, diag_gas = self.agent01.process_file(gastos_csv, "GASTO")
        all_records = ing_records + gas_records

        # FASE 2: Clasificación presupuestal y normativa (Agente 3)
        normative_res = self.agent03.evaluate_compatibility(all_records)

        # FASE 3: Cálculo financiero determinístico (Agente 2) + Estadística (Agente 4)
        financial_res = self.agent02.analyze(all_records, self.agent03)
        data_science_res = self.agent04.analyze(all_records)

        # FASE 4: Análisis de ingresos (Agente 5) y gastos (Agente 6)
        income_res = self.agent05.analyze(all_records, self.agent03)
        expense_res = self.agent06.analyze(all_records)

        # FASE 5: Conciliación de tesorería (Agente 7)
        tot_ing_dec = Decimal(str(financial_res["totales_consolidados"]["ingresos_acumulados"]))
        tot_gas_dec = Decimal(str(financial_res["totales_consolidados"]["gastos_acumulados"]))
        treasury_res = self.agent07.reconcile(
            ingresos_reportados_acum=tot_ing_dec,
            gastos_reportados_acum=tot_gas_dec,
            saldo_inicial_bancario=saldo_inicial_bancario,
            saldo_final_bancario_extracto=saldo_final_bancario_extracto,
        )

        # FASE 6: Proyección y simulación (Agente 8)
        dec_sim = self.agent08.simulate_december_2026(dec_params)
        avg_ing_obs = q2(tot_ing_dec / Decimal("2"))
        avg_gas_obs = q2(tot_gas_dec / Decimal("2"))
        scenarios_12m = self.agent08.build_three_scenarios_and_horizon(avg_ing_obs, avg_gas_obs, dec_sim)

        # Compute stress test inputs from observed averages
        rec_10_0_avg = Decimal(str(next((r["ingresos_total"] for r in financial_res["por_recurso"] if r["recurso"] == "10.0"), 0))) / Decimal("2")
        nomina_avg = Decimal(str(expense_res["nomina_y_obligaciones_laborales"]["total_oct"] + expense_res["nomina_y_obligaciones_laborales"]["total_nov"])) / Decimal("2")
        posg_avg = Decimal(str(next((r["ingresos_total"] for r in financial_res["por_recurso"] if r["recurso"] == "31"), 0))) / Decimal("2")
        extra_avg = Decimal(str(sum(r["ingresos_total"] for r in financial_res["por_recurso"] if r["recurso"] in ("33", "14", "10.3")))) / Decimal("2")

        stress_tests = self.agent08.run_stress_tests(
            base_ingresos=Decimal(str(dec_sim["resultados"]["ingresos_totales_simulados"])),
            base_egresos=Decimal(str(dec_sim["resultados"]["egresos_totales_simulados"])),
            giro_nacion_mensual=rec_10_0_avg,
            nomina_mensual=nomina_avg,
            posgrados_mensual=posg_avg,
            extraordinarios_mensual=extra_avg,
        )
        projection_res = {
            "simulador_diciembre_2026": dec_sim,
            "escenarios_y_horizonte_12m": scenarios_12m,
            "pruebas_estres": stress_tests,
        }

        # FASE 7: Evaluación de riesgos (Agente 9) + Optimización (Agente 11)
        risks_res = self.agent09.build_risk_matrix(financial_res, expense_res, normative_res, treasury_res)
        optimization_res = self.agent11.optimize(financial_res, expense_res, dec_sim)

        # FASE 8: Auditoría independiente (Agente 10)
        audit_res = self.agent10.audit(all_records, diag_ing, diag_gas, financial_res, normative_res, treasury_res)

        # FASE 9: Consolidación por el CFO (Agente 0) + Informes (Agente 12)
        diag_ing_d = diag_ing.to_dict()
        diag_gas_d = diag_gas.to_dict()
        reports_res = self.agent12.build_argument_engine(
            diag_ing_d, diag_gas_d, financial_res, normative_res,
            data_science_res, income_res, expense_res, treasury_res,
            projection_res, risks_res, audit_res, optimization_res,
        )

        cfo_consolidation = {
            "fases_ejecutadas": [
                "Fase 1: Ingeniería de datos y diagnóstico (Agente 1)",
                "Fase 2: Clasificación presupuestal y normativa (Agente 3)",
                "Fase 3: Cálculo financiero determinístico y estadística (Agentes 2 y 4)",
                "Fase 4: Análisis de ingresos y gastos (Agentes 5 y 6)",
                "Fase 5: Conciliación de tesorería (Agente 7)",
                "Fase 6: Proyección y simulación (Agente 8)",
                "Fase 7: Evaluación de riesgos y optimización (Agentes 9 y 11)",
                "Fase 8: Auditoría independiente (Agente 10)",
                "Fase 9: Consolidación CFO y motor de argumentos (Agentes 0 y 12)",
                "Fase 10: Publicación de resultados validados",
            ],
            "arquitectura_honesta": (
                "Implementado como 13 módulos determinísticos especializados con dependencias estrictas y validación cruzada "
                "(sin simulación falsa de conversaciones entre LLMs y con cálculos monetarios exactos en Decimal)."
            ),
            "prioridades_informacion_faltante": [
                "1. Estado de bancos y saldos iniciales/finales por cuenta bancaria y recurso (crítico para disponibilidad operativa).",
                "2. Confirmación documental de la naturaleza de los registros CSV (recaudo efectivo vs reconocimiento; compromiso vs obligación vs pago).",
                "3. Reporte de cuentas por pagar, obligaciones pendientes y reservas presupuestales al corte.",
                "4. Programación oficial de nómina, prima de navidad y aportes de diciembre 2026 y giros PAC de la Nación.",
                "5. Actos administrativos de destinación para recursos 10.3, 14, 16.1 y 16.2 y soporte del ajuste negativo -$5.455,99 M en Recurso 14.",
                "6. Serie histórica mínima de 24 meses para habilitar modelos estadísticos de series de tiempo.",
            ],
            "publicacion_autorizada": not audit_res["bloqueo_publicacion_activo"],
        }

        bundle: Dict[str, Any] = {
            "metadata": {
                "sistema": "VAFI Cash Flow Intelligence System — UPTC",
                "vigencia": "2026",
                "fecha_corte": "30 de Noviembre de 2026 (generado 2026-12-14)",
                "periodos_observados": ["oct", "nov"],
                "total_registros_longitudinales": len(all_records),
            },
            "agente_00_cfo": cfo_consolidation,
            "agente_01_etl": {
                "ingresos": diag_ing_d,
                "gastos": diag_gas_d,
            },
            "agente_02_financiero": financial_res,
            "agente_03_normativo": normative_res,
            "agente_04_estadistica": data_science_res,
            "agente_05_ingresos": income_res,
            "agente_06_gastos": expense_res,
            "agente_07_tesoreria": treasury_res,
            "agente_08_proyeccion": projection_res,
            "agente_09_riesgos": risks_res,
            "agente_10_auditoria": audit_res,
            "agente_11_optimizacion": optimization_res,
            "agente_12_informes": reports_res,
        }

        # FASE 10: Publicación y exportaciones oficiales (si no hay bloqueo por inconsistencia material)
        if export_dir and not audit_res["bloqueo_publicacion_activo"]:
            out_dir = Path(export_dir)
            out_dir.mkdir(parents=True, exist_ok=True)
            csv_path = self.agent12.export_cleaned_csv(all_records, out_dir / "Flujo_Caja_Longitudinal_Depurado_2026.csv")
            xlsx_path = self.agent12.export_excel_with_formulas(bundle, out_dir / "VAFI_Flujo_Caja_Inteligencia_2026.xlsx")
            pdf_path = self.agent12.export_executive_pdf(bundle, out_dir / "Informe_Ejecutivo_Flujo_Caja_UPTC_2026.pdf")
            md_path = self.agent12.export_markdown_report(bundle, out_dir / "Informe_Integral_CFO_UPTC_2026.md")
            json_path = out_dir / "vafi_cashflow_intelligence_bundle.json"
            json_path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")
            bundle["archivos_generados"] = {
                "csv_depurado": csv_path,
                "excel_con_formulas": xlsx_path,
                "pdf_ejecutivo": pdf_path,
                "informe_markdown": md_path,
                "json_consolidado": str(json_path),
            }

        return bundle


if __name__ == "__main__":
    base = Path(__file__).resolve().parent.parent
    cfo = Agent00CFODirector()
    ing_new = base / "public/data/cashflow_intelligence/Ingresos consolidados(1).csv"
    gas_new = base / "public/data/cashflow_intelligence/Gastos Mensuales(1).csv"
    res = cfo.run_pipeline(
        ingresos_csv=ing_new if ing_new.exists() else base / "public/data/cashflow_intelligence/Ingresos consolidados.csv",
        gastos_csv=gas_new if gas_new.exists() else base / "public/data/cashflow_intelligence/Gastos Mensuales.csv",
        export_dir=base / "reports/cashflow_intelligence",
    )
    print("=== VAFI CASH FLOW INTELLIGENCE SYSTEM — PIPELINE COMPLETE ===")
    print("Estado Auditoría:", res["agente_10_auditoria"]["estado_global_auditoria"])
    print("Verificaciones:", f"{res['agente_10_auditoria']['verificaciones_aprobadas']}/{res['agente_10_auditoria']['total_verificaciones']}")
    print("Archivos generados:", json.dumps(res.get("archivos_generados", {}), indent=2, ensure_ascii=False))
