"""AGENTE 4. CIENCIA DE DATOS Y ESTADÍSTICA — Estadística Descriptiva, Descomposición y Guardrail Metodológico."""
from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from statistics import median
from typing import Any, Dict, List

from .models import LongitudinalRecord, ZERO, q2, safe_ratio_pct, to_float


def _descriptive_stats(values: List[Decimal]) -> Dict[str, Any]:
    nonzero = sorted(v for v in values if v != ZERO)
    if not nonzero:
        return {"n_total": len(values), "n_activos": 0, "media": None, "mediana": None, "p25": None, "p75": None, "min": None, "max": None, "iqr_outliers": 0}
    n = len(nonzero)
    mean_v = sum(nonzero, ZERO) / Decimal(n)
    med_v = Decimal(str(median([float(x) for x in nonzero])))
    p25 = nonzero[max(0, int(0.25 * (n - 1)))]
    p75 = nonzero[min(n - 1, int(0.75 * (n - 1)))]
    iqr = p75 - p25
    upper_fence = p75 + Decimal("1.5") * iqr
    lower_fence = p25 - Decimal("1.5") * iqr
    outliers = [x for x in nonzero if x > upper_fence or x < lower_fence]
    return {
        "n_total": len(values),
        "n_activos": n,
        "media": to_float(mean_v),
        "mediana": to_float(med_v),
        "p25": to_float(p25),
        "p75": to_float(p75),
        "min": to_float(nonzero[0]),
        "max": to_float(nonzero[-1]),
        "iqr_upper_fence": to_float(upper_fence),
        "iqr_outliers_count": len(outliers),
    }


class Agent04DataScience:
    """Agente 4: Ciencia de Datos y Estadística."""

    def analyze(self, records: List[LongitudinalRecord]) -> Dict[str, Any]:
        months = sorted({r.mes_code for r in records})
        n_periods = len(months)

        ing_vals = [r.valor for r in records if r.tipo_movimiento == "INGRESO"]
        gas_vals = [r.valor for r in records if r.tipo_movimiento == "GASTO"]

        # Exact contribution decomposition Oct -> Nov by Resource & by Concept
        def decompose_variation(tipo: str) -> Dict[str, Any]:
            by_rec: Dict[str, Dict[str, Decimal]] = defaultdict(lambda: {"oct": ZERO, "nov": ZERO})
            by_con: Dict[str, Dict[str, Decimal]] = defaultdict(lambda: {"oct": ZERO, "nov": ZERO})
            tot_oct = ZERO
            tot_nov = ZERO
            for r in records:
                if r.tipo_movimiento != tipo:
                    continue
                if r.mes_code == "oct":
                    tot_oct += r.valor
                    by_rec[r.recurso]["oct"] += r.valor
                    by_con[f"{r.codigo_presupuestal} | {r.concepto}"]["oct"] += r.valor
                elif r.mes_code == "nov":
                    tot_nov += r.valor
                    by_rec[r.recurso]["nov"] += r.valor
                    by_con[f"{r.codigo_presupuestal} | {r.concepto}"]["nov"] += r.valor

            total_var = tot_nov - tot_oct

            def build_drivers(bucket: Dict[str, Dict[str, Decimal]], top_n: int = 10):
                rows = []
                for k, v in bucket.items():
                    diff = v["nov"] - v["oct"]
                    contrib = safe_ratio_pct(diff, total_var) if total_var != ZERO else None
                    rows.append(
                        {
                            "clave": k,
                            "oct": to_float(v["oct"]),
                            "nov": to_float(v["nov"]),
                            "variacion_abs": to_float(diff),
                            "contribucion_variacion_total_pct": to_float(contrib),
                        }
                    )
                inc = sorted([x for x in rows if x["variacion_abs"] > 0], key=lambda x: x["variacion_abs"], reverse=True)[:top_n]
                red = sorted([x for x in rows if x["variacion_abs"] < 0], key=lambda x: x["variacion_abs"])[:top_n]
                return {"mayores_incrementos": inc, "mayores_reducciones": red}

            return {
                "total_oct": to_float(tot_oct),
                "total_nov": to_float(tot_nov),
                "variacion_total": to_float(total_var),
                "por_recurso": build_drivers(by_rec, 10),
                "por_concepto": build_drivers(by_con, 12),
            }

        # Outlier detection (Top extreme single movements)
        def top_outliers(tipo: str, limit: int = 10):
            items = [r for r in records if r.tipo_movimiento == tipo and r.valor != ZERO]
            return [
                {
                    "record_id": r.record_id,
                    "mes": r.mes_code,
                    "recurso": r.recurso,
                    "unidad": r.unidad,
                    "codigo": r.codigo_presupuestal,
                    "concepto": r.concepto,
                    "valor": to_float(r.valor),
                    "es_negativo": r.es_negativo,
                }
                for r in sorted(items, key=lambda x: abs(x.valor), reverse=True)[:limit]
            ]

        model_eligibility = {
            "observaciones_temporales_disponibles": n_periods,
            "registros_transaccionales_ingresos": len([r for r in records if r.tipo_movimiento == "INGRESO"]) // max(1, n_periods),
            "registros_transaccionales_gastos": len([r for r in records if r.tipo_movimiento == "GASTO"]) // max(1, n_periods),
            "modelos_habilitados": [
                "Escenarios determinísticos parametrizados",
                "Promedios simples bimestrales",
                "Descomposición exacta de variaciones (contribución porcentual)",
                "Pruebas determinísticas de sensibilidad y estrés (±5%, ±10%, ±15%, ±20%)",
            ],
            "modelos_bloqueados_por_insuficiencia_historica": [
                "ARIMA / SARIMA (requiere mínimo 24-36 observaciones mensuales)",
                "Prophet / Holt-Winters estacional (requiere mínimo 24 meses para 2 ciclos anuales)",
                "Redes neuronales / LSTM (sobreajuste extremo con n=2 períodos)",
                "Intervalos de confianza paramétricos inferenciales",
            ],
            "nota_rigor_estadistico": (
                f"Se cuenta únicamente con n={n_periods} períodos mensuales observados (octubre y noviembre de 2026). "
                "La existencia de 260 filas de ingresos y 1.965 filas de gastos representa granularidad transversal (cross-sectional), "
                "NO profundidad temporal. Cualquier extrapolación econométrica o p-valor sería metodológicamente inválido. "
                "Las variaciones detectadas muestran asociación o coincidencia temporal y no implican causalidad automática."
            ),
        }

        return {
            "estadistica_descriptiva": {
                "ingresos": _descriptive_stats(ing_vals),
                "gastos": _descriptive_stats(gas_vals),
            },
            "descomposicion_variaciones": {
                "ingresos": decompose_variation("INGRESO"),
                "gastos": decompose_variation("GASTO"),
            },
            "valores_atipicos_principales": {
                "ingresos": top_outliers("INGRESO", 10),
                "gastos": top_outliers("GASTO", 12),
            },
            "elegibilidad_modelado": model_eligibility,
        }
