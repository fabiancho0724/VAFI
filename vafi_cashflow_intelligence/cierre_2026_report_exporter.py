"""
GENERADOR OFICIAL DE ENTREGABLES DE CIERRE 2026 — UPTC (VAFI)
Produce:
1. Informe Técnico Institucional en PDF (ReportLab)
2. Informe Editable en Word (.docx — python-docx)
3. Anexo Financiero en Excel con fórmulas vivas (.xlsx — xlsxwriter)
4. Respuesta Técnica Actualizada al Derecho de Petición (.md)
5. Documentación de Fórmulas, Metodologías, Diagnóstico Comparativo y Registro de Limitaciones (.md)
"""
from __future__ import annotations

import json
from decimal import Decimal
from pathlib import Path
from typing import Any, Dict

import docx
from docx.shared import Inches, Pt, RGBColor
import xlsxwriter
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .models import fmt_cop, fmt_cop_m
from .year_end_sufficiency_engine import YearEndSufficiencyEngine


def _fc(val: Any, decimals: int = 2) -> str:
    if val is None:
        return "Pendiente / No det."
    if isinstance(val, str):
        return val
    return fmt_cop(Decimal(str(val)), decimals)


def _fm(val: Any) -> str:
    if val is None:
        return "N/D"
    return fmt_cop_m(Decimal(str(val)))


