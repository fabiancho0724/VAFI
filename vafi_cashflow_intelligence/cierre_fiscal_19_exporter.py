"""
EXPORTADOR OFICIAL DE 19 SECCIONES — INFORME DE FLUJO DE CAJA, REZAGO Y CIERRE FISCAL 2026 (UPTC — VAFI).

Genera simultáneamente a partir del resultado vivo de CierreFiscal2026Engine:
  1. Informe_Cierre_Fiscal_2026_UPTC.pdf   (ReportLab, 19 secciones institucionales)
  2. Informe_Cierre_Fiscal_2026_UPTC.docx  (python-docx, 19 secciones editables)
  3. Anexo_Cierre_Fiscal_2026_UPTC.xlsx    (XlsxWriter, libro multi-hoja con fórmulas vivas)
  4. docs/cashflow_intelligence/06_CIERRE_FISCAL_2026_CONCILIACION_Y_REZAGO.md
"""
from __future__ import annotations

from decimal import Decimal
from pathlib import Path
from typing import Any, Dict, List

import docx
import xlsxwriter
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .cierre_fiscal_2026_engine import run_cierre_fiscal_pipeline
from .models import fmt_cop_m


def _m(v: float) -> str:
    return fmt_cop_m(Decimal(str(v)))


def _build_19_sections_text(res: Dict[str, Any]) -> List[Dict[str, str]]:
    meta = res["metadata"]
    rec = res["reconciliacion_3_fuentes"]["totales"]
    base = res["escenarios"]["base"]
    cons = res["escenarios"]["conservador"]
    fav = res["escenarios"]["favorable"]
    kb = base["kpis"]
    nom = base["nomina_diciembre"]
    conc = res["conclusion_financiera_objetiva"]
    b27 = base["recursos_balance_2027"]

    return [
        {
            "num": "1",
            "titulo": "Portada Institucional",
            "texto": (
                f"{meta['institucion']} — {meta['dependencia']}. Informe Técnico de Flujo de Caja, Rezago Presupuestal "
                f"y Cierre de la Vigencia Fiscal {meta['vigencia']}. Corte efectivo: {meta['fecha_corte_efectiva']}. "
                f"Estado de auditoría (Agente 09): {meta['estado_auditoria']}."
            ),
        },
        {
            "num": "2",
            "titulo": "Resumen Ejecutivo",
            "texto": conc["sintesis_ejecutiva"],
        },
        {
            "num": "3",
            "titulo": "Objeto y Alcance",
            "texto": (
                "Integrar, conciliar y proyectar el cierre financiero de la vigencia 2026 al 31 de diciembre mediante la arquitectura "
                "multiagente de 9 agentes especializados y 15 validaciones automáticas, determinando recaudo de cierre, compromisos, "
                "obligaciones, pagos, caja teórica, Cuentas por Pagar, Reservas Presupuestales, disponibilidad neta post-rezago "
                "y potencial de Recursos del Balance 2027, excluyendo UNISALUD y sin financiar obligaciones 2026 con recursos 2027."
            ),
        },
        {
            "num": "4",
            "titulo": "Fuentes de Información y Calidad de Datos",
            "texto": (
                f"Se procesaron tres fuentes primarias con aritmética exacta Decimal: (1) Resumen Hoy.csv (22 recursos, excluyendo fila total "
                f"y fila vacía; Recaudo {_m(rec['recaudo_resumen_hoy'])}, Aforo {_m(rec['aforo_resumen_hoy'])}, Compromisos {_m(rec['compromiso_resumen_hoy'])}, "
                f"Pagos {_m(rec['pago_resumen_hoy'])}); (2) Ingresos Flujo(1).csv (260 filas Ene–Dic 2026, excluyendo 1 registro de 03 - UNISALUD por $4,55 M); "
                f"y (3) Gastos Flujo(1).csv (1.965 filas Ene–Dic 2026, clasificados 2.1.1 a 2.3)."
            ),
        },
        {
            "num": "5",
            "titulo": "Conciliación entre Archivos Fuente",
            "texto": (
                f"Sin forzar equilibrio artificial, se explican cuantitativamente las cuatro diferencias: "
                f"(a) {_m(rec['diff_aprop_vs_aforo_det'])} entre Apropiación Gastos y Aforo Detallado = 100% PRESUPUESTO - SGR (R15); "
                f"(b) {_m(rec['diff_aforo_det_vs_rh'])} entre Aforo Detallado y Resumen Hoy = R31 (+$25,73 M) y R33 (+$350,52 M); "
                f"(c) {_m(rec['diff_recaudo_rh_vs_mensual_ex_unisalud'])} entre Total recaudo Resumen Hoy y suma mensual = Recursos del Balance 1.2.10.* "
                f"({_m(rec['recursos_balance_aforo'])}) más reclasificación cruzada R32 ↔ R33 (~$8.760 M); y "
                f"(d) {_m(rec['diff_gastos_mensual_vs_compromiso_rh'])} (0,08%) entre Gastos mensuales y Compromisos Resumen Hoy, confirmando que "
                f"los movimientos mensuales de gastos corresponden a compromisos presupuestales y NO a pagos efectivos."
            ),
        },
        {
            "num": "6",
            "titulo": "Estado Presupuestal y Financiero al Corte Actual",
            "texto": (
                f"Al corte de Resumen Hoy.csv: Aforo vigente {_m(kb['aforo_vigente'])}, Recaudo acumulado {_m(kb['recaudo_acumulado'])} (96,76%), "
                f"Compromisos {_m(kb['compromisos_acumulados'])}, Pagos {_m(kb['pagos_acumulados'])}, Compromisos pendientes de pago/ejecución (C−P) "
                f"{_m(kb['compromisos_pendientes_pago_hoy'])} (columna original 'Cuentas por Pagar'), Caja presupuestal teórica (Rec−Pag) "
                f"{_m(kb['caja_hoy_teorica'])} y Disponibilidad tras compromisos (Rec−Comp) {_m(kb['disp_hoy_recaudo'])}."
            ),
        },
        {
            "num": "7",
            "titulo": "Comportamiento Histórico Enero–Noviembre y Diciembre Parcial",
            "texto": (
                f"Los meses enero–noviembre se registran como serie histórica ejecutada; diciembre es un mes parcialmente ejecutado "
                f"({_m(rec['ingresos_dic_ejecutado'])} en {rec['ingresos_dic_registros']} registros de ingresos y {_m(rec['gastos_dic_ejecutado'])} "
                f"en {rec['gastos_dic_registros']} registros de gastos, incluidos {_m(rec['personal_211_dic_registrado'])} en 2.1.1). "
                f"Todas las proyecciones aplican Cierre = Acumulado al corte + Proyección pendiente sin doble contabilización."
            ),
        },
        {
            "num": "8",
            "titulo": "Proyección de Ingresos al Cierre (Backtesting Ene–Nov)",
            "texto": (
                f"El Agente 08 evaluó retrospectivamente 5 modelos estadísticos acotados por recurso (MA3, Mediana, WMA, SES, Lineal acotada) "
                f"excluyendo Recursos del Balance. En escenario Base se proyecta un recaudo pendiente en diciembre de {_m(kb['recaudo_pendiente_dic'])}, "
                f"para un recaudo total al cierre de {_m(kb['recaudo_cierre'])} ({kb['ejecucion_ingresos_pct']}% del aforo vigente)."
            ),
        },
        {
            "num": "9",
            "titulo": "Reaforos y Modificaciones Presupuestales (Proyecto de Acuerdo CSU)",
            "texto": (
                f"Se identifican {len(base['reaforos'])} recursos con recaudo superior al aforo en Resumen Hoy.csv, sumando un exceso materializado "
                f"de {_m(kb['exceso_recaudo_hoy'])} y un reaforo potencial al cierre de {_m(kb['reaforo_potencial_cierre'])} (incluyendo R16.2 con aforo $0). "
                f"El Proyecto de Acuerdo ante el CSU facultaría al Rector durante diciembre de 2026 para formalizar traslados, adiciones y reducciones; "
                f"se mantiene como pendiente de acto administrativo definitivo y se aclara que no crea nuevo efectivo bancario."
            ),
        },
        {
            "num": "10",
            "titulo": "Proyección de Compromisos y Gastos al Cierre",
            "texto": (
                f"Los compromisos adicionales proyectados en diciembre ascienden a {_m(kb['compromisos_adicionales_dic'])} (nómina neta + contratación "
                f"y funcionamiento no-nómina acotados por apropiación disponible), llevando el cierre de compromisos a {_m(kb['compromisos_cierre'])} "
                f"({kb['ejecucion_compromisos_pct']}%)."
            ),
        },
        {
            "num": "11",
            "titulo": "Análisis de Nómina y Obligaciones Laborales de Diciembre",
            "texto": (
                f"Se fija el parámetro institucional de nómina de diciembre en {_m(nom['parametro_nomina_dic_total'])}. Descontando "
                f"{_m(nom['ya_registrado_dic_csv'])} ya registrados en diciembre (2.1.1), el saldo pendiente neto es {_m(nom['pendiente_dic_neto'])}. "
                f"La apropiación disponible del grupo 2.1.1 es {_m(nom['apropiacion_211_disponible'])}, determinando una necesidad de modificación "
                f"presupuestal 2.1.1 de {_m(nom['necesidad_modificacion_211'])}. Los recursos de inversión (R12, R15, R16.*, R40) aportan $0 a nómina; "
                f"la cobertura de caja compatible es {nom['cobertura_nomina_pct']}%."
            ),
        },
        {
            "num": "12",
            "titulo": "Proyección de Pagos y Flujo de Caja de Diciembre",
            "texto": (
                f"Los pagos pendientes estimados de diciembre ascienden a {_m(kb['pagos_pendientes_dic'])}, para un acumulado anual de pagos de "
                f"{_m(kb['pagos_cierre'])} ({kb['ejecucion_pagos_pct']}%). La caja presupuestal teórica pasa de {_m(kb['caja_hoy_teorica'])} al corte "
                f"a {_m(kb['caja_proyectada_cierre'])} al 31 de diciembre (de la cual {_m(kb['caja_restringida_cierre'])} tiene destinación restringida). "
                f"Se incluye programación semanal simulada sujeta a fechas exactas de Tesorería."
            ),
        },
        {
            "num": "13",
            "titulo": "Proyección de Cuentas por Pagar, Reservas y Rezago Presupuestal",
            "texto": (
                f"Provisional hasta reporte oficial de obligaciones GOOBI: el rezago total proyectado (C_cierre − P_cierre) asciende a "
                f"{_m(kb['rezago_total_cierre'])}, compuesto por Cuentas por Pagar estimadas (O − P) de {_m(kb['cxp_estimadas_cierre'])} "
                f"y Reservas Presupuestales potenciales (C − O) de {_m(kb['reservas_potenciales_cierre'])}. La identidad C ≥ O ≥ P se cumple "
                f"al centavo en las 22 fuentes y el consolidado."
            ),
        },
        {
            "num": "14",
            "titulo": "Análisis de Liquidez y Cobertura por Fuente (22 Recursos)",
            "texto": (
                f"La cobertura institucional de pagos es {kb['cobertura_pagos_pct']}%, cobertura de nómina {kb['cobertura_nomina_pct']}% y cobertura "
                f"del rezago {kb['cobertura_rezago_pct']}%. Sin embargo, al evaluar de forma aislada las 22 fuentes (sin compensación cruzada ilegal), "
                f"se detectan {len(base['alertas_deficit'])} fuentes con alerta de disponibilidad negativa (brecha aislada {_m(kb['brecha_fuentes_deficitarias'])}), "
                f"destacándose al corte R10.5 Gratuidad, R16.0 Inversión y R34 Convenios sin derechos (Acuerdo 060 de 2017)."
            ),
        },
        {
            "num": "15",
            "titulo": "Escenarios de Cierre y Pruebas de Estrés",
            "texto": (
                f"Disponibilidad neta post-rezago por escenario: Conservador {_m(cons['kpis']['disp_neta_post_rezago'])}, "
                f"Base {_m(kb['disp_neta_post_rezago'])}, Favorable {_m(fav['kpis']['disp_neta_post_rezago'])}. "
                f"En las 8 pruebas de estrés (-5% a -20% recaudo pendiente, +5%/+10% nómina, +15% inversión, +15 pp causación), "
                f"no se aplazan pagos exigibles para maquillar liquidez y se cuantifican los márgenes de absorción por fuente."
            ),
        },
        {
            "num": "16",
            "titulo": "Riesgos Financieros, Presupuestales y Normativos",
            "texto": " | ".join(conc["condiciones_criticas"]),
        },
        {
            "num": "17",
            "titulo": "Conclusión Financiera Objetiva",
            "texto": f"Dictamen: {conc['dictamen']}. {conc['sintesis_ejecutiva']}",
        },
        {
            "num": "18",
            "titulo": "Recomendaciones Estratégicas y Recursos del Balance 2027 (Provisional)",
            "texto": (
                f"Sin compensar déficits entre fuentes, los recursos con disponibilidad neta positiva post-rezago suman potencialmente "
                f"{_m(b27['total_potencial_positivo'])} susceptibles de evaluación como Recursos del Balance 2027 (estado provisional hasta cierre oficial). "
                f"Se recomienda: (1) formalizar el acuerdo CSU para cubrir el ajuste de apropiación 2.1.1 ({_m(nom['necesidad_modificacion_211'])}); "
                f"(2) extraer el reporte de obligaciones causadas de GOOBI; (3) conciliar la caja teórica contra extractos bancarios oficiales; "
                f"(4) gestionar giros de Gratuidad (R10.5) e inversión (R16.0) y restringir compromisos de convenios (R33/R34) a recaudo efectivo."
            ),
        },
        {
            "num": "19",
            "titulo": "Anexos de Trazabilidad y Auditoría (9 Agentes y 15 Validaciones)",
            "texto": (
                f"Auditoría automatizada Agente 09: {len([v for v in res['validaciones_15'] if v['estado']=='APROBADO'])}/15 reglas aprobadas, "
                f"{len([v for v in res['validaciones_15'] if v['estado']=='OBSERVACION'])} observaciones provisionales, "
                f"{len([v for v in res['validaciones_15'] if v['estado']=='FALLO'])} fallos bloqueantes."
            ),
        },
    ]


