"""
GENERADOR OFICIAL DE ENTREGABLES DE FLUJO DE CAJA INSTITUCIONAL 2026 (ENE–DIC) — UPTC (VAFI)
Produce:
1. Informe Técnico Institucional de 15 Secciones en PDF (ReportLab)
2. Informe Editable de 15 Secciones en Word (.docx — python-docx)
3. Anexo Financiero en Excel con fórmulas vivas (.xlsx — xlsxwriter)
4. Respuesta Técnica Actualizada al Derecho de Petición / CSU (.md)
5. Documentación Técnica, Diagnóstico Comparativo y Registro de Limitaciones (.md)
"""
from __future__ import annotations

from decimal import Decimal
from pathlib import Path
from typing import Any, Dict

import docx
from docx.shared import Pt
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


def _std_table(rows, col_widths, navy, light_bg):
    t = Table(rows, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), navy),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, light_bg]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    return t


def generate_pdf_report(data: Dict[str, Any], out_pdf: Path) -> str:
    out_pdf.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(out_pdf),
        pagesize=letter,
        leftMargin=1.5 * cm,
        rightMargin=1.5 * cm,
        topMargin=2.1 * cm,
        bottomMargin=1.8 * cm,
        title="Informe Técnico de Flujo de Caja Institucional 2026 (Ene–Dic) — UPTC (VAFI)",
    )
    styles = getSampleStyleSheet()
    navy = colors.HexColor("#0f172a")
    gold = colors.HexColor("#b45309")
    slate = colors.HexColor("#334155")
    light_bg = colors.HexColor("#f8fafc")

    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=13.5, textColor=navy, spaceAfter=5)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=10, textColor=colors.HexColor("#1e3a8a"), spaceBefore=9, spaceAfter=3)
    body = ParagraphStyle("Body", parent=styles["Normal"], fontSize=8.3, leading=11.2, textColor=colors.HexColor("#1e293b"), spaceAfter=4)
    small = ParagraphStyle("Small", parent=styles["Normal"], fontSize=7.3, leading=9.5, textColor=slate)
    cell_s = ParagraphStyle("Cell", parent=styles["Normal"], fontSize=6.9, leading=8.6, textColor=colors.HexColor("#0f172a"))
    hdr_s = ParagraphStyle("Hdr", parent=styles["Normal"], fontSize=6.9, leading=8.6, textColor=colors.white)

    def header_footer(canvas, d):
        canvas.saveState()
        canvas.setFillColor(navy)
        canvas.setFont("Helvetica-Bold", 8)
        canvas.drawString(1.5 * cm, letter[1] - 1.15 * cm, "UPTC — VICERRECTORÍA ADMINISTRATIVA Y FINANCIERA (VAFI)")
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(gold)
        canvas.drawRightString(letter[0] - 1.5 * cm, letter[1] - 1.15 * cm, "INFORME TÉCNICO • FLUJO DE CAJA ENE–DIC 2026")
        canvas.setStrokeColor(gold)
        canvas.setLineWidth(0.8)
        canvas.line(1.5 * cm, letter[1] - 1.32 * cm, letter[0] - 1.5 * cm, letter[1] - 1.32 * cm)
        canvas.setFillColor(slate)
        canvas.setFont("Helvetica", 7.1)
        canvas.drawString(1.5 * cm, 1.05 * cm, "Fuentes: Ingresos Flujo.csv y Gastos Flujo.csv (ex-UNISALUD; SGR separado) | Precisión Decimal")
        canvas.drawRightString(letter[0] - 1.5 * cm, 1.05 * cm, f"Página {d.page}")
        canvas.restoreState()

    res12 = data["resumen_anual_12m"]
    nom = data["modelo_nomina_diciembre"]
    reaf = data["reaforos"]
    suf = data["argumento_central_suficiencia"]
    q4 = data["analisis_cuarto_trimestre_2026"]

    story = []
    story.append(Paragraph("INFORME TÉCNICO INSTITUCIONAL DE FLUJO DE CAJA, REAFOROS Y SUFICIENCIA FINANCIERA — VIGENCIA 2026 (UPTC)", h1))
    story.append(Paragraph(
        f"<b>Dependencia:</b> Vicerrectoría Administrativa y Financiera (VAFI) | "
        f"<b>Destinatarios:</b> Rectoría, Planeación y H. Consejo Superior Universitario | "
        f"<b>Serie:</b> {data['metadata']['serie_temporal']} | "
        f"<b>Corte:</b> {data['metadata']['fecha_corte_efectiva']}",
        small,
    ))
    story.append(Spacer(1, 5))

    # 1. Resumen Ejecutivo
    story.append(Paragraph("1. Resumen Ejecutivo — Dictamen de Suficiencia Financiera", h2))
    arg_tbl = Table([[Paragraph(suf["texto_institucional_condicional"], body)]], colWidths=[18.4 * cm])
    arg_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), light_bg),
        ("BOX", (0, 0), (-1, -1), 0.7, gold),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(arg_tbl)

    # 2. Alcance y Corte & 3. Metodología
    story.append(Paragraph("2. Alcance, Corte de Información y 3. Metodología de Cálculo", h2))
    story.append(Paragraph(data["explicacion_brecha_480m"]["conclusion_tecnica"], body))
    story.append(Paragraph(
        f"<b>Exclusión documentada de UNISALUD:</b> Se excluyó 1 registro en Ingresos Flujo.csv (Línea 117, 03 - UNISALUD, R31, con recaudo de $4.554.705,00 en agosto) y 0 registros en Gastos Flujo.csv. "
        f"<b>Recursos del balance (1.2.10.*):</b> {_fm(res12['recursos_balance_aforo'])} aislados como disponibilidad de vigencias anteriores (recaudo corriente = $0,00; ejecución sobre ingresos corrientes ex-balance = {res12['ejecucion_ingresos_sin_balance_pct']:.2f}%). "
        f"<b>Naturaleza de gastos:</b> {data['naturaleza_gastos_diagnostico']['evidencia_forense']}",
        body,
    ))

    # 4 & 5. Comportamiento histórico de Ingresos y Gastos (Ene–Dic 2026)
    story.append(Paragraph("4. Comportamiento Histórico de Ingresos y 5. Gastos (Serie Completa Ene–Dic 2026)", h2))
    m_rows = [[Paragraph(f"<b>{h}</b>", hdr_s) for h in ["Mes", "Estado", "Ingresos", "Gastos", "Personal 2.1.1", "Dif. Mensual", "% Ej. Ing", "% Ej. Gas"]]]
    for m in data["serie_mensual_12m"]:
        m_rows.append([
            Paragraph(m["mes_label"], cell_s),
            Paragraph("Parcial" if m["es_parcial"] else "Ejecutado", cell_s),
            Paragraph(_fm(m["ingresos"]), cell_s),
            Paragraph(_fm(m["gastos"]), cell_s),
            Paragraph(_fm(m["personal_211"]), cell_s),
            Paragraph(_fm(m["diferencial_mensual"]), cell_s),
            Paragraph(f"{m['ejecucion_ingresos_acum_pct']:.1f}%", cell_s),
            Paragraph(f"{m['ejecucion_gastos_acum_pct']:.1f}%", cell_s),
        ])
    m_rows.append([
        Paragraph("<b>TOTAL ANUAL</b>", cell_s),
        Paragraph("<b>Ene–Dic</b>", cell_s),
        Paragraph(f"<b>{_fm(res12['recaudo_acumulado_anual'])}</b>", cell_s),
        Paragraph(f"<b>{_fm(res12['gasto_acumulado_anual'])}</b>", cell_s),
        Paragraph(f"<b>{_fm(nom['ejecutado_acumulado_anual_211'])}</b>", cell_s),
        Paragraph(f"<b>{_fm(res12['diferencial_anual_presupuestal'])}</b>", cell_s),
        Paragraph(f"<b>{res12['ejecucion_ingresos_anual_pct']:.1f}%</b>", cell_s),
        Paragraph(f"<b>{res12['ejecucion_gastos_anual_pct']:.1f}%</b>", cell_s),
    ])
    story.append(_std_table(m_rows, [2.1 * cm, 1.8 * cm, 2.5 * cm, 2.5 * cm, 2.5 * cm, 2.6 * cm, 2.2 * cm, 2.2 * cm], navy, light_bg))

    # 6. Análisis del Cuarto Trimestre (Sección 10)
    story.append(Paragraph("6. Análisis del Cuarto Trimestre de 2026 (Requerimiento H. CSU)", h2))
    story.append(Paragraph(f"<i>{q4['advertencia_corte_29_octubre']}</i>", small))
    q4_rows = [[Paragraph(f"<b>{h}</b>", hdr_s) for h in ["Concepto", "Oct Ejecutado", "Nov Ejecutado", "Dic Registrado", "Dic Pend. Proy.", "Dic Total Proy."]]]
    for f in q4["filas"]:
        q4_rows.append([
            Paragraph(f"<b>{f['concepto']}</b>" if f.get("es_subtotal") or f.get("es_existencia") else f["concepto"], cell_s),
            Paragraph(_fm(f["oct_ejecutado"]) if f["oct_ejecutado"] is not None else "Pend. 30-sep", cell_s),
            Paragraph(_fm(f["nov_ejecutado"]) if f["nov_ejecutado"] is not None else "—", cell_s),
            Paragraph(_fm(f["dic_registrado"]) if f["dic_registrado"] is not None else "—", cell_s),
            Paragraph(_fm(f["dic_pendiente_proyectado"]) if f["dic_pendiente_proyectado"] is not None else "—", cell_s),
            Paragraph(_fm(f["dic_total_proyectado"]) if f["dic_total_proyectado"] is not None else "—", cell_s),
        ])
    story.append(_std_table(q4_rows, [4.6 * cm, 2.75 * cm, 2.75 * cm, 2.75 * cm, 2.75 * cm, 2.8 * cm], navy, light_bg))

    # 7, 8 y 9. Proyección Ingresos/Gastos Dic & Financiación Personal ($76.000 M)
    story.append(Paragraph("7. Proyección de Ingresos, 8. Gastos de Diciembre y 9. Financiación de Personal ($76.000 M)", h2))
    story.append(Paragraph(nom["argumento_explicativo"], body))
    t3_rows = [[Paragraph(f"<b>{h}</b>", hdr_s) for h in ["Clasificación", "Aprop. Vig.", "Ene–Dic Ejec.", "Saldo Aprop.", "Dic Pend.", "Dic Total Proy."]]]
    for r in data["tablas_informe"]["tabla_3_proyeccion_gastos_dic"]:
        t3_rows.append([
            Paragraph(r["clasificacion_label"], cell_s),
            Paragraph(_fm(r["apropiacion_reportada"]), cell_s),
            Paragraph(f"{_fm(r['ejecucion_acumulada_anual'])} ({r['ejecucion_anual_pct'] or 0:.1f}%)", cell_s),
            Paragraph(_fm(r["saldo_apropiacion_disponible"]), cell_s),
            Paragraph(_fm(r["dic_pendiente"]), cell_s),
            Paragraph(_fm(r["dic_total_proyectado"]), cell_s),
        ])
    story.append(_std_table(t3_rows, [5.6 * cm, 2.5 * cm, 3.1 * cm, 2.4 * cm, 2.4 * cm, 2.4 * cm], navy, light_bg))

    # 10. Reaforos y Modificaciones CSU
    story.append(Paragraph("10. Reaforos Materializados (Ene–Dic) y Modificaciones Presupuestales CSU", h2))
    story.append(Paragraph(
        f"Con la serie anual completa se identifican <b>{len(reaf['recursos_con_exceso_anual'])} recursos</b> con exceso materializado "
        f"por <b>{_fc(reaf['total_exceso_anual_recurso'])}</b> ({_fm(reaf['total_exceso_anual_recurso_compatible'])} en fuentes compatibles) "
        f"y <b>{reaf['conteo_aforo_cero_positivos']} rubros con aforo $0</b> que recaudaron {_fm(reaf['total_aforo_cero_recaudo'])}. "
        f"<b>Estado CSU:</b> {data['simulador_modificaciones']['proyecto_acuerdo_csu']['estado_juridico']}. "
        f"{data['simulador_modificaciones']['proyecto_acuerdo_csu']['nota_tesoreria']}",
        body,
    ))
    t2_rows = [[Paragraph(f"<b>{h}</b>", hdr_s) for h in ["Recurso", "Aforo Vig.", "Recaudo Ene–Dic", "% Ejec.", "Exceso / Reaforo", "Aforo Ajust. Sim."]]]
    for r in reaf["recursos_con_exceso_anual"]:
        t2_rows.append([
            Paragraph(f"R{r['recurso']} — {r['nombre']}", cell_s),
            Paragraph(_fm(r["aforo_vigente"]), cell_s),
            Paragraph(_fm(r["recaudo_acumulado_anual"]), cell_s),
            Paragraph(f"{r['ejecucion_anual_vs_aforo_pct']:.1f}%" if r["ejecucion_anual_vs_aforo_pct"] else "Aforo $0", cell_s),
            Paragraph(_fm(r["exceso_materializado_anual"]), cell_s),
            Paragraph(_fm(r["aforo_ajustado_simulado"]), cell_s),
        ])
    story.append(_std_table(t2_rows, [5.4 * cm, 2.6 * cm, 2.8 * cm, 2.0 * cm, 2.8 * cm, 2.8 * cm], navy, light_bg))

    # 11 & 12. Conciliación Presupuesto-Tesorería & Liquidez
    story.append(Paragraph("11. Conciliación Presupuesto–Tesorería y 12. Evaluación de Liquidez Institucional", h2))
    sal_ref = data["saldos_tesoreria_referencia"]
    story.append(Paragraph(
        f"Saldos bancarios de referencia: 29-oct Global {_fc(sal_ref['global_bancos']['2026-10-29'])} "
        f"(Propios/Func {_fc(sal_ref['propios_y_funcionamiento']['2026-10-29'])}), "
        f"31-oct Global {_fc(sal_ref['global_bancos']['2026-10-31'])} y "
        f"30-nov Global {_fc(sal_ref['global_bancos']['2026-11-30'])} "
        f"(Propios/Func {_fc(sal_ref['propios_y_funcionamiento']['2026-11-30'])}). "
        f"<b>Cobertura inmediata de nómina:</b> {suf['cobertura_nomina_inmediata_pct']:.2f}% | "
        f"<b>Cobertura con ingresos confirmados:</b> {suf['cobertura_nomina_con_confirmados_pct']:.2f}%. "
        f"Alerta activa: {suf['alerta_nomina_label']}.",
        body,
    ))

    # 13. Escenarios de Cierre
    story.append(Paragraph("13. Escenarios de Cierre Financiero 2026 (Parámetro Nómina $76.000 M Constante)", h2))
    t8_rows = [[Paragraph(f"<b>{h}</b>", hdr_s) for h in ["Escenario", "Nómina Dic", "Entradas Dic", "Salidas Dic", "Saldo Global 31-Dic", "Saldo Compat. 31-Dic", "Cob. Compat."]]]
    for e in data["tablas_informe"]["tabla_8_comparacion_escenarios"]:
        t8_rows.append([
            Paragraph(e["escenario"], cell_s),
            Paragraph(_fm(e["gastos_personal_dic_total"]), cell_s),
            Paragraph(_fm(e["ingresos_dic_total"]), cell_s),
            Paragraph(_fm(e["gastos_dic_total"]), cell_s),
            Paragraph(_fm(e["saldo_final_global_proyectado"]), cell_s),
            Paragraph(_fm(e["saldo_final_compatible_proyectado"]), cell_s),
            Paragraph(f"{e['cobertura_obligaciones_pct']:.2f}%" if e["cobertura_obligaciones_pct"] is not None else "N/A", cell_s),
        ])
    story.append(_std_table(t8_rows, [2.7 * cm, 2.5 * cm, 2.5 * cm, 2.5 * cm, 2.9 * cm, 3.0 * cm, 2.3 * cm], navy, light_bg))

    # 14. Riesgos Financieros y Auditoría Multiagente & 15. Conclusiones
    story.append(Paragraph("14. Riesgos Financieros, Auditoría Multiagente (9 Agentes) y 15. Conclusiones", h2))
    aud_rows = [[Paragraph(f"<b>{h}</b>", hdr_s) for h in ["Agente", "Estado", "Hallazgo Verificado"]]]
    for a in data["auditoria_9_agentes"]:
        aud_rows.append([
            Paragraph(a["agente"], cell_s),
            Paragraph(a["estado"], cell_s),
            Paragraph(a["hallazgo"], cell_s),
        ])
    story.append(_std_table(aud_rows, [4.2 * cm, 3.5 * cm, 10.7 * cm], navy, light_bg))
    story.append(Spacer(1, 6))
    for k, v in suf["estado_suficiencia_3_niveles"].items():
        story.append(Paragraph(f"<b>{k.replace('_', ' ').title()}:</b> {v}", body))

    doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
    return str(out_pdf)


