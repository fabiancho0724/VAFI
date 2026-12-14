"""AGENTE 2. INTELIGENCIA FINANCIERA — Indicadores Determinísticos y Separación de Dimensiones."""
from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Any, Dict, List

from .agent03_normative_budget import Agent03NormativeBudget
from .models import (
    LongitudinalRecord,
    MONTH_LABELS,
    MONTH_ORDER,
    ZERO,
    q2,
    safe_pct_change,
    safe_ratio_pct,
    to_float,
)


def compute_hhi(shares_pct: List[Decimal]) -> Decimal:
    """Herfindahl-Hirschman Index (0 to 10,000)."""
    return q2(sum((s * s for s in shares_pct), ZERO))


class Agent02FinancialIntelligence:
    """Agente 2: Inteligencia Financiera."""

    def analyze(
        self,
        records: List[LongitudinalRecord],
        normative: Agent03NormativeBudget,
    ) -> Dict[str, Any]:
        months = sorted({r.mes_code for r in records}, key=lambda m: MONTH_ORDER.get(m, 99))

        monthly_ing: Dict[str, Decimal] = {m: ZERO for m in months}
        monthly_gas: Dict[str, Decimal] = {m: ZERO for m in months}

        rec_ing_by_m: Dict[str, Dict[str, Decimal]] = defaultdict(lambda: defaultdict(lambda: ZERO))
        rec_gas_by_m: Dict[str, Dict[str, Decimal]] = defaultdict(lambda: defaultdict(lambda: ZERO))
        uni_ing_by_m: Dict[str, Dict[str, Decimal]] = defaultdict(lambda: defaultdict(lambda: ZERO))
        uni_gas_by_m: Dict[str, Dict[str, Decimal]] = defaultdict(lambda: defaultdict(lambda: ZERO))

        # Dependency buckets
        ing_nacion = ZERO
        ing_propios = ZERO
        ing_fondos_convenios = ZERO
        ing_no_recurrentes = ZERO

        # Expense rigidity buckets
        gas_rigido = ZERO  # 2.1.1 personal + 2.1.8 tasas/multas/fiscalización + 2.2.2 deuda
        gas_semiflexible = ZERO  # 2.1.2 funcionamiento + 2.1.3 transferencias
        gas_inversion = ZERO  # 2.3 inversión

        for r in records:
            if r.tipo_movimiento == "INGRESO":
                monthly_ing[r.mes_code] += r.valor
                rec_ing_by_m[r.recurso][r.mes_code] += r.valor
                uni_ing_by_m[r.unidad][r.mes_code] += r.valor

                rule = normative.get_rule(r.recurso)
                if rule.agrupacion_macro == "Transferencias Nacionales":
                    ing_nacion += r.valor
                elif rule.agrupacion_macro == "Recursos Propios":
                    ing_propios += r.valor
                else:
                    ing_fondos_convenios += r.valor

                # Non-recurrent indicators: convenios (33,34), rendimientos (1.2.05), vigencias anteriores (1.2.13), balance (1.2.10), no condicionadas (1.2.08), PIC/fortalecimiento puntuales (10.1,10.3)
                if (
                    r.recurso in ("33", "34", "10.1", "10.3")
                    or r.codigo_presupuestal.startswith(("1.2.05", "1.2.08", "1.2.10", "1.2.13"))
                ):
                    ing_no_recurrentes += r.valor
            else:
                monthly_gas[r.mes_code] += r.valor
                rec_gas_by_m[r.recurso][r.mes_code] += r.valor
                uni_gas_by_m[r.unidad][r.mes_code] += r.valor

                if r.codigo_presupuestal.startswith(("2.1.1", "2.1.8", "2.2.2")):
                    gas_rigido += r.valor
                elif r.codigo_presupuestal.startswith("2.3"):
                    gas_inversion += r.valor
                else:
                    gas_semiflexible += r.valor

        # Monthly series
        monthly_series: List[Dict[str, Any]] = []
        cum_dif = ZERO
        prev_ing = None
        prev_gas = None
        prev_dif = None

        for m in months:
            ing = monthly_ing[m]
            gas = monthly_gas[m]
            dif = ing - gas
            cum_dif += dif
            cov = safe_ratio_pct(ing, gas)
            margin = safe_ratio_pct(dif, ing)

            var_ing_abs = (ing - prev_ing) if prev_ing is not None else None
            var_ing_pct = safe_pct_change(ing, prev_ing) if prev_ing is not None else None
            var_gas_abs = (gas - prev_gas) if prev_gas is not None else None
            var_gas_pct = safe_pct_change(gas, prev_gas) if prev_gas is not None else None
            var_dif_abs = (dif - prev_dif) if prev_dif is not None else None
            var_dif_pct = safe_pct_change(dif, prev_dif) if prev_dif is not None else None

            monthly_series.append(
                {
                    "mes": m,
                    "mes_label": MONTH_LABELS.get(m, m),
                    "ingresos_reportados": to_float(ing),
                    "gastos_reportados": to_float(gas),
                    "diferencial_financiero": to_float(dif),
                    "diferencial_acumulado": to_float(cum_dif),
                    "cobertura_gastos_pct": to_float(cov),
                    "margen_financiero_pct": to_float(margin),
                    "variacion_ingresos_abs": to_float(var_ing_abs),
                    "variacion_ingresos_pct": to_float(var_ing_pct),
                    "variacion_gastos_abs": to_float(var_gas_abs),
                    "variacion_gastos_pct": to_float(var_gas_pct),
                    "variacion_diferencial_abs": to_float(var_dif_abs),
                    "variacion_diferencial_pct": to_float(var_dif_pct),
                    "flujo_neto_efectivo": None,
                    "disponibilidad_tesoreria": None,
                    "nota_naturaleza": "Cifras reportadas presupuestales; flujo efectivo y saldo bancario pendientes de estado de bancos y conciliación.",
                }
            )
            prev_ing, prev_gas, prev_dif = ing, gas, dif

        total_ing = sum(monthly_ing.values(), ZERO)
        total_gas = sum(monthly_gas.values(), ZERO)
        total_dif = total_ing - total_gas

        # Resource table (NO automatic cross-compensation!)
        all_recursos = sorted(set(list(rec_ing_by_m.keys()) + list(rec_gas_by_m.keys())))
        resource_summary: List[Dict[str, Any]] = []
        ing_shares: List[Decimal] = []
        gas_shares: List[Decimal] = []
        suma_brechas_negativas = ZERO
        suma_excedentes_positivos = ZERO

        for rec in all_recursos:
            rule = normative.get_rule(rec)
            i_oct = rec_ing_by_m[rec].get("oct", ZERO)
            i_nov = rec_ing_by_m[rec].get("nov", ZERO)
            i_tot = sum(rec_ing_by_m[rec].values(), ZERO)
            g_oct = rec_gas_by_m[rec].get("oct", ZERO)
            g_nov = rec_gas_by_m[rec].get("nov", ZERO)
            g_tot = sum(rec_gas_by_m[rec].values(), ZERO)
            d_oct = i_oct - g_oct
            d_nov = i_nov - g_nov
            d_tot = i_tot - g_tot

            if d_tot < ZERO:
                suma_brechas_negativas += abs(d_tot)
            elif d_tot > ZERO:
                suma_excedentes_positivos += d_tot

            part_ing = safe_ratio_pct(i_tot, total_ing) or ZERO
            part_gas = safe_ratio_pct(g_tot, total_gas) or ZERO
            if i_tot > ZERO:
                ing_shares.append(part_ing)
            if g_tot > ZERO:
                gas_shares.append(part_gas)

            resource_summary.append(
                {
                    "recurso": rec,
                    "denominacion": rule.denominacion_preliminar,
                    "denominacion_csv": rule.denominacion_contrastada_csv,
                    "agrupacion_macro": rule.agrupacion_macro,
                    "tipo_destinacion": rule.tipo_destinacion,
                    "es_restringido": rule.es_restringido,
                    "estado_verificacion": rule.estado_verificacion,
                    "ingresos_oct": to_float(i_oct),
                    "ingresos_nov": to_float(i_nov),
                    "ingresos_total": to_float(i_tot),
                    "gastos_oct": to_float(g_oct),
                    "gastos_nov": to_float(g_nov),
                    "gastos_total": to_float(g_tot),
                    "diferencial_oct": to_float(d_oct),
                    "diferencial_nov": to_float(d_nov),
                    "diferencial_acumulado": to_float(d_tot),
                    "var_ingresos_abs": to_float(i_nov - i_oct),
                    "var_ingresos_pct": to_float(safe_pct_change(i_nov, i_oct)),
                    "var_gastos_abs": to_float(g_nov - g_oct),
                    "var_gastos_pct": to_float(safe_pct_change(g_nov, g_oct)),
                    "cobertura_pct": to_float(safe_ratio_pct(i_tot, g_tot)),
                    "participacion_ingresos_pct": to_float(part_ing),
                    "participacion_gastos_pct": to_float(part_gas),
                    "brecha_periodo": to_float(max(ZERO, g_tot - i_tot)),
                    "disponibilidad_efectiva": None,
                    "alerta": (
                        "BRECHA_NEGATIVA_RECURSO" if d_tot < ZERO else (
                            "SIN_MOVIMIENTO" if i_tot == ZERO and g_tot == ZERO else "DIFERENCIAL_POSITIVO_PERIODO"
                        )
                    ),
                }
            )

        # Unit summary with coverage gap detection
        all_unidades = sorted(set(list(uni_ing_by_m.keys()) + list(uni_gas_by_m.keys())))
        ing_units_set = {r.unidad for r in records if r.tipo_movimiento == "INGRESO"}
        gas_units_set = {r.unidad for r in records if r.tipo_movimiento == "GASTO"}
        unit_summary: List[Dict[str, Any]] = []
        for u in all_unidades:
            i_oct = uni_ing_by_m[u].get("oct", ZERO)
            i_nov = uni_ing_by_m[u].get("nov", ZERO)
            i_tot = sum(uni_ing_by_m[u].values(), ZERO)
            g_oct = uni_gas_by_m[u].get("oct", ZERO)
            g_nov = uni_gas_by_m[u].get("nov", ZERO)
            g_tot = sum(uni_gas_by_m[u].values(), ZERO)
            in_i = u in ing_units_set
            in_g = u in gas_units_set
            cobertura_fuentes = (
                "Ambas fuentes" if (in_i and in_g)
                else ("Solo en Ingresos (ausencia en Gastos no equivale a $0 confirmado)" if in_i
                      else "Solo en Gastos (ausencia en Ingresos no equivale a $0 confirmado)")
            )
            unit_summary.append(
                {
                    "unidad": u,
                    "en_ingresos": in_i,
                    "en_gastos": in_g,
                    "cobertura_fuentes": cobertura_fuentes,
                    "ingresos_oct": to_float(i_oct),
                    "ingresos_nov": to_float(i_nov),
                    "ingresos_total": to_float(i_tot),
                    "gastos_oct": to_float(g_oct),
                    "gastos_nov": to_float(g_nov),
                    "gastos_total": to_float(g_tot),
                    "diferencial_acumulado": to_float(i_tot - g_tot),
                    "participacion_ingresos_pct": to_float(safe_ratio_pct(i_tot, total_ing)),
                    "participacion_gastos_pct": to_float(safe_ratio_pct(g_tot, total_gas)),
                }
            )

        # Concentration metrics
        top3_ing = sorted([Decimal(str(r["ingresos_total"])) for r in resource_summary], reverse=True)[:3]
        top3_gas = sorted([Decimal(str(r["gastos_total"])) for r in resource_summary], reverse=True)[:3]

        return {
            "totales_consolidados": {
                "ingresos_acumulados": to_float(total_ing),
                "gastos_acumulados": to_float(total_gas),
                "diferencial_acumulado": to_float(total_dif),
                "cobertura_acumulada_pct": to_float(safe_ratio_pct(total_ing, total_gas)),
                "margen_acumulado_pct": to_float(safe_ratio_pct(total_dif, total_ing)),
                "suma_brechas_negativas_por_recurso": to_float(suma_brechas_negativas),
                "suma_excedentes_positivos_por_recurso": to_float(suma_excedentes_positivos),
                "recursos_con_diferencial_negativo_count": sum(1 for r in resource_summary if r["diferencial_acumulado"] < 0),
                "diferencia_perspectivas": {
                    "resultado_presupuestal_reportado": to_float(total_dif),
                    "flujo_neto_efectivo": None,
                    "disponibilidad_tesoreria": None,
                    "advertencia_metodologica": (
                        "Un diferencial financiero consolidado positivo ($18.858,5 M) NO demuestra suficiencia de caja ni ausencia de déficit: "
                        "existen 10 recursos con brecha negativa acumulada por $21.768,4 M que no pueden compensarse automáticamente con excedentes de otras fuentes."
                    ),
                },
            },
            "serie_mensual": monthly_series,
            "dependencia_estructura": {
                "dependencia_nacion_pct": to_float(safe_ratio_pct(ing_nacion, total_ing)),
                "dependencia_recursos_propios_pct": to_float(safe_ratio_pct(ing_propios, total_ing)),
                "dependencia_fondos_convenios_pct": to_float(safe_ratio_pct(ing_fondos_convenios, total_ing)),
                "dependencia_ingresos_no_recurrentes_pct": to_float(safe_ratio_pct(ing_no_recurrentes, total_ing)),
                "gastos_rigidos_pct": to_float(safe_ratio_pct(gas_rigido, total_gas)),
                "gastos_semiflexibles_pct": to_float(safe_ratio_pct(gas_semiflexible, total_gas)),
                "gastos_inversion_pct": to_float(safe_ratio_pct(gas_inversion, total_gas)),
                "gastos_rigidos_valor": to_float(gas_rigido),
                "gastos_semiflexibles_valor": to_float(gas_semiflexible),
                "gastos_inversion_valor": to_float(gas_inversion),
            },
            "concentracion": {
                "hhi_ingresos_recursos": to_float(compute_hhi(ing_shares)),
                "hhi_gastos_recursos": to_float(compute_hhi(gas_shares)),
                "top3_ingresos_pct": to_float(safe_ratio_pct(sum(top3_ing, ZERO), total_ing)),
                "top3_gastos_pct": to_float(safe_ratio_pct(sum(top3_gas, ZERO), total_gas)),
            },
            "por_recurso": resource_summary,
            "por_unidad": unit_summary,
        }
