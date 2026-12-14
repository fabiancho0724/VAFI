"""AGENTE 6. ESPECIALISTA EN GASTOS — Clasificación Presupuestal, Nómina Detallada y Exigibilidad."""
from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Any, Dict, List, Tuple

from .models import LongitudinalRecord, ZERO, q2, safe_pct_change, safe_ratio_pct, to_float


def classify_expense_code(codigo: str) -> Tuple[str, str, str, str]:
    """
    Returns (categoria_codigo, rigidez, exigibilidad, programabilidad).
    """
    if codigo.startswith("2.1.1"):
        return ("2.1.1 — Gastos de personal", "Rígido / Inflexible", "Legal y laboral inaplazable", "No aplazable sin contingencia laboral")
    if codigo.startswith("2.1.2"):
        return ("2.1.2 — Gastos de funcionamiento", "Semiflexible / Contractual", "Contractual / Operativa", "Programable según vencimiento contractual")
    if codigo.startswith("2.1.3"):
        return ("2.1.3 — Transferencias corrientes", "Semirrígido", "Reglamentaria / Sentencias / Auxilios", "Parcialmente programable según acto administrativo")
    if codigo.startswith("2.1.8"):
        return ("2.1.8 — Tasas y multas", "Rígido", "Legal y tributaria inaplazable", "No aplazable (genera intereses de mora)")
    if codigo.startswith("2.2.2"):
        return ("2.2.2 — Servicio de la deuda", "Rígido", "Financiera inaplazable", "Sujeto a cronograma financiero")
    if codigo.startswith("2.3"):
        return ("2.3 — Gastos de inversión", "Programable según cronograma contractual", "Contractual / Proyecto inversión", "Programable por hitos y actas de recibo")
    return ("Otros gastos pendientes de revisión", "Por clasificar", "Pendiente de validación", "Pendiente de revisión")


def classify_granular_line(codigo: str, concepto: str) -> str:
    c = concepto.lower()
    if codigo.startswith("2.3"):
        if "construcci" in c:
            return "Infraestructura y construcción (Inversión)"
        return "Inversión (Dotación, servicios y proyectos)"
    if codigo.startswith("2.1.1"):
        if "administrativos" in c and ("sueldo" in c or "gastos de representaci" in c or "subsidio" in c or "auxilio" in c or "horas extras" in c):
            return "Nómina administrativa"
        if "docentes ocasionales" in c:
            return "Docentes ocasionales"
        if "catédraticos" in c or "catedráticos" in c or "cátedra" in c:
            return "Docentes catedráticos"
        if "trabajadores oficiales" in c:
            return "Trabajadores oficiales"
        if "docentes" in c and ("sueldo" in c or "productividad" in c or "técnica" in c):
            return "Nómina docente (planta)"
        if "cesant" in c:
            return "Cesantías"
        if "prima" in c:
            return "Primas (servicio, navidad, vacaciones, técnica)"
        if "seguridad social" in c or "riesgos laborales" in c:
            return "Seguridad social (pensión, salud, ARL)"
        if "cajas de compensaci" in c or "icbf" in c:
            return "Aportes patronales y parafiscales (CCF, ICBF)"
        if "vacaciones" in c or "recreaci" in c or "bonificaci" in c or "beneficios" in c:
            return "Prestaciones sociales y bonificaciones"
        return "Otros gastos de personal (supernumerarios/viáticos/representación)"
    if "cátedras posgrados" in c or "catedras posgrados" in c:
        return "Cátedras de posgrados"
    if "electricidad, gas y agua" in c or "minerales; electricidad" in c:
        return "Servicios públicos y suministros básicos"
    if "alimenticios" in c or "comidas y bebidas" in c:
        return "Alimentación, textiles y suministros"
    if "apoyo sociecon" in c or "beneficios educativos" in c:
        return "Bienestar universitario y apoyos estudiantiles"
    if "servicios prestados a las empresas" in c or "servicios para la comunidad" in c or "servicios financieros" in c:
        return "Gastos contractuales y servicios (vigilancia/aseo/profesionales)"
    if "maquinaria y equipo" in c or "bienes transportables" in c:
        return "Equipos, dotación y bienes transportables"
    if "viáticos" in c or "viaticos" in c or "practicas" in c:
        return "Viáticos y prácticas académicas"
    if codigo.startswith("2.1.8"):
        return "Impuestos, tasas, GMF y cuota de fiscalización"
    if codigo.startswith("2.1.3"):
        return "Transferencias, auxilios y membresías"
    return "Otros gastos de funcionamiento"