def generate_docx_report(data: Dict[str, Any], out_docx: Path) -> str:
    out_docx.parent.mkdir(parents=True, exist_ok=True)
    d = docx.Document()
    style = d.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(10)

    d.add_heading("INFORME TÉCNICO DE FLUJO DE CAJA INSTITUCIONAL, REAFOROS Y SUFICIENCIA FINANCIERA — VIGENCIA 2026", level=0)
    p = d.add_paragraph()
    p.add_run("Universidad Pedagógica y Tecnológica de Colombia — UPTC | Vicerrectoría Administrativa y Financiera (VAFI)\n").bold = True
    p.add_run(f"Serie: {data['metadata']['serie_temporal']} | Corte: {data['metadata']['fecha_corte_efectiva']} | Perímetro: {data['metadata']['perimetro']}")

    res12 = data["resumen_anual_12m"]
    nom = data["modelo_nomina_diciembre"]
    reaf = data["reaforos"]
    suf = data["argumento_central_suficiencia"]
    q4 = data["analisis_cuarto_trimestre_2026"]

    d.add_heading("1. Resumen Ejecutivo", level=1)
    d.add_paragraph(suf["texto_institucional_condicional"])

    d.add_heading("2. Alcance, Corte de Información y 3. Metodología de Cálculo", level=1)
    d.add_paragraph(data["explicacion_brecha_480m"]["conclusion_tecnica"])
    d.add_paragraph(data["naturaleza_gastos_diagnostico"]["evidencia_forense"])

    d.add_heading("4. Comportamiento Histórico de Ingresos y 5. Gastos (Ene–Dic 2026)", level=1)
    tbl = d.add_table(rows=1, cols=7)
    tbl.style = "Light Grid Accent 1"
    for i, h in enumerate(["Mes", "Estado", "Ingresos", "Gastos", "Personal 2.1.1", "Diferencial", "% Ejec Ing"]):
        tbl.rows[0].cells[i].text = h
    for m in data["serie_mensual_12m"]:
        r = tbl.add_row().cells
        r[0].text = m["mes_label"]
        r[1].text = "Parcial" if m["es_parcial"] else "Ejecutado"
        r[2].text = _fm(m["ingresos"])
        r[3].text = _fm(m["gastos"])
        r[4].text = _fm(m["personal_211"])
        r[5].text = _fm(m["diferencial_mensual"])
        r[6].text = f"{m['ejecucion_ingresos_acum_pct']:.1f}%"

    d.add_heading("6. Análisis del Cuarto Trimestre de 2026", level=1)
    d.add_paragraph(q4["advertencia_corte_29_octubre"])
    tq4 = d.add_table(rows=1, cols=6)
    tq4.style = "Light Grid Accent 1"
    for i, h in enumerate(["Concepto", "Oct Ejec", "Nov Ejec", "Dic Reg", "Dic Pend Proy", "Dic Total Proy"]):
        tq4.rows[0].cells[i].text = h
    for f in q4["filas"]:
        r = tq4.add_row().cells
        r[0].text = f["concepto"]
        r[1].text = _fm(f["oct_ejecutado"]) if f["oct_ejecutado"] is not None else "Pend. 30-sep"
        r[2].text = _fm(f["nov_ejecutado"]) if f["nov_ejecutado"] is not None else "—"
        r[3].text = _fm(f["dic_registrado"]) if f["dic_registrado"] is not None else "—"
        r[4].text = _fm(f["dic_pendiente_proyectado"]) if f["dic_pendiente_proyectado"] is not None else "—"
        r[5].text = _fm(f["dic_total_proyectado"]) if f["dic_total_proyectado"] is not None else "—"

    d.add_heading("7. Proyección de Ingresos, 8. Gastos de Diciembre y 9. Financiación de Personal ($76.000 M)", level=1)
    d.add_paragraph(nom["argumento_explicativo"])

    d.add_heading("10. Reaforos y Modificaciones Presupuestales (Acuerdo CSU)", level=1)
    d.add_paragraph(
        f"Reaforos materializados Ene–Dic (nivel recurso): {_fc(reaf['total_exceso_anual_recurso'])} "
        f"({_fm(reaf['total_exceso_anual_recurso_compatible'])} en fuentes compatibles). "
        f"Rubros con aforo $0 y recaudo positivo: {reaf['conteo_aforo_cero_positivos']} ({_fm(reaf['total_aforo_cero_recaudo'])}). "
        f"Estado CSU: {data['simulador_modificaciones']['proyecto_acuerdo_csu']['estado_juridico']}."
    )

    d.add_heading("11. Conciliación Presupuesto–Tesorería y 12. Evaluación de Liquidez", level=1)
    d.add_paragraph(
        f"Cobertura inmediata de nómina: {suf['cobertura_nomina_inmediata_pct']:.2f}% | "
        f"Cobertura con ingresos confirmados: {suf['cobertura_nomina_con_confirmados_pct']:.2f}%. "
        f"Alerta: {suf['alerta_nomina_label']}."
    )

    d.add_heading("13. Escenarios de Cierre Financiero 2026", level=1)
    t8 = d.add_table(rows=1, cols=6)
    t8.style = "Light Grid Accent 1"
    for i, h in enumerate(["Escenario", "Nómina Dic", "Entradas Dic", "Salidas Dic", "Saldo Global 31-Dic", "Saldo Compat. 31-Dic"]):
        t8.rows[0].cells[i].text = h
    for e in data["tablas_informe"]["tabla_8_comparacion_escenarios"]:
        r = t8.add_row().cells
        r[0].text = e["escenario"]
        r[1].text = _fm(e["gastos_personal_dic_total"])
        r[2].text = _fm(e["ingresos_dic_total"])
        r[3].text = _fm(e["gastos_dic_total"])
        r[4].text = _fm(e["saldo_final_global_proyectado"])
        r[5].text = _fm(e["saldo_final_compatible_proyectado"])

    d.add_heading("14. Riesgos Financieros y Auditoría de 9 Agentes", level=1)
    ta = d.add_table(rows=1, cols=3)
    ta.style = "Light Grid Accent 1"
    for i, h in enumerate(["Agente", "Estado", "Hallazgo"]):
        ta.rows[0].cells[i].text = h
    for a in data["auditoria_9_agentes"]:
        r = ta.add_row().cells
        r[0].text = a["agente"]
        r[1].text = a["estado"]
        r[2].text = a["hallazgo"]

    d.add_heading("15. Conclusiones Institucionales", level=1)
    for k, v in suf["estado_suficiencia_3_niveles"].items():
        d.add_paragraph(f"{k.replace('_', ' ').title()}: {v}", style="List Bullet")

    d.save(str(out_docx))
    return str(out_docx)


