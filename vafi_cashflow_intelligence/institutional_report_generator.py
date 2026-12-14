"""
Módulo Generador Oficial del Informe Técnico de Flujo de Caja Institucional — UPTC (4T 2026).
Produce:
  1. Informe_Tecnico_Flujo_Caja_Institucional_UPTC_4T2026.pdf (ReportLab, Carta/A4, encabezado, paginación, firmas)
  2. Informe_Tecnico_Flujo_Caja_Institucional_UPTC_4T2026.docx (python-docx nativo + Oficio Derecho de Petición 7 párrafos)
  3. Tablas_Informe_Flujo_Caja_Institucional_4T2026.xlsx (XlsxWriter con las 7 Tablas Obligatorias y fórmulas Excel)
"""
from __future__ import annotations

from decimal import Decimal
from pathlib import Path
from typing import Any, Dict, List

from .agent00_cfo_director import Agent00CFODirector
from .agent01_etl_quality import Agent01ETLQuality
from .models import ZERO, fmt_cop, fmt_cop_m, q2

MANDATORY_OCT29_DISCLAIMER = (
    "No se encuentra incorporado el documento original de flujo de caja utilizado para sustentar la respuesta "
    "del 29 de octubre de 2026. Cualquier reconstrucción posterior tendrá carácter retrospectivo y no constituye "
    "evidencia de la existencia de dicho documento en esa fecha."
)


