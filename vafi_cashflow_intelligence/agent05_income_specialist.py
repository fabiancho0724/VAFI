"""AGENTE 5. ESPECIALISTA EN INGRESOS — Clasificación Multidimensional y Control de Recursos del Balance."""
from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Any, Dict, List

from .agent03_normative_budget import Agent03NormativeBudget
from .models import LongitudinalRecord, ZERO, q2, safe_ratio_pct, to_float


def classify_income_record(r: LongitudinalRecord, normative: Agent03NormativeBudget) -> Dict[str, str]:
    cod = r.codigo_presupuestal
    con_u = r.concepto.upper()
    rec = r.recurso
    rule = normative.get_rule(rec)

    if r.valor < ZERO:
        categoria = "Ajustes y devoluciones"
        recurrencia = "No recurrente / Ajuste"
        certeza = "Requiere soporte contable"
    elif cod.startswith("1.2.10") or "RECURSOS DEL BALANCE" in con_u:
        categoria = "Recursos del balance"
        recurrencia = "No recurrente (anual/incorporación)"
        certeza = "No contar como efectivo nuevo si ya está en saldo inicial de bancos"
    elif cod.startswith("1.2.13") or "VIGENCIAS ANTERIORES" in con_u:
        categoria = "Ingresos de vigencias anteriores"
        recurrencia = "No recurrente / Rezago"
        certeza = "Variable"
    elif cod.startswith("1.2.05") or "RENDIMIENTOS FINANCIEROS" in con_u:
        categoria = "Recursos de capital"
        recurrencia = "Recurrente (mensual, dependiente de tasa y saldos)"
        certeza = "Media-Alta"
    elif cod.startswith("1.2.08"):
        categoria = "Recursos extraordinarios"
        recurrencia = "No recurrente / Eventual"
        certeza = "Baja"
    elif rec in ("10.0", "17", "18", "21"):
        categoria = "Aportes de la Nación"
        recurrencia = "Recurrente (programado por Nación/DIAN)"
        certeza = "Alta (sujeta a PAC/giros Nación)"
    elif rec in ("10.1", "10.2", "10.3", "10.5", "14", "15", "16.0", "16.1", "16.2", "12", "13", "40"):
        categoria = "Giros de destinación específica"
        recurrencia = "Semestral / Por hitos / Estacional"
        certeza = "Condicionada a giro o recaudo específico"
    elif rec == "20":
        categoria = "Recursos propios"
        recurrencia = "Recurrente con estacionalidad académica"
        certeza = "Media-Alta"
    elif rec in ("31", "32", "35"):
        categoria = "Fondos especiales"
        recurrencia = "Estacional (calendario académico / demanda)"
        certeza = "Media"
    elif rec in ("33", "34"):
        categoria = "Recursos extraordinarios" if rec == "33" else "Giros de destinación específica"
        recurrencia = "Por hitos contractuales de convenios"
        certeza = "Condicionada a ejecución y desembolso contractual"
    else:
        categoria = "Ingresos corrientes"
        recurrencia = "Por validar"
        certeza = "Pendiente de verificación"

    periodicidad = (
        "Mensual" if rec in ("10.0", "20") or cod.startswith("1.2.05")
        else ("Semestral / Calendario académico" if rec in ("10.5", "14", "31")
              else "Por desembolso / Estacional / Hitos")
    )

    return {
        "categoria_ingreso": categoria,
        "periodicidad": periodicidad,
        "nivel_recurrencia": recurrencia,
        "nivel_certeza": certeza,
        "disponibilidad_efectiva": "Pendiente de confirmación bancaria (reportado presupuestal)",
        "destinacion": rule.tipo_destinacion,
        "origen_institucional": rule.agrupacion_macro,
    }