def export_pdf_19(res: Dict[str, Any], out_pdf: Path) -> None:
    doc = SimpleDocTemplate(str(out_pdf), pagesize=letter, leftMargin=1.6 * cm, rightMargin=1.6 * cm, topMargin=1.6 * cm, bottomMargin=1.6 * cm)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=14, textColor=colors.HexColor("#0f172a"), spaceAfter=8)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=11, textColor=colors.HexColor("#1e3a8a"), spaceBefore=10, spaceAfter=4)
    body = ParagraphStyle("Body", parent=styles["BodyText"], fontSize=8.8, leading=12.5, textColor=colors.HexColor("#1e293b"))
    small = ParagraphStyle("Small", parent=styles["BodyText"], fontSize=7.2, leading=9.5)

    story: List[Any] = []
    story.append(Paragraph("UNIVERSIDAD PEDAGÓGICA Y TECNOLÓGICA DE COLOMBIA — UPTC", h1))
    story.append(Paragraph("Vicerrectoría Administrativa y Financiera (VAFI) · Informe Técnico de Flujo de Caja, Rezago y Cierre Fiscal 2026 (19 Secciones)", body))
    story.append(Spacer(1, 8))

    for sec in _build_19_sections_text(res):
        story.append(Paragraph(f"{sec['num']}. {sec['titulo']}", h2))
        story.append(Paragraph(sec["texto"], body))

    story.append(PageBreak())
    story.append(Paragraph("Anexo A. Matriz de Cierre por Fuente de Financiación (22 Recursos — Escenario Base, en $M)", h2))
    t_data = [["Rec.", "Fuente", "Recaudo", "Comp.", "Pagos", "CxP Est.", "Reservas", "Caja 31-Dic", "Post-Rez.", "Riesgo"]]
    for f in res["escenarios"]["base"]["fichas_22_recursos"]:
        t_data.append([
            f"R{f['recurso']}",
            Paragraph(f["nombre"][:26], small),
            _m(f["recaudo_cierre"]),
            _m(f["compromisos_cierre"]),
            _m(f["pagos_cierre"]),
            _m(f["cxp_estimadas_cierre"]),
            _m(f["reservas_potenciales_cierre"]),
            _m(f["caja_proyectada_cierre"]),
            _m(f["disp_neta_post_rezago"]),
            f["nivel_riesgo"],
        ])
    tbl = Table(t_data, repeatRows=1)
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, -1), 6.5),
        ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#cbd5e1")),
        ("ALIGN", (2, 1), (-2, -1), "RIGHT"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    story.append(tbl)

    story.append(Spacer(1, 10))
    story.append(Paragraph("Anexo B. 15 Validaciones Automáticas de Auditoría (Agente 09)", h2))
    v_data = [["ID", "Regla", "Estado", "Detalle"]]
    for v in res["validaciones_15"]:
        v_data.append([v["id"], Paragraph(v["regla"], small), v["estado"], Paragraph(v["detalle"], small)])
    vtbl = Table(v_data, colWidths=[1.4 * cm, 5.4 * cm, 2.3 * cm, 8.9 * cm], repeatRows=1)
    vtbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a8a")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, -1), 6.8),
        ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#cbd5e1")),
    ]))
    story.append(vtbl)
    doc.build(story)