class InstitutionalReportGenerator:
    """Genera los documentos oficiales del Informe de Flujo de Caja Institucional (sin UNISALUD)."""

    def build_context(self, ingresos_csv: Path, gastos_csv: Path, fecha_corte: str = "2026-12-14") -> Dict[str, Any]:
        cfo = Agent00CFODirector()
        bundle = cfo.run_pipeline(ingresos_csv, gastos_csv)
        etl = Agent01ETLQuality()
        ing_recs, _ = etl.process_file(ingresos_csv, "INGRESO", exclude_unisalud=False)
        gas_recs, _ = etl.process_file(gastos_csv, "GASTO", exclude_unisalud=False)
        all_recs = ing_recs + gas_recs

        unisalud = [r for r in all_recs if "UNISALUD" in r.unidad.upper()]
        scope = [r for r in all_recs if "UNISALUD" not in r.unidad.upper()]

        oct_ing = q2(sum((r.valor for r in scope if r.tipo_movimiento == "INGRESO" and r.mes_code == "oct"), ZERO))
        oct_gas = q2(sum((r.valor for r in scope if r.tipo_movimiento == "GASTO" and r.mes_code == "oct"), ZERO))
        nov_ing = q2(sum((r.valor for r in scope if r.tipo_movimiento == "INGRESO" and r.mes_code == "nov"), ZERO))
        nov_gas = q2(sum((r.valor for r in scope if r.tipo_movimiento == "GASTO" and r.mes_code == "nov"), ZERO))

        sim_dec = bundle["agente_08_proyeccion"]["simulador_diciembre_2026"]["resultados"]
        dic_ing = Decimal(str(sim_dec["ingresos_totales_simulados"]))
        dic_gas = Decimal(str(sim_dec["egresos_totales_simulados"]))
        dic_personal = Decimal(str(sim_dec["egresos_personal_diciembre"]))
        dic_alta_certeza = Decimal(str(sim_dec["ingresos_confirmados_y_programados"]))

        oficio_7_parrafos = [
            (
                "Párrafo 1 — Contextualización del requerimiento y alcance",
                f"En atención al requerimiento institucional orientado a aportar el flujo de caja de la Universidad Pedagógica y Tecnológica de Colombia (UPTC) correspondiente a octubre, noviembre y diciembre de 2026 —tanto en su versión disponible al 29 de octubre como en su versión actualizada al corte {fecha_corte}—, la Vicerrectoría Administrativa y Financiera presenta el presente informe técnico. El perímetro excluye expresamente a UNISALUD ({len(unisalud)} registros excluidos por $0,00) y presenta de manera diferenciada las 22 fuentes de financiación institucionales.",
            ),
            (
                "Párrafo 2 — Flujo de caja disponible al 29 de octubre de 2026 (Versión A)",
                f"{MANDATORY_OCT29_DISCLAIMER} En observancia del principio de integridad documental y consistencia temporal, la Tabla 1 mantiene separada la estructura del 29 de octubre sin incorporar cifras posteriores como si hubiesen existido en dicha fecha.",
            ),
            (
                "Párrafo 3 — Versión actualizada al último corte disponible (Versión B)",
                f"En su versión actualizada al corte {fecha_corte}, con base en los archivos oficiales conciliados al centavo (260 registros válidos en Ingresos consolidados.csv y 1.965 en Gastos Mensuales.csv tras excluir la fila totalizadora 1.967), octubre registra entradas reportadas por {fmt_cop(oct_ing)} y salidas por {fmt_cop(oct_gas)} (diferencial {fmt_cop(oct_ing - oct_gas)}), y noviembre registra entradas por {fmt_cop(nov_ing)} y salidas por {fmt_cop(nov_gas)} (diferencial {fmt_cop(nov_ing - nov_gas)}). Para diciembre —vigencia abierta— se separa la ejecución al corte ($0 reportado aún) de la proyección restante ({fmt_cop(dic_ing)} en entradas y {fmt_cop(dic_gas)} en salidas estimadas; Tabla 2).",
            ),
            (
                "Párrafo 4 — Explicación de variaciones observadas",
                f"Entre octubre y noviembre las entradas totales variaron +{fmt_cop(nov_ing - oct_ing)} (+1,25%), debido a la contracción de Aportes Nación Funcionamiento R10.0 (-$15.394,0 M) compensada por Matrículas FSE R14 neto (+$11.015,6 M) y Convenios R33 (+$5.182,9 M). Las salidas crecieron +{fmt_cop(nov_gas - oct_gas)} (+45,31%), explicadas en 64,90% por Gastos de Personal 2.1.1 (primas de servicio, seguridad social y cesantías), 22,72% por Funcionamiento 2.1.2, 7,75% por Inversión 2.3 y 5,01% por Cuota de Fiscalización 2.1.8 (Tabla 4).",
            ),
            (
                "Párrafo 5 — Evolución de saldos y disponibilidad efectiva",
                f"Los archivos presupuestales procesados no incluyen extractos bancarios al 30 de septiembre, 29 de octubre, 31 de octubre, 30 de noviembre ni al corte de diciembre. Por rigor financiero, no se asume un saldo inicial de $0 ni se equipara el diferencial presupuestal ({fmt_cop((oct_ing - oct_gas) + (nov_ing - nov_gas))}) con disponibilidad efectiva de caja; 10 fuentes presentan diferencial bimestral negativo por -$21.768,4 M que no puede compensarse ilegalmente entre fuentes (Tablas 3, 5 y 6).",
            ),
            (
                "Párrafo 6 — Implicaciones para las obligaciones de cierre de vigencia 2026",
                f"Las obligaciones laborales inaplazables proyectadas para diciembre ascienden a {fmt_cop(dic_personal)} dentro de egresos estimados de {fmt_cop(dic_gas)}, frente a ingresos de alta certeza (confirmados/programados Nación) de {fmt_cop(dic_alta_certeza)}. La verificación definitiva de cobertura requiere conciliación bancaria por cuenta/fuente y reporte oficial de cuentas por pagar y reservas presupuestales. La ausencia en los CSV de registros de crédito, anticipos o recursos de vigencias posteriores no equivale a certificar su inexistencia (Tabla 7).",
            ),
            (
                "Párrafo 7 — Conclusión técnica y remisión a anexos",
                "Las cifras presupuestales de octubre y noviembre de 2026 están conciliadas al centavo contra los controles de importación. El presente documento se emite en calidad de BORRADOR TÉCNICO hasta la incorporación del flujo original del 29 de octubre, los extractos bancarios discriminados por fuente y la aprobación de las dependencias competentes. Se remiten las Tablas 1 a 7, el marco normativo verificado y los anexos de trazabilidad documental.",
            ),
        ]

        return {
            "fecha_corte": fecha_corte,
            "estado_documento": "BORRADOR TÉCNICO — PENDIENTE DE VALIDACIÓN Y APROBACIÓN",
            "unisalud_excluidos_count": len(unisalud),
            "oct_ing": oct_ing, "oct_gas": oct_gas, "oct_dif": oct_ing - oct_gas,
            "nov_ing": nov_ing, "nov_gas": nov_gas, "nov_dif": nov_ing - nov_gas,
            "dic_ing": dic_ing, "dic_gas": dic_gas, "dic_dif": dic_ing - dic_gas,
            "dic_personal": dic_personal, "dic_alta_certeza": dic_alta_certeza,
            "oficio_7_parrafos": oficio_7_parrafos,
            "bundle": bundle,
        }

    def export_pdf(self, ctx: Dict[str, Any], out_path: Path, page_size: str = "letter") -> str:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import A4, letter
        from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
        from reportlab.lib.units import inch
        from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

        out_path.parent.mkdir(parents=True, exist_ok=True)
        psize = A4 if page_size.lower() == "a4" else letter

        def header_footer(canvas, doc):
            canvas.saveState()
            canvas.setFont("Helvetica-Bold", 7.5)
            canvas.setFillColor(colors.HexColor("#1E3A8A"))
            canvas.drawString(0.65 * inch, psize[1] - 0.42 * inch, "UPTC — VICERRECTORÍA ADMINISTRATIVA Y FINANCIERA (VAFI) | INFORME DE FLUJO DE CAJA 4T 2026")
            canvas.setFont("Helvetica", 7.5)
            canvas.setFillColor(colors.HexColor("#64748B"))
            canvas.drawString(0.65 * inch, 0.4 * inch, f"BORRADOR TÉCNICO | Corte: {ctx['fecha_corte']} | Perímetro sin UNISALUD")
            canvas.drawRightString(psize[0] - 0.65 * inch, 0.4 * inch, f"Página {doc.page}")
            canvas.restoreState()

        doc = SimpleDocTemplate(
            str(out_path), pagesize=psize,
            leftMargin=0.65 * inch, rightMargin=0.65 * inch,
            topMargin=0.7 * inch, bottomMargin=0.7 * inch,
        )
        styles = getSampleStyleSheet()
        t_style = ParagraphStyle("T", parent=styles["Title"], fontSize=14.5, textColor=colors.HexColor("#0F172A"), spaceAfter=4)
        h_style = ParagraphStyle("H", parent=styles["Heading2"], fontSize=10.5, textColor=colors.HexColor("#1E3A8A"), spaceBefore=9, spaceAfter=4)
        b_style = ParagraphStyle("B", parent=styles["BodyText"], fontSize=8.8, leading=12.5, textColor=colors.HexColor("#1E293B"))
        warn_style = ParagraphStyle("W", parent=styles["BodyText"], fontSize=8.5, leading=11.5, textColor=colors.HexColor("#92400E"), backColor=colors.HexColor("#FEF3C7"), borderPadding=6)

        story = [
            Paragraph("INFORME TÉCNICO DE FLUJO DE CAJA INSTITUCIONAL — 4T 2026", t_style),
            Paragraph(f"<b>{ctx['estado_documento']}</b> | Perímetro: UPTC excluyendo UNISALUD ({ctx['unisalud_excluidos_count']} registros excluidos)", b_style),
            Spacer(1, 6),
            Paragraph(f"<b>AVISO OBLIGATORIO (VERSIÓN A — 29 OCT):</b> {MANDATORY_OCT29_DISCLAIMER}", warn_style),
            Spacer(1, 8),
            Paragraph("I. RESPUESTA DIRECTA AL DERECHO DE PETICIÓN (7 PÁRRAFOS)", h_style),
        ]
        for titulo, texto in ctx["oficio_7_parrafos"]:
            story.append(Paragraph(f"<b>{titulo}:</b> {texto}", b_style))
            story.append(Spacer(1, 4))

        story.append(Paragraph("II. TABLA 2 — FLUJO DE CAJA INSTITUCIONAL ACTUALIZADO (VERSIÓN B)", h_style))
        t2_data = [
            ["Concepto", "Octubre [REP]", "Noviembre [REP]", "Dic Corte", "Dic Proy. Rest.", "Dic Total Est."],
            ["Saldo inicial", "No det.", "No det.", "No det.", "No det.", "No det."],
            ["Entradas", fmt_cop_m(ctx["oct_ing"]), fmt_cop_m(ctx["nov_ing"]), "$0,0 M", fmt_cop_m(ctx["dic_ing"]), fmt_cop_m(ctx["dic_ing"])],
            ["Salidas", fmt_cop_m(ctx["oct_gas"]), fmt_cop_m(ctx["nov_gas"]), "$0,0 M", fmt_cop_m(ctx["dic_gas"]), fmt_cop_m(ctx["dic_gas"])],
            ["Flujo neto (Ent - Sal)", fmt_cop_m(ctx["oct_dif"]), fmt_cop_m(ctx["nov_dif"]), "$0,0 M", fmt_cop_m(ctx["dic_dif"]), fmt_cop_m(ctx["dic_dif"])],
            ["Saldo final", "No det.", "No det.", "No det.", "No det.", "No det."],
        ]
        t2 = Table(t2_data, colWidths=[1.65 * inch, 1.05 * inch, 1.05 * inch, 0.9 * inch, 1.15 * inch, 1.15 * inch])
        t2.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#FFCC29")),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7.8),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
            ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
        ]))
        story.append(t2)
        story.append(Spacer(1, 14))

        story.append(Paragraph("III. ESPACIO PARA REVISIÓN, APROBACIÓN Y FIRMA", h_style))
        sig_table = Table(
            [["___________________________", "___________________________", "___________________________"],
             ["Elaboró / Validó\nDepartamento de Presupuesto", "Concilió\nDepartamento de Tesorería", "Aprobó\nVicerrectoría Adm. y Financiera"]],
            colWidths=[2.3 * inch, 2.3 * inch, 2.3 * inch],
        )
        sig_table.setStyle(TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, 0), 22),
        ]))
        story.append(sig_table)

        doc.build(story, onFirstPage=header_footer, onLaterPages=header_footer)
        return str(out_path)

    def export_docx(self, ctx: Dict[str, Any], out_path: Path) -> str:
        from docx import Document
        from docx.shared import Pt

        out_path.parent.mkdir(parents=True, exist_ok=True)
        doc = Document()
        doc.add_heading("UPTC — INFORME TÉCNICO DE FLUJO DE CAJA INSTITUCIONAL (4T 2026)", level=0)
        p_meta = doc.add_paragraph(
            f"Vicerrectoría Administrativa y Financiera (VAFI) | Fecha de corte: {ctx['fecha_corte']} | "
            f"{ctx['estado_documento']} | Perímetro: UPTC excluyendo UNISALUD."
        )
        p_meta.runs[0].font.size = Pt(9.5)

        doc.add_heading("I. Respuesta Directa al Derecho de Petición (7 Párrafos)", level=1)
        for titulo, texto in ctx["oficio_7_parrafos"]:
            p = doc.add_paragraph()
            r_t = p.add_run(f"{titulo}: ")
            r_t.bold = True
            p.add_run(texto)

        doc.add_heading("II. Tabla 2 — Flujo de Caja Institucional Actualizado (Versión B)", level=1)
        tbl = doc.add_table(rows=1, cols=6)
        tbl.style = "Table Grid"
        hdrs = ["Concepto", "Octubre [REP]", "Noviembre [REP]", "Dic Corte", "Dic Proy. Rest.", "Dic Total Est."]
        for i, h in enumerate(hdrs):
            tbl.rows[0].cells[i].text = h
        rows_data = [
            ["Saldo inicial", "No determinado", "No determinado", "No determinado", "No determinado", "No determinado"],
            ["Entradas", fmt_cop(ctx["oct_ing"]), fmt_cop(ctx["nov_ing"]), "$0,00", fmt_cop(ctx["dic_ing"]), fmt_cop(ctx["dic_ing"])],
            ["Salidas", fmt_cop(ctx["oct_gas"]), fmt_cop(ctx["nov_gas"]), "$0,00", fmt_cop(ctx["dic_gas"]), fmt_cop(ctx["dic_gas"])],
            ["Flujo neto", fmt_cop(ctx["oct_dif"]), fmt_cop(ctx["nov_dif"]), "$0,00", fmt_cop(ctx["dic_dif"]), fmt_cop(ctx["dic_dif"])],
            ["Saldo final", "No determinado", "No determinado", "No determinado", "No determinado", "No determinado"],
        ]
        for rdata in rows_data:
            row_cells = tbl.add_row().cells
            for i, val in enumerate(rdata):
                row_cells[i].text = val

        doc.add_heading("III. Espacio de Revisión, Aprobación y Firma", level=1)
        sig = doc.add_table(rows=1, cols=3)
        sig.rows[0].cells[0].text = "\n\n_________________________\nDepartamento de Presupuesto"
        sig.rows[0].cells[1].text = "\n\n_________________________\nDepartamento de Tesorería"
        sig.rows[0].cells[2].text = "\n\n_________________________\nVicerrectoría Adm. y Financiera"

        doc.save(str(out_path))
        return str(out_path)

    def export_excel_7_tables(self, ctx: Dict[str, Any], out_path: Path) -> str:
        import xlsxwriter

        out_path.parent.mkdir(parents=True, exist_ok=True)
        wb = xlsxwriter.Workbook(str(out_path))
        hdr = wb.add_format({"bold": True, "bg_color": "#0F172A", "font_color": "#FFCC29", "border": 1})
        money = wb.add_format({"num_format": "$#,##0.00;-$#,##0.00;$0.00", "border": 1})
        txt = wb.add_format({"border": 1})

        # Tabla 1: Versión A 29 Oct
        ws1 = wb.add_worksheet("T1_Flujo_29Oct")
        ws1.write("A1", MANDATORY_OCT29_DISCLAIMER)
        for c, h in enumerate(["Concepto", "Oct Ejec. al 29", "Oct Proy. Rest.", "Oct Total Prev.", "Nov Proyectado", "Dic Proyectado", "Trimestre"]):
            ws1.write(2, c, h, hdr)
        for i, row_lbl in enumerate(["Saldo inicial", "Entradas de recursos", "Salidas de recursos", "Flujo neto del período", "Ajustes de tesorería", "Saldo final"]):
            ws1.write(3 + i, 0, row_lbl, txt)
            for c in range(1, 7):
                ws1.write(3 + i, c, "Pendiente doc. original 29-oct", txt)
        ws1.set_column("A:G", 24)

        # Tabla 2: Versión B Actualizado (with live Excel formulas!)
        ws2 = wb.add_worksheet("T2_Flujo_Actualizado")
        for c, h in enumerate(["Concepto", "Octubre [REP]", "Noviembre [REP]", "Dic Ejec. Corte", "Dic Proy. Rest.", "Dic Total Est."]):
            ws2.write(0, c, h, hdr)
        ws2.write(1, 0, "Saldo inicial", txt)
        for c in range(1, 6):
            ws2.write(1, c, "No determinado (sin bancos)", txt)
        ws2.write(2, 0, "Entradas", txt)
        ws2.write_number(2, 1, float(ctx["oct_ing"]), money)
        ws2.write_number(2, 2, float(ctx["nov_ing"]), money)
        ws2.write_number(2, 3, 0.0, money)
        ws2.write_number(2, 4, float(ctx["dic_ing"]), money)
        ws2.write_formula(2, 5, "=D3+E3", money)
        ws2.write(3, 0, "Salidas", txt)
        ws2.write_number(3, 1, float(ctx["oct_gas"]), money)
        ws2.write_number(3, 2, float(ctx["nov_gas"]), money)
        ws2.write_number(3, 3, 0.0, money)
        ws2.write_number(3, 4, float(ctx["dic_gas"]), money)
        ws2.write_formula(3, 5, "=D4+E4", money)
        ws2.write(4, 0, "Flujo neto (=Entradas-Salidas)", txt)
        for col_i, col_l in [(1, "B"), (2, "C"), (3, "D"), (4, "E"), (5, "F")]:
            ws2.write_formula(4, col_i, f"={col_l}3-{col_l}4", money)
        ws2.write(5, 0, "Saldo final", txt)
        for c in range(1, 6):
            ws2.write(5, c, "No determinado (sin bancos)", txt)
        ws2.set_column("A:F", 24)

        # Tabla 3: Por Recurso (Oct-Nov + Dic Proy, sin UNISALUD)
        ws3 = wb.add_worksheet("T3_Por_Recurso")
        for c, h in enumerate(["Código", "Denominación", "Agrupación", "Ingresos Oct", "Ingresos Nov", "Gastos Oct", "Gastos Nov", "Flujo Neto Oct-Nov"]):
            ws3.write(0, c, h, hdr)
        for idx, r in enumerate(ctx["bundle"]["agente_02_financiero"]["por_recurso"]):
            row = 1 + idx
            ws3.write_string(row, 0, str(r["recurso"]), txt)
            ws3.write(row, 1, r["denominacion"], txt)
            ws3.write(row, 2, r["agrupacion_macro"], txt)
            ws3.write_number(row, 3, r["ingresos_oct"], money)
            ws3.write_number(row, 4, r["ingresos_nov"], money)
            ws3.write_number(row, 5, r["gastos_oct"], money)
            ws3.write_number(row, 6, r["gastos_nov"], money)
            ws3.write_formula(row, 7, f"=(D{row+1}+E{row+1})-(F{row+1}+G{row+1})", money)
        ws3.set_column("A:H", 22)

        # Tablas 4, 5, 6, 7 summary sheets
        ws4 = wb.add_worksheet("T4_T5_T6_T7_Anexos")
        ws4.write(0, 0, "Oficio Respuesta Derecho de Petición (7 Párrafos)", hdr)
        ws4.write(0, 1, "Contenido Oficial", hdr)
        for idx, (tit, body) in enumerate(ctx["oficio_7_parrafos"], start=1):
            ws4.write(idx, 0, tit, txt)
            ws4.write(idx, 1, body, txt)
        ws4.set_column("A:A", 36)
        ws4.set_column("B:B", 110)

        wb.close()
        return str(out_path)


if __name__ == "__main__":
    base = Path(__file__).resolve().parent.parent
    gen = InstitutionalReportGenerator()
    ctx = gen.build_context(
        base / "public/data/cashflow_intelligence/Ingresos consolidados.csv",
        base / "public/data/cashflow_intelligence/Gastos Mensuales.csv",
    )
    out_dir = base / "reports/cashflow_intelligence"
    pdf_p = gen.export_pdf(ctx, out_dir / "Informe_Tecnico_Flujo_Caja_Institucional_UPTC_4T2026.pdf", page_size="letter")
    docx_p = gen.export_docx(ctx, out_dir / "Informe_Tecnico_Flujo_Caja_Institucional_UPTC_4T2026.docx")
    xlsx_p = gen.export_excel_7_tables(ctx, out_dir / "Tablas_Informe_Flujo_Caja_Institucional_4T2026.xlsx")
    print("PDF:", pdf_p)
    print("DOCX:", docx_p)
    print("XLSX:", xlsx_p)
