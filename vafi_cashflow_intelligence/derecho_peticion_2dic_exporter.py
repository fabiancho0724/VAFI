"""
EXPORTADOR OFICIAL — RESPUESTA COMPLEMENTARIA AL DERECHO DE PETICIÓN (OFICIO 2 DE DICIEMBRE DE 2026)
Consejero Superior Julián Ricardo Gómez Ávila — UPTC / VAFI.

Genera archivos listos para radicación y revisión del Rector / VAFI:
  1. reports/cashflow_intelligence/Oficio_Complemento_Derecho_Peticion_2Dic2026_UPTC.docx
  2. reports/cashflow_intelligence/Oficio_Complemento_Derecho_Peticion_2Dic2026_UPTC.pdf
  3. reports/cashflow_intelligence/Anexo_Conciliacion_Num5_10_11_2Dic2026_UPTC.xlsx (con fórmulas vivas)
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
from .models import fmt_cop, fmt_cop_m

FUENTES_HABILITADAS = {"10.0", "10.1", "10.2", "10.3", "10.5", "14", "17", "18", "20", "21"}

OFICIO_CONST = {
    "caja_total_tabla2": 139_541_309_101.87,
    "conv_tabla2": 22_575_383_592.72,
    "inv_tabla2": 28_055_909_848.92,
    "deceval_tabla2": 44_186_690.00,
    "base_hab_tabla2": 88_865_828_970.23,
    "base_hab_tabla3": 88_864_805_713.23,
    "costo_lab_tabla1": 74_870_711_274.00,
    "comp3550": 15_701_043_891.00,
    "bancos_oct29": 112_486_991_250.86,
    "bancos_oct31": 129_879_989_440.92,
    "bancos_nov30": 139_484_667_136.95,
    "ppto_2027": 523_289_951_391.00,
}


def _m(v: float) -> str:
    return fmt_cop_m(Decimal(str(round(v, 2))))


def _c(v: float) -> str:
    return fmt_cop(Decimal(str(round(v, 2))))


def compute_dp_payload(res: Dict[str, Any]) -> Dict[str, Any]:
    base = res["escenarios"]["base"]
    k = base["kpis"]
    nom = base["nomina_diciembre"]
    fichas = base["fichas_22_recursos"]

    comp1 = OFICIO_CONST["base_hab_tabla2"]
    comp2 = round(sum(f["recaudo_pendiente_dic"] for f in fichas if f["recurso"] in FUENTES_HABILITADAS), 2)
    comp3_tot = OFICIO_CONST["costo_lab_tabla1"]
    comp3_ene = round(comp3_tot * 0.04, 2)
    comp3_dic = round(comp3_tot - comp3_ene, 2)
    comp4_hab = round(
        sum(max(0.0, f["pagos_pendientes_dic"] - f["nomina_dic_asignada"] * 0.96) for f in fichas if f["recurso"] in FUENTES_HABILITADAS),
        2,
    )
    neto_dic = round(comp1 + comp2 - comp3_dic - comp4_hab, 2)
    neto_int = round(comp1 + comp2 - comp3_tot - comp4_hab, 2)

    numerales = [
        (1, "Acta, informe y registro", "SATISFECHO", "Requerimiento satisfecho según confirmación expresa del oficio del 2 de diciembre de 2026."),
        (2, "Garantía financiera al 29 de octubre", "PARCIAL",
         f"La manifestación del 29-oct fue una previsión respaldada en la apropiación 2.1.1 vigente ({_m(nom['apropiacion_211_vigente'])}), "
         f"bancos globales al 29-oct ({_m(OFICIO_CONST['bancos_oct29'])}) y gestión PAC Comprobante 3550 ({_m(OFICIO_CONST['comp3550'])}, extracto 29-oct / aprobación 30-oct). "
         "Se aclara que apropiación no es efectivo ni aforo es recaudo; no existía documento independiente de flujo oct–dic a esa fecha (Numeral 16)."),
        (3, "Costo integral de nómina y separación de vencimientos", "PARCIAL",
         f"Sobre la base de Tabla 1 ({_m(comp3_tot)}; estimación prudencial VAFI {_m(nom['parametro_nomina_dic_total'])}), se separan: "
         f"(a) pagos exigibles en diciembre por {_m(comp3_dic)} (96%, nómina, prima de Navidad y prestaciones) y "
         f"(b) obligaciones causadas pagaderas en enero 2027 por {_m(comp3_ene)} (4%, aportes patronales PILA). Se descuentan {_m(nom['ya_registrado_dic_csv'])} ya registrados en dic CSV 2.1.1."),
        (4, "Apropiaciones y modificaciones laborales (2.1.1)", "PARCIAL",
         f"Apropiación 2.1.1 vigente: {_m(nom['apropiacion_211_vigente'])}; compromisos acumulados: {_m(nom['compromisos_211_acumulados'])}; "
         f"saldo disponible: {_m(nom['apropiacion_211_disponible'])}. Ajuste requerido frente a Tabla 1: {_m(max(0.0, comp3_tot - nom['apropiacion_211_disponible']))} "
         f"(o {_m(nom['necesidad_modificacion_211'])} frente a $76.000 M), sujeto a delegación CSU de cierre 2026."),
        (5, "FLUJO DE CAJA MENSUAL OCT–NOV–DIC POR FUENTE", "INCOMPLETO (SUBSANADO)",
         f"Se subsana el faltante del Anexo 5 incorporando entradas, salidas (laborales y no laborales) y saldo final de diciembre por las 22 fuentes. "
         f"Diciembre consolidado: Saldo inicial teórico {_m(k['caja_hoy_teorica'])}, Entradas proyectadas {_m(k['recaudo_pendiente_dic'])}, "
         f"Pagos proyectados {_m(k['pagos_pendientes_dic'])}, Saldo final proyectado 31-dic {_m(k['caja_proyectada_cierre'])}. Declaración de inexistencia de flujo formal al 29-oct en Numeral 16."),
        (6, "Tesorería: saldos por fuente, restringidos y comprometidos", "PARCIAL",
         f"Caja Tabla 2: {_m(OFICIO_CONST['caja_total_tabla2'])} − Convenios ({_m(OFICIO_CONST['conv_tabla2'])}) − Inversión ({_m(OFICIO_CONST['inv_tabla2'])}) − DECEVAL ({_m(OFICIO_CONST['deceval_tabla2'])}) = "
         f"{_m(comp1)} habilitados (Tabla 3: {_m(OFICIO_CONST['base_hab_tabla3'])}). Caja teórica Resumen Hoy: {_m(k['caja_hoy_teorica'])} y compromisos pendientes (C−P): {_m(k['compromisos_pendientes_pago_hoy'])}."),
        (7, "Recaudo previsto diciembre (cuantía, soporte y certeza)", "PARCIAL",
         f"No se asume recaudo del 100% del aforo pendiente. Proyección dic por backtesting Ene–Nov: {_m(k['recaudo_pendiente_dic'])} total ({_m(comp2)} en fuentes habilitadas). "
         f"El Comprobante 3550 ({_m(OFICIO_CONST['comp3550'])}) ya está en R10.0 y NO se contabiliza de nuevo ($0 en R10.0 pendiente)."),
        (8, "Dependencia de fuentes y adelanto PAC Comprobante 3550", "PARCIAL",
         f"El Comprobante 3550 ({_m(OFICIO_CONST['comp3550'])}) corresponde a reprogramación ordinaria PAC de la vigencia 2026 (no crédito ni deuda), ya incorporado en caja. "
         f"La financiación de caja de diciembre se soporta en caja compatible ({_m(nom['caja_compatible_nomina_hoy'])}), con $0 de recursos de inversión."),
        (9, "Recursos restringidos y habilitación normativa", "PARCIAL",
         f"Inversión (R12, R15 SGR Ley 2056/2020, R16.*, R40) = $0 asignado a nómina (validación VAL-09); Convenios (R33/R34 Acuerdo 060/2017) y DECEVAL excluidos de la base habilitada. "
         "Las fuentes habilitadas se sustentan en Ley 30/1992, Acuerdo 119/1997, Ley 403/1997 y Estatuto Tributario."),
        (10, "OBLIGACIONES PENDIENTES NO LABORALES E INCIDENCIA EN CAJA", "INCOMPLETO (SUBSANADO)",
         f"Compromisos pendientes de pago/ejecución al corte (C−P, Resumen Hoy): {_m(k['compromisos_pendientes_pago_hoy'])}. "
         f"Incidencia estimada de pagos no laborales exigibles en diciembre sobre fuentes habilitadas: {_m(comp4_hab)}. "
         "Sujeto a confirmación de vencimientos exactos en el auxiliar de obligaciones causadas de GOOBI."),
        (11, "CONCILIACIÓN FINANCIERA NETA DE 4 COMPONENTES", "INCOMPLETO (SUBSANADO)",
         f"[1] Saldo líquido habilitado (+{_m(comp1)}) + [2] Recaudos pend. dic fuentes habilitadas sin Comp. 3550 (+{_m(comp2)}) "
         f"− [3] Obligaciones laborales dic (−{_m(comp3_dic)} exig. dic / −{_m(comp3_tot)} total) − [4] Obligaciones no laborales dic habilitadas (−{_m(comp4_hab)}) "
         f"= RESULTADO NETO CONCILIADO: {_m(neto_dic)} (caja exigible dic) / {_m(neto_int)} (integral con aportes enero 2027)."),
        (12, "Suficiencia al 29 de octubre", "PARCIAL",
         "Se distingue la evolución favorable posterior (caja subió +$27.054 M entre 29-oct y Tabla 2) de los soportes contemporáneos disponibles el 29-oct (Informe al 30-sep + gestión PAC Comp. 3550)."),
        (13, "Variaciones posteriores (oct–nov–dic)", "PARCIAL",
         f"Bancos globales: {_m(OFICIO_CONST['bancos_oct29'])} (29-oct) → {_m(OFICIO_CONST['bancos_oct31'])} (31-oct, incluye Comp. 3550) → {_m(OFICIO_CONST['caja_total_tabla2'])} (Tabla 2). "
         f"Sobreejecución de recaudo en 9 recursos: +{_m(k['exceso_recaudo_hoy'])}. Alertas focalizadas en R10.5, R16.0 y R34 sin compensación cruzada."),
        (14, "Recursos de 2027 y otras medidas", "PARCIAL",
         f"NO se afectan apropiaciones de 2027 ({_m(OFICIO_CONST['ppto_2027'])} sin UNISALUD) ni se contemplan créditos de tesorería ni anticipos de 2027. "
         "Únicamente se tramita ante el CSU la delegación de movimientos presupuestales internos de cierre 2026."),
        (15, "Soportes originales y responsables", "PARCIAL",
         "Elaboración técnica: División Financiera / Grupos de Presupuesto y Tesorería. Validación: Vicerrectoría Administrativa y Financiera (VAFI)."),
        (16, "Formatos y declaración expresa de existencia/inexistencia", "DECLARACIÓN EXPRESA",
         "Conforme a la Ley 1755/2015 y Ley 1712/2014, se declara expresamente que NO existía un documento formal independiente de flujo mensual proyectado oct–dic por fuente suscrito al 29 de octubre de 2026. "
         "Se entrega esta reconstrucción actualizada y conciliación neta en formatos abiertos (DOCX, PDF y XLSX con fórmulas vivas)."),
    ]

    return {
        "comp1": comp1, "comp2": comp2, "comp3_tot": comp3_tot, "comp3_dic": comp3_dic,
        "comp3_ene": comp3_ene, "comp4_hab": comp4_hab, "neto_dic": neto_dic, "neto_int": neto_int,
        "numerales": numerales, "fichas": fichas, "kpis": k,
    }


def export_complement_files(base_dir: Path) -> Dict[str, str]:
    res = run_cierre_fiscal_pipeline(
        data_dir=base_dir / "public/data/cashflow_intelligence",
        reports_dir=base_dir / "reports/cashflow_intelligence",
    )
    dp = compute_dp_payload(res)
    rep = base_dir / "reports/cashflow_intelligence"
    out_docx = rep / "Oficio_Complemento_Derecho_Peticion_2Dic2026_UPTC.docx"
    out_pdf = rep / "Oficio_Complemento_Derecho_Peticion_2Dic2026_UPTC.pdf"
    out_xlsx = rep / "Anexo_Conciliacion_Num5_10_11_2Dic2026_UPTC.xlsx"

    # 1. DOCX
    d = docx.Document()
    d.add_heading("RESPUESTA COMPLEMENTARIA AL DERECHO DE PETICIÓN (OFICIO 2 DE DICIEMBRE DE 2026)", level=0)
    d.add_paragraph("Peticionario: Julián Ricardo Gómez Ávila — Designado del Presidente de la República ante el CSU UPTC")
    d.add_paragraph("Asunto: Complemento a la respuesta del 1 de diciembre respecto de la petición del 11 de noviembre de 2026; incidencia en cierre 2026 y Presupuesto 2027 ($523.289.951.391 sin UNISALUD).")

    d.add_heading("I. Conciliación Financiera Neta de 4 Componentes (Numeral 11 — Prioritario)", level=1)
    tb = d.add_table(rows=1, cols=3)
    tb.style = "Table Grid"
    tb.rows[0].cells[0].text, tb.rows[0].cells[1].text, tb.rows[0].cells[2].text = "Componente (Numeral 11)", "Valor COP", "Valor $M"
    for lbl, val in [
        ("Caja total Tabla 2 (respuesta 1-dic)", OFICIO_CONST["caja_total_tabla2"]),
        ("(-) Convenios, Inversión y DECEVAL excluidos", -(OFICIO_CONST["conv_tabla2"] + OFICIO_CONST["inv_tabla2"] + OFICIO_CONST["deceval_tabla2"])),
        ("[1] (+) Saldo líquido habilitado Tabla 2", dp["comp1"]),
        ("[2] (+) Recaudos pendientes dic habilitadas (sin Comp. 3550)", dp["comp2"]),
        ("[3A] (-) Obligaciones laborales exigibles en diciembre", -dp["comp3_dic"]),
        ("[3B] (-) Obligaciones laborales causadas venc. enero 2027", -dp["comp3_ene"]),
        ("[4] (-) Demás obligaciones exigibles no laborales dic (habilitadas)", -dp["comp4_hab"]),
        ("= RESULTADO NETO CONCILIADO (CAJA EXIGIBLE DIC)", dp["neto_dic"]),
        ("= RESULTADO NETO CONCILIADO INTEGRAL (INCL. ENERO)", dp["neto_int"]),
    ]:
        r = tb.add_row().cells
        r[0].text, r[1].text, r[2].text = lbl, _c(val), _m(val)

    d.add_heading("II. Respuesta Individual a los 16 Numerales (Énfasis en Numerales 5, 10 y 11)", level=1)
    for num, tit, est, txt in dp["numerales"]:
        d.add_heading(f"Numeral {num}. {tit} [{est}]", level=2)
        d.add_paragraph(txt)

    d.add_heading("III. Incidencia en Presupuesto 2027 ($523.289.951.391, Art. 9) y Delegación Cierre 2026", level=1)
    d.add_paragraph(
        f"El proyecto de presupuesto 2027 ({_c(OFICIO_CONST['ppto_2027'])}, sin UNISALUD) no financia obligaciones de 2026. "
        f"Para efectos de su artículo 9 (incorporación de excedentes financieros en enero–febrero de 2027), se distingue expresamente "
        f"entre la caja proyectada al 31-dic ({_m(dp['kpis']['caja_proyectada_cierre'])}), el rezago presupuestal total ({_m(dp['kpis']['rezago_total_cierre'])}) "
        f"y la disponibilidad neta post-rezago ({_m(dp['kpis']['disp_neta_post_rezago'])})."
    )
    d.save(str(out_docx))

    # 2. PDF
    pdf = SimpleDocTemplate(str(out_pdf), pagesize=letter, leftMargin=1.6 * cm, rightMargin=1.6 * cm, topMargin=1.6 * cm, bottomMargin=1.6 * cm)
    st = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=st["Heading1"], fontSize=13, textColor=colors.HexColor("#0f172a"), spaceAfter=6)
    h2 = ParagraphStyle("H2", parent=st["Heading2"], fontSize=10, textColor=colors.HexColor("#1e3a8a"), spaceBefore=8, spaceAfter=3)
    bd = ParagraphStyle("BD", parent=st["BodyText"], fontSize=8.5, leading=11.8)
    story: List[Any] = [
        Paragraph("UPTC — RESPUESTA COMPLEMENTARIA AL DERECHO DE PETICIÓN (OFICIO 2 DE DICIEMBRE DE 2026)", h1),
        Paragraph("Peticionario: Julián Ricardo Gómez Ávila (Designado Presidente de la República ante el CSU). Complemento exclusivo sobre puntos pendientes (Numerales 5, 10, 11 y parciales) e incidencia en Presupuesto 2027.", bd),
        Spacer(1, 6),
        Paragraph("I. Conciliación Financiera Neta de 4 Componentes (Numeral 11)", h2),
    ]
    t11 = [
        ["Componente (Numeral 11)", "Valor $M"],
        ["[1] (+) Saldo líquido habilitado Tabla 2 (descontados Conv/Inv/DECEVAL)", _m(dp["comp1"])],
        ["[2] (+) Recaudos pendientes dic habilitadas (excl. Comp. 3550 $15.701 M)", _m(dp["comp2"])],
        ["[3A] (-) Obligaciones laborales exigibles en diciembre", f"-{_m(dp['comp3_dic'])}"],
        ["[3B] (-) Obligaciones laborales causadas venc. enero 2027", f"-{_m(dp['comp3_ene'])}"],
        ["[4] (-) Obligaciones no laborales exigibles dic (habilitadas)", f"-{_m(dp['comp4_hab'])}"],
        ["= RESULTADO NETO CONCILIADO (CAJA EXIGIBLE DIC)", _m(dp["neto_dic"])],
        ["= RESULTADO NETO CONCILIADO INTEGRAL (INCL. ENERO)", _m(dp["neto_int"])],
    ]
    tbl = Table(t11, colWidths=[13.8 * cm, 4.2 * cm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#cbd5e1")),
        ("ALIGN", (1, 1), (1, -1), "RIGHT"),
        ("BACKGROUND", (0, -2), (-1, -1), colors.HexColor("#fef3c7")),
    ]))
    story.append(tbl)
    story.append(Spacer(1, 6))
    story.append(Paragraph("II. Respuesta a los 16 Numerales del Oficio del 2 de Diciembre", h2))
    for num, tit, est, txt in dp["numerales"]:
        story.append(Paragraph(f"<b>Numeral {num}. {tit} [{est}]:</b> {txt}", bd))
        story.append(Spacer(1, 3))
    pdf.build(story)

    # 3. XLSX con fórmulas vivas
    wb = xlsxwriter.Workbook(str(out_xlsx))
    hdr = wb.add_format({"bold": True, "bg_color": "#0F172A", "font_color": "#FFFFFF", "border": 1})
    cop = wb.add_format({"num_format": "#,##0", "border": 1})
    tot = wb.add_format({"bold": True, "bg_color": "#FEF3C7", "num_format": "#,##0", "border": 1})
    txt = wb.add_format({"border": 1})

    ws1 = wb.add_worksheet("Num11_Conciliacion_4Comp")
    ws1.write(0, 0, "Componente Numeral 11", hdr)
    ws1.write(0, 1, "Valor COP", hdr)
    ws1.write(1, 0, "Caja Total Tabla 2", txt); ws1.write_number(1, 1, OFICIO_CONST["caja_total_tabla2"], cop)
    ws1.write(2, 0, "(-) Convenios excluidos", txt); ws1.write_number(2, 1, -OFICIO_CONST["conv_tabla2"], cop)
    ws1.write(3, 0, "(-) Inversión excluida", txt); ws1.write_number(3, 1, -OFICIO_CONST["inv_tabla2"], cop)
    ws1.write(4, 0, "(-) DECEVAL no disponible", txt); ws1.write_number(4, 1, -OFICIO_CONST["deceval_tabla2"], cop)
    ws1.write(5, 0, "[1] Saldo líquido habilitado (F)", hdr); ws1.write_formula(5, 1, "=SUM(B2:B5)", tot, dp["comp1"])
    ws1.write(6, 0, "[2] (+) Recaudos pend. dic habilitadas (sin 3550)", txt); ws1.write_number(6, 1, dp["comp2"], cop)
    ws1.write(7, 0, "[3A] (-) Obligaciones laborales exigibles dic", txt); ws1.write_number(7, 1, -dp["comp3_dic"], cop)
    ws1.write(8, 0, "[3B] (-) Obligaciones laborales venc. enero 2027", txt); ws1.write_number(8, 1, -dp["comp3_ene"], cop)
    ws1.write(9, 0, "[4] (-) Obligaciones no laborales dic (habilitadas)", txt); ws1.write_number(9, 1, -dp["comp4_hab"], cop)
    ws1.write(10, 0, "= RESULTADO NETO CONCILIADO CAJA DIC (F)", hdr); ws1.write_formula(10, 1, "=B6+B7+B8+B10", tot, dp["neto_dic"])
    ws1.write(11, 0, "= RESULTADO NETO CONCILIADO INTEGRAL (F)", hdr); ws1.write_formula(11, 1, "=B6+B7+B8+B9+B10", tot, dp["neto_int"])

    ws2 = wb.add_worksheet("Num5_y_10_Por_Fuente")
    h2 = ["Recurso", "Fuente", "Habilitada", "Caja Hoy (Dic Ini)", "Entradas Dic Proy", "Salidas Lab. Dic", "Salidas No Lab. Dic", "Caja Final 31-Dic (F)", "Comp. Pend. Hoy (C-P)", "Rezago Cierre"]
    for c, h in enumerate(h2):
        ws2.write(0, c, h, hdr)
    for idx, f in enumerate(dp["fichas"], start=1):
        r = idx + 1
        sal_lab = round(f["nomina_dic_asignada"] * 0.96, 2)
        sal_nolab = round(max(0.0, f["pagos_pendientes_dic"] - sal_lab), 2)
        ws2.write(idx, 0, f["recurso"], txt)
        ws2.write(idx, 1, f["nombre"], txt)
        ws2.write(idx, 2, "SI" if f["recurso"] in FUENTES_HABILITADAS else "NO", txt)
        ws2.write_number(idx, 3, f["caja_hoy_teorica"], cop)
        ws2.write_number(idx, 4, f["recaudo_pendiente_dic"], cop)
        ws2.write_number(idx, 5, sal_lab, cop)
        ws2.write_number(idx, 6, sal_nolab, cop)
        ws2.write_formula(idx, 7, f"=D{r}+E{r}-F{r}-G{r}", cop, f["caja_proyectada_cierre"])
        ws2.write_number(idx, 8, f["compromisos_pend_pago_hoy"], cop)
        ws2.write_number(idx, 9, f["rezago_total_cierre"], cop)

    ws3 = wb.add_worksheet("Matriz_16_Numerales")
    for c, h in enumerate(["Numeral", "Título", "Estado Oficio 2-Dic", "Respuesta Complementaria"]):
        ws3.write(0, c, h, hdr)
    for idx, (num, tit, est, desc) in enumerate(dp["numerales"], start=1):
        ws3.write_number(idx, 0, num, txt)
        ws3.write(idx, 1, tit, txt)
        ws3.write(idx, 2, est, txt)
        ws3.write(idx, 3, desc, txt)

    wb.close()
    return {"docx": str(out_docx), "pdf": str(out_pdf), "xlsx": str(out_xlsx)}


if __name__ == "__main__":
    paths = export_complement_files(Path(__file__).resolve().parent.parent)
    for k, v in paths.items():
        print(f"GENERATED [{k}]: {v}")
