"""Pruebas Automatizadas — Criterios de Aceptación Sección 18 (VAFI Cash Flow Intelligence System)."""
from __future__ import annotations

import tempfile
import unittest
from decimal import Decimal
from pathlib import Path

from vafi_cashflow_intelligence.agent00_cfo_director import Agent00CFODirector
from vafi_cashflow_intelligence.agent01_etl_quality import Agent01ETLQuality, parse_colombian_currency
from vafi_cashflow_intelligence.models import CONTROL_TOTALS, ZERO, q2, safe_pct_change, safe_ratio_pct

BASE_DIR = Path(__file__).resolve().parent.parent
ING_CSV = BASE_DIR / "public/data/cashflow_intelligence/Ingresos consolidados.csv"
GAS_CSV = BASE_DIR / "public/data/cashflow_intelligence/Gastos Mensuales.csv"


class TestVafiCashFlowIntelligence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cfo = Agent00CFODirector()
        cls.bundle = cls.cfo.run_pipeline(ING_CSV, GAS_CSV)

    def test_01_currency_parser_colombian_us_and_negatives(self):
        self.assertEqual(parse_colombian_currency("$ 45.956.164.345,00"), Decimal("45956164345.00"))
        self.assertEqual(parse_colombian_currency("-$ 5.455.989.166,50"), Decimal("-5455989166.50"))
        self.assertEqual(parse_colombian_currency("$39,864,134,263.25"), Decimal("39864134263.25"))
        self.assertEqual(parse_colombian_currency("$ 0,00"), ZERO)

    def test_02_exact_section18_control_totals(self):
        etl_i = self.bundle["agente_01_etl"]["ingresos"]
        etl_g = self.bundle["agente_01_etl"]["gastos"]
        self.assertEqual(Decimal(etl_i["sum_valid_depurado"]["oct"]), CONTROL_TOTALS["ingresos"]["oct"])
        self.assertEqual(Decimal(etl_i["sum_valid_depurado"]["nov"]), CONTROL_TOTALS["ingresos"]["nov"])
        self.assertEqual(Decimal(etl_g["sum_valid_depurado"]["oct"]), CONTROL_TOTALS["gastos"]["oct"])
        self.assertEqual(Decimal(etl_g["sum_valid_depurado"]["nov"]), CONTROL_TOTALS["gastos"]["nov"])

    def test_03_subtotal_row_excluded_with_reconciliation_bridge(self):
        etl_g = self.bundle["agente_01_etl"]["gastos"]
        self.assertEqual(etl_g["encoding_detected"], "mac_roman")
        self.assertEqual(etl_g["subtotal_total_rows_excluded"], 1)
        self.assertEqual(etl_g["valid_rows"], 1965)
        self.assertTrue(all(b["conciliado_exacto"] for b in etl_g["reconciliation_bridge"]))

    def test_04_resource_codes_preserved_as_text(self):
        recursos = {r["recurso"] for r in self.bundle["agente_02_financiero"]["por_recurso"]}
        for code in ("10.0", "10.1", "10.2", "10.3", "10.5", "16.0", "16.1", "16.2"):
            self.assertIn(code, recursos)

    def test_05_negative_values_preserved_not_deleted(self):
        self.assertEqual(self.bundle["agente_01_etl"]["ingresos"]["negative_value_rows"], 1)
        self.assertEqual(self.bundle["agente_01_etl"]["gastos"]["negative_value_rows"], 18)

    def test_06_consolidated_equals_sum_of_resources_and_units(self):
        tot = self.bundle["agente_02_financiero"]["totales_consolidados"]
        sum_rec_ing = sum(Decimal(str(r["ingresos_total"])) for r in self.bundle["agente_02_financiero"]["por_recurso"])
        sum_rec_gas = sum(Decimal(str(r["gastos_total"])) for r in self.bundle["agente_02_financiero"]["por_recurso"])
        sum_uni_ing = sum(Decimal(str(u["ingresos_total"])) for u in self.bundle["agente_02_financiero"]["por_unidad"])
        sum_uni_gas = sum(Decimal(str(u["gastos_total"])) for u in self.bundle["agente_02_financiero"]["por_unidad"])
        self.assertAlmostEqual(float(sum_rec_ing), tot["ingresos_acumulados"], places=1)
        self.assertAlmostEqual(float(sum_rec_gas), tot["gastos_acumulados"], places=1)
        self.assertAlmostEqual(float(sum_uni_ing), tot["ingresos_acumulados"], places=1)
        self.assertAlmostEqual(float(sum_uni_gas), tot["gastos_acumulados"], places=1)

    def test_07_zero_denominator_safety_no_infinity(self):
        self.assertIsNone(safe_pct_change(Decimal("100"), ZERO))
        self.assertIsNone(safe_ratio_pct(Decimal("100"), ZERO))

    def test_08_missing_bank_data_never_assumes_zero(self):
        tes = self.bundle["agente_07_tesoreria"]
        self.assertFalse(tes["tiene_estado_bancos"])
        self.assertIsNone(tes["saldo_inicial"])
        self.assertIsNone(tes["disponibilidad_6_niveles"]["6_disponibilidad_operativa_neta"])
        self.assertIn("No determinada", tes["disponibilidad_6_niveles"]["estado_disponibilidad"])

    def test_09_future_month_columns_auto_ingested(self):
        sample_csv = (
            "Vigencia;Unidad;Codigo;Recurso;Concepto;Valor oct;Valor nov;Valor dic;Valor ene\n"
            "2026;01 - ADMINISTRATIVA Y FINANCIERA;1.1.02.06.006.01.01;10.0;Aportes;$ 100,00;$ 200,00;$ 300,00;$ 400,00\n"
        )
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "future_ingresos.csv"
            p.write_text(sample_csv, encoding="utf-8")
            etl = Agent01ETLQuality()
            recs, diag = etl.process_file(p, "INGRESO")
            self.assertEqual(diag.month_columns_detected, ["oct", "nov", "dic", "ene"])
            self.assertEqual(len(recs), 4)
            self.assertEqual(Decimal(diag.sum_valid_depurado["dic"]), Decimal("300.00"))
            self.assertEqual(Decimal(diag.sum_valid_depurado["ene"]), Decimal("400.00"))

    def test_10_audit_gate_passes_without_material_blockers(self):
        aud = self.bundle["agente_10_auditoria"]
        self.assertFalse(aud["bloqueo_publicacion_activo"])
        self.assertEqual(len(aud["inconsistencias_materiales"]), 0)

    def test_11_statistical_guardrail_blocks_arima_on_two_periods(self):
        elig = self.bundle["agente_04_estadistica"]["elegibilidad_modelado"]
        self.assertEqual(elig["observaciones_temporales_disponibles"], 2)
        self.assertTrue(any("ARIMA" in m for m in elig["modelos_bloqueados_por_insuficiencia_historica"]))

    def test_12_reconciliation_with_bank_statement_input(self):
        tes = self.cfo.agent07.reconcile(
            ingresos_reportados_acum=Decimal("1000.00"),
            gastos_reportados_acum=Decimal("600.00"),
            saldo_inicial_bancario=Decimal("500.00"),
            saldo_final_bancario_extracto=Decimal("880.00"),
            recursos_destinacion_especifica_en_bancos=Decimal("200.00"),
            recursos_comprometidos_proximos=Decimal("100.00"),
            reserva_minima_liquidez=Decimal("150.00"),
        )
        self.assertTrue(tes["tiene_estado_bancos"])
        self.assertEqual(tes["saldo_esperado_libros"], 900.0)
        self.assertEqual(tes["diferencia_conciliacion"], -20.0)
        self.assertEqual(tes["disponibilidad_6_niveles"]["5_disponibilidad_juridicamente_compatible"], 680.0)
        self.assertEqual(tes["disponibilidad_6_niveles"]["6_disponibilidad_operativa_neta"], 430.0)

    def test_13_institutional_report_excludes_unisalud_and_preserves_oct29_integrity(self):
        from vafi_cashflow_intelligence.institutional_report_generator import (
            InstitutionalReportGenerator,
            MANDATORY_OCT29_DISCLAIMER,
        )

        gen = InstitutionalReportGenerator()
        ctx = gen.build_context(ING_CSV, GAS_CSV)
        self.assertEqual(ctx["unisalud_excluidos_count"], 2)
        self.assertEqual(ctx["oct_ing"], CONTROL_TOTALS["ingresos"]["oct"])
        self.assertEqual(ctx["nov_ing"], CONTROL_TOTALS["ingresos"]["nov"])
        self.assertEqual(ctx["oct_gas"], CONTROL_TOTALS["gastos"]["oct"])
        self.assertEqual(ctx["nov_gas"], CONTROL_TOTALS["gastos"]["nov"])
        self.assertEqual(len(ctx["oficio_7_parrafos"]), 7)
        self.assertIn(MANDATORY_OCT29_DISCLAIMER, ctx["oficio_7_parrafos"][1][1])


