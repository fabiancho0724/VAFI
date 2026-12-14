"""AGENTE 12. INTELIGENCIA EJECUTIVA E INFORMES — Motor de Argumentos, PDF, Excel con Fórmulas y CSV."""
from __future__ import annotations

import csv
from decimal import Decimal
from pathlib import Path
from typing import Any, Dict, List

from .models import LongitudinalRecord, fmt_cop, fmt_cop_m


class Agent12ExecutiveReports:
    """Agente 12: Inteligencia Ejecutiva, Generación Automática de Argumentos y Exportaciones."""

    def build_argument_engine(
        self,
        diag_ing: Dict[str, Any],
        diag_gas: Dict[str, Any],
        financial: Dict[str, Any],
        normative: Dict[str, Any],
        data_science: Dict[str, Any],
        income: Dict[str, Any],
        expense: Dict[str, Any],
        treasury: Dict[str, Any],
        projection: Dict[str, Any],
        risks: Dict[str, Any],
        audit: Dict[str, Any],
        optimization: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Section 14 — 10-section structured institutional argument engine."""
        s_oct = financial["serie_mensual"][0]
        s_nov = financial["serie_mensual"][1]
        tot = financial["totales_consolidados"]
        dep = financial["dependencia_estructura"]

        sections = [
            {
                "orden": 1,
                "titulo": "1. Contextualización del período",
                "tipo_enunciado": "Hecho observado y alcance documental",
                "contenido": (
                    f"El análisis evalúa la vigencia 2026 con base en dos fuentes oficiales reportadas para los meses de octubre y noviembre: "
                    f"Ingresos consolidados.csv ({diag_ing['valid_rows']} registros válidos; codificación {diag_ing['encoding_detected']}) y "
                    f"Gastos Mensuales.csv ({diag_gas['valid_rows']} registros válidos tras excluir 1 fila totalizadora en la línea 1.967 para evitar doble contabilización). "
                    f"Información pendiente de confirmación: las cifras representan reportes presupuestales mensuales y NO han sido confirmadas documentalmente "
                    f"como recaudos bancarios efectivos ni pagos efectivamente girados."
                ),
            },
            {
                "orden": 2,
                "titulo": "2. Comportamiento de ingresos",
                "tipo_enunciado": "Resultado matemático e interpretación técnica",
                "contenido": (
                    f"Los ingresos reportados pasaron de {fmt_cop(Decimal(str(s_oct['ingresos_reportados'])))} en octubre a "
                    f"{fmt_cop(Decimal(str(s_nov['ingresos_reportados'])))} en noviembre (variación de +{fmt_cop(Decimal(str(s_nov['variacion_ingresos_abs'])))} / "
                    f"+{s_nov['variacion_ingresos_pct']:.2f}%), acumulando {fmt_cop(Decimal(str(tot['ingresos_acumulados'])))}. "
                    f"Sin embargo, la principal fuente recurrente —Aportes Nación Funcionamiento (10.0)— cayó -$15.393,96 M (-33,50%). "
                    f"La estabilidad agregada de noviembre se explicó por ingresos estacionales o puntuales: Recurso 14 Matrículas FSE neto (+$11.015,65 M tras un ajuste negativo de -$5.455,99 M), "
                    f"Convenios con derechos 33 (+$5.182,92 M, incluyendo $4.600 M en Ingeniería), 10.3 Fortalecimiento (+$2.229,17 M) y 10.5 Gratuidad (+$1.095,88 M)."
                ),
            },
            {
                "orden": 3,
                "titulo": "3. Comportamiento de gastos",
                "tipo_enunciado": "Resultado matemático e interpretación técnica",
                "contenido": (
                    f"Los gastos reportados crecieron fuertemente de {fmt_cop(Decimal(str(s_oct['gastos_reportados'])))} en octubre a "
                    f"{fmt_cop(Decimal(str(s_nov['gastos_reportados'])))} en noviembre (+{fmt_cop(Decimal(str(s_nov['variacion_gastos_abs'])))} / "
                    f"+{s_nov['variacion_gastos_pct']:.2f}%), acumulando {fmt_cop(Decimal(str(tot['gastos_acumulados'])))}. "
                    f"La descomposición exacta muestra que el 64,90% del incremento (+$11.723,15 M) correspondió a 2.1.1 Gastos de personal "
                    f"(primas de servicio administrativos y trabajadores oficiales, seguridad social y cesantías), el 22,72% (+$4.104,41 M) a 2.1.2 Funcionamiento "
                    f"(alimentos/textiles y maquinaria/equipo), el 7,75% (+$1.400,70 M) a 2.3 Inversión (construcción) y el 5,01% (+$905,45 M) a 2.1.8 Tasas/cuota de fiscalización."
                ),
            },
            {
                "orden": 4,
                "titulo": "4. Diferencial financiero",
                "tipo_enunciado": "Resultado matemático y restricción analítica",
                "contenido": (
                    f"El diferencial financiero mensual (Ingresos − Gastos reportados) se comprimió drásticamente de "
                    f"{fmt_cop(Decimal(str(s_oct['diferencial_financiero'])))} en octubre (margen {s_oct['margen_financiero_pct']:.2f}%; cobertura {s_oct['cobertura_gastos_pct']:.2f}%) "
                    f"a {fmt_cop(Decimal(str(s_nov['diferencial_financiero'])))} en noviembre (margen {s_nov['margen_financiero_pct']:.2f}%; cobertura {s_nov['cobertura_gastos_pct']:.2f}%), "
                    f"una reducción de -95,80% en un solo mes. Restricción: el acumulado positivo de {fmt_cop(Decimal(str(tot['diferencial_acumulado'])))} "
                    f"NO constituye evidencia de superávit fiscal ni de suficiencia de caja."
                ),
            },
            {
                "orden": 5,
                "titulo": "5. Análisis de fuentes de financiación",
                "tipo_enunciado": "Restricción normativa y brechas desagregadas",
                "contenido": (
                    f"La Universidad presenta alta concentración en transferencias nacionales ({dep['dependencia_nacion_pct']:.2f}% del ingreso bimestral; "
                    f"recursos propios 20 solo representan {dep['dependencia_recursos_propios_pct']:.2f}%). "
                    f"Al desagregar por fuente SIN compensación cruzada automática, {tot['recursos_con_diferencial_negativo_count']} de 22 recursos registran "
                    f"diferencial bimestral negativo por un total de {fmt_cop(Decimal(str(tot['suma_brechas_negativas_por_recurso'])))}, liderados por "
                    f"10.1 PIC Convencional (-$5.570,1 M), 31 Posgrados (-$5.300,8 M), 16.0 Inversión (-$4.967,7 M) y 12 Estampilla Pro-UNAL (-$3.912,1 M). "
                    f"Estas ejecuciones presuponen saldos previos en caja que deben validarse cuenta por cuenta."
                ),
            },
            {
                "orden": 6,
                "titulo": "6. Disponibilidad efectiva",
                "tipo_enunciado": "Información pendiente de confirmación",
                "contenido": (
                    f"Estado: {treasury['disponibilidad_6_niveles']['estado_disponibilidad']}. "
                    f"No existe estado de bancos ni saldos iniciales de tesorería en las fuentes actuales. "
                    f"El sistema prohíbe asumir un saldo inicial de $0 y mantiene los 6 niveles de disponibilidad "
                    f"(bruta, restringida, comprometida, no disponible, jurídicamente compatible y operativa neta) como 'No determinada' hasta su conciliación bancaria."
                ),
            },
            {
                "orden": 7,
                "titulo": "7. Cobertura de obligaciones",
                "tipo_enunciado": "Interpretación técnica y rigidez del gasto",
                "contenido": (
                    f"Los gastos rígidos e inaplazables (2.1.1 Personal y 2.1.8 Tasas/Multas) concentran el {dep['gastos_rigidos_pct']:.2f}% del gasto bimestral "
                    f"({fmt_cop(Decimal(str(dep['gastos_rigidos_valor'])))}). En noviembre, la cobertura total bajó a {s_nov['cobertura_gastos_pct']:.2f}%, "
                    f"dejando un margen operativo mínimo de 1,29% justo antes de diciembre, mes de mayor presión laboral por prima de navidad y liquidaciones."
                ),
            },
            {
                "orden": 8,
                "titulo": "8. Riesgos identificados",
                "tipo_enunciado": "Evaluación de riesgos cualitativa y monetaria",
                "contenido": (
                    f"Nivel de riesgo global: {risks['nivel_riesgo_institucional_global']}. "
                    f"Se catalogaron 12 riesgos institucionales ({risks['resumen_por_criticidad']['CRITICO']} críticos y {risks['resumen_por_criticidad']['ALTO']} altos), "
                    f"encabezados por: retraso en giros Nación, concentración de pagos de nómina/primas en diciembre, ausencia de conciliación bancaria, "
                    f"brechas negativas en 10 fuentes restringidas y alta dependencia de ingresos no recurrentes."
                ),
            },
            {
                "orden": 9,
                "titulo": "9. Proyecciones",
                "tipo_enunciado": "Hipótesis y simulación determinística",
                "contenido": (
                    f"Con únicamente n=2 observaciones mensuales (oct-nov), se bloquean modelos ARIMA/SARIMA/Prophet y se emplean escenarios determinísticos parametrizados. "
                    f"En el escenario base parametrizado de diciembre 2026 (ingresos simulados {fmt_cop(Decimal(str(projection['simulador_diciembre_2026']['resultados']['ingresos_totales_simulados'])))} "
                    f"vs egresos simulados {fmt_cop(Decimal(str(projection['simulador_diciembre_2026']['resultados']['egresos_totales_simulados'])))}), "
                    f"se estima una brecha de flujo corriente de {fmt_cop(Decimal(str(projection['simulador_diciembre_2026']['resultados']['brecha_mensual_flujo_corriente'])))} "
                    f"que deberá respaldarse con saldo inicial bancario conciliado y cumplimiento oportuno de giros Nación."
                ),
            },
            {
                "orden": 10,
                "titulo": "10. Conclusión técnica",
                "tipo_enunciado": "Conclusión verificable del Director Financiero (CFO)",
                "contenido": (
                    f"Estado de auditoría: {audit['estado_global_auditoria']} ({audit['verificaciones_aprobadas']}/{audit['total_verificaciones']} controles aprobados; "
                    f"conciliación matemática exacta al centavo contra los controles de importación). "
                    f"Se recomienda a Rectoría, VAFI, Tesorería y Presupuesto: (i) incorporar de inmediato el estado de bancos por cuenta/fuente y cuentas por pagar; "
                    f"(ii) validar documentalmente los recursos 10.3, 14, 16.1 y 16.2 y la línea 2.1.2 en Recurso 15; (iii) blindar la reserva mínima sugerida de "
                    f"{fmt_cop(Decimal(str(optimization['reserva_minima_liquidez_sugerida']['valor_sugerido'])))} para cubrir obligaciones laborales inaplazables de cierre de vigencia."
                ),
            },
        ]

        # Section 5 Agent 12 — 9 mandatory executive questions
        conclusiones_9_preguntas = {
            "1_que_ocurrio": "Entre octubre y noviembre de 2026, los gastos reportados crecieron +45,31% (+$18.062,2 M) mientras los ingresos solo subieron +1,25% (+$723,0 M), comprimiendo el diferencial mensual de +$18.098,8 M a +$759,6 M.",
            "2_cual_fue_su_magnitud": "Compresión mensual de -$17.339,2 M (-95,80%); cobertura cayó de 145,40% a 101,31%; brechas negativas acumuladas en 10 fuentes alcanzan -$21.768,4 M.",
            "3_que_conceptos_explican_el_resultado": "En gastos: 2.1.1 Personal (+$11.723,1 M; 64,9% del salto), 2.1.2 Funcionamiento (+$4.104,4 M; 22,7%), 2.3 Inversión (+$1.400,7 M; 7,8%) y 2.1.8 Fiscalización (+$905,5 M; 5,0%). En ingresos: caída de 10.0 (-$15.394,0 M) compensada por 14 FSE neto (+$11.015,6 M) y 33 Convenios (+$5.182,9 M).",
            "4_que_recursos_y_unidades_fueron_afectados": "Recursos con mayor brecha acumulada: 10.1 (-$5.570,1 M), 31 Posgrados (-$5.300,8 M), 16.0 Inversión (-$4.967,7 M) y 12 Estampilla (-$3.912,1 M). Unidades con diferencial negativo destacado: Educación (-$822,7 M), Investigación y Extensión (-$648,1 M), Duitama (-$557,9 M), FESAD (-$489,1 M).",
            "5_que_implicaciones_tiene_para_la_universidad": "Exige rigor inmediato en la programación de caja de diciembre 2026 (prima de navidad y cierre contractual) y prohíbe asumir que el saldo agregado cubre déficits de fondos específicos o inversión.",
            "6_que_riesgos_se_identifican": "4 riesgos críticos (retraso giros Nación, concentración diciembre, ausencia de conciliación bancaria, brechas ocultas en fuentes restringidas) y 5 altos (personal, posgrados, dependencia no recurrente, compatibilidad normativa, descalce temporal).",
            "7_que_informacion_respalda_la_conclusion": "260 registros validados de Ingresos consolidados.csv y 1.965 registros válidos de Gastos Mensuales.csv conciliados al centavo contra los controles de importación.",
            "8_que_limitaciones_existen": "Solo 2 períodos mensuales (n=2), ausencia de extractos bancarios/saldos iniciales, sin confirmación de recaudo/pago efectivo, sin cuentas por pagar ni reservas presupuestales, y 4 recursos pendientes de acto administrativo.",
            "9_que_acciones_podrian_considerarse": "Cargar estado de bancos por fuente, conciliar obligaciones de diciembre, auditar los 2 duplicados exactos y el ajuste de -$5.456 M en Recurso 14, y operar con PAC semanal priorizando obligaciones legales.",
        }

        return {
            "secciones_argumentacion": sections,
            "conclusiones_9_preguntas": conclusiones_9_preguntas,
        }

    def export_cleaned_csv(self, records: List[LongitudinalRecord], out_path: Path) -> str:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        fieldnames = [
            "Vigencia", "Mes", "Tipo de movimiento", "Unidad", "Sección",
            "Código presupuestal", "Recurso", "Concepto", "Valor",
            "Es negativo", "Duplicado potencial", "Estado validación", "Archivo origen", "Línea origen",
        ]
        with open(out_path, "w", encoding="utf-8-sig", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames, delimiter=";")
            writer.writeheader()
            for r in records:
                writer.writerow(
                    {
                        "Vigencia": r.vigencia,
                        "Mes": r.mes_label,
                        "Tipo de movimiento": r.tipo_movimiento,
                        "Unidad": r.unidad,
                        "Sección": r.seccion,
                        "Código presupuestal": r.codigo_presupuestal,
                        "Recurso": r.recurso,
                        "Concepto": r.concepto,
                        "Valor": str(r.valor),
                        "Es negativo": "SI" if r.es_negativo else "NO",
                        "Duplicado potencial": "SI" if r.es_duplicado_potencial else "NO",
                        "Estado validación": r.estado_validacion,
                        "Archivo origen": r.source_file,
                        "Línea origen": r.source_line,
                    }
                )
        return str(out_path)

    def export_excel_with_formulas(self, report_bundle: Dict[str, Any], out_path: Path) -> str:
        """Generate institutional multi-sheet Excel workbook with live Excel formulas using xlsxwriter."""
        import xlsxwriter

        out_path.parent.mkdir(parents=True, exist_ok=True)
        wb = xlsxwriter.Workbook(str(out_path))

        hdr_fmt = wb.add_format({"bold": True, "bg_color": "#0F172A", "font_color": "#FFCC29", "border": 1, "align": "center", "valign": "vcenter", "text_wrap": True})
        title_fmt = wb.add_format({"bold": True, "font_size": 14, "font_color": "#0F172A"})
        sub_fmt = wb.add_format({"italic": True, "font_size": 10, "font_color": "#475569"})
        money_fmt = wb.add_format({"num_format": "$#,##0.00;-$#,##0.00;$0.00", "border": 1})
        pct_fmt = wb.add_format({"num_format": "0.00%", "border": 1})
        txt_fmt = wb.add_format({"border": 1})
        tot_money = wb.add_format({"bold": True, "bg_color": "#FEF3C7", "num_format": "$#,##0.00;-$#,##0.00;$0.00", "border": 1})
        tot_lbl = wb.add_format({"bold": True, "bg_color": "#FEF3C7", "border": 1})

        # Sheet 1: Resumen Ejecutivo & Flujo Mensual (with live formulas)
        ws1 = wb.add_worksheet("1_Resumen_Flujo")
        ws1.write("A1", "UPTC — VAFI CASH FLOW INTELLIGENCE SYSTEM (VIGENCIA 2026)", title_fmt)
        ws1.write("A2", f"Fecha de corte: {report_bundle['metadata']['fecha_corte']} | Estado Auditoría: {report_bundle['agente_10_auditoria']['estado_global_auditoria']}", sub_fmt)
        headers1 = ["Mes", "Ingresos Reportados", "Gastos Reportados", "Diferencial Financiero (=B-C)", "Diferencial Acumulado", "Cobertura (=B/C)", "Margen (=D/B)", "Estado Disponibilidad Tesorería"]
        for c, h in enumerate(headers1):
            ws1.write(4, c, h, hdr_fmt)

        serie = report_bundle["agente_02_financiero"]["serie_mensual"]
        for idx, m in enumerate(serie):
            r = 5 + idx
            ws1.write(r, 0, m["mes_label"], txt_fmt)
            ws1.write_number(r, 1, m["ingresos_reportados"], money_fmt)
            ws1.write_number(r, 2, m["gastos_reportados"], money_fmt)
            ws1.write_formula(r, 3, f"=B{r+1}-C{r+1}", money_fmt)
            ws1.write_formula(r, 4, f"=D{r+1}" if idx == 0 else f"=E{r}+D{r+1}", money_fmt)
            ws1.write_formula(r, 5, f"=IF(C{r+1}=0,0,B{r+1}/C{r+1})", pct_fmt)
            ws1.write_formula(r, 6, f"=IF(B{r+1}=0,0,D{r+1}/B{r+1})", pct_fmt)
            ws1.write(r, 7, "No determinada (sin estado de bancos)", txt_fmt)

        tr = 5 + len(serie)
        ws1.write(tr, 0, "ACUMULADO BIMESTRAL", tot_lbl)
        ws1.write_formula(tr, 1, f"=SUM(B6:B{tr})", tot_money)
        ws1.write_formula(tr, 2, f"=SUM(C6:C{tr})", tot_money)
        ws1.write_formula(tr, 3, f"=B{tr+1}-C{tr+1}", tot_money)
        ws1.write_formula(tr, 4, f"=D{tr+1}", tot_money)
        ws1.write_formula(tr, 5, f"=IF(C{tr+1}=0,0,B{tr+1}/C{tr+1})", pct_fmt)
        ws1.write_formula(tr, 6, f"=IF(B{tr+1}=0,0,D{tr+1}/B{tr+1})", pct_fmt)
        ws1.write(tr, 7, "Pendiente de conciliación bancaria", tot_lbl)
        ws1.set_column("A:A", 22)
        ws1.set_column("B:E", 22)
        ws1.set_column("F:G", 15)
        ws1.set_column("H:H", 38)

        # Sheet 2: Análisis por Recurso (with live formulas)
        ws2 = wb.add_worksheet("2_Por_Recurso")
        ws2.write("A1", "ANÁLISIS POR RECURSO — SIN COMPENSACIÓN AUTOMÁTICA ENTRE FUENTES", title_fmt)
        headers2 = ["Código", "Denominación", "Agrupación", "Restringido", "Ingresos Oct", "Ingresos Nov", "Total Ingresos", "Gastos Oct", "Gastos Nov", "Total Gastos", "Diferencial Acum.", "Brecha Positiva (=MAX(0,J-G))", "Estado Verificación"]
        for c, h in enumerate(headers2):
            ws2.write(3, c, h, hdr_fmt)

        recs = report_bundle["agente_02_financiero"]["por_recurso"]
        for idx, rec in enumerate(recs):
            r = 4 + idx
            ws2.write_string(r, 0, str(rec["recurso"]), txt_fmt)
            ws2.write(r, 1, rec["denominacion"], txt_fmt)
            ws2.write(r, 2, rec["agrupacion_macro"], txt_fmt)
            ws2.write(r, 3, "SI" if rec["es_restringido"] else "NO", txt_fmt)
            ws2.write_number(r, 4, rec["ingresos_oct"], money_fmt)
            ws2.write_number(r, 5, rec["ingresos_nov"], money_fmt)
            ws2.write_formula(r, 6, f"=E{r+1}+F{r+1}", money_fmt)
            ws2.write_number(r, 7, rec["gastos_oct"], money_fmt)
            ws2.write_number(r, 8, rec["gastos_nov"], money_fmt)
            ws2.write_formula(r, 9, f"=H{r+1}+I{r+1}", money_fmt)
            ws2.write_formula(r, 10, f"=G{r+1}-J{r+1}", money_fmt)
            ws2.write_formula(r, 11, f"=MAX(0,J{r+1}-G{r+1})", money_fmt)
            ws2.write(r, 12, rec["estado_verificacion"], txt_fmt)
        tr2 = 4 + len(recs)
        ws2.write(tr2, 0, "TOTAL", tot_lbl)
        for col_i, col_l in [(4, "E"), (5, "F"), (6, "G"), (7, "H"), (8, "I"), (9, "J"), (10, "K"), (11, "L")]:
            ws2.write_formula(tr2, col_i, f"=SUM({col_l}5:{col_l}{tr2})", tot_money)
        ws2.set_column("A:A", 10)
        ws2.set_column("B:B", 34)
        ws2.set_column("C:C", 22)
        ws2.set_column("E:L", 20)
        ws2.set_column("M:M", 30)

        # Sheet 3: Por Unidad
        ws3 = wb.add_worksheet("3_Por_Unidad")
        headers3 = ["Unidad", "En Ingresos", "En Gastos", "Cobertura Fuentes", "Ingresos Acum.", "Gastos Acum.", "Diferencial (=E-F)"]
        for c, h in enumerate(headers3):
            ws3.write(0, c, h, hdr_fmt)
        for idx, u in enumerate(report_bundle["agente_02_financiero"]["por_unidad"]):
            r = 1 + idx
            ws3.write(r, 0, u["unidad"], txt_fmt)
            ws3.write(r, 1, "SI" if u["en_ingresos"] else "NO", txt_fmt)
            ws3.write(r, 2, "SI" if u["en_gastos"] else "NO", txt_fmt)
            ws3.write(r, 3, u["cobertura_fuentes"], txt_fmt)
            ws3.write_number(r, 4, u["ingresos_total"], money_fmt)
            ws3.write_number(r, 5, u["gastos_total"], money_fmt)
            ws3.write_formula(r, 6, f"=E{r+1}-F{r+1}", money_fmt)
        ws3.set_column("A:A", 42)
        ws3.set_column("D:D", 44)
        ws3.set_column("E:G", 20)

        # Sheet 4: Escenarios y Estrés
        ws4 = wb.add_worksheet("4_Escenarios_Estres")
        headers4 = ["Código", "Escenario de Estrés", "Ingresos Est.", "Egresos Est.", "Flujo Neto (=C-D)", "Brecha (=MAX(0,D-C))", "Cobertura (=C/D)", "Nivel Alerta", "Mitigación"]
        for c, h in enumerate(headers4):
            ws4.write(0, c, h, hdr_fmt)
        for idx, st in enumerate(report_bundle["agente_08_proyeccion"]["pruebas_estres"]):
            r = 1 + idx
            ws4.write(r, 0, st["codigo"], txt_fmt)
            ws4.write(r, 1, st["escenario"], txt_fmt)
            ws4.write_number(r, 2, st["ingresos_estimados"], money_fmt)
            ws4.write_number(r, 3, st["egresos_estimados"], money_fmt)
            ws4.write_formula(r, 4, f"=C{r+1}-D{r+1}", money_fmt)
            ws4.write_formula(r, 5, f"=MAX(0,D{r+1}-C{r+1})", money_fmt)
            ws4.write_formula(r, 6, f"=IF(D{r+1}=0,0,C{r+1}/D{r+1})", pct_fmt)
            ws4.write(r, 7, st["nivel_alerta"], txt_fmt)
            ws4.write(r, 8, st["necesidades_mitigacion"], txt_fmt)
        ws4.set_column("B:B", 45)
        ws4.set_column("C:F", 20)
        ws4.set_column("I:I", 48)

        # Sheet 5: Matriz de Riesgos
        ws5 = wb.add_worksheet("5_Matriz_Riesgos")
        headers5 = ["ID", "Riesgo", "Criticidad", "Probabilidad Cualitativa", "Impacto Monetario Est.", "Fuente Afectada", "Mitigación", "Responsable Sugerido"]
        for c, h in enumerate(headers5):
            ws5.write(0, c, h, hdr_fmt)
        for idx, rk in enumerate(report_bundle["agente_09_riesgos"]["matriz_riesgos"]):
            r = 1 + idx
            ws5.write(r, 0, rk["id"], txt_fmt)
            ws5.write(r, 1, rk["riesgo"], txt_fmt)
            ws5.write(r, 2, rk["nivel_criticidad"], txt_fmt)
            ws5.write(r, 3, rk["probabilidad_cualitativa"], txt_fmt)
            ws5.write_number(r, 4, rk["impacto_monetario_estimado"], money_fmt)
            ws5.write(r, 5, rk["fuente_afectada"], txt_fmt)
            ws5.write(r, 6, rk["accion_mitigacion"], txt_fmt)
            ws5.write(r, 7, rk["responsable_sugerido"], txt_fmt)
        ws5.set_column("B:B", 42)
        ws5.set_column("E:E", 20)
        ws5.set_column("G:H", 40)

        # Sheet 6: Auditoría y Puente de Conciliación
        ws6 = wb.add_worksheet("6_Auditoria_Controles")
        headers6 = ["Código", "Verificación Independiente", "Cumple", "Estado", "Detalle Técnico"]
        for c, h in enumerate(headers6):
            ws6.write(0, c, h, hdr_fmt)
        for idx, ck in enumerate(report_bundle["agente_10_auditoria"]["verificaciones"]):
            r = 1 + idx
            ws6.write(r, 0, ck["codigo"], txt_fmt)
            ws6.write(r, 1, ck["verificacion"], txt_fmt)
            ws6.write(r, 2, "SI" if ck["cumple"] else "NO", txt_fmt)
            ws6.write(r, 3, ck["estado"], txt_fmt)
            ws6.write(r, 4, ck["detalle"], txt_fmt)
        ws6.set_column("B:B", 45)
        ws6.set_column("D:D", 26)
        ws6.set_column("E:E", 75)

        wb.close()
        return str(out_path)

    def export_executive_pdf(self, report_bundle: Dict[str, Any], out_path: Path) -> str:
        """Generate formal Executive Report PDF using ReportLab."""
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
        from reportlab.lib.units import inch
        from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

        out_path.parent.mkdir(parents=True, exist_ok=True)
        doc = SimpleDocTemplate(
            str(out_path),
            pagesize=letter,
            leftMargin=0.65 * inch,
            rightMargin=0.65 * inch,
            topMargin=0.65 * inch,
            bottomMargin=0.65 * inch,
        )
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle("VafiTitle", parent=styles["Title"], fontSize=16, textColor=colors.HexColor("#0F172A"), spaceAfter=4)
        h2_style = ParagraphStyle("VafiH2", parent=styles["Heading2"], fontSize=11.5, textColor=colors.HexColor("#1E293B"), spaceBefore=10, spaceAfter=4)
        body_style = ParagraphStyle("VafiBody", parent=styles["BodyText"], fontSize=9, leading=13, textColor=colors.HexColor("#1E293B"))
        small_style = ParagraphStyle("VafiSmall", parent=styles["BodyText"], fontSize=8, leading=11, textColor=colors.HexColor("#475569"))

        story = []
        story.append(Paragraph("UNIVERSIDAD PEDAGÓGICA Y TECNOLÓGICA DE COLOMBIA — UPTC", small_style))
        story.append(Paragraph("VAFI CASH FLOW INTELLIGENCE SYSTEM — INFORME EJECUTIVO DE FLUJO DE CAJA", title_style))
        meta = report_bundle["metadata"]
        aud = report_bundle["agente_10_auditoria"]
        story.append(Paragraph(
            f"<b>Vigencia:</b> {meta['vigencia']} | <b>Período analizado:</b> Octubre–Noviembre 2026 | "
            f"<b>Fecha de corte:</b> {meta['fecha_corte']} | <b>Estado Auditoría:</b> {aud['estado_global_auditoria']}",
            small_style,
        ))
        story.append(Spacer(1, 10))

        # Summary KPI Table
        serie = report_bundle["agente_02_financiero"]["serie_mensual"]
        tot = report_bundle["agente_02_financiero"]["totales_consolidados"]
        kpi_data = [
            ["Indicador Institucional", "Octubre 2026", "Noviembre 2026", "Acumulado Oct-Nov"],
            ["Ingresos reportados", fmt_cop(Decimal(str(serie[0]["ingresos_reportados"]))), fmt_cop(Decimal(str(serie[1]["ingresos_reportados"]))), fmt_cop(Decimal(str(tot["ingresos_acumulados"])))],
            ["Gastos reportados", fmt_cop(Decimal(str(serie[0]["gastos_reportados"]))), fmt_cop(Decimal(str(serie[1]["gastos_reportados"]))), fmt_cop(Decimal(str(tot["gastos_acumulados"])))],
            ["Diferencial financiero (Ing - Gas)", fmt_cop(Decimal(str(serie[0]["diferencial_financiero"]))), fmt_cop(Decimal(str(serie[1]["diferencial_financiero"]))), fmt_cop(Decimal(str(tot["diferencial_acumulado"])))],
            ["Cobertura de gastos (%)", f"{serie[0]['cobertura_gastos_pct']:.2f}%", f"{serie[1]['cobertura_gastos_pct']:.2f}%", f"{tot['cobertura_acumulada_pct']:.2f}%"],
            ["Suma de brechas negativas por recurso", "—", "—", fmt_cop(Decimal(str(-tot["suma_brechas_negativas_por_recurso"])))],
            ["Disponibilidad efectiva de tesorería", "No determinada", "No determinada", "Pendiente estado de bancos"],
        ]
        t = Table(kpi_data, colWidths=[2.4 * inch, 1.55 * inch, 1.55 * inch, 1.65 * inch])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#FFCC29")),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(t)
        story.append(Spacer(1, 10))

        # 10-section argument engine
        story.append(Paragraph("ANÁLISIS TÉCNICO INSTITUCIONAL (10 DIMENSIONES)", h2_style))
        for sec in report_bundle["agente_12_informes"]["secciones_argumentacion"]:
            story.append(Paragraph(f"<b>{sec['titulo']}</b> <i>[{sec['tipo_enunciado']}]</i>", body_style))
            story.append(Paragraph(sec["contenido"], body_style))
            story.append(Spacer(1, 5))

        # Top negative resources table
        story.append(Paragraph("RECURSOS CON DIFERENCIAL ACUMULADO NEGATIVO (NO COMPENSABLES AUTOMÁTICAMENTE)", h2_style))
        neg_recs = [r for r in report_bundle["agente_02_financiero"]["por_recurso"] if r["diferencial_acumulado"] < 0]
        rec_rows = [["Código", "Recurso", "Ingresos Acum.", "Gastos Acum.", "Diferencial", "Restringido"]]
        for r in sorted(neg_recs, key=lambda x: x["diferencial_acumulado"]):
            rec_rows.append([
                r["recurso"],
                r["denominacion"][:30],
                fmt_cop_m(Decimal(str(r["ingresos_total"]))),
                fmt_cop_m(Decimal(str(r["gastos_total"]))),
                fmt_cop_m(Decimal(str(r["diferencial_acumulado"]))),
                "SÍ" if r["es_restringido"] else "NO",
            ])
        t2 = Table(rec_rows, colWidths=[0.6 * inch, 2.15 * inch, 1.2 * inch, 1.2 * inch, 1.25 * inch, 0.75 * inch])
        t2.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#7F1D1D")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7.5),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
            ("ALIGN", (2, 1), (4, -1), "RIGHT"),
            ("ALIGN", (5, 1), (5, -1), "CENTER"),
        ]))
        story.append(t2)
        story.append(Spacer(1, 8))

        story.append(Paragraph(
            "<b>Dictamen Auditoría Independiente (Agente 10):</b> " + aud["dictamen_auditor"],
            small_style,
        ))
        doc.build(story)
        return str(out_path)

    def export_markdown_report(self, report_bundle: Dict[str, Any], out_path: Path) -> str:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        meta = report_bundle["metadata"]
        aud = report_bundle["agente_10_auditoria"]
        args = report_bundle["agente_12_informes"]

        lines = [
            "# UNIVERSIDAD PEDAGÓGICA Y TECNOLÓGICA DE COLOMBIA — UPTC",
            "## VAFI CASH FLOW INTELLIGENCE SYSTEM — INFORME INTEGRAL DEL DIRECTOR FINANCIERO (CFO)",
            "",
            f"- **Fecha de corte:** {meta['fecha_corte']}",
            f"- **Vigencia:** {meta['vigencia']}",
            f"- **Fuentes procesadas:** Ingresos consolidados.csv (260 filas) y Gastos Mensuales.csv (1.965 filas válidas + 1 fila totalizadora excluida)",
            f"- **Estado de Auditoría (Agente 10):** {aud['estado_global_auditoria']}",
            "",
            "---",
            "## I. ARGUMENTACIÓN TÉCNICA INSTITUCIONAL (10 SECCIONES)",
            "",
        ]
        for sec in args["secciones_argumentacion"]:
            lines.append(f"### {sec['titulo']}")
            lines.append(f"*{sec['tipo_enunciado']}*")
            lines.append("")
            lines.append(sec["contenido"])
            lines.append("")

        lines.extend([
            "---",
            "## II. SÍNTESIS EJECUTIVA (9 PREGUNTAS DE DECISIÓN)",
            "",
        ])
        for k, v in args["conclusiones_9_preguntas"].items():
            lines.append(f"- **{k.replace('_', ' ').capitalize()}:** {v}")

        lines.extend([
            "",
            "---",
            "## III. DICTAMEN DE AUDITORÍA Y CONTROL FINANCIERO",
            "",
            aud["dictamen_auditor"],
            "",
            "| Código | Verificación | Cumple | Estado | Detalle |",
            "|---|---|---|---|---|",
        ])
        for ck in aud["verificaciones"]:
            lines.append(f"| {ck['codigo']} | {ck['verificacion']} | {'SÍ' if ck['cumple'] else 'NO'} | {ck['estado']} | {ck['detalle']} |")

        out_path.write_text("\n".join(lines), encoding="utf-8")
        return str(out_path)