def generate_pdf_report(data: Dict[str, Any], out_pdf: Path) -> str:
    out_pdf.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(out_pdf),
        pagesize=letter,
        leftMargin=1.6 * cm,
        rightMargin=1.6 * cm,
        topMargin=2.2 * cm,
        bottomMargin=1.9 * cm,
        title="Informe Técnico Cierre 2026 y Suficiencia Financiera — UPTC (VAFI)",
    )
    styles = getSampleStyleSheet()
    navy = colors.HexColor("#0f172a")
    gold = colors.HexColor("#b45309")
    slate = colors.HexColor("#334155")
    light_bg = colors.HexColor("#f8fafc")

    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=14, textColor=navy, spaceAfter=6)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=10.5, textColor=colors.HexColor("#1e3a8a"), spaceBefore=10, spaceAfter=4)
    body = ParagraphStyle("Body", parent=styles["Normal"], fontSize=8.5, leading=11.5, textColor=colors.HexColor("#1e293b"), spaceAfter=4)
    small = ParagraphStyle("Small", parent=styles["Normal"], fontSize=7.5, leading=9.5, textColor=slate)
    cell_s = ParagraphStyle("Cell", parent=styles["Normal"], fontSize=7.2, leading=9, textColor=colors.HexColor("#0f172a"))

    def header_footer(canvas, d):
        canvas.saveState()
        canvas.setFillColor(navy)
        canvas.setFont("Helvetica-Bold", 8)
        canvas.drawString(1.6 * cm, letter[1] - 1.2 * cm, "UPTC — VICERRECTORÍA ADMINISTRATIVA Y FINANCIERA (VAFI)")
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(gold)
        canvas.drawRightString(letter[0] - 1.6 * cm, letter[1] - 1.2 * cm, "BORRADOR TÉCNICO • CIERRE VIGENCIA 2026")
        canvas.setStrokeColor(gold)
        canvas.setLineWidth(0.8)
        canvas.line(1.6 * cm, letter[1] - 1.38 * cm, letter[0] - 1.6 * cm, letter[1] - 1.38 * cm)
        canvas.setFillColor(slate)
        canvas.setFont("Helvetica", 7.2)
        canvas.drawString(1.6 * cm, 1.1 * cm, "Perímetro: Institucional UPTC (UNISALUD excluido y documentado) | Cálculos exactos en Decimal")
        canvas.drawRightString(letter[0] - 1.6 * cm, 1.1 * cm, f"Página {d.page}")
        canvas.restoreState()

    story = []
    story.append(Paragraph("INFORME TÉCNICO DE FLUJO DE CAJA, REAFOROS, MODIFICACIONES PRESUPUESTALES Y SUFICIENCIA FINANCIERA — CIERRE 2026", h1))
    story.append(Paragraph(
        f"<b>Entidad:</b> Universidad Pedagógica y Tecnológica de Colombia — UPTC | "
        f"<b>Dependencia:</b> Vicerrectoría Administrativa y Financiera (VAFI) | "
        f"<b>Destinatarios:</b> H. Consejo Superior Universitario, Rectoría y Organismos de Control | "
        f"<b>Corte efectivo:</b> {data['metadata']['fecha_corte_efectiva']}",
        small,
    ))
    story.append(Spacer(1, 6))

    # Central Argument Box
    arg_tbl = Table([[Paragraph(f"<b>ARGUMENTO CENTRAL SOBRE SUFICIENCIA FINANCIERA (SECCIÓN 21):</b><br/>{data['argumento_central_suficiencia']['texto_institucional_condicional']}", body)]], colWidths=[18.2 * cm])
    arg_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), light_bg),
        ("BOX", (0, 0), (-1, -1), 0.7, gold),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(arg_tbl)
    story.append(Spacer(1, 6))

    # 1. Brecha $480 M SGR
    story.append(Paragraph("1. Diagnóstico de Fuentes CSV Actualizadas y Explicación Forense de la Brecha de $480 Millones", h2))
    story.append(Paragraph(data["explicacion_brecha_480m"]["conclusion_tecnica"], body))
    story.append(Paragraph(
        f"<b>Exclusión documentada de UNISALUD:</b> Se excluyó 1 registro en Ingresos consolidados(1).csv (Línea 117, 03 - UNISALUD, R31, valor $0,00) y 0 registros en Gastos Mensuales(1).csv. "
        f"Continuidad exacta ($0,00 de diferencia) en octubre y noviembre frente a los archivos CSV históricos.",
        body,
    ))

    # 2. Variable Crítica: Nómina $76.000 M
    nom = data["modelo_nomina_diciembre"]
    story.append(Paragraph("2. Variable Crítica: Gastos de Personal de Diciembre 2026 ($76.000 Millones)", h2))
    story.append(Paragraph(nom["argumento_explicativo"], body))

    # Tabla 3: Proyección Gastos Dic
    story.append(Paragraph("3. Tabla 3 — Proyección de Gastos de Diciembre por Clasificación Presupuestal", h2))
    t3_rows = [[Paragraph(f"<b>{h}</b>", cell_s) for h in ["Clasificación", "Aprop. Rep.", "Sep–Nov", "Dic Ejec.", "Dic Pend.", "Dic Total Proy."]]]
    for r in data["tablas_informe"]["tabla_3_proyeccion_gastos_dic"]:
        t3_rows.append([
            Paragraph(r["clasificacion_label"], cell_s),
            Paragraph(_fm(r["apropiacion_reportada"]), cell_s),
            Paragraph(_fm(r["ejecucion_sep_nov"]), cell_s),
            Paragraph(_fm(r["dic_ejecutado"]), cell_s),
            Paragraph(_fm(r["dic_pendiente"]), cell_s),
            Paragraph(_fm(r["dic_total_proyectado"]), cell_s),
        ])
    t3 = Table(t3_rows, colWidths=[6.2 * cm, 2.4 * cm, 2.4 * cm, 2.3 * cm, 2.4 * cm, 2.5 * cm], repeatRows=1)
    t3.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), navy),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, light_bg]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(t3)

    # Tabla 2: Reaforos confirmados en 4T + CSU
    story.append(Paragraph("4. Tabla 2 y Tabla 5 — Reaforos Identificados en 4T y Contexto Proyecto de Acuerdo CSU", h2))
    story.append(Paragraph(
        f"<b>Proyecto de Acuerdo CSU:</b> {data['simulador_modificaciones']['proyecto_acuerdo_csu']['descripcion']} "
        f"<b>Estado jurídico:</b> {data['simulador_modificaciones']['proyecto_acuerdo_csu']['estado_juridico']}. "
        f"{data['simulador_modificaciones']['proyecto_acuerdo_csu']['nota_tesoreria']}",
        body,
    ))
    t2_rows = [[Paragraph(f"<b>{h}</b>", cell_s) for h in ["Recurso", "Aforo Reportado", "Recaudo 4T", "Exceso Ef. 4T", "Estado del Trámite"]]]
    for r in data["tablas_informe"]["tabla_2_recursos_reaforo"]:
        t2_rows.append([
            Paragraph(f"R{r['recurso']} — {r['nombre']}", cell_s),
            Paragraph(_fc(r["aforo_reportado"]), cell_s),
            Paragraph(_fc(r["recaudo_observado_4t"]), cell_s),
            Paragraph(_fc(r["exceso_efectivo_observado_4t"]), cell_s),
            Paragraph(r["estado_tramite"], cell_s),
        ])
    t2 = Table(t2_rows, colWidths=[5.2 * cm, 3.2 * cm, 3.2 * cm, 3.0 * cm, 3.6 * cm], repeatRows=1)
    t2.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), navy),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, light_bg]),
    ]))
    story.append(t2)

    # Tabla 6 & Tabla 8: Flujo Dic & Comparación de Escenarios
    story.append(Paragraph("5. Tabla 8 — Comparación de Escenarios de Cierre 2026 (Parámetro $76.000 M Constante)", h2))
    t8_rows = [[Paragraph(f"<b>{h}</b>", cell_s) for h in ["Escenario", "Nómina Dic (Const.)", "Entradas Dic", "Salidas Dic", "Saldo Global 31-Dic", "Saldo Compat. 31-Dic", "Cob. Compat."]]]
    for e in data["tablas_informe"]["tabla_8_comparacion_escenarios"]:
        t8_rows.append([
            Paragraph(e["escenario"], cell_s),
            Paragraph(_fm(e["gastos_personal_dic_total"]), cell_s),
            Paragraph(_fm(e["entradas_dic_ejecutadas"] + e["entradas_dic_pendientes"]), cell_s),
            Paragraph(_fm(e["salidas_dic_ejecutadas"] + e["gastos_personal_pendientes"] + e["demas_gastos_pendientes"]), cell_s),
            Paragraph(_fm(e["saldo_final_global_proyectado"]), cell_s),
            Paragraph(_fm(e["saldo_final_compatible_proyectado"]), cell_s),
            Paragraph(f"{e['cobertura_obligaciones_pct']:.2f}%" if e["cobertura_obligaciones_pct"] is not None else "N/A", cell_s),
        ])
    t8 = Table(t8_rows, colWidths=[2.7 * cm, 2.7 * cm, 2.4 * cm, 2.4 * cm, 2.8 * cm, 2.9 * cm, 2.3 * cm], repeatRows=1)
    t8.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), navy),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, light_bg]),
    ]))
    story.append(t8)

    # Auditoría 9 Agentes
    story.append(Paragraph("6. Auditoría Multiagente Obligatoria (9 Agentes Especializados — Sección 25)", h2))
    aud_rows = [[Paragraph(f"<b>{h}</b>", cell_s) for h in ["Agente", "Estado", "Hallazgo y Evidencia"]]]
    for a in data["auditoria_9_agentes"]:
        aud_rows.append([Paragraph(a["agente"], cell_s), Paragraph(a["estado"], cell_s), Paragraph(a["hallazgo"], cell_s)])
    t_aud = Table(aud_rows, colWidths=[3.8 * cm, 3.6 * cm, 10.8 * cm], repeatRows=1)
    t_aud.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), navy),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, light_bg]),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(t_aud)
    story.append(Spacer(1, 14))

    # Signature Block
    sig_tbl = Table(
        [
            [Paragraph("<b>Elaboró / Revisó Técnicamente</b>", cell_s), Paragraph("<b>Validación Presupuesto y Tesorería</b>", cell_s), Paragraph("<b>Aprobación Institucional</b>", cell_s)],
            [Paragraph("<br/><br/>______________________________<br/>Equipo Financiero VAFI", cell_s), Paragraph("<br/><br/>______________________________<br/>Jefes Presupuesto / Tesorería", cell_s), Paragraph("<br/><br/>______________________________<br/>Vicerrectoría Administrativa y Financiera", cell_s)],
        ],
        colWidths=[6.0 * cm, 6.1 * cm, 6.1 * cm],
    )
    sig_tbl.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")), ("BACKGROUND", (0, 0), (-1, 0), light_bg)]))
    story.append(sig_tbl)

    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
    return str(out_pdf)


