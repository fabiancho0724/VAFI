"""AGENTE 11. OPTIMIZACIÓN FINANCIERA — Priorización de Pagos y Restricciones Normativas (Solo Asesoría)."""
from __future__ import annotations

from decimal import Decimal
from typing import Any, Dict, List

from .models import ZERO, to_float


class Agent11Optimization:
    """Agente 11: Optimización Financiera (propuestas analíticas; nunca ejecuta ni autoriza pagos)."""

    def optimize(
        self,
        financial: Dict[str, Any],
        expense: Dict[str, Any],
        dec_sim: Dict[str, Any],
    ) -> Dict[str, Any]:
        # Tiered legal & contractual priority order (no illegal deferrals)
        priority_tiers = [
            {
                "prioridad": 1,
                "categoria": "Nómina, primas legales, seguridad social y aportes patronales (2.1.1)",
                "exigibilidad": "Inaplazable — Obligación laboral constitucional y legal",
                "monto_referencia_mensual_nov": expense["nomina_y_obligaciones_laborales"]["total_nov"],
                "fuentes_compatibles": ["10.0", "10.1 (cobertura PIC)", "10.3 (por validar)", "10.5", "17", "18", "20", "21"],
                "politica_programacion": "Cobertura prioritaria al 100% antes de cualquier gasto discrecional; prohibido recomendar aplazamiento.",
            },
            {
                "prioridad": 2,
                "categoria": "Tributos, GMF, tasas y cuota de fiscalización (2.1.8)",
                "exigibilidad": "Inaplazable — Obligación legal y tributaria",
                "monto_referencia_mensual_nov": next((c["nov"] for c in expense["categorias_presupuestales"] if c["categoria"].startswith("2.1.8")), 0.0),
                "fuentes_compatibles": ["10.0", "20", "fuente generadora del hecho tributario"],
                "politica_programacion": "Pago en fecha límite legal para evitar intereses moratorios y hallazgos fiscales.",
            },
            {
                "prioridad": 3,
                "categoria": "Servicios públicos esenciales y contratos de operación crítica (vigilancia, aseo, alimentación)",
                "exigibilidad": "Alta — Continuidad del servicio educativo y cumplimiento contractual",
                "monto_referencia_mensual_nov": next((c["nov"] for c in expense["categorias_presupuestales"] if c["categoria"].startswith("2.1.2")), 0.0),
                "fuentes_compatibles": ["10.0", "20", "14 (si corresponde)", "31/32/33/35 (solo contratos del respectivo fondo)"],
                "politica_programacion": "Programar estrictamente por fecha de vencimiento contractual y radicación completa de cuentas.",
            },
            {
                "prioridad": 4,
                "categoria": "Transferencias corrientes y apoyos estudiantiles (2.1.3)",
                "exigibilidad": "Reglamentaria / Actos administrativos vigentes",
                "monto_referencia_mensual_nov": next((c["nov"] for c in expense["categorias_presupuestales"] if c["categoria"].startswith("2.1.3")), 0.0),
                "fuentes_compatibles": ["10.0", "20", "14", "31", "34"],
                "politica_programacion": "Ejecutar conforme a calendarios de bienestar y resoluciones de reconocimiento.",
            },
            {
                "prioridad": 5,
                "categoria": "Proyectos de inversión y obra física (2.3)",
                "exigibilidad": "Contractual por actas de avance y disponibilidad específica",
                "monto_referencia_mensual_nov": next((c["nov"] for c in expense["categorias_presupuestales"] if c["categoria"].startswith("2.3")), 0.0),
                "fuentes_compatibles": ["16.0", "16.1", "16.2", "12", "40", "15 (SGR)"],
                "politica_programacion": "Estrictamente condicionada al saldo efectivo en la cuenta bancaria de cada fuente de inversión; prohibido financiar con caja operativa sin autorización.",
            },
        ]

        # Identify resources with negative period differentials and compute required cash backing / collection
        negative_sources = [
            {
                "recurso": r["recurso"],
                "denominacion": r["denominacion"],
                "diferencial_acumulado": r["diferencial_acumulado"],
                "brecha_periodo": r["brecha_periodo"],
                "es_restringido": r["es_restringido"],
                "alternativa_programacion": (
                    "Verificar saldo inicial de bancos/recursos del balance de esta misma fuente antes de autorizar nuevos giros; prohibida compensación cruzada automática."
                    if r["es_restringido"]
                    else "Evaluar cobertura contra saldo inicial bancario o reprogramación de giros Nación/Propios."
                ),
            }
            for r in financial["por_recurso"]
            if r["diferencial_acumulado"] < 0
        ]

        # Recommended minimum liquidity reserve heuristic (15 days of rigid monthly spending)
        rigidos_mensual_prom = Decimal(str(financial["dependencia_estructura"]["gastos_rigidos_valor"])) / Decimal("2")
        reserva_recomendada_15d = rigidos_mensual_prom * Decimal("0.50")

        return {
            "naturaleza_modulo": "Propuesta analítica de optimización — NO ejecuta operaciones financieras reales ni autoriza traslados o pagos.",
            "estado_modelo_lp_milp": (
                "Formulación de programación lineal/entera mixta (LP/MILP) preparada en arquitectura; su ejecución óptima sobre flujos diarios "
                "requiere incorporar fechas exactas de vencimiento contractual, saldos iniciales bancarios por cuenta y cronograma PAC."
            ),
            "jerarquia_priorizacion_obligaciones": priority_tiers,
            "necesidades_respaldo_por_fuente_con_brecha": negative_sources,
            "reserva_minima_liquidez_sugerida": {
                "criterio": "50% del gasto rígido mensual promedio (equivalente a ~15 días de operación laboral y legal)",
                "valor_sugerido": to_float(reserva_recomendada_15d),
                "brecha_simulada_dic_2026": dec_sim["resultados"]["brecha_mensual_flujo_corriente"],
                "necesidad_adicional_recaudo_si_solo_alta_certeza_dic": dec_sim["resultados"]["brecha_si_no_se_materializan_estimados"],
            },
            "restricciones_obligatorias_respetadas": [
                "Destinación legal y especialización presupuestal por fuente.",
                "Prohibición de compensación cruzada entre fondos especiales, inversión y funcionamiento.",
                "Respeto a obligaciones laborales, tributarias y contractuales exigibles.",
                "Sujeción a apropiaciones presupuestales y autorizaciones del Ordenador del Gasto.",
            ],
        }
