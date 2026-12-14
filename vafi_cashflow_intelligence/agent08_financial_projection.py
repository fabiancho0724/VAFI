"""AGENTE 8. PROYECCIÓN FINANCIERA — Simulador Diciembre 2026, Escenarios 2027 y Motor de Estrés."""
from __future__ import annotations

from dataclasses import dataclass, asdict
from decimal import Decimal
from typing import Any, Dict, List, Optional

from .models import ZERO, q2, safe_ratio_pct, to_float


@dataclass
class December2026Params:
    """All 16 editable parameters required by Section 9."""
    saldo_inicial_dic: Optional[Decimal] = None  # Never assumed 0 if unavailable; editable by user
    recaudos_confirmados: Decimal = ZERO  # Confirmados documentalmente
    recaudos_proyectados: Decimal = Decimal("4000000000.00")  # Estimados
    giros_nacion_pendientes: Decimal = Decimal("38259185646.00")  # Programados (prom. oct-nov 10.0)
    matriculas_pendientes: Decimal = Decimal("2800000000.00")  # Condicionados
    otros_ingresos: Decimal = Decimal("2500000000.00")  # No confirmados / Estimados
    nomina_diciembre: Decimal = Decimal("28500000000.00")
    primas_diciembre: Decimal = Decimal("14500000000.00")  # Prima de navidad & cierre
    prestaciones_sociales: Decimal = Decimal("3200000000.00")
    aportes_patronales: Decimal = Decimal("6800000000.00")
    cuentas_por_pagar: Decimal = Decimal("4500000000.00")
    pagos_contractuales: Decimal = Decimal("8500000000.00")
    gastos_inversion: Decimal = Decimal("5332630899.00")  # Prom. oct-nov 2.3
    egresos_extraordinarios: Decimal = Decimal("1200000000.00")
    ajustes_tesoreria: Decimal = ZERO
    reserva_minima_liquidez: Decimal = Decimal("15000000000.00")