class TestYearEndSufficiency2026(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from vafi_cashflow_intelligence.year_end_sufficiency_engine import YearEndSufficiencyEngine

        cls.base = Path(__file__).resolve().parent.parent / "public/data/cashflow_intelligence"
        cls.engine = YearEndSufficiencyEngine()
        cls.res = cls.engine.run_full_analysis(
            ingresos_new_csv=cls.base / "Ingresos Flujo.csv",
            gastos_new_csv=cls.base / "Gastos Flujo.csv",
            ingresos_old_csv=cls.base / "historico/Ingresos consolidados(1).csv",
            gastos_old_csv=cls.base / "historico/Gastos Mensuales(1).csv",
        )

    def test_14_all_12m_controls_reconciled_and_unisalud_aug_excluded(self):
        self.assertTrue(self.res["controles_importacion"]["todos_controles_conciliados"])
        ing_d = self.res["controles_importacion"]["ingresos"]
        gas_d = self.res["controles_importacion"]["gastos"]
        self.assertEqual(len(ing_d["month_columns_detected"]), 12)
        self.assertEqual(len(gas_d["month_columns_detected"]), 12)
        self.assertEqual(ing_d["unisalud_rows_excluded"], 1)
        self.assertEqual(ing_d["unisalud_exclusions"][0]["valores_mensuales"]["ago"], "4554705.00")
        self.assertEqual(gas_d["unisalud_rows_excluded"], 0)
        self.assertEqual(ing_d["vigencia_metadata"], "2026")

    def test_15_comparative_continuity_zero_diff_sep_oct_nov_dic(self):
        comp = self.res["diagnostico_comparativo_fuentes"]
        self.assertTrue(comp["ingresos"]["integridad_historica_preservada"])
        self.assertTrue(comp["gastos"]["integridad_historica_preservada"])

    def test_16_480m_gap_explained_100_percent_by_sgr(self):
        b = self.res["explicacion_brecha_480m"]
        self.assertEqual(b["diferencia_exacta"], 480000000.0)
        self.assertEqual(b["recursos_equilibrados_al_centavo"], 21)
        self.assertEqual(b["total_recursos_evaluados"], 22)
        self.assertFalse(b["es_deficit_presupuestal"])
        self.assertEqual(b["recursos_con_diferencia"][0]["recurso"], "15")

    def test_17_december_payroll_76000m_no_double_count_and_211_aprop_gap(self):
        nom = self.res["modelo_nomina_diciembre"]
        self.assertEqual(nom["parametro_institucional_total_dic"], 76000000000.0)
        self.assertEqual(nom["ejecutado_dic_al_corte"], 69967700.0)
        self.assertEqual(nom["pendiente_proyectado_dic"], 75930032300.0)
        self.assertAlmostEqual(nom["saldo_apropiacion_disponible_211"], 73852761178.80, places=2)
        self.assertAlmostEqual(nom["brecha_apropiacion_211_vs_76000m"], 2077271121.20, places=2)
        self.assertTrue(nom["validacion_cero_apropiacion_restringidos"])
        # Constant across all 3 scenarios
        for k in ("conservador", "base", "favorable"):
            self.assertEqual(self.res["escenarios_cierre"][k]["gastos_personal_dic_total"], 76000000000.0)

    def test_18_reaforos_annual_12m_and_zero_aforo_rubros(self):
        rea = self.res["reaforos"]
        self.assertAlmostEqual(rea["total_exceso_anual_recurso"], 17655282930.73, places=2)
        recs = {r["recurso"] for r in rea["recursos_con_exceso_anual"]}
        self.assertEqual(recs, {"10.0", "14", "15", "16.1", "16.2", "18", "32"})
        self.assertEqual(rea["conteo_aforo_cero_positivos"], 103)

    def test_19_q4_table_dual_payroll_coverage_and_audit_block(self):
        self.assertEqual(len(self.res["serie_mensual_12m"]), 12)
        self.assertEqual(len(self.res["analisis_cuarto_trimestre_2026"]["filas"]), 11)
        self.assertEqual(len(self.res["indicadores_25"]), 25)
        self.assertEqual(len(self.res["auditoria_9_agentes"]), 9)
        suf = self.res["argumento_central_suficiencia"]
        self.assertAlmostEqual(suf["cobertura_nomina_inmediata_pct"], 117.04, places=2)
        self.assertAlmostEqual(suf["cobertura_nomina_con_confirmados_pct"], 117.04, places=2)
        self.assertTrue(suf["certificacion_automatica_bloqueada"])

    def test_20_deliverable_files_generated_and_nonempty(self):
        rep = Path(__file__).resolve().parent.parent / "reports/cashflow_intelligence"
        for fn in [
            "Informe_Tecnico_Cierre_2026_Suficiencia_UPTC.pdf",
            "Informe_Editable_Cierre_2026_Suficiencia_UPTC.docx",
            "Anexo_Financiero_Cierre_2026_Suficiencia_UPTC.xlsx",
            "Respuesta_Derecho_Peticion_Actualizada_2026.md",
        ]:
            p = rep / fn
            self.assertTrue(p.exists() and p.stat().st_size > 1000, f"Missing or empty: {fn}")


if __name__ == "__main__":
    unittest.main(verbosity=2)
