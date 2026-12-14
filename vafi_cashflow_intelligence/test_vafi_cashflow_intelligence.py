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


if __name__ == "__main__":
    unittest.main(verbosity=2)