def generate_docx_report(data: Dict[str, Any], out_docx: Path) -> str:
    out_docx.parent.mkdir(parents=True, exist_ok=True)
    doc = docx.Document()
    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.8)
        section.right_margin = Inches(0.8)

    title = doc.add_heading("INFORME TÉCNICO DE FLUJO DE CAJA, REAFOROS Y SUFICIENCIA FINANCIERA — CIERRE 2026 (UPTC)", level=0)
    title.runs[0].font.color.rgb = RGBColor(15, 23, 42)

    meta = doc.add_paragraph()
    meta.add_run("Dependencia: ").bold = True
    meta.add_run("Vicerrectoría Administrativa y Financiera (VAFI) — UPTC | ")
    meta.add_run("Estado: ").bold = True
    meta.add_run("BORRADOR TÉCNICO PARA REVISIÓN DEL H. CONSEJO SUPERIOR UNIVERSITARIO | ")
    meta.add_run("Perímetro: ").bold = True
    meta.add_run("Institucional (UNISALUD excluido y documentado)")

    doc.add_heading("1. Argumento Central sobre Suficiencia Financiera (Sección 21)", level=1)
    doc.add_paragraph(data["argumento_central_suficiencia"]["texto_institucional_condicional"])

    doc.add_heading("2. Diagnóstico Forense de Fuentes CSV y Brecha de $480 Millones (SGR)", level=1)
    doc.add_paragraph(data["explicacion_brecha_480m"]["conclusion_tecnica"])

    doc.add_heading("3. Variable Crítica: Gastos de Personal de Diciembre ($76.000 Millones)", level=1)
    doc.add_paragraph(data["modelo_nomina_diciembre"]["argumento_explicativo"])

    doc.add_heading("4. Proyección de Gastos de Diciembre por Clasificación (Tabla 3)", level=1)
    t3 = doc.add_table(rows=1, cols=6)
    t3.style = "Table Grid"
    for idx, h in enumerate(["Clasificación", "Aprop. Reportada", "Sep–Nov", "Dic Ejec.", "Dic Pend.", "Dic Total Proy."]):
        t3.rows[0].cells[idx].text = h
    for r in data["tablas_informe"]["tabla_3_proyeccion_gastos_dic"]:
        row = t3.add_row().cells
        row[0].text = r["clasificacion_label"]
        row[1].text = _fm(r["apropiacion_reportada"])
        row[2].text = _fm(r["ejecucion_sep_nov"])
        row[3].text = _fm(r["dic_ejecutado"])
        row[4].text = _fm(r["dic_pendiente"])
        row[5].text = _fm(r["dic_total_proyectado"])

    doc.add_heading("5. Comparación de Escenarios de Cierre 2026 (Tabla 8)", level=1)
    t8 = doc.add_table(rows=1, cols=6)
    t8.style = "Table Grid"
    for idx, h in enumerate(["Escenario", "Nómina Dic", "Entradas Dic", "Salidas Dic", "Saldo Global 31-Dic", "Saldo Compat. 31-Dic"]):
        t8.rows[0].cells[idx].text = h
    for e in data["tablas_informe"]["tabla_8_comparacion_escenarios"]:
        row = t8.add_row().cells
        row[0].text = e["escenario"]
        row[1].text = _fm(e["gastos_personal_dic_total"])
        row[2].text = _fm(e["entradas_dic_ejecutadas"] + e["entradas_dic_pendientes"])
        row[3].text = _fm(e["salidas_dic_ejecutadas"] + e["gastos_personal_pendientes"] + e["demas_gastos_pendientes"])
        row[4].text = _fm(e["saldo_final_global_proyectado"])
        row[5].text = _fm(e["saldo_final_compatible_proyectado"])

    doc.add_heading("6. Auditoría Multiagente Obligatoria (9 Agentes — Sección 25)", level=1)
    ta = doc.add_table(rows=1, cols=3)
    ta.style = "Table Grid"
    for idx, h in enumerate(["Agente", "Estado", "Hallazgo"]):
        ta.rows[0].cells[idx].text = h
    for a in data["auditoria_9_agentes"]:
        row = ta.add_row().cells
        row[0].text = a["agente"]
        row[1].text = a["estado"]
        row[2].text = a["hallazgo"]

    doc.save(str(out_docx))
    return str(out_docx)