class Agent08FinancialProjection:
    """Agente 8: Proyección Financiera y Motor de Escenarios y Pruebas de Estrés."""

    def simulate_december_2026(self, params: December2026Params | None = None) -> Dict[str, Any]:
        p = params or December2026Params()

        # Income certainty classification (Section 9) — never treat estimated as confirmed cash
        ing_confirmados = p.recaudos_confirmados
        ing_programados = p.giros_nacion_pendientes
        ing_estimados = p.recaudos_proyectados
        ing_condicionados = p.matriculas_pendientes
        ing_no_confirmados = p.otros_ingresos

        total_ingresos_sim = ing_confirmados + ing_programados + ing_estimados + ing_condicionados + ing_no_confirmados
        ingresos_alta_certeza = ing_confirmados + ing_programados

        total_personal_dic = p.nomina_diciembre + p.primas_diciembre + p.prestaciones_sociales + p.aportes_patronales
        total_egresos_sim = (
            total_personal_dic + p.cuentas_por_pagar + p.pagos_contractuales
            + p.gastos_inversion + p.egresos_extraordinarios
        )
        flujo_neto_dic = total_ingresos_sim - total_egresos_sim + p.ajustes_tesoreria
        flujo_neto_solo_certeza = ingresos_alta_certeza - total_egresos_sim + p.ajustes_tesoreria

        saldo_final = (
            (p.saldo_inicial_dic + flujo_neto_dic) if p.saldo_inicial_dic is not None else None
        )
        disp_operativa_final = (
            (saldo_final - p.reserva_minima_liquidez) if saldo_final is not None else None
        )
        brecha_sin_saldo_inicial = max(ZERO, total_egresos_sim - total_ingresos_sim)
        brecha_conservadora_certeza = max(ZERO, total_egresos_sim - ingresos_alta_certeza)

        return {
            "etiqueta_dato": "Simulada / Parametrizada (requiere confirmación de tesorería y PAC diciembre)",
            "parametros": {k: to_float(v) for k, v in asdict(p).items()},
            "clasificacion_certeza_ingresos": [
                {"nivel": "Confirmados documentalmente", "valor": to_float(ing_confirmados), "tratable_como_caja_efectiva": True},
                {"nivel": "Programados (Giros Nación pendientes)", "valor": to_float(ing_programados), "tratable_como_caja_efectiva": False},
                {"nivel": "Estimados (Recaudos proyectados)", "valor": to_float(ing_estimados), "tratable_como_caja_efectiva": False},
                {"nivel": "Condicionados (Matrículas pendientes)", "valor": to_float(ing_condicionados), "tratable_como_caja_efectiva": False},
                {"nivel": "No confirmados (Otros ingresos)", "valor": to_float(ing_no_confirmados), "tratable_como_caja_efectiva": False},
            ],
            "resultados": {
                "ingresos_totales_simulados": to_float(total_ingresos_sim),
                "ingresos_confirmados_y_programados": to_float(ingresos_alta_certeza),
                "egresos_personal_diciembre": to_float(total_personal_dic),
                "egresos_totales_simulados": to_float(total_egresos_sim),
                "flujo_neto_mensual_simulado": to_float(flujo_neto_dic),
                "flujo_neto_solo_ingresos_alta_certeza": to_float(flujo_neto_solo_certeza),
                "saldo_inicial_diciembre": to_float(p.saldo_inicial_dic),
                "saldo_final_proyectado": to_float(saldo_final),
                "disponibilidad_operativa_post_reserva": to_float(disp_operativa_final),
                "brecha_mensual_flujo_corriente": to_float(brecha_sin_saldo_inicial),
                "brecha_si_no_se_materializan_estimados": to_float(brecha_conservadora_certeza),
                "cobertura_obligaciones_flujo_pct": to_float(safe_ratio_pct(total_ingresos_sim, total_egresos_sim)),
                "nota_saldo_inicial": (
                    "Saldo inicial de diciembre NO determinado por ausencia de estado de bancos; "
                    "el simulador permite ingresar el saldo inicial real para calcular el saldo final conciliado."
                    if p.saldo_inicial_dic is None else "Saldo final calculado sobre saldo inicial ingresado por el usuario."
                ),
            },
        }

    def build_three_scenarios_and_horizon(
        self,
        avg_ing_obs: Decimal,
        avg_gas_obs: Decimal,
        dec_base: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Build 3 scenarios (Conservador, Base, Favorable) across:
        - Diciembre 2026 (Cierre vigencia fiscal)
        - Enero 2027
        - Primer trimestre 2027 (Ene-Mar 2027)
        - Horizonte móvil 12 meses (Dic 2026 - Nov 2027)
        """
        dec_ing_base = Decimal(str(dec_base["resultados"]["ingresos_totales_simulados"]))
        dec_gas_base = Decimal(str(dec_base["resultados"]["egresos_totales_simulados"]))

        scenarios_cfg = {
            "conservador": {
                "nombre": "Escenario Conservador",
                "descripcion": "Menores recaudos (-12%), retrasos en giros Nación y mayores presiones de pago (+8%).",
                "ing_factor": Decimal("0.88"),
                "gas_factor": Decimal("1.08"),
            },
            "base": {
                "nombre": "Escenario Base",
                "descripcion": "Programación financiera institucional parametrizada y comportamiento bimestral observado.",
                "ing_factor": Decimal("1.00"),
                "gas_factor": Decimal("1.00"),
            },
            "favorable": {
                "nombre": "Escenario Favorable",
                "descripcion": "Cumplimiento oportuno de giros y recaudos (+6%) y programación eficiente de pagos (-4%).",
                "ing_factor": Decimal("1.06"),
                "gas_factor": Decimal("0.96"),
            },
        }

        # Monthly seasonality weights (explicit deterministic assumptions, NOT econometric forecasts)
        horizon_months = [
            ("2026-12", "Dic 2026", Decimal("1.00"), Decimal("1.00"), True),
            ("2027-01", "Ene 2027", Decimal("0.85"), Decimal("0.78"), False),
            ("2027-02", "Feb 2027", Decimal("1.08"), Decimal("0.95"), False),
            ("2027-03", "Mar 2027", Decimal("1.02"), Decimal("0.98"), False),
            ("2027-04", "Abr 2027", Decimal("0.96"), Decimal("0.96"), False),
            ("2027-05", "May 2027", Decimal("0.95"), Decimal("0.98"), False),
            ("2027-06", "Jun 2027", Decimal("1.02"), Decimal("1.18"), False),  # Prima mitad de año
            ("2027-07", "Jul 2027", Decimal("0.92"), Decimal("0.94"), False),
            ("2027-08", "Ago 2027", Decimal("1.06"), Decimal("0.96"), False),
            ("2027-09", "Sep 2027", Decimal("0.98"), Decimal("0.98"), False),
            ("2027-10", "Oct 2027", Decimal("1.00"), Decimal("0.95"), False),
            ("2027-11", "Nov 2027", Decimal("1.01"), Decimal("1.15"), False),
        ]

        scenarios_out: Dict[str, Any] = {}
        for key, cfg in scenarios_cfg.items():
            serie_12m = []
            cum_flow = ZERO
            q1_ing = ZERO
            q1_gas = ZERO
            ene_entry = None
            dic_entry = None

            for code, label, w_i, w_g, is_dec in horizon_months:
                if is_dec:
                    ing = q2(dec_ing_base * cfg["ing_factor"])
                    gas = q2(dec_gas_base * cfg["gas_factor"])
                else:
                    ing = q2(avg_ing_obs * w_i * cfg["ing_factor"])
                    gas = q2(avg_gas_obs * w_g * cfg["gas_factor"])
                net = ing - gas
                cum_flow += net
                row = {
                    "periodo": code,
                    "etiqueta": label,
                    "ingresos_estimados": to_float(ing),
                    "egresos_estimados": to_float(gas),
                    "flujo_neto": to_float(net),
                    "flujo_acumulado_proyectado": to_float(cum_flow),
                    "brecha_mensual": to_float(max(ZERO, gas - ing)),
                    "cobertura_pct": to_float(safe_ratio_pct(ing, gas)),
                    "naturaleza_cifra": "Simulada",
                }
                serie_12m.append(row)
                if code == "2026-12":
                    dic_entry = row
                elif code == "2027-01":
                    ene_entry = row
                if code in ("2027-01", "2027-02", "2027-03"):
                    q1_ing += ing
                    q1_gas += gas

            max_exposure = min(serie_12m, key=lambda x: x["flujo_neto"])
            scenarios_out[key] = {
                "nombre": cfg["nombre"],
                "descripcion": cfg["descripcion"],
                "diciembre_2026_cierre": dic_entry,
                "enero_2027": ene_entry,
                "q1_2027": {
                    "ingresos_q1": to_float(q1_ing),
                    "egresos_q1": to_float(q1_gas),
                    "flujo_neto_q1": to_float(q1_ing - q1_gas),
                    "cobertura_q1_pct": to_float(safe_ratio_pct(q1_ing, q1_gas)),
                },
                "horizonte_12m_totales": {
                    "ingresos_12m": to_float(sum(Decimal(str(x["ingresos_estimados"])) for x in serie_12m)),
                    "egresos_12m": to_float(sum(Decimal(str(x["egresos_estimados"])) for x in serie_12m)),
                    "flujo_neto_12m": to_float(cum_flow),
                    "periodo_mayor_exposicion": max_exposure["etiqueta"],
                    "brecha_maxima_mensual": max_exposure["brecha_mensual"],
                },
                "serie_12m": serie_12m,
            }

        return {
            "metodologia": (
                "Proyección determinística parametrizada (n=2 meses observados; modelos ARIMA/SARIMA/Prophet bloqueados "
                "por insuficiencia de serie histórica). Cada cifra está etiquetada como Simulada."
            ),
            "escenarios": scenarios_out,
        }

    def run_stress_tests(
        self,
        base_ingresos: Decimal,
        base_egresos: Decimal,
        giro_nacion_mensual: Decimal,
        nomina_mensual: Decimal,
        posgrados_mensual: Decimal,
        extraordinarios_mensual: Decimal,
    ) -> List[Dict[str, Any]]:
        """Section 10 deterministic stress testing battery (parameters of simulation, NOT forecasts)."""
        tests = [
            ("ING-5", "Reducción de ingresos del 5%", base_ingresos * Decimal("0.95"), base_egresos, "Todas las fuentes", "Ajustar programación de pagos flexibles"),
            ("ING-10", "Reducción de ingresos del 10%", base_ingresos * Decimal("0.90"), base_egresos, "Todas las fuentes", "Activar comité de tesorería y gestionar PAC"),
            ("ING-15", "Reducción de ingresos del 15%", base_ingresos * Decimal("0.85"), base_egresos, "Nación + Propios + Posgrados", "Priorizar nómina/obligaciones legales y postergar inversión no comprometida"),
            ("ING-20", "Reducción de ingresos del 20%", base_ingresos * Decimal("0.80"), base_egresos, "Crítico transversal", "Plan de contingencia de liquidez y revisión de cierre de vigencia"),
            ("GAS+5", "Incremento de gastos del 5%", base_ingresos, base_egresos * Decimal("1.05"), "2.1.1 y 2.1.2", "Control estricto de adiciones y horas extras"),
            ("GAS+10", "Incremento de gastos del 10%", base_ingresos, base_egresos * Decimal("1.10"), "Nómina y contratos", "Revisar cronogramas contractuales no vencidos"),
            ("GAS+15", "Incremento de gastos del 15%", base_ingresos, base_egresos * Decimal("1.15"), "Funcionamiento e Inversión", "Congelar nuevos compromisos discrecionales"),
            ("GAS+20", "Incremento de gastos del 20%", base_ingresos, base_egresos * Decimal("1.20"), "Todas las unidades", "Reprogramación integral de caja con autorización VAFI"),
            ("RETRASO-NAC", "Retraso de 1 mes en 50% del giro Nación (10.0)", base_ingresos - (giro_nacion_mensual * Decimal("0.50")), base_egresos, "10.0 Aportes Nación", "Gestión inmediata MEN/MinHacienda y reserva mínima de liquidez"),
            ("PAGO-ANTIC", "Concentración/pago anticipado +15% de obligaciones contractuales", base_ingresos, base_egresos + (base_egresos * Decimal("0.08")), "2.1.2 / 2.3 Contractual", "Escalonar actas de pago y verificar PAC disponible"),
            ("NOMINA+12", "Incremento estacional de nómina y prestaciones (+12%)", base_ingresos, base_egresos + (nomina_mensual * Decimal("0.12")), "2.1.1 Personal (10.0/10.1/10.3)", "Provisionar prima de navidad y seguridad social"),
            ("POSG-30", "Disminución de recaudos de posgrados (-30%)", base_ingresos - (posgrados_mensual * Decimal("0.30")), base_egresos, "31 Posgrados", "Ajustar cupos y programación de cátedras por facultad"),
            ("NO-EXTRA", "No materialización de ingresos extraordinarios / convenios", base_ingresos - extraordinarios_mensual, base_egresos, "33 Convenios / 14 / 10.3", "Evitar comprometer gastos permanentes con ingresos transitorios"),
            ("COMB-ADV", "Estrés combinado: Ingresos -10% + Gastos +10%", base_ingresos * Decimal("0.90"), base_egresos * Decimal("1.10"), "Institucional completo", "Activación inmediata de mesa de liquidez y priorización legal"),
        ]

        results = []
        for code, name, ing, gas, fuentes, mitigacion in tests:
            ing_q = q2(ing)
            gas_q = q2(gas)
            net = ing_q - gas_q
            brecha = max(ZERO, gas_q - ing_q)
            cov = safe_ratio_pct(ing_q, gas_q)
            results.append(
                {
                    "codigo": code,
                    "escenario": name,
                    "tipo_prueba": "Sensibilidad determinística (parámetro de simulación, no pronóstico)",
                    "ingresos_estimados": to_float(ing_q),
                    "egresos_estimados": to_float(gas_q),
                    "flujo_neto": to_float(net),
                    "saldo_final": None,  # Pendiente de saldo inicial bancario
                    "brecha_financiacion": to_float(brecha),
                    "cobertura_obligaciones_pct": to_float(cov),
                    "recursos_afectados": fuentes,
                    "periodo_mayor_exposicion": "Diciembre 2026 / Cierre vigencia",
                    "necesidades_mitigacion": mitigacion,
                    "nivel_alerta": "CRITICO" if brecha > Decimal("15000000000") else ("ALTO" if brecha > ZERO else "MODERADO"),
                }
            )
        return results