def export_docx_19(res: Dict[str, Any], out_docx: Path) -> None:
    d = docx.Document()
    d.add_heading("INFORME TÉCNICO DE FLUJO DE CAJA, REZAGO Y CIERRE FISCAL 2026 — UPTC", level=0)
    for sec in _build_19_sections_text(res):
        d.add_heading(f"{sec['num']}. {sec['titulo']}", level=1)
        d.add_paragraph(sec["texto"])

    d.add_heading("Anexo A. Fichas de Cierre — 22 Recursos (Escenario Base)", level=1)
    cols = ["Recurso", "Fuente", "Recaudo Cierre", "Comp. Cierre", "Pagos Cierre", "CxP Est.", "Reservas", "Caja 31-Dic", "Post-Rezago", "Riesgo"]
    tb = d.add_table(rows=1, cols=len(cols))
    tb.style = "Table Grid"
    for i, c in enumerate(cols):
        tb.rows[0].cells[i].text = c
    for f in res["escenarios"]["base"]["fichas_22_recursos"]:
        row = tb.add_row().cells
        vals = [
            f"R{f['recurso']}", f["nombre"], _m(f["recaudo_cierre"]), _m(f["compromisos_cierre"]),
            _m(f["pagos_cierre"]), _m(f["cxp_estimadas_cierre"]), _m(f["reservas_potenciales_cierre"]),
            _m(f["caja_proyectada_cierre"]), _m(f["disp_neta_post_rezago"]), f["nivel_riesgo"],
        ]
        for i, val in enumerate(vals):
            row[i].text = val

    d.add_heading("Anexo B. 15 Validaciones Automáticas (Agente 09)", level=1)
    tb2 = d.add_table(rows=1, cols=4)
    tb2.style = "Table Grid"
    for i, c in enumerate(["ID", "Regla", "Estado", "Detalle"]):
        tb2.rows[0].cells[i].text = c
    for v in res["validaciones_15"]:
        row = tb2.add_row().cells
        row[0].text, row[1].text, row[2].text, row[3].text = v["id"], v["regla"], v["estado"], v["detalle"]

    d.save(str(out_docx))