def generate_excel_with_formulas(data: Dict[str, Any], out_xlsx: Path) -> str:
    out_xlsx.parent.mkdir(parents=True, exist_ok=True)
    wb = xlsxwriter.Workbook(str(out_xlsx))
    hdr = wb.add_format({"bold": True, "bg_color": "#0F172A", "font_color": "#FFFFFF", "border": 1})
    cop = wb.add_format({"num_format": "$#,##0.00", "border": 1})
    pct = wb.add_format({"num_format": "0.00%", "border": 1})
    txt = wb.add_format({"border": 1})
    tot = wb.add_format({"bold": True, "bg_color": "#FEF3C7", "num_format": "$#,##0.00", "border": 1})
    tot_lbl = wb.add_format({"bold": True, "bg_color": "#FEF3C7", "border": 1})

    # Sheet 1: 25 Indicadores
    ws1 = wb.add_worksheet("25_Indicadores")
    for c, h in enumerate(["ID", "Indicador", "Valor", "Unidad", "Fórmula", "Fuente", "Estado", "Limitación"]):
        ws1.write(0, c, h, hdr)
    for r_idx, ind in enumerate(data["indicadores_25"], start=1):
        ws1.write(r_idx, 0, ind["id"], txt)
        ws1.write(r_idx, 1, ind["nombre"], txt)
        if ind["valor"] is None:
            ws1.write(r_idx, 2, "Pendiente / No determinado", txt)
        elif isinstance(ind["valor"], (int, float)):
            ws1.write(r_idx, 2, ind["valor"] / 100.0 if ind["unidad"] == "%" else ind["valor"], pct if ind["unidad"] == "%" else cop)
        else:
            ws1.write(r_idx, 2, str(ind["valor"]), txt)
        ws1.write(r_idx, 3, ind["unidad"], txt)
        ws1.write(r_idx, 4, ind["formula"], txt)
        ws1.write(r_idx, 5, ind["fuente"], txt)
        ws1.write(r_idx, 6, ind["estado"], txt)
        ws1.write(r_idx, 7, ind["limitacion"], txt)
    ws1.set_column(1, 1, 38)
    ws1.set_column(2, 2, 22)
    ws1.set_column(4, 7, 32)

    # Sheet 2: T1_T2_T7_Por_Recurso (WITH LIVE EXCEL FORMULAS!)
    ws2 = wb.add_worksheet("T1_T2_T7_Por_Recurso")
    cols2 = ["Recurso", "Denominación", "Aforo Reportado", "Apropiación Reportada", "Brecha (Aprop-Aforo)", "Ing Oct", "Ing Nov", "Ing Dic", "Ing 4T (Fórmula)", "Exceso 4T Reaforo (Fórmula)", "Compatible Nómina"]
    for c, h in enumerate(cols2):
        ws2.write(0, c, h, hdr)
    recs = data["reaforos"]["por_recurso"]
    suf_map = {s["recurso"]: s for s in data["tablas_informe"]["tabla_7_suficiencia_recurso"]}
    for i, r in enumerate(recs, start=1):
        row_num = i + 1
        suf = suf_map.get(r["recurso"], {})
        ws2.write(i, 0, r["recurso"], txt)
        ws2.write(i, 1, r["nombre"], txt)
        ws2.write(i, 2, r["aforo_reportado"], cop)
        ws2.write(i, 3, suf.get("apropiacion_reportada", 0), cop)
        ws2.write_formula(i, 4, f"=D{row_num}-C{row_num}", cop)
        ws2.write(i, 5, r["recaudo_oct"], cop)
        ws2.write(i, 6, r["recaudo_nov"], cop)
        ws2.write(i, 7, r["recaudo_dic_corte"], cop)
        ws2.write_formula(i, 8, f"=SUM(F{row_num}:H{row_num})", cop)
        ws2.write_formula(i, 9, f"=MAX(0,I{row_num}-C{row_num})", cop)
        ws2.write(i, 10, "SI" if suf.get("compatible_nomina", False) else "NO (Restringido)", txt)
    tot_r = len(recs) + 1
    ws2.write(tot_r, 0, "TOTAL", tot_lbl)
    ws2.write(tot_r, 1, "CONSOLIDADO INSTITUCIONAL (EX-UNISALUD)", tot_lbl)
    for c, col_l in [(2, "C"), (3, "D"), (4, "E"), (5, "F"), (6, "G"), (7, "H"), (8, "I"), (9, "J")]:
        ws2.write_formula(tot_r, c, f"=SUM({col_l}2:{col_l}{tot_r})", tot)
    ws2.write(tot_r, 10, "Sin compensación cruzada", tot_lbl)
    ws2.set_column(1, 1, 34)
    ws2.set_column(2, 9, 20)

    # Sheet 3: T3_Gastos_Dic & Nomina $76.000 M (WITH LIVE FORMULAS)
    ws3 = wb.add_worksheet("T3_T4_Gastos_y_Nomina")
    for c, h in enumerate(["Clasificación", "Apropiación Rep.", "Sep–Nov", "Dic Ejec.", "Dic Pendiente", "Dic Total Proy. (Fórmula)"]):
        ws3.write(0, c, h, hdr)
    t3_data = data["tablas_informe"]["tabla_3_proyeccion_gastos_dic"]
    for i, r in enumerate(t3_data, start=1):
        rn = i + 1
        ws3.write(i, 0, r["clasificacion_label"], txt)
        ws3.write(i, 1, r["apropiacion_reportada"], cop)
        ws3.write(i, 2, r["ejecucion_sep_nov"], cop)
        ws3.write(i, 3, r["dic_ejecutado"], cop)
        ws3.write(i, 4, r["dic_pendiente"], cop)
        ws3.write_formula(i, 5, f"=D{rn}+E{rn}", cop)
    tr3 = len(t3_data) + 1
    ws3.write(tr3, 0, "TOTAL GASTOS", tot_lbl)
    for c, col_l in [(1, "B"), (2, "C"), (3, "D"), (4, "E"), (5, "F")]:
        ws3.write_formula(tr3, c, f"=SUM({col_l}2:{col_l}{tr3})", tot)
    ws3.set_column(0, 0, 44)
    ws3.set_column(1, 5, 20)

    # Sheet 4: T8_Escenarios & T9_Auditoria
    ws4 = wb.add_worksheet("T8_Escenarios_Auditoria")
    for c, h in enumerate(["Escenario", "Saldo Inicial Global", "Saldo Inicial Compat.", "Nómina Dic", "Pendiente Personal", "Demás Pendientes", "Saldo Final Global", "Saldo Final Compat."]):
        ws4.write(0, c, h, hdr)
    for i, e in enumerate(data["tablas_informe"]["tabla_8_comparacion_escenarios"], start=1):
        ws4.write(i, 0, e["escenario"], txt)
        ws4.write(i, 1, e["saldo_inicial_global_ref"], cop)
        ws4.write(i, 2, e["saldo_inicial_compatible_ref"], cop)
        ws4.write(i, 3, e["gastos_personal_dic_total"], cop)
        ws4.write(i, 4, e["gastos_personal_pendientes"], cop)
        ws4.write(i, 5, e["demas_gastos_pendientes"], cop)
        ws4.write(i, 6, e["saldo_final_global_proyectado"], cop)
        ws4.write(i, 7, e["saldo_final_compatible_proyectado"], cop)
    ws4.set_column(0, 7, 22)

    wb.close()
    return str(out_xlsx)