def generate_xlsx_annex(data: Dict[str, Any], out_xlsx: Path) -> str:
    out_xlsx.parent.mkdir(parents=True, exist_ok=True)
    wb = xlsxwriter.Workbook(str(out_xlsx))
    hdr = wb.add_format({"bold": True, "bg_color": "#0f172a", "font_color": "#ffffff", "border": 1})
    money = wb.add_format({"num_format": "$#,##0.00", "border": 1})
    pct = wb.add_format({"num_format": "0.00%", "border": 1})
    txt = wb.add_format({"border": 1})
    tot_money = wb.add_format({"bold": True, "num_format": "$#,##0.00", "bg_color": "#fef3c7", "border": 1})
    tot_txt = wb.add_format({"bold": True, "bg_color": "#fef3c7", "border": 1})

    # Sheet 1: Serie 12M Ene-Dic (with live SUM & diff formulas!)
    ws12 = wb.add_worksheet("01_Serie_12M_EneDic")
    for c, h in enumerate(["Mes", "Estado", "Ingresos", "Gastos", "Personal 2.1.1", "Diferencial (Fórmula)", "Ingresos Acum.", "Gastos Acum."]):
        ws12.write(0, c, h, hdr)
    for idx, m in enumerate(data["serie_mensual_12m"], start=1):
        r1 = idx + 1
        ws12.write(idx, 0, m["mes_label"], txt)
        ws12.write(idx, 1, "Parcial" if m["es_parcial"] else "Ejecutado", txt)
        ws12.write_number(idx, 2, m["ingresos"], money)
        ws12.write_number(idx, 3, m["gastos"], money)
        ws12.write_number(idx, 4, m["personal_211"], money)
        ws12.write_formula(idx, 5, f"=C{r1}-D{r1}", money)
        ws12.write_formula(idx, 6, f"=SUM($C$2:C{r1})", money)
        ws12.write_formula(idx, 7, f"=SUM($D$2:D{r1})", money)
    last_m = len(data["serie_mensual_12m"]) + 1
    ws12.write(last_m, 0, "TOTAL ANUAL ENE–DIC", tot_txt)
    ws12.write(last_m, 1, "12M", tot_txt)
    ws12.write_formula(last_m, 2, f"=SUM(C2:C{last_m})", tot_money)
    ws12.write_formula(last_m, 3, f"=SUM(D2:D{last_m})", tot_money)
    ws12.write_formula(last_m, 4, f"=SUM(E2:E{last_m})", tot_money)
    ws12.write_formula(last_m, 5, f"=C{last_m+1}-D{last_m+1}", tot_money)
    ws12.set_column(0, 0, 18)
    ws12.set_column(1, 7, 19)

    # Sheet 2: Q4 Analysis Table (Section 10)
    wsq4 = wb.add_worksheet("02_Analisis_Q4_2026")
    for c, h in enumerate(["Concepto", "Oct Ejecutado", "Nov Ejecutado", "Dic Registrado", "Dic Pend. Proy.", "Dic Total Proy.", "Nota"]):
        wsq4.write(0, c, h, hdr)
    for idx, f in enumerate(data["analisis_cuarto_trimestre_2026"]["filas"], start=1):
        wsq4.write(idx, 0, f["concepto"], txt)
        for ci, key in enumerate(["oct_ejecutado", "nov_ejecutado", "dic_registrado", "dic_pendiente_proyectado", "dic_total_proyectado"], start=1):
            v = f[key]
            if v is None:
                wsq4.write(idx, ci, "Pendiente / N/A", txt)
            else:
                wsq4.write_number(idx, ci, v, money)
        wsq4.write(idx, 6, f["nota"], txt)
    wsq4.set_column(0, 0, 28)
    wsq4.set_column(1, 5, 19)
    wsq4.set_column(6, 6, 48)

    # Sheet 3: Recursos & Reaforos Anuales (live formulas!)
    wsr = wb.add_worksheet("03_Recursos_Reaforos")
    for c, h in enumerate(["Recurso", "Nombre", "Aforo Vigente", "Recaudo Ene–Dic", "% Ejec (Fórmula)", "Exceso Reaforo (Fórmula)", "Aforo Ajustado (Fórmula)", "Apropiación", "Gasto Ene–Dic", "Saldo Aprop (Fórmula)", "Estado"]):
        wsr.write(0, c, h, hdr)
    t7_map = {x["recurso"]: x for x in data["tablas_informe"]["tabla_7_suficiencia_recurso"]}
    for idx, r in enumerate(data["reaforos"]["por_recurso"], start=1):
        r1 = idx + 1
        t7 = t7_map.get(r["recurso"], {})
        wsr.write(idx, 0, r["recurso"], txt)
        wsr.write(idx, 1, r["nombre"], txt)
        wsr.write_number(idx, 2, r["aforo_vigente"], money)
        wsr.write_number(idx, 3, r["recaudo_acumulado_anual"], money)
        wsr.write_formula(idx, 4, f"=IF(C{r1}>0,D{r1}/C{r1},0)", pct)
        wsr.write_formula(idx, 5, f"=MAX(0,D{r1}-C{r1})", money)
        wsr.write_formula(idx, 6, f"=C{r1}+F{r1}", money)
        wsr.write_number(idx, 7, t7.get("apropiacion_reportada", 0.0), money)
        wsr.write_number(idx, 8, t7.get("gasto_anual", 0.0), money)
        wsr.write_formula(idx, 9, f"=H{r1}-I{r1}", money)
        wsr.write(idx, 10, r["estado_tramite"], txt)
    lr = len(data["reaforos"]["por_recurso"]) + 1
    wsr.write(lr, 0, "TOTAL", tot_txt)
    wsr.write(lr, 1, "Institucional ex-UNISALUD", tot_txt)
    for ci, col in [(2, "C"), (3, "D"), (5, "F"), (6, "G"), (7, "H"), (8, "I"), (9, "J")]:
        wsr.write_formula(lr, ci, f"=SUM({col}2:{col}{lr})", tot_money)
    wsr.set_column(0, 1, 28)
    wsr.set_column(2, 9, 18)
    wsr.set_column(10, 10, 36)

    # Sheet 4: Clasificación Gastos & Personal $76.000 M
    wsg = wb.add_worksheet("04_Gastos_Nomina_76000M")
    for c, h in enumerate(["Clasificación", "Apropiación", "Ejecutado Ene–Dic", "Saldo Aprop (Fórmula)", "Dic Ejec.", "Dic Pend.", "Dic Total (Fórmula)", "Brecha Aprop (Fórmula)"]):
        wsg.write(0, c, h, hdr)
    for idx, g in enumerate(data["tablas_informe"]["tabla_3_proyeccion_gastos_dic"], start=1):
        r1 = idx + 1
        wsg.write(idx, 0, g["clasificacion_label"], txt)
        wsg.write_number(idx, 1, g["apropiacion_reportada"], money)
        wsg.write_number(idx, 2, g["ejecucion_acumulada_anual"], money)
        wsg.write_formula(idx, 3, f"=B{r1}-C{r1}", money)
        wsg.write_number(idx, 4, g["dic_ejecutado"], money)
        wsg.write_number(idx, 5, g["dic_pendiente"], money)
        wsg.write_formula(idx, 6, f"=E{r1}+F{r1}", money)
        wsg.write_formula(idx, 7, f"=MAX(0,F{r1}-D{r1})", money)
    wsg.set_column(0, 0, 42)
    wsg.set_column(1, 7, 19)

    # Sheet 5: 25 Indicadores
    wsi = wb.add_worksheet("05_Indicadores_25")
    for c, h in enumerate(["ID", "Indicador", "Valor", "Unidad", "Fórmula", "Fuente", "Estado", "Limitación"]):
        wsi.write(0, c, h, hdr)
    for idx, ind in enumerate(data["indicadores_25"], start=1):
        wsi.write(idx, 0, ind["id"], txt)
        wsi.write(idx, 1, ind["nombre"], txt)
        if isinstance(ind["valor"], (int, float)):
            wsi.write_number(idx, 2, ind["valor"], money if ind["unidad"] == "COP" else txt)
        else:
            wsi.write(idx, 2, str(ind["valor"] if ind["valor"] is not None else "No determinado"), txt)
        wsi.write(idx, 3, ind["unidad"], txt)
        wsi.write(idx, 4, ind["formula"], txt)
        wsi.write(idx, 5, ind["fuente"], txt)
        wsi.write(idx, 6, ind["estado"], txt)
        wsi.write(idx, 7, ind["limitacion"], txt)
    wsi.set_column(1, 1, 42)
    wsi.set_column(2, 2, 20)
    wsi.set_column(4, 7, 34)

    # Sheet 6: Escenarios & Auditoría
    wse = wb.add_worksheet("06_Escenarios_Auditoria")
    for c, h in enumerate(["Escenario", "Nómina Dic", "Entradas Dic", "Salidas Dic", "Saldo Global 31-Dic", "Saldo Compat. 31-Dic", "Cob. Compat. %"]):
        wse.write(0, c, h, hdr)
    for idx, e in enumerate(data["tablas_informe"]["tabla_8_comparacion_escenarios"], start=1):
        wse.write(idx, 0, e["escenario"], txt)
        wse.write_number(idx, 1, e["gastos_personal_dic_total"], money)
        wse.write_number(idx, 2, e["ingresos_dic_total"], money)
        wse.write_number(idx, 3, e["gastos_dic_total"], money)
        wse.write_number(idx, 4, e["saldo_final_global_proyectado"], money)
        wse.write_number(idx, 5, e["saldo_final_compatible_proyectado"], money)
        wse.write(idx, 6, f"{e['cobertura_obligaciones_pct']:.2f}%" if e["cobertura_obligaciones_pct"] is not None else "N/A", txt)
    wse.set_column(0, 6, 22)

    wb.close()
    return str(out_xlsx)