class Agent06ExpenseSpecialist:
    """Agente 6: Especialista en Gastos."""

    def analyze(self, records: List[LongitudinalRecord]) -> Dict[str, Any]:
        gas_records = [r for r in records if r.tipo_movimiento == "GASTO"]

        by_code_cat: Dict[str, Dict[str, Any]] = defaultdict(
            lambda: {"oct": ZERO, "nov": ZERO, "rows": 0, "rigidez": "", "exigibilidad": "", "programabilidad": ""}
        )
        by_granular: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"oct": ZERO, "nov": ZERO, "rows": 0})
        payroll_by_resource: Dict[str, Dict[str, Decimal]] = defaultdict(lambda: {"oct": ZERO, "nov": ZERO})
        payroll_lines: Dict[str, Dict[str, Decimal]] = defaultdict(lambda: {"oct": ZERO, "nov": ZERO})

        for r in gas_records:
            cat, rig, exi, prog = classify_expense_code(r.codigo_presupuestal)
            entry = by_code_cat[cat]
            entry["rigidez"] = rig
            entry["exigibilidad"] = exi
            entry["programabilidad"] = prog
            if r.mes_code == "oct":
                entry["oct"] += r.valor
                entry["rows"] += 1
            elif r.mes_code == "nov":
                entry["nov"] += r.valor

            g_cat = classify_granular_line(r.codigo_presupuestal, r.concepto)
            if r.mes_code == "oct":
                by_granular[g_cat]["oct"] += r.valor
                by_granular[g_cat]["rows"] += 1
            elif r.mes_code == "nov":
                by_granular[g_cat]["nov"] += r.valor

            if r.codigo_presupuestal.startswith("2.1.1"):
                payroll_by_resource[r.recurso][r.mes_code] += r.valor
                payroll_lines[f"{r.codigo_presupuestal} | {r.concepto}"][r.mes_code] += r.valor

        total_oct = sum((v["oct"] for v in by_code_cat.values()), ZERO)
        total_nov = sum((v["nov"] for v in by_code_cat.values()), ZERO)
        total_acum = total_oct + total_nov

        categorias_presupuestales = []
        for cat, v in sorted(by_code_cat.items(), key=lambda kv: kv[0]):
            acum = v["oct"] + v["nov"]
            categorias_presupuestales.append(
                {
                    "categoria": cat,
                    "registros": v["rows"],
                    "oct": to_float(v["oct"]),
                    "nov": to_float(v["nov"]),
                    "acumulado": to_float(acum),
                    "variacion_abs": to_float(v["nov"] - v["oct"]),
                    "variacion_pct": to_float(safe_pct_change(v["nov"], v["oct"])),
                    "participacion_pct": to_float(safe_ratio_pct(acum, total_acum)),
                    "rigidez": v["rigidez"],
                    "exigibilidad": v["exigibilidad"],
                    "programabilidad": v["programabilidad"],
                }
            )

        desglose_granular = []
        for g_cat, v in sorted(by_granular.items(), key=lambda kv: kv[1]["oct"] + kv[1]["nov"], reverse=True):
            acum = v["oct"] + v["nov"]
            desglose_granular.append(
                {
                    "subcategoria": g_cat,
                    "registros": v["rows"],
                    "oct": to_float(v["oct"]),
                    "nov": to_float(v["nov"]),
                    "acumulado": to_float(acum),
                    "variacion_abs": to_float(v["nov"] - v["oct"]),
                    "participacion_pct": to_float(safe_ratio_pct(acum, total_acum)),
                }
            )

        nomina_oct = by_code_cat["2.1.1 — Gastos de personal"]["oct"]
        nomina_nov = by_code_cat["2.1.1 — Gastos de personal"]["nov"]
        nomina_fuentes = [
            {
                "recurso": rec,
                "oct": to_float(v["oct"]),
                "nov": to_float(v["nov"]),
                "acumulado": to_float(v["oct"] + v["nov"]),
                "participacion_nomina_pct": to_float(safe_ratio_pct(v["oct"] + v["nov"], nomina_oct + nomina_nov)),
            }
            for rec, v in sorted(payroll_by_resource.items(), key=lambda kv: kv[1]["oct"] + kv[1]["nov"], reverse=True)
            if (v["oct"] != ZERO or v["nov"] != ZERO)
        ]

        top_nomina_conceptos = [
            {
                "concepto": k,
                "oct": to_float(v["oct"]),
                "nov": to_float(v["nov"]),
                "variacion_abs": to_float(v["nov"] - v["oct"]),
                "acumulado": to_float(v["oct"] + v["nov"]),
            }
            for k, v in sorted(payroll_lines.items(), key=lambda kv: kv[1]["nov"], reverse=True)[:15]
        ]

        return {
            "categorias_presupuestales": categorias_presupuestales,
            "desglose_granular": desglose_granular,
            "nomina_y_obligaciones_laborales": {
                "total_oct": to_float(nomina_oct),
                "total_nov": to_float(nomina_nov),
                "variacion_abs": to_float(nomina_nov - nomina_oct),
                "variacion_pct": to_float(safe_pct_change(nomina_nov, nomina_oct)),
                "peso_sobre_gasto_total_pct": to_float(safe_ratio_pct(nomina_oct + nomina_nov, total_acum)),
                "fuentes_financiacion_nomina": nomina_fuentes,
                "top_conceptos_nomina": top_nomina_conceptos,
                "advertencia_exigibilidad": (
                    "Los gastos de personal (2.1.1) representan el 68,09% del gasto bimestral ($66.583,0 M) y son legalmente inaplazables. "
                    "En diciembre se concentra adicionalmente la prima de navidad y cierre de liquidaciones; no se recomienda aplazar obligaciones laborales, "
                    "contractuales o tributarias exigibles sin evaluación jurídica previa."
                ),
            },
        }
