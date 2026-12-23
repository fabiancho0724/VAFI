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


class TestCierreFiscal3Fuentes2026(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from .cierre_fiscal_2026_engine import CierreFiscal2026Engine, ResumenHoyParser
        cls.data_dir = Path(__file__).resolve().parent.parent / "public/data/cashflow_intelligence"
        cls.parser = ResumenHoyParser()
        cls.engine = CierreFiscal2026Engine()
        cls.res = cls.engine.run(
            cls.data_dir / "Resumen Hoy.csv",
            cls.data_dir / "Ingresos Flujo(1).csv",
            cls.data_dir / "Gastos Flujo(1).csv",
        )

    def test_21_resumen_hoy_exact_controls_and_total_row_exclusion(self):
        rows, tot, diag = self.parser.parse(self.data_dir / "Resumen Hoy.csv")
        self.assertEqual(len(rows), 22)
        self.assertTrue(diag["fila_total_excluida_de_agrupacion"])
        self.assertEqual(diag["filas_vacias_excluidas"], 1)
        self.assertEqual(len(diag["inconsistencias_identidad_fila"]), 0)
        self.assertEqual(tot.total_recaudo, Decimal("565247568962.00"))
        self.assertEqual(tot.valor_aforo, Decimal("584147075570.00"))
        self.assertEqual(tot.valor_compromiso, Decimal("483753725877.00"))
        self.assertEqual(tot.valor_pago, Decimal("428512702765.00"))
        self.assertEqual(tot.compromisos_pendientes_pago, Decimal("55241023112.00"))
        self.assertEqual(tot.caja_presupuestal_teorica, Decimal("136734866198.00"))

    def test_22_three_file_forensic_reconciliation_bridges(self):
        t = self.res["reconciliacion_3_fuentes"]["totales"]
        self.assertAlmostEqual(t["diff_aprop_vs_aforo_det"], 480_000_000.0, places=2)
        self.assertAlmostEqual(t["diff_aforo_det_vs_rh"], 376_243_233.95, delta=2.0)
        self.assertAlmostEqual(t["unisalud_excluido_ingresos"], 4_554_705.0, places=2)
        self.assertAlmostEqual(t["recursos_balance_aforo"], 27_956_627_235.76, places=2)
        self.assertAlmostEqual(t["diff_gastos_mensual_vs_compromiso_rh"], 406_135_672.24, delta=2.0)
        self.assertEqual(t["ingresos_dic_registros"], 43)
        self.assertEqual(t["gastos_dic_registros"], 137)

    def test_23_nine_reaforo_resources_and_three_initial_deficit_alerts(self):
        base = self.res["escenarios"]["base"]
        self.assertEqual(len(base["reaforos"]), 9)
        self.assertAlmostEqual(base["kpis"]["exceso_recaudo_hoy"], 11_512_860_424.0, delta=2.0)
        rea_codes = {r["recurso"] for r in base["reaforos"]}
        self.assertEqual(rea_codes, {"10.0", "12", "14", "15", "16.1", "16.2", "18", "20", "32"})
        alert_codes = {a["recurso"] for a in base["alertas_deficit"]}
        self.assertTrue({"10.5", "16.0", "34"}.issubset(alert_codes))

    def test_24_rezago_identities_and_payroll_legal_compatibility(self):
        base = self.res["escenarios"]["base"]
        k = base["kpis"]
        # C >= O >= P
        self.assertGreaterEqual(k["compromisos_cierre"] + 1.0, k["obligaciones_cierre_est"])
        self.assertGreaterEqual(k["obligaciones_cierre_est"] + 1.0, k["pagos_cierre"])
        # Rezago == CxP + Reservas == C - P
        self.assertAlmostEqual(k["rezago_total_cierre"], k["cxp_estimadas_cierre"] + k["reservas_potenciales_cierre"], delta=2.0)
        self.assertAlmostEqual(k["rezago_total_cierre"], k["compromisos_cierre"] - k["pagos_cierre"], delta=2.0)
        # Disp post-rezago == Caja cierre - Rezago == Recaudo - Compromisos
        self.assertAlmostEqual(k["disp_neta_post_rezago"], k["caja_proyectada_cierre"] - k["rezago_total_cierre"], delta=2.0)
        self.assertAlmostEqual(k["disp_neta_post_rezago"], k["recaudo_cierre"] - k["compromisos_cierre"], delta=2.0)
        # Payroll 76,000 M no double count & zero investment funding
        nom = base["nomina_diciembre"]
        self.assertEqual(nom["parametro_nomina_dic_total"], 76_000_000_000.0)
        self.assertEqual(nom["ya_registrado_dic_csv"], 69_967_700.0)
        self.assertEqual(nom["pendiente_dic_neto"], 75_930_032_300.0)
        for f in base["fichas_22_recursos"]:
            if f["recurso"] in {"12", "15", "16.0", "16.1", "16.2", "40"}:
                self.assertEqual(f["nomina_dic_asignada"], 0.0)

    def test_25_fifteen_automatic_validations_and_stress_tests(self):
        self.assertEqual(len(self.res["validaciones_15"]), 15)
        self.assertEqual(len(self.res["agentes_9"]), 9)
        self.assertEqual(len(self.res["pruebas_estres"]), 8)
        self.assertEqual(len(self.res["puntos_quiebre_por_fuente"]), 22)
        self.assertFalse(self.res["metadata"]["bloqueo_publicacion"])
        self.assertEqual(len([v for v in self.res["validaciones_15"] if v["estado"] == "FALLO"]), 0)

    def test_26_cierre_fiscal_19_section_deliverables_exist(self):
        root = Path(__file__).resolve().parent.parent
        for rel in [
            "reports/cashflow_intelligence/Informe_Cierre_Fiscal_2026_UPTC.pdf",
            "reports/cashflow_intelligence/Informe_Cierre_Fiscal_2026_UPTC.docx",
            "reports/cashflow_intelligence/Anexo_Cierre_Fiscal_2026_UPTC.xlsx",
            "reports/cashflow_intelligence/vafi_cierre_fiscal_2026_completo.json",
            "docs/cashflow_intelligence/06_CIERRE_FISCAL_2026_CONCILIACION_Y_REZAGO.md",
        ]:
            p = root / rel
            self.assertTrue(p.exists() and p.stat().st_size > 1000, f"Missing or empty: {rel}")


class TestVafiGodModeAuditAndSecurity(unittest.TestCase):
    """Pruebas automatizadas VAFI GOD MODE (Sección 15): escenarios límite, seguridad y Derecho de Petición."""

    def test_27_incomplete_resumen_hoy_schema_raises_clean_error(self):
        import tempfile
        from .cierre_fiscal_2026_engine import ResumenHoyParser
        parser = ResumenHoyParser()
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8") as tmp:
            tmp.write("Recurso;Total recaudo\n10.0;1000\n")
            tmp_path = Path(tmp.name)
        try:
            with self.assertRaises(ValueError) as ctx:
                parser.parse(tmp_path)
            self.assertIn("Faltan columnas obligatorias", str(ctx.exception))
        finally:
            tmp_path.unlink(missing_ok=True)

    def test_28_null_empty_negative_and_zero_cop_parsing_edges(self):
        from .cierre_fiscal_2026_engine import parse_cop_decimal
        self.assertEqual(parse_cop_decimal(""), Decimal("0"))
        self.assertEqual(parse_cop_decimal(" - "), Decimal("0"))
        self.assertEqual(parse_cop_decimal("$ -"), Decimal("0"))
        self.assertEqual(parse_cop_decimal("-$ 155.069.695"), Decimal("-155069695.00"))
        self.assertEqual(parse_cop_decimal("$ 139.541.309.101,87"), Decimal("139541309101.87"))

    def test_29_derecho_peticion_num11_exact_reconciliation_no_double_count_3550(self):
        from .cierre_fiscal_2026_engine import run_cierre_fiscal_pipeline
        from .derecho_peticion_2dic_exporter import compute_dp_payload, OFICIO_CONST
        root = Path(__file__).resolve().parent.parent
        res = run_cierre_fiscal_pipeline(root / "public/data/cashflow_intelligence", root / "reports/cashflow_intelligence")
        dp = compute_dp_payload(res)
        # Base habilitada Tabla 2 == 139,541.31M - Conv - Inv - DECEVAL
        calc_base = OFICIO_CONST["caja_total_tabla2"] - OFICIO_CONST["conv_tabla2"] - OFICIO_CONST["inv_tabla2"] - OFICIO_CONST["deceval_tabla2"]
        self.assertAlmostEqual(calc_base, OFICIO_CONST["base_hab_tabla2"], places=2)
        # R10.0 recaudo pendiente dic == 0 (Comprobante 3550 NO se duplica como ingreso futuro)
        r10 = next(f for f in dp["fichas"] if f["recurso"] == "10.0")
        self.assertEqual(r10["recaudo_pendiente_dic"], 0.0)
        # Identidad de conciliación Numeral 11
        self.assertAlmostEqual(dp["neto_dic"], dp["comp1"] + dp["comp2"] - dp["comp3_dic"] - dp["comp4_hab"], places=2)
        self.assertAlmostEqual(dp["neto_int"], dp["comp1"] + dp["comp2"] - dp["comp3_tot"] - dp["comp4_hab"], places=2)
        self.assertEqual(len(dp["numerales"]), 16)

    def test_30_server_security_hardening_and_no_raw_csv_bloat(self):
        root = Path(__file__).resolve().parent.parent
        srv = (root / "server.ts").read_text(encoding="utf-8")
        self.assertIn("X-Content-Type-Options", srv)
        self.assertIn("rateLimitChat", srv)
        self.assertIn("detectPromptInjection", srv)
        self.assertIn("/api/ai/telemetry", srv)
        self.assertNotIn("substring(0, 120000)", srv)

    def test_31_frontend_security_no_dangerously_set_inner_html_and_least_privilege_drive(self):
        root = Path(__file__).resolve().parent.parent
        myp = (root / "src/screens/MultiYearProjectionScreen.tsx").read_text(encoding="utf-8")
        auth_ts = (root / "src/lib/auth.ts").read_text(encoding="utf-8")
        self.assertNotIn("dangerouslySetInnerHTML", myp)
        self.assertIn("drive.readonly", auth_ts)
        self.assertNotIn("email: auth.currentUser?.email", auth_ts)

    def test_32_centavito2_has_all_18_typed_tools_and_rag_and_voice(self):
        root = Path(__file__).resolve().parent.parent
        c2 = (root / "src/lib/centavito2CognitiveEngine.ts").read_text(encoding="utf-8")
        voice = (root / "src/lib/centavitoVoiceService.ts").read_text(encoding="utf-8")
        for tool_name in [
            "getIngresos", "getGastos", "getPresupuesto", "getTesoreria", "getFlujoCaja",
            "getRecursos", "getProyecciones", "compararVigencias", "analizarVariaciones",
            "calcularIndicadores", "proyectarCierreFiscal", "estimarCuentasPorPagar",
            "estimarReservas", "detectarRiesgosFinancieros", "simularEscenario",
            "generarInforme", "generarGrafico", "consultarNormatividad",
        ]:
            self.assertIn(f"{tool_name}:", c2, f"Missing typed tool: {tool_name}")
        self.assertIn("UPTC_NORMATIVE_RAG_DOCS", c2)
        self.assertIn("isPromptInjectionAttempt", c2)
        self.assertIn("SpeechRecognition", voice)
        self.assertIn("speechSynthesis", voice)

    def test_33_app_code_splitting_lazy_imports_active(self):
        root = Path(__file__).resolve().parent.parent
        app_tsx = (root / "src/App.tsx").read_text(encoding="utf-8")
        self.assertGreaterEqual(app_tsx.count("lazy(() => import("), 18)
        self.assertIn("<Suspense", app_tsx)

    def test_34_derecho_peticion_2dic_deliverables_exist(self):
        root = Path(__file__).resolve().parent.parent
        for rel in [
            "reports/cashflow_intelligence/Oficio_Complemento_Derecho_Peticion_2Dic2026_UPTC.docx",
            "reports/cashflow_intelligence/Oficio_Complemento_Derecho_Peticion_2Dic2026_UPTC.pdf",
            "reports/cashflow_intelligence/Anexo_Conciliacion_Num5_10_11_2Dic2026_UPTC.xlsx",
        ]:
            p = root / rel
            self.assertTrue(p.exists() and p.stat().st_size > 1000, f"Missing or empty: {rel}")


class TestVafi3VisualFunctionalAudit(unittest.TestCase):
    """Pruebas de auditoría visual, funcional, accesibilidad e integridad VAFI 3.0."""

    def test_35_zero_broken_routes_across_app_and_nav(self):
        import re
        root = Path(__file__).resolve().parent.parent
        app_txt = (root / "src/App.tsx").read_text(encoding="utf-8")
        app_routes = set(re.findall(r"currentScreen\s*===\s*'([^']+)'", app_txt))

        nav_targets = set()
        for p in (root / "src").rglob("*.tsx"):
            txt = p.read_text(encoding="utf-8")
            nav_targets.update(re.findall(r"onNavigate\(\s*'([^']+)'\s*\)", txt))
            if p.name == "CoverScreen.tsx":
                nav_targets.update(re.findall(r"id:\s*'([^']+)'", txt))
            if p.name == "Topnav.tsx":
                nav_targets.update(re.findall(r"target:\s*'([^']+)'", txt))
            if p.name == "Sidebar.tsx":
                nav_targets.update(re.findall(r"screen:\s*'([^']+)'", txt))

        broken = sorted(r for r in nav_targets if r not in app_routes)
        self.assertEqual(broken, [], f"Rutas rotas detectadas: {broken}")

    def test_36_zero_dead_buttons_and_zero_dead_hash_links(self):
        import re
        root = Path(__file__).resolve().parent.parent
        dead_buttons = []
        dead_links = []

        for p in sorted((root / "src").rglob("*.tsx")):
            txt = p.read_text(encoding="utf-8")
            # Parser equilibrado de etiquetas <button ...> soportando llaves JSX anidadas (e.g. disabled={a > b})
            i = 0
            while True:
                idx = txt.find("<button", i)
                if idx == -1:
                    break
                nxt = txt[idx + 7 : idx + 8]
                if nxt and not (nxt.isspace() or nxt in (">", "/")):
                    i = idx + 7
                    continue
                j = idx + 7
                depth = 0
                in_quote = None
                while j < len(txt):
                    ch = txt[j]
                    if in_quote:
                        if ch == "\\" and j + 1 < len(txt):
                            j += 2
                            continue
                        if ch == in_quote:
                            in_quote = None
                    else:
                        if ch in ('"', "'", "`"):
                            in_quote = ch
                        elif ch == "{":
                            depth += 1
                        elif ch == "}":
                            depth = max(0, depth - 1)
                        elif ch == ">" and depth == 0:
                            break
                    j += 1
                tag_str = txt[idx : j + 1]
                has_handler = any(
                    tok in tag_str
                    for tok in ("onClick", "onMouseDown", 'type="submit"', "type='submit'", "...props")
                )
                if not has_handler:
                    line = txt[:idx].count("\n") + 1
                    dead_buttons.append(f"{p.relative_to(root)}:{line}")
                i = j + 1

            for m in re.finditer(r"<a\b([^>]*)>", txt, re.DOTALL):
                attrs = m.group(1)
                if re.search(r"href\s*=\s*['\"]#['\"]", attrs) and "onClick" not in attrs:
                    line = txt[: m.start()].count("\n") + 1
                    dead_links.append(f"{p.relative_to(root)}:{line}")

        self.assertEqual(dead_buttons, [], f"Botones sin evento detectados: {dead_buttons}")
        self.assertEqual(dead_links, [], f"Enlaces muertos href='#' detectados: {dead_links}")

    def test_37_vafi3_design_system_light_mode_and_a11y(self):
        root = Path(__file__).resolve().parent.parent
        css = (root / "src/index.css").read_text(encoding="utf-8")
        for token in [
            "--vafi-positive:",
            "--vafi-negative:",
            "--vafi-warning:",
            "--vafi-info:",
            "--vafi-ai:",
            'html[data-theme="light"]',
            "prefers-reduced-motion",
            ":focus-visible",
            ".skip-link",
        ]:
            self.assertIn(token, css, f"Falta token/regla en index.css: {token}")

        for ui_file in ["KpiCard.tsx", "ChartContainer.tsx", "DataTable.tsx", "StateView.tsx", "index.ts"]:
            self.assertTrue((root / "src/components/ui" / ui_file).exists(), f"Falta UI kit: {ui_file}")

    def test_38_dashboard_uses_latest_three_sources_and_excludes_unisalud(self):
        root = Path(__file__).resolve().parent.parent
        dash = (root / "src/screens/DashboardScreen.tsx").read_text(encoding="utf-8")
        self.assertIn("Resumen%20Hoy.csv", dash)
        self.assertIn("Ingresos%20Flujo(1).csv", dash)
        self.assertIn("Gastos%20Flujo(1).csv", dash)
        self.assertIn("UNISALUD", dash)
        self.assertNotIn("'/data/Ingresos.csv'", dash)
        self.assertNotIn("'/data/Gastos.csv'", dash)

    def test_39_cover_calendar_insights_settings_zero_fake_2024_data(self):
        root = Path(__file__).resolve().parent.parent
        cover = (root / "src/screens/CoverScreen.tsx").read_text(encoding="utf-8")
        cal = (root / "src/screens/CalendarScreen.tsx").read_text(encoding="utf-8")
        ins = (root / "src/screens/InsightsScreen.tsx").read_text(encoding="utf-8")
        settings = (root / "src/screens/SettingsScreen.tsx").read_text(encoding="utf-8")

        self.assertIn("Resumen%20Hoy.csv", cover)
        self.assertNotIn("387.794", cover)
        self.assertNotIn("87.508,6M", cover)

        self.assertNotIn("Mayo 2024", cal)
        self.assertIn("Exportar .ICS", cal)

        self.assertIn("getVafiFinancialTruth", ins)
        self.assertNotIn("Cierre 2024", ins)
        self.assertNotIn("esc.optimista", ins)
        self.assertIn("esc.favorable", ins)

        self.assertNotIn("Hoy 08:00 AM", settings)
        self.assertIn("handleRunSourceDiagnostic", settings)

    def test_40_centavito_contextual_prompts_and_actions(self):
        root = Path(__file__).resolve().parent.parent
        drawer = (root / "src/components/centavito/CentavitoGlobalDrawer.tsx").read_text(encoding="utf-8")
        self.assertIn("getContextualPrompts", drawer)
        self.assertIn("handleCopyResponse", drawer)
        self.assertIn("handleExportResponseMd", drawer)
        self.assertIn('role="dialog"', drawer)


class TestCentavito4JarvisEdition(unittest.TestCase):
    """Pruebas automatizadas de CENTAVITO AI 4.0 — JARVIS Financial Intelligence Edition."""

    def setUp(self):
        self.root = Path(__file__).resolve().parent.parent

    def test_41_financial_speech_normalizer_colombian_rules(self):
        norm = (self.root / "src/lib/centavitoSpeechNormalizer.ts").read_text(encoding="utf-8")
        for marker in [
            "integerToSpanishWords",
            "decimalDigitsToSpanish",
            "normalizeFinancialSpeech",
            "summarizeForVoice",
            "splitIntoSpeechChunks",
            "millones de pesos",
            "por ciento",
            "recurso ",
            "rubro ",
            "u pe te ce",
        ]:
            self.assertIn(marker, norm, f"Falta regla de pronunciación financiera: {marker}")

    def test_42_voice_service_neural_proxy_female_fallback_and_bargein(self):
        voice = (self.root / "src/lib/centavitoVoiceService.ts").read_text(encoding="utf-8")
        for marker in [
            "/api/tts",
            "scoreSpanishFemaleVoice",
            "salome",
            "createAnalyser",
            "onAmplitude",
            "stopCentavitoSpeaking",
            "repeatLastCentavitoSpeech",
            "testCentavitoFinancialVoice",
            "continuousMode: false",
            "echoCancellation: true",
        ]:
            self.assertIn(marker, voice, f"Falta capacidad de voz 4.0: {marker}")

    def test_43_original_avatar_9_states_lip_sync_and_reduced_motion(self):
        av = (self.root / "src/components/centavito/CentavitoAvatar.tsx").read_text(encoding="utf-8")
        for st in ["idle", "listening", "understanding", "analyzing", "speaking", "positive", "alert", "error", "sleep"]:
            self.assertIn(f"'{st}'", av, f"Falta estado real en CentavitoAvatar: {st}")
        self.assertIn("prefers-reduced-motion: reduce", av)
        self.assertIn("CentavitoStatic2DSvg", av)
        self.assertIn("audioAmplitude", av)

    def test_44_cognitive_38_tools_stats_montecarlo_rag10_and_memory(self):
        cog = (self.root / "src/lib/centavito2CognitiveEngine.ts").read_text(encoding="utf-8")
        stats = (self.root / "src/lib/centavitoStatsEngine.ts").read_text(encoding="utf-8")

        for tool in [
            "consultarUnidadEjecutora",
            "calcularPorcentajeRecaudo",
            "calcularEjecucionPresupuestal",
            "analizarLiquidez",
            "analizarEquilibrioPresupuestal",
            "detectarAnomalias",
            "identificarNecesidadReaforo",
            "conciliarPresupuestoTesoreria",
            "proyectarNomina",
            "analizarConcentracionIngresos",
            "simularSensibilidadR31",
            "generarConceptoFinanciero",
            "calcularEstadisticaDescriptiva",
            "ejecutarMonteCarlo",
        ]:
            self.assertIn(f"{tool}:", cog, f"Falta herramienta Centavito 4.0: {tool}")

        for rag_id in [f"RAG-{i:02d}" for i in range(1, 11)]:
            self.assertIn(rag_id, cog, f"Falta documento RAG versionado: {rag_id}")

        self.assertIn("scrubSensitiveText", cog)
        self.assertIn("deleteCentavitoMemoryItem", cog)
        self.assertIn("BORRADOR TÉCNICO", cog)

        for fn in [
            "computeDescriptiveStats",
            "computePearsonAndOls",
            "backtestTimeSeriesModels",
            "noFutureLeakage: true",
            "runDeterministicMonteCarlo",
            "detectZScoreAnomalies",
            "computeIncomeConcentrationHHI",
            "simulateR31PosgradosSensitivity",
        ]:
            self.assertIn(fn, stats, f"Falta función estadística/econométrica: {fn}")

    def test_45_server_hardening_tts_proxy_origin_and_zero_shell_exec(self):
        srv = (self.root / "server.ts").read_text(encoding="utf-8")
        self.assertIn("validateOrigin", srv)
        self.assertIn('"/api/ai/status"', srv)
        self.assertIn('"/api/tts"', srv)
        self.assertIn("es-CO-SalomeNeural", srv)
        self.assertNotIn("clientApiKey", srv)
        for forbidden in ["child_process", "execSync", "spawn(", "osascript", "--dangerously-skip-permissions"]:
            self.assertNotIn(forbidden, srv, f"Patrón peligroso prohibido en server.ts: {forbidden}")

    def test_46_three_modes_integrated_and_zero_browser_api_keys(self):
        layout = (self.root / "src/components/Layout.tsx").read_text(encoding="utf-8")
        drawer = (self.root / "src/components/centavito/CentavitoGlobalDrawer.tsx").read_text(encoding="utf-8")
        screen = (self.root / "src/screens/AssistantScreen.tsx").read_text(encoding="utf-8")

        self.assertIn("CentavitoAvatar", layout)
        self.assertIn('size="compact"', layout)
        self.assertIn("CentavitoAvatar", drawer)
        self.assertIn('size="copilot"', drawer)
        self.assertIn("CentavitoAvatar", screen)
        self.assertIn('size="immersive"', screen)
        self.assertNotIn("CENTAVITO_GEMINI_API_KEY", screen)

    def test_47_admin_panel_voice_test_avatar_and_38_tool_catalog(self):
        panel = (self.root / "src/components/centavito/CentavitoAdminObservabilityPanel.tsx").read_text(encoding="utf-8")
        for marker in [
            "testCentavitoFinancialVoice",
            "Probar Voz Financiera",
            "CentavitoAvatar",
            "avatarAnimationLevel",
            "personalityTone",
            "CENTAVITO_TOOL_CATALOG",
            "/api/ai/status",
        ]:
            self.assertIn(marker, panel, f"Falta control en Panel Admin IA: {marker}")

    def test_48_centavito4_twelve_mandatory_docs_exist(self):
        docs = [
            "CENTAVITO_ARCHITECTURE.md",
            "JARVIS_INTEGRATION_AUDIT.md",
            "LICENSE_REVIEW.md",
            "VOICE_ENGINE.md",
            "AVATAR_ENGINE.md",
            "FINANCIAL_TOOLS.md",
            "MEMORY_ARCHITECTURE.md",
            "RAG_DOCUMENTATION.md",
            "SECURITY_AUDIT.md",
            "AI_EVALUATION_REPORT.md",
            "PERFORMANCE_REPORT.md",
            "CHANGELOG.md",
        ]
        for name in docs:
            p = self.root / name
            self.assertTrue(p.exists(), f"Falta entregable documental obligatorio: {name}")
            self.assertGreater(p.stat().st_size, 600, f"Entregable documental vacío o incompleto: {name}")

    def test_49_dashboard_preserves_2026_initial_values_ingresos_and_gastos(self):
        dash = (self.root / "src/screens/DashboardScreen.tsx").read_text(encoding="utf-8")
        for marker in [
            "presupuestoInicial2026.json",
            "gastosInicial2026.json",
            "inicialIngresosM",
            "inicialGastosM",
            "Presupuesto Inicial Ingresos 2026",
            "Apropiación Inicial Gastos 2026",
            "Inicial 2026 ($M)",
            "inicialByUnidadRecurso",
        ]:
            self.assertIn(marker, dash, f"Falta conservación de valores iniciales en DashboardScreen: {marker}")

        import json
        g_ini = json.loads((self.root / "src/data/gastosInicial2026.json").read_text(encoding="utf-8"))
        tot_g = sum(float(x["v"]) for x in g_ini)
        self.assertGreater(tot_g, 488_000_000_000)
        self.assertLess(tot_g, 490_000_000_000)


class TestVafiPosgrados360Lab(unittest.TestCase):
    """Pruebas matemáticas, estadísticas, funcionales y de integración de VAFI POSGRADOS 360°."""

    def setUp(self):
        self.root = Path(__file__).resolve().parent.parent

    def test_50_reference_cases_1_to_5_exact_math(self):
        # Caso 1: Maestría presencial VBCI=$630.000, factores=1.0 -> VCAP=$630.000, 12 cr=$7.560.000
        vbci_m_p = 700_000 * 0.90 * 1.00
        vcap_c1 = vbci_m_p * (0.20 * 1.0 + 0.20 * 1.0 + 0.30 * 1.0 + 0.30 * 1.0)
        self.assertEqual(round(vbci_m_p), 630_000)
        self.assertEqual(round(vcap_c1), 630_000)
        self.assertEqual(round(vcap_c1 * 12), 7_560_000)

        # Caso 2: Especialización virtual VBCI=$315.000, factores=0.80 -> VCAP=$252.000
        vbci_e_v = 500_000 * 0.90 * 0.70
        vcap_c2 = vbci_e_v * (0.20 * 0.80 + 0.20 * 0.80 + 0.30 * 0.80 + 0.30 * 0.80)
        self.assertEqual(round(vbci_e_v), 315_000)
        self.assertEqual(round(vcap_c2), 252_000)

        # Caso 3: Doctorado presencial VBCI=$900.000, factores=2.50 -> VCAP=$2.250.000
        vbci_d_p = 1_000_000 * 0.90 * 1.00
        vcap_c3 = vbci_d_p * (0.20 * 2.50 + 0.20 * 2.50 + 0.30 * 2.50 + 0.30 * 2.50)
        self.assertEqual(round(vbci_d_p), 900_000)
        self.assertEqual(round(vcap_c3), 2_250_000)

        # Caso 4: IAEP Estabilidad 2022 = 6.228% | Volatilidad 2026 = 8.011%
        iaep_est = 0.70 * 5.62 + 0.10 * 2.80 + 0.20 * 10.07
        iaep_vol = 0.75 * 5.10 + 0.10 * 7.36 + 0.15 * 23.00
        self.assertAlmostEqual(iaep_est, 6.228, places=3)
        self.assertAlmostEqual(iaep_vol, 8.011, places=3)
        # Piso mínimo IPC: cuando IAEP calculado < IPC, aplica IPC
        iaep_low = 0.70 * 6.0 + 0.10 * 2.0 + 0.20 * 3.0  # 5.0 < 6.0
        self.assertEqual(max(iaep_low, 6.0), 6.0)

        # Caso 5: VAN flujos redondeados al 8% = $29.019.531.303
        flows_c5 = [8_459_300_000, 8_621_600_000, 8_864_200_000, 9_194_900_000]
        van_c5 = sum(f / ((1.08) ** (t + 1)) for t, f in enumerate(flows_c5))
        self.assertEqual(round(van_c5), 29_019_531_303)

        # Flujos exactos Tabla 2 al 8% = $29.019.584.258
        flows_exact = [8_459_251_382, 8_621_649_030, 8_864_245_385, 9_194_927_086]
        van_exact = sum(f / ((1.08) ** (t + 1)) for t, f in enumerate(flows_exact))
        self.assertEqual(round(van_exact), 29_019_584_258)

    def test_51_financial_engine_vbci_vcap_9_exceptions_iaep_r31_breakeven_van(self):
        fin = (self.root / "src/lib/posgrados360/financialEngine.ts").read_text(encoding="utf-8")
        for marker in [
            "DEFAULT_VBCI_MATRIX_2026",
            "450_000", "382_500", "315_000",
            "630_000", "535_500", "441_000",
            "900_000", "765_000",
            "calculateVBCI",
            "calculateVCAP",
            "mapRubricScoreToFactor",
            "simulateTuition",
            "reprobados_pendientes",
            "creditos_restantes_menores_7",
            "maestria_radicacion_evaluacion_tg",
            "tg_creditos_plan_unico",
            "tg_periodo_adicional",
            "sustentacion_o_requisitos",
            "doctorado_tesis_progresiva",
            "doctorado_tesis_pasantia_50pct",
            "doctorado_solo_sustentacion",
            "fraccionamiento6040",
            "calculateIAEP",
            "IAEP_REFERENCE_SCENARIOS",
            "evaluateR31Sustainability",
            "calculateCreditBreakEven",
            "Sin punto de equilibrio finito",
            "calculateFinancialNPV",
            "buildNpvStressComparison",
            "No aplicable: inversión inicial incremental igual a $0",
        ]:
            self.assertIn(marker, fin, f"Falta regla en financialEngine.ts: {marker}")

    def test_52_analytics_engine_observational_counterfactual_elasticity_montecarlo_pareto(self):
        ana = (self.root / "src/lib/posgrados360/analyticsEngine.ts").read_text(encoding="utf-8")
        for marker in [
            "analyzeObservationalCredits",
            "runCounterfactualCollection",
            "casosProrrateoDoblePrograma",
            "anomaliasFhpDetectadas",
            "estimateDemand",
            "generateElasticityCurves",
            "runPosgradosMonteCarlo",
            "runPosgradosMonteCarloAsync",
            "iterations: 20_000",
            "DOCUMENTARY_MONTE_CARLO_BENCHMARK_2027",
            "projectMultiYearPosgrados",
            "optimizeTuitionPolicy",
            "paretoFrontier",
            "PRESET_SCENARIOS_12",
            "runTornadoSensitivity",
        ]:
            self.assertIn(marker, ana, f"Falta capacidad analítica en analyticsEngine.ts: {marker}")

    def test_53_data_pipeline_etl_anonymization_rollback_templates_and_audit(self):
        dp = (self.root / "src/lib/posgrados360/dataPipeline.ts").read_text(encoding="utf-8")
        for marker in [
            "anonymizeStudentId",
            "loadInstitutionalPosgradosSources",
            "importExternalPosgradosFile",
            "downloadImportTemplateCSV",
            "ROLE_PERMISSIONS",
            "appendAuditRun",
            "saveCustomScenario",
            "deleteSavedScenario",
        ]:
            self.assertIn(marker, dp, f"Falta componente ETL/gobernanza: {marker}")

    def test_54_report_exporter_7_audiences_and_4_formats(self):
        rep = (self.root / "src/lib/posgrados360/reportExporter.ts").read_text(encoding="utf-8")
        for aud in [
            "Consejo Superior Universitario",
            "Rectoría",
            "Vicerrectoría Administrativa y Financiera",
            "Dirección de Planeación",
            "Comité de Posgrados",
            "Facultades",
            "Directores de programas",
        ]:
            self.assertIn(aud, rep, f"Falta audiencia de reporte: {aud}")
        for fn in [
            "exportPosgradosReportExcel",
            "exportPosgradosReportJSON",
            "exportPosgradosReportCSV",
            "exportPosgradosReportPrintablePDF",
        ]:
            self.assertIn(fn, rep, f"Falta exportador: {fn}")

    def test_55_route_sidebar_search_and_centavito_12_posgrados_tools_wired(self):
        app = (self.root / "src/App.tsx").read_text(encoding="utf-8")
        sb = (self.root / "src/components/Sidebar.tsx").read_text(encoding="utf-8")
        tn = (self.root / "src/components/Topnav.tsx").read_text(encoding="utf-8")
        cog = (self.root / "src/lib/centavito2CognitiveEngine.ts").read_text(encoding="utf-8")

        self.assertIn("'simulador-posgrados'", app)
        self.assertIn("Posgrados360Screen", app)
        self.assertIn("Simulador de Posgrados", sb)
        self.assertIn("simulador-posgrados", tn)

        for tool in [
            "calculateVBCI",
            "calculateVCAP",
            "simulateTuition",
            "calculateIAEP",
            "compareTuitionModels",
            "estimateDemand",
            "runMonteCarloPosgrados",
            "calculateBreakEvenPosgrados",
            "projectRevenuePosgrados",
            "calculateNPVPosgrados",
            "optimizeScenarioPosgrados",
            "generatePosgradosReport",
        ]:
            self.assertIn(f"{tool}:", cog, f"Falta herramienta Posgrados en Centavito: {tool}")

    def test_56_posgrados360_documentation_deliverables_exist(self):
        for doc in [
            "POSGRADOS_360_DOCUMENTACION_TECNICA.md",
            "POSGRADOS_360_MANUAL_USUARIO.md",
            "POSGRADOS_360_MATRIZ_TRAZABILIDAD_Y_REGLAS.md",
            "POSGRADOS_360_REPORTE_PRUEBAS_RENDIMIENTO_E_INCONSISTENCIAS.md",
            "CHANGELOG.md",
        ]:
            p = self.root / doc
            self.assertTrue(p.exists(), f"Falta entregable documental Posgrados 360: {doc}")
            self.assertGreater(p.stat().st_size, 1000, f"Documento Posgrados 360 incompleto: {doc}")

    def test_57_no_missing_react_runtime_imports_across_tsx(self):
        import re
        runtime_pat = re.compile(
            r"(?:<React\.[A-Za-z0-9_]+|\bReact\.(?:Fragment|createElement|Children|cloneElement|forwardRef|memo|lazy|Suspense|StrictMode|startTransition|use[A-Z][A-Za-z0-9_]*))"
        )
        import_pat = re.compile(r"import\s+React\b|import\s+\*\s+as\s+React\b")
        offenders = []
        for tsx in (self.root / "src").rglob("*.tsx"):
            txt = tsx.read_text(encoding="utf-8")
            if runtime_pat.search(txt) and not import_pat.search(txt):
                offenders.append(str(tsx.relative_to(self.root)))
        self.assertEqual(offenders, [], f"Archivos TSX usan React en runtime sin importarlo: {offenders}")

    def test_58_light_mode_covers_all_dark_backgrounds_and_light_texts(self):
        import re
        css = (self.root / "src/index.css").read_text(encoding="utf-8")
        light_start = css.index('html[data-theme="light"]')
        light_end = css.index("@media print")
        light_css = css[light_start:light_end]

        raw_selectors = re.findall(r"\.([a-zA-Z0-9_\\\[\]#/\.-]+)", light_css)
        handled = {re.sub(r"\\(.)", r"\1", s).split(":")[0] for s in raw_selectors}

        missing_bg = set()
        missing_text = set()
        bg_pat = re.compile(
            r"(?<![:\w-])bg-(?:\[#[0-2][0-9a-fA-F]{5}\](?:/\d+)?|(?:slate|zinc|gray)-[789]\d\d(?:/\d+)?|(?:emerald|amber|blue|sky|cyan|rose|red|indigo|purple|violet)-950(?:/\d+)?|black(?:/\d+)?)"
        )
        text_pat = re.compile(
            r"(?<![:\w-])text-(?:white(?:/\d+)?|\[#(?:ffcc29|FFCC29|4ade80|38bdf8|7bd0ff|22d3ee|ff5b5b|f43f5e|f87171|94a3b8)\]|(?:slate|zinc|gray|emerald|amber|sky|blue|cyan|rose|red|indigo|purple|violet|teal|yellow|orange|green|fuchsia|pink)-[1234]00(?:/\d+)?)"
        )
        for tsx in (self.root / "src").rglob("*.tsx"):
            txt = tsx.read_text(encoding="utf-8")
            for cls in bg_pat.findall(txt):
                if cls in ("bg-[#15803d]", "bg-black/5"):
                    continue
                if cls not in handled:
                    missing_bg.add(cls)
            for cls in text_pat.findall(txt):
                if cls not in handled:
                    missing_text.add(cls)

        self.assertEqual(sorted(missing_bg), [], f"Fondos oscuros sin soporte en modo claro: {sorted(missing_bg)}")
        self.assertEqual(sorted(missing_text), [], f"Textos claros sin soporte en modo claro: {sorted(missing_text)}")
        self.assertIn(".recharts-default-tooltip", light_css)

    def test_59_cover_next_gen_components_and_no_static_stock_hero(self):
        cover = (self.root / "src/screens/CoverScreen.tsx").read_text(encoding="utf-8")
        core = (self.root / "src/components/cover/FinancialIntelligenceCore.tsx").read_text(encoding="utf-8")
        prims = (self.root / "src/components/cover/CoverPrimitives.tsx").read_text(encoding="utf-8")
        cent = (self.root / "src/components/cover/CoverCentavitoHero.tsx").read_text(encoding="utf-8")
        svc = (self.root / "src/lib/coverDataService.ts").read_text(encoding="utf-8")

        # Cero imagen financiera genérica en inglés/dólares
        self.assertNotIn("/financial_hero.png", cover)
        # Cero afirmaciones publicitarias no demostrables (Sección 16)
        self.assertNotIn("verificado al peso", cover.lower())
        self.assertNotIn("tiempo real", cover.lower())
        self.assertNotIn("100% conciliado", cover.lower())

        # Componentes reutilizables y núcleo interactivo
        for sym in [
            "FinancialMetricCard",
            "InteractiveModuleCard",
            "FinancialStatusBadge",
            "InsightCard",
            "DataSourceStatus",
            "CommandPalette",
            "ThemeSwitcher",
            "FinancialSparkline",
        ]:
            self.assertIn(f"export function {sym}", prims, f"Falta componente reutilizable: {sym}")

        self.assertIn("FinancialIntelligenceCore", cover)
        self.assertIn("Financial Intelligence Core", core)
        self.assertIn("CoverCentavitoHero", cover)
        self.assertIn("CentavitoAvatar", cent)
        self.assertIn("Pregúntale a Centavito sobre las finanzas de la UPTC", cent)
        self.assertIn("runCentavito2Query", cent)
        self.assertIn("Resumen%20Hoy.csv", svc)

    def test_60_cover_theme_system_anti_fouc_and_a11y(self):
        html = (self.root / "index.html").read_text(encoding="utf-8")
        theme_ts = (self.root / "src/lib/theme.ts").read_text(encoding="utf-8")
        cover = (self.root / "src/screens/CoverScreen.tsx").read_text(encoding="utf-8")

        self.assertIn('lang="es"', html)
        self.assertIn("prefers-color-scheme", html)
        self.assertIn("vafi_theme", html)
        self.assertIn("'system'", theme_ts)
        self.assertIn("skip-link", cover)
        self.assertIn("vafi-brand-badge", cover)
        self.assertIn("Cmd+K", cover)

    def test_61_cover_data_service_22_resources_and_6_proactive_insights(self):
        import re
        svc = (self.root / "src/lib/coverDataService.ts").read_text(encoding="utf-8")
        # Verificar 22 recursos de respaldo verificados (sin UNISALUD) y 6 hallazgos con clasificación epistémica
        rows = re.findall(r"rawLabel:\s*'([^']+)'", svc)
        self.assertEqual(len(rows), 22, f"Se esperaban 22 recursos en coverDataService, encontrados: {len(rows)}")
        self.assertFalse(any("UNISALUD" in r.upper() for r in rows))
        for kind in ["'HECHO'", "'INFERENCIA'", "'PROYECCION'"]:
            self.assertIn(kind, svc)


if __name__ == "__main__":
    unittest.main(verbosity=2)