def generate_docs_and_petition(data: Dict[str, Any], reports_dir: Path, docs_dir: Path) -> Dict[str, str]:
    reports_dir.mkdir(parents=True, exist_ok=True)
    docs_dir.mkdir(parents=True, exist_ok=True)

    # Updated Derecho de Petición MD
    nom = data["modelo_nomina_diciembre"]
    brecha = data["explicacion_brecha_480m"]
    sal = data["saldos_tesoreria_referencia"]
    petition_md = f"""# RESPUESTA TÉCNICA ACTUALIZADA AL DERECHO DE PETICIÓN — FLUJO DE CAJA 4T 2026 (UPTC — VAFI)

> **Estado:** BORRADOR TÉCNICO PARA REVISIÓN INSTITUCIONAL | **Perímetro:** Institucional UPTC (UNISALUD excluido y documentado) | **Corte efectivo:** {data['metadata']['fecha_corte_efectiva']}

## 1. Contextualización y alcance
En respuesta al requerimiento institucional de aportar el flujo de caja de octubre, noviembre y diciembre de 2026 disponible al 29 de octubre y su versión actualizada al último corte, se presentan de manera estrictamente separada ambas versiones, con trazabilidad documental y discriminación por mes y fuente de financiación (excluyendo UNISALUD).

## 2. Versión histórica al 29 de octubre de 2026 (sin contaminación retrospectiva)
En estricto apego al principio de integridad documental, la versión al 29 de octubre no incorpora retrospectivamente los parámetros posteriores de diciembre. Al 29 de octubre se reporta un saldo bancario global de referencia de {_fc(sal['global_bancos']['2026-10-29'])} (de los cuales {_fc(sal['propios_y_funcionamiento']['2026-10-29'])} corresponden a recursos propios y funcionamiento). Respecto al documento consolidado original del flujo de caja de esa fecha, se deja constancia expresa de que toda reconstrucción posterior tiene carácter retrospectivo.

## 3. Versión actualizada con nuevas fuentes CSV y parámetros de cierre 2026
Con base en `Ingresos consolidados(1).csv` y `Gastos Mensuales(1).csv`, el aforo total reportado asciende a {_fc(brecha['aforo_total_ingresos'])} y la apropiación total reportada a {_fc(brecha['apropiacion_total_gastos'])}. Veintiuno (21) de los 22 recursos están equilibrados al centavo; la diferencia exacta de {_fc(brecha['diferencia_exacta'])} corresponde en su totalidad al presupuesto bienal `PRESUPUESTO - SGR` (Recurso 15, línea 262) y no representa déficit presupuestal.

## 4. Variaciones, reaforos y Proyecto de Acuerdo ante el H. CSU
La comparación frente a los archivos anteriores valida continuidad exacta ($0,00 de diferencia) en octubre y noviembre. Solo con el cuarto trimestre se confirman excesos efectivos de recaudo sobre aforo por {_fc(data['reaforos']['total_exceso_4t_recurso'])} a nivel de recurso (R18 Artículo 87 CESU: $44,26 M; R16.2: $10,68 M). El Proyecto de Acuerdo presentado ante el H. CSU ({data['simulador_modificaciones']['proyecto_acuerdo_csu']['estado_juridico']}) busca facultar al Rector para armonizar el presupuesto mediante traslados, adiciones y reducciones de cierre, sin que dichos trámites creen efectivo nuevo.

## 5. Evolución de saldos bancarios y disponibilidad compatible
El saldo bancario global de referencia evolucionó de {_fc(sal['global_bancos']['2026-10-29'])} (29-oct) a {_fc(sal['global_bancos']['2026-10-31'])} (31-oct) y {_fc(sal['global_bancos']['2026-11-30'])} (30-nov). El saldo de recursos propios y funcionamiento pasó de {_fc(sal['propios_y_funcionamiento']['2026-10-29'])} a {_fc(sal['propios_y_funcionamiento']['2026-11-30'])}, excluyendo fuentes restringidas (R12, R15, R16.*, R34 y R40).

## 6. Evaluación de gastos de personal diciembre ($76.000 millones) y cierre 2026
{nom['argumento_explicativo']}

## 7. Conclusión técnica sustentada y remisión a anexos
{data['argumento_central_suficiencia']['texto_institucional_condicional']}
"""
    p_path = reports_dir / "Respuesta_Derecho_Peticion_Actualizada_2026.md"
    p_path.write_text(petition_md, encoding="utf-8")

    # Methodology, Formulas & Limitations Doc
    doc_md = f"""# 05 — DIAGNÓSTICO COMPARATIVO DE FUENTES, METODOLOGÍA, FÓRMULAS Y REGISTRO DE VALIDACIONES (CIERRE 2026)

## 1. Diagnóstico Comparativo de Fuentes CSV
- **Ingresos:** `historico/Ingresos consolidados.csv` (MacRoman, oct–nov) → `Ingresos consolidados(1).csv` (UTF-8 BOM, `Valor aforo`, `oct`, `nov`, `dic`; vigencia `2026` como metadato). **Diferencia en Oct y Nov: `$0,00` (continuidad exacta).** 1 fila UNISALUD excluida y documentada (línea 117, `$0,00`).
- **Gastos:** `historico/Gastos Mensuales.csv` (MacRoman, oct–nov + fila total 1967) → `Gastos Mensuales(1).csv` (UTF-8 BOM, `Valor apropiacion`, `sep`, `oct`, `nov`, `dic`; fila total eliminada en origen). **Diferencia en Oct y Nov: `$0,00` (continuidad exacta).** 0 filas UNISALUD.

## 2. Explicación Forense de la Diferencia de $480.000.000,00
{brecha['conclusion_tecnica']}

## 3. Fórmulas Exactas Implementadas (Decimal / Centavos Enteros)
- **Diferencial mensual:** `Ingresos reportados − Gastos reportados`
- **Reaforo potencial efectivo (Situación A):** `max(0, Recaudo efectivo acumulado − Aforo vigente)`
- **Reaforo potencial proyectado (Situación B):** `max(0, Recaudo total proyectado − Aforo vigente)`
- **Gastos de personal pendientes dic (anti-doble conteo):** `max(0, $76.000.000.000,00 − $69.967.700,00) = $75.930.032.300,00`
- **Disponibilidad compatible:** `Saldo efectivo tesorería − Recursos incompatibles (R12, R15, R16.*, R34, R40) − Afectaciones verificadas`
- **Cobertura inmediata:** `(Disponibilidad compatible / Obligaciones exigibles compatibles) × 100`
- **Brecha de liquidez:** `max(0, Obligaciones exigibles + Reserva mínima − Recursos disponibles compatibles)`
- **Recursos del balance (1.2.10.*):** `$27.956.627.235,76` aislados para impedir doble conteo con saldos iniciales bancarios.

## 4. Registro de Validaciones y Limitaciones (Auditoría de 9 Agentes)
| Agente | Estado | Hallazgo |
|---|---|---|
""" + "\n".join(f"| {a['agente']} | {a['estado']} | {a['hallazgo']} |" for a in data["auditoria_9_agentes"]) + "\n"

    d_path = docs_dir / "05_DIAGNOSTICO_COMPARATIVO_Y_SUFICIENCIA_CIERRE_2026.md"
    d_path.write_text(doc_md, encoding="utf-8")
    return {"derecho_peticion_md": str(p_path), "documentacion_md": str(d_path)}