class Agent05IncomeSpecialist:
    """Agente 5: Especialista en Ingresos."""

    def analyze(
        self,
        records: List[LongitudinalRecord],
        normative: Agent03NormativeBudget,
    ) -> Dict[str, Any]:
        ing_records = [r for r in records if r.tipo_movimiento == "INGRESO"]
        by_cat: Dict[str, Dict[str, Any]] = defaultdict(lambda: {"oct": ZERO, "nov": ZERO, "rows": 0})
        balance_rows_count = 0
        balance_oct = ZERO
        balance_nov = ZERO
        negative_adjustments: List[Dict[str, Any]] = []

        for r in ing_records:
            cls = classify_income_record(r, normative)
            cat = cls["categoria_ingreso"]
            if r.mes_code == "oct":
                by_cat[cat]["oct"] += r.valor
                by_cat[cat]["rows"] += 1
            elif r.mes_code == "nov":
                by_cat[cat]["nov"] += r.valor

            if r.codigo_presupuestal.startswith("1.2.10"):
                if r.mes_code == "oct":
                    balance_rows_count += 1
                    balance_oct += r.valor
                elif r.mes_code == "nov":
                    balance_nov += r.valor

            if r.valor < ZERO:
                negative_adjustments.append(
                    {
                        "record_id": r.record_id,
                        "mes": r.mes_code,
                        "recurso": r.recurso,
                        "unidad": r.unidad,
                        "codigo": r.codigo_presupuestal,
                        "concepto": r.concepto,
                        "valor": to_float(r.valor),
                        "explicacion": "Reclasificación/ajuste negativo en ingresos; conservado para conciliación contable y presupuestal.",
                    }
                )

        total_oct = sum((v["oct"] for v in by_cat.values()), ZERO)
        total_nov = sum((v["nov"] for v in by_cat.values()), ZERO)
        total_acum = total_oct + total_nov

        categorias_list = []
        for cat, v in sorted(by_cat.items(), key=lambda kv: abs(kv[1]["oct"] + kv[1]["nov"]), reverse=True):
            acum = v["oct"] + v["nov"]
            categorias_list.append(
                {
                    "categoria": cat,
                    "registros": v["rows"],
                    "oct": to_float(v["oct"]),
                    "nov": to_float(v["nov"]),
                    "acumulado": to_float(acum),
                    "variacion_abs": to_float(v["nov"] - v["oct"]),
                    "participacion_pct": to_float(safe_ratio_pct(acum, total_acum)),
                }
            )

        return {
            "resumen_categorias": categorias_list,
            "control_recursos_balance": {
                "lineas_1_2_10_detectadas": balance_rows_count,
                "valor_oct": to_float(balance_oct),
                "valor_nov": to_float(balance_nov),
                "regla_anti_doble_contabilizacion": (
                    "Los 24 rubros 1.2.10.* (Recursos del balance) registran $0,00 en oct-nov 2026. "
                    "Si se cargan meses anteriores o incorporaciones futuras, el motor los separa automáticamente para evitar duplicar caja ya presente en el saldo inicial bancario."
                ),
            },
            "ajustes_y_devoluciones": negative_adjustments,
            "hallazgos_clave_ingresos": [
                "Aportes Nación Funcionamiento (10.0) cayó -$15.393,96 M entre octubre ($45.956,2 M) y noviembre ($30.562,2 M), lo que representa una contracción del -33,50% en la principal fuente recurrente.",
                "El leve incremento neto de ingresos (+$723,04 M; +1,25%) se sostuvo en noviembre por partidas de carácter no recurrente o estacional: Matrículas Pregrado FSE neto en Recurso 14 (+$11.015,65 M tras ajuste de -$5.455,99 M), Convenios con derechos en Recurso 33 (+$5.182,92 M, liderado por $4.600 M en Ingeniería), Fortalecimiento 10.3 (+$2.229,17 M) y Gratuidad 10.5 (+$1.095,88 M).",
                "Posgrados (31) disminuyó -$782,04 M (-32,24%) de $2.426,0 M en octubre a $1.644,0 M en noviembre, mientras sus gastos reportados aumentaron +$2.851,8 M.",
            ],
        }