def generate_markdown_deliverables(data: Dict[str, Any], out_dp: Path, out_docs: Path) -> None:
    out_dp.parent.mkdir(parents=True, exist_ok=True)
    out_docs.parent.mkdir(parents=True, exist_ok=True)
    res12 = data["resumen_anual_12m"]
    nom = data["modelo_nomina_diciembre"]
    reaf = data["reaforos"]
    suf = data["argumento_central_suficiencia"]
    q4 = data["analisis_cuarto_trimestre_2026"]

    dp_md = [
        "# RESPUESTA TÉCNICA ACTUALIZADA — FLUJO DE CAJA INSTITUCIONAL ENE–DIC 2026 (UPTC / VAFI)",
        "",
        f"**Fecha de corte efectiva:** {data['metadata']['fecha_corte_efectiva']}  ",
        f"**Fuentes activas:** `Ingresos Flujo.csv` y `Gastos Flujo.csv` (12 meses, Ene–Dic 2026)  ",
        f"**Perímetro:** {data['metadata']['perimetro']}  ",
        "**Estado:** BORRADOR TÉCNICO PARA REVISIÓN DEL H. CONSEJO SUPERIOR UNIVERSITARIO",
        "",
        "## Dictamen Central de Suficiencia Financiera",
        suf["texto_institucional_condicional"],
        "",
        "## Advertencia de Integridad Temporal (Corte 29 de Octubre de 2026)",
        f"> {q4['advertencia_corte_29_octubre']}",
        "",
        "## Análisis del Cuarto Trimestre de 2026",
        "| Concepto | Oct Ejecutado | Nov Ejecutado | Dic Registrado | Dic Pendiente Proy. | Dic Total Proy. |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for f in q4["filas"]:
        dp_md.append(
            f"| {f['concepto']} | {_fm(f['oct_ejecutado']) if f['oct_ejecutado'] is not None else 'Pend. 30-sep'} | "
            f"{_fm(f['nov_ejecutado']) if f['nov_ejecutado'] is not None else '—'} | "
            f"{_fm(f['dic_registrado']) if f['dic_registrado'] is not None else '—'} | "
            f"{_fm(f['dic_pendiente_proyectado']) if f['dic_pendiente_proyectado'] is not None else '—'} | "
            f"{_fm(f['dic_total_proyectado']) if f['dic_total_proyectado'] is not None else '—'} |"
        )
    out_dp.write_text("\n".join(dp_md), encoding="utf-8")

    docs_md = [
        "# DIAGNÓSTICO INTEGRAL ENE–DIC 2026, REAFOROS Y SUFICIENCIA FINANCIERA — VAFI UPTC",
        "",
        "## 1. Resumen de Cifras Verificadas (Precisión Decimal)",
        f"- **Aforo vigente total (ex-UNISALUD):** {_fc(res12['aforo_total'])} (incluye {_fm(res12['recursos_balance_aforo'])} de recursos del balance).",
        f"- **Recaudo acumulado Ene–Dic:** {_fc(res12['recaudo_acumulado_anual'])} (**{res12['ejecucion_ingresos_anual_pct']:.2f}%** total; **{res12['ejecucion_ingresos_sin_balance_pct']:.2f}%** sobre ingresos corrientes ex-balance).",
        f"- **Apropiación vigente total:** {_fc(res12['apropiacion_total'])} (diferencia de $480.000.000,00 = 100% `PRESUPUESTO - SGR`, Recurso 15).",
        f"- **Gastos acumulados Ene–Dic:** {_fc(res12['gasto_acumulado_anual'])} (**{res12['ejecucion_gastos_anual_pct']:.2f}%**; saldo de apropiación {_fm(res12['saldo_apropiacion_total'])}).",
        f"- **Exclusión documentada UNISALUD:** Línea 117 de `Ingresos Flujo.csv` (`03 - UNISALUD`, R31, **$4.554.705,00** en agosto).",
        f"- **Personal 2.1.1 diciembre:** Parámetro VAFI {_fc(nom['parametro_institucional_total_dic'])} − {_fc(nom['ejecutado_dic_al_corte'])} registrados = **{_fc(nom['pendiente_proyectado_dic'])}** pendientes. Saldo apropiación 2.1.1 = **{_fc(nom['saldo_apropiacion_disponible_211'])}** → brecha presupuestal exacta en 2.1.1 de **{_fc(nom['brecha_apropiacion_211_vs_76000m'])}**.",
        f"- **Reaforos materializados anuales (7 recursos):** **{_fc(reaf['total_exceso_anual_recurso'])}** ({_fm(reaf['total_exceso_anual_recurso_compatible'])} en fuentes compatibles: R32, R14, R10.0, R18) + **{reaf['conteo_aforo_cero_positivos']} rubros con aforo $0** ({_fm(reaf['total_aforo_cero_recaudo'])}).",
        f"- **Cobertura de nómina (Sección 12):** Inmediata **{suf['cobertura_nomina_inmediata_pct']:.2f}%** | Con ingresos confirmados **{suf['cobertura_nomina_con_confirmados_pct']:.2f}%**.",
        "",
        "## 2. Verificación Forense de la Naturaleza de los Gastos",
        data["naturaleza_gastos_diagnostico"]["evidencia_forense"],
        "",
        "## 3. Auditoría Multiagente (9 Agentes)",
        "| Agente | Estado | Hallazgo |",
        "|---|---|---|",
    ]
    for a in data["auditoria_9_agentes"]:
        docs_md.append(f"| {a['agente']} | {a['estado']} | {a['hallazgo']} |")
    out_docs.write_text("\n".join(docs_md), encoding="utf-8")


def build_all_deliverables(base_dir: Path) -> Dict[str, str]:
    eng = YearEndSufficiencyEngine()
    data = eng.run_full_analysis(
        ingresos_new_csv=base_dir / "public/data/cashflow_intelligence/Ingresos Flujo.csv",
        gastos_new_csv=base_dir / "public/data/cashflow_intelligence/Gastos Flujo.csv",
        ingresos_old_csv=base_dir / "public/data/cashflow_intelligence/historico/Ingresos consolidados(1).csv",
        gastos_old_csv=base_dir / "public/data/cashflow_intelligence/historico/Gastos Mensuales(1).csv",
    )
    rep = base_dir / "reports/cashflow_intelligence"
    docs = base_dir / "docs/cashflow_intelligence"
    pdf_p = generate_pdf_report(data, rep / "Informe_Tecnico_Cierre_2026_Suficiencia_UPTC.pdf")
    docx_p = generate_docx_report(data, rep / "Informe_Editable_Cierre_2026_Suficiencia_UPTC.docx")
    xlsx_p = generate_xlsx_annex(data, rep / "Anexo_Financiero_Cierre_2026_Suficiencia_UPTC.xlsx")
    dp_p = rep / "Respuesta_Derecho_Peticion_Actualizada_2026.md"
    doc_p = docs / "05_DIAGNOSTICO_COMPARATIVO_Y_SUFICIENCIA_CIERRE_2026.md"
    generate_markdown_deliverables(data, dp_p, doc_p)
    return {
        "pdf": pdf_p,
        "docx": docx_p,
        "xlsx": xlsx_p,
        "derecho_peticion_md": str(dp_p),
        "diagnostico_docs_md": str(doc_p),
    }


if __name__ == "__main__":
    base = Path(__file__).resolve().parent.parent
    files = build_all_deliverables(base)
    print("=== DELIVERABLES ENE–DIC 2026 GENERATED ===")
    for k, v in files.items():
        print(f"  {k}: {v}")