if __name__ == "__main__":
    base = Path(__file__).resolve().parent.parent
    eng = YearEndSufficiencyEngine()
    data = eng.run_full_analysis(
        ingresos_new_csv=base / "public/data/cashflow_intelligence/Ingresos consolidados(1).csv",
        gastos_new_csv=base / "public/data/cashflow_intelligence/Gastos Mensuales(1).csv",
        ingresos_old_csv=base / "public/data/cashflow_intelligence/historico/Ingresos consolidados.csv",
        gastos_old_csv=base / "public/data/cashflow_intelligence/historico/Gastos Mensuales.csv",
    )
    rep_dir = base / "reports/cashflow_intelligence"
    doc_dir = base / "docs/cashflow_intelligence"
    out = {
        "pdf": generate_pdf_report(data, rep_dir / "Informe_Tecnico_Cierre_2026_Suficiencia_UPTC.pdf"),
        "docx": generate_docx_report(data, rep_dir / "Informe_Editable_Cierre_2026_Suficiencia_UPTC.docx"),
        "xlsx": generate_excel_with_formulas(data, rep_dir / "Anexo_Financiero_Cierre_2026_Suficiencia_UPTC.xlsx"),
        **generate_docs_and_petition(data, rep_dir, doc_dir),
    }
    print(json.dumps(out, indent=2, ensure_ascii=False))
