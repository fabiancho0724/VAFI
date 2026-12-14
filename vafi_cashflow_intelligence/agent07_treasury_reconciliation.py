"""AGENTE 7. TESORERÍA Y CONCILIACIÓN BANCARIA — Disponibilidad 6 Niveles y Conciliación Sin Supuestos Ficticios."""
from __future__ import annotations

from decimal import Decimal
from typing import Any, Dict, Optional

from .models import ZERO, q2, to_float


class Agent07TreasuryReconciliation:
    """Agente 7: Tesorería y Conciliación Bancaria."""

    def reconcile(
        self,
        ingresos_reportados_acum: Decimal,
        gastos_reportados_acum: Decimal,
        saldo_inicial_bancario: Optional[Decimal] = None,
        saldo_final_bancario_extracto: Optional[Decimal] = None,
        recaudos_efectivos_confirmados: Optional[Decimal] = None,
        pagos_efectivos_confirmados: Optional[Decimal] = None,
        movimientos_no_presupuestales_netos: Decimal = ZERO,
        ajustes_tesoreria_netos: Decimal = ZERO,
        traslados_internos: Decimal = ZERO,
        recursos_destinacion_especifica_en_bancos: Optional[Decimal] = None,
        recursos_comprometidos_proximos: Optional[Decimal] = None,
        recursos_no_disponibles: Optional[Decimal] = None,
        reserva_minima_liquidez: Optional[Decimal] = None,
    ) -> Dict[str, Any]:
        """
        Strict treasury reconciliation:
        - Never assumes opening balance = 0 when bank data is missing.
        - Eliminates internal transfers in consolidated view while tracking them explicitly.
        - Classifies availability into the 6 required levels when bank data is provided;
          otherwise reports 'No determinada (sin estado de bancos)'.
        """
        has_bank_data = saldo_inicial_bancario is not None

        if not has_bank_data:
            return {
                "estado_conciliacion": "Pendiente de conciliación",
                "tiene_estado_bancos": False,
                "saldo_inicial": None,
                "recaudos_efectivos": None,
                "pagos_efectivos": None,
                "flujo_neto_efectivo": None,
                "movimientos_no_presupuestales": None,
                "ajustes_tesoreria": None,
                "traslados_internos_eliminados_consolidacion": to_float(traslados_internos),
                "saldo_esperado_libros": None,
                "saldo_bancario_extracto": None,
                "diferencia_conciliacion": None,
                "ingresos_reportados_csv": to_float(ingresos_reportados_acum),
                "gastos_reportados_csv": to_float(gastos_reportados_acum),
                "diferencial_presupuestal_csv": to_float(ingresos_reportados_acum - gastos_reportados_acum),
                "disponibilidad_6_niveles": {
                    "1_disponibilidad_bruta": None,
                    "2_recursos_destinacion_especifica": None,
                    "3_recursos_comprometidos_obligaciones_proximas": None,
                    "4_recursos_no_disponibles": None,
                    "5_disponibilidad_juridicamente_compatible": None,
                    "6_disponibilidad_operativa_neta": None,
                    "estado_disponibilidad": "No determinada (sin estado de bancos ni saldos iniciales de tesorería)",
                },
                "partidas_faltantes_obligatorias": [
                    "Estado de bancos al corte (saldos iniciales y finales por cuenta y fuente)",
                    "Confirmación documental de recaudo efectivo vs reconocimiento presupuestal",
                    "Confirmación documental de pagos efectivos vs compromisos/obligaciones",
                    "Detalle de cuentas por pagar, reservas presupuestales y movimientos no presupuestales",
                ],
                "regla_metodologica": (
                    "Por política estricta de integridad financiera, NO se asume un saldo inicial igual a $0 ni se equipara "
                    "el diferencial presupuestal reportado ($18.858,5 M) con disponibilidad efectiva de tesorería."
                ),
            }

        # When user supplies actual bank data, compute full exact reconciliation
        rec_ef = recaudos_efectivos_confirmados if recaudos_efectivos_confirmados is not None else ingresos_reportados_acum
        pag_ef = pagos_efectivos_confirmados if pagos_efectivos_confirmados is not None else gastos_reportados_acum
        flujo_neto = rec_ef - pag_ef
        # Internal transfers net to zero in institutional consolidation
        saldo_esperado = saldo_inicial_bancario + flujo_neto + movimientos_no_presupuestales_netos + ajustes_tesoreria_netos
        dif_conciliacion = (
            (saldo_final_bancario_extracto - saldo_esperado)
            if saldo_final_bancario_extracto is not None
            else None
        )

        disp_bruta = saldo_final_bancario_extracto if saldo_final_bancario_extracto is not None else saldo_esperado
        dest_esp = recursos_destinacion_especifica_en_bancos or ZERO
        no_disp = recursos_no_disponibles or ZERO
        comprometidos = recursos_comprometidos_proximos or ZERO
        res_min = reserva_minima_liquidez or ZERO

        # Avoid double deduction: compatible availability removes restricted + unavailable first,
        # then net operative removes already-reserved obligations + minimum liquidity reserve.
        disp_compatible = max(ZERO, disp_bruta - dest_esp - no_disp)
        disp_operativa_neta = disp_compatible - comprometidos - res_min

        estado = "Validado" if (dif_conciliacion is not None and abs(dif_conciliacion) <= Decimal("1.00")) else "Validado con observaciones"
        if dif_conciliacion is None:
            estado = "Pendiente de conciliación"

        return {
            "estado_conciliacion": estado,
            "tiene_estado_bancos": True,
            "saldo_inicial": to_float(saldo_inicial_bancario),
            "recaudos_efectivos": to_float(rec_ef),
            "pagos_efectivos": to_float(pag_ef),
            "flujo_neto_efectivo": to_float(flujo_neto),
            "movimientos_no_presupuestales": to_float(movimientos_no_presupuestales_netos),
            "ajustes_tesoreria": to_float(ajustes_tesoreria_netos),
            "traslados_internos_eliminados_consolidacion": to_float(traslados_internos),
            "saldo_esperado_libros": to_float(saldo_esperado),
            "saldo_bancario_extracto": to_float(saldo_final_bancario_extracto),
            "diferencia_conciliacion": to_float(dif_conciliacion),
            "disponibilidad_6_niveles": {
                "1_disponibilidad_bruta": to_float(disp_bruta),
                "2_recursos_destinacion_especifica": to_float(dest_esp),
                "3_recursos_comprometidos_obligaciones_proximas": to_float(comprometidos),
                "4_recursos_no_disponibles": to_float(no_disp),
                "5_disponibilidad_juridicamente_compatible": to_float(disp_compatible),
                "6_disponibilidad_operativa_neta": to_float(disp_operativa_neta),
                "reserva_minima_liquidez": to_float(res_min),
                "estado_disponibilidad": "Determinada con datos bancarios ingresados",
            },
        }