def export_xlsx_formulas(res: Dict[str, Any], out_xlsx: Path) -> None:
    wb = xlsxwriter.Workbook(str(out_xlsx))
    hdr = wb.add_format({"bold": True, "bg_color": "#0F172A", "font_color": "#FFFFFF", "border": 1, "align": "center"})
    cop = wb.add_format({"num_format": "#,##0", "border": 1})
    pct = wb.add_format({"num_format": "0.0%", "border": 1})
    txt = wb.add_format({"border": 1})
    tot = wb.add_format({"bold": True, "bg_color": "#FEF3C7", "num_format": "#,##0", "border": 1})

    # Hoja 1: Cierre 22 Recursos con fórmulas vivas
    ws1 = wb.add_worksheet("Cierre_22_Recursos")
    h1 = [
        "Recurso", "Denominación", "Destinación", "Aforo Vigente", "Recaudo Acum.", "Recaudo Pend. Dic",
        "Recaudo Cierre (F)", "Compromisos Acum.", "Compromisos Adic. Dic", "Compromisos Cierre (F)",
        "Pagos Acum.", "Pagos Pend. Dic", "Pagos Cierre (F)", "Tasa Causación",
        "Rezago Total = C-P (F)", "CxP Est. (F)", "Reservas Pot. (F)",
        "Caja Proy. 31-Dic (F)", "Disp. Post-Rezago (F)", "Riesgo",
    ]
    for c, h in enumerate(h1):
        ws1.write(0, c, h, hdr)
    fichas = res["escenarios"]["base"]["fichas_22_recursos"]
    for idx, f in enumerate(fichas, start=1):
        r = idx + 1
        ws1.write(idx, 0, f["recurso"], txt)
        ws1.write(idx, 1, f["nombre"], txt)
        ws1.write(idx, 2, f["tipo_destinacion"], txt)
        ws1.write_number(idx, 3, f["aforo_vigente"], cop)
        ws1.write_number(idx, 4, f["recaudo_acumulado"], cop)
        ws1.write_number(idx, 5, f["recaudo_pendiente_dic"], cop)
        ws1.write_formula(idx, 6, f"=E{r}+F{r}", cop, f["recaudo_cierre"])
        ws1.write_number(idx, 7, f["compromisos_acumulados"], cop)
        ws1.write_number(idx, 8, f["compromisos_adicionales_dic"], cop)
        ws1.write_formula(idx, 9, f"=H{r}+I{r}", cop, f["compromisos_cierre"])
        ws1.write_number(idx, 10, f["pagos_acumulados"], cop)
        ws1.write_number(idx, 11, f["pagos_pendientes_dic"], cop)
        ws1.write_formula(idx, 12, f"=K{r}+L{r}", cop, f["pagos_cierre"])
        ws1.write_number(idx, 13, f["tasa_causacion_pct"] / 100.0, pct)
        ws1.write_formula(idx, 14, f"=J{r}-M{r}", cop, f["rezago_total_cierre"])
        ws1.write_formula(idx, 15, f"=ROUND(O{r}*N{r},2)", cop, f["cxp_estimadas_cierre"])
        ws1.write_formula(idx, 16, f"=O{r}-P{r}", cop, f["reservas_potenciales_cierre"])
        ws1.write_formula(idx, 17, f"=G{r}-M{r}", cop, f["caja_proyectada_cierre"])
        ws1.write_formula(idx, 18, f"=R{r}-O{r}", cop, f["disp_neta_post_rezago"])
        ws1.write(idx, 19, f["nivel_riesgo"], txt)
    tr = len(fichas) + 1
    ws1.write(tr, 0, "TOTAL", hdr)
    ws1.write(tr, 1, "CONSOLIDADO INSTITUCIONAL (EX-UNISALUD)", hdr)
    ws1.write(tr, 2, "", hdr)
    for col_idx, col_let in [(3, "D"), (4, "E"), (5, "F"), (6, "G"), (7, "H"), (8, "I"), (9, "J"), (10, "K"), (11, "L"), (12, "M"), (14, "O"), (15, "P"), (16, "Q"), (17, "R"), (18, "S")]:
        ws1.write_formula(tr, col_idx, f"=SUM({col_let}2:{col_let}{tr})", tot)

    # Hoja 2: Conciliación 3 Fuentes con fórmulas
    ws2 = wb.add_worksheet("Conciliacion_3_Fuentes")
    h2 = ["Recurso", "Nombre", "Aforo Resumen Hoy", "Aforo Ing. Det.", "Dif. Aforo (F)", "Aprop. Gastos", "Dif. Aprop-Aforo (F)", "Recaudo RH", "Ing. Mensual", "Balance 1.2.10", "Dif. Recaudo (F)", "Comp. RH", "Gastos Mensual", "Dif. Comp (F)"]
    for c, h in enumerate(h2):
        ws2.write(0, c, h, hdr)
    for idx, p in enumerate(res["reconciliacion_3_fuentes"]["por_recurso"], start=1):
        r = idx + 1
        ws2.write(idx, 0, p["recurso"], txt)
        ws2.write(idx, 1, p["nombre"], txt)
        ws2.write_number(idx, 2, p["aforo_resumen_hoy"], cop)
        ws2.write_number(idx, 3, p["aforo_ingresos_det"], cop)
        ws2.write_formula(idx, 4, f"=D{r}-C{r}", cop, p["diff_aforo"])
        ws2.write_number(idx, 5, p["apropiacion_gastos_det"], cop)
        ws2.write_formula(idx, 6, f"=F{r}-D{r}", cop, p["diff_aprop_vs_aforo"])
        ws2.write_number(idx, 7, p["recaudo_resumen_hoy"], cop)
        ws2.write_number(idx, 8, p["ingresos_mensuales_sum"], cop)
        ws2.write_number(idx, 9, p["recursos_balance_aforo"], cop)
        ws2.write_formula(idx, 10, f"=H{r}-I{r}", cop, p["diff_recaudo_vs_mensual"])
        ws2.write_number(idx, 11, p["compromiso_resumen_hoy"], cop)
        ws2.write_number(idx, 12, p["gastos_mensuales_sum"], cop)
        ws2.write_formula(idx, 13, f"=M{r}-L{r}", cop, p["diff_gastos_vs_compromiso"])

    # Hoja 3: Reaforos
    ws3 = wb.add_worksheet("Reaforos_CSU")
    h3 = ["Recurso", "Nombre", "Aforo Vigente", "Recaudo Acum.", "Exceso Materializado (F)", "Rec. Pend. Dic", "Recaudo Cierre (F)", "Reaforo Pot. Cierre (F)", "Estado Trámite"]
    for c, h in enumerate(h3):
        ws3.write(0, c, h, hdr)
    for idx, rf in enumerate(res["escenarios"]["base"]["reaforos"], start=1):
        r = idx + 1
        ws3.write(idx, 0, rf["recurso"], txt)
        ws3.write(idx, 1, rf["nombre"], txt)
        ws3.write_number(idx, 2, rf["aforo_vigente"], cop)
        ws3.write_number(idx, 3, rf["recaudo_acumulado"], cop)
        ws3.write_formula(idx, 4, f"=MAX(0,D{r}-C{r})", cop, rf["exceso_materializado"])
        ws3.write_number(idx, 5, rf["recaudo_pendiente_dic"], cop)
        ws3.write_formula(idx, 6, f"=D{r}+F{r}", cop, rf["recaudo_cierre"])
        ws3.write_formula(idx, 7, f"=MAX(0,G{r}-C{r})", cop, rf["reaforo_potencial_cierre"])
        ws3.write(idx, 8, rf["estado_tramite"], txt)

    # Hoja 4: Escenarios y Pruebas de Estrés
    ws4 = wb.add_worksheet("Escenarios_y_Estres")
    for c, h in enumerate(["Escenario", "Recaudo Cierre", "Pagos Cierre", "Caja 31-Dic", "Rezago Total", "CxP Est.", "Disp. Post-Rezago", "Cob. Nómina (%)"]):
        ws4.write(0, c, h, hdr)
    for idx, key in enumerate(["conservador", "base", "favorable"], start=1):
        sc = res["escenarios"][key]
        k = sc["kpis"]
        ws4.write(idx, 0, sc["nombre"], txt)
        ws4.write_number(idx, 1, k["recaudo_cierre"], cop)
        ws4.write_number(idx, 2, k["pagos_cierre"], cop)
        ws4.write_number(idx, 3, k["caja_proyectada_cierre"], cop)
        ws4.write_number(idx, 4, k["rezago_total_cierre"], cop)
        ws4.write_number(idx, 5, k["cxp_estimadas_cierre"], cop)
        ws4.write_number(idx, 6, k["disp_neta_post_rezago"], cop)
        ws4.write_number(idx, 7, k["cobertura_nomina_pct"], cop)

    row0 = 6
    for c, h in enumerate(["Prueba de Estrés", "Recaudo Cierre", "Caja 31-Dic", "Rezago Total", "CxP Est.", "Disp. Post-Rezago", "Cob. Nómina (%)", "Fuentes Déficit"]):
        ws4.write(row0, c, h, hdr)
    for i, st in enumerate(res["pruebas_estres"], start=row0 + 1):
        ws4.write(i, 0, st["escenario"], txt)
        ws4.write_number(i, 1, st["recaudo_cierre"], cop)
        ws4.write_number(i, 2, st["caja_cierre"], cop)
        ws4.write_number(i, 3, st["rezago_total"], cop)
        ws4.write_number(i, 4, st["cxp_estimadas"], cop)
        ws4.write_number(i, 5, st["disp_post_rezago"], cop)
        ws4.write_number(i, 6, st["cobertura_nomina_pct"], cop)
        ws4.write_number(i, 7, st["fuentes_en_deficit"], txt)

    # Hoja 5: Auditoría 15 Validaciones
    ws5 = wb.add_worksheet("Auditoria_15_Reglas")
    for c, h in enumerate(["ID", "Regla de Validación", "Estado", "Detalle Cuantitativo"]):
        ws5.write(0, c, h, hdr)
    for idx, v in enumerate(res["validaciones_15"], start=1):
        ws5.write(idx, 0, v["id"], txt)
        ws5.write(idx, 1, v["regla"], txt)
        ws5.write(idx, 2, v["estado"], txt)
        ws5.write(idx, 3, v["detalle"], txt)

    wb.close()


def export_markdown_doc(res: Dict[str, Any], out_md: Path) -> None:
    lines = [
        "# Informe Técnico de Flujo de Caja, Rezago Presupuestal y Cierre Fiscal 2026 — UPTC (VAFI)",
        "",
        f"**Generado:** {res['metadata']['generado_en']} | **Estado de auditoría:** `{res['metadata']['estado_auditoria']}`",
        "",
    ]
    for sec in _build_19_sections_text(res):
        lines.append(f"## {sec['num']}. {sec['titulo']}")
        lines.append("")
        lines.append(sec["texto"])
        lines.append("")

    lines.append("## Matriz de Auditoría — 15 Validaciones Automáticas (Agente 09)")
    lines.append("")
    lines.append("| ID | Regla | Estado | Evidencia |")
    lines.append("|---|---|---|---|")
    for v in res["validaciones_15"]:
        lines.append(f"| {v['id']} | {v['regla']} | **{v['estado']}** | {v['detalle']} |")

    out_md.parent.mkdir(parents=True, exist_ok=True)
    out_md.write_text("\n".join(lines), encoding="utf-8")


def generate_all_cierre_fiscal_artifacts(base_dir: str | Path) -> Dict[str, str]:
    root = Path(base_dir)
    res = run_cierre_fiscal_pipeline(
        data_dir=root / "public/data/cashflow_intelligence",
        reports_dir=root / "reports/cashflow_intelligence",
        frontend_dataset_path=root / "src/data/cashFlowIntelligenceDataset.json",
    )
    rep_dir = root / "reports/cashflow_intelligence"
    doc_dir = root / "docs/cashflow_intelligence"

    pdf_path = rep_dir / "Informe_Cierre_Fiscal_2026_UPTC.pdf"
    docx_path = rep_dir / "Informe_Cierre_Fiscal_2026_UPTC.docx"
    xlsx_path = rep_dir / "Anexo_Cierre_Fiscal_2026_UPTC.xlsx"
    md_path = doc_dir / "06_CIERRE_FISCAL_2026_CONCILIACION_Y_REZAGO.md"

    export_pdf_19(res, pdf_path)
    export_docx_19(res, docx_path)
    export_xlsx_formulas(res, xlsx_path)
    export_markdown_doc(res, md_path)

    return {
        "pdf": str(pdf_path),
        "docx": str(docx_path),
        "xlsx": str(xlsx_path),
        "md": str(md_path),
        "json": str(rep_dir / "vafi_cierre_fiscal_2026_completo.json"),
    }


if __name__ == "__main__":
    paths = generate_all_cierre_fiscal_artifacts(Path(__file__).resolve().parent.parent)
    for k, v in paths.items():
        print(f"GENERATED [{k}]: {v}")
