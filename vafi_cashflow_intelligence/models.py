"""VAFI Cash Flow Intelligence System — Core Models & Exact Monetary Utilities."""
from __future__ import annotations

from dataclasses import dataclass, field, asdict
from decimal import Decimal, ROUND_HALF_UP
from typing import Any, Dict, List, Optional

QUANT_2 = Decimal("0.01")
ZERO = Decimal("0.00")

# Section 18 Preliminary Gross Import Controls (exact to the cent)
CONTROL_TOTALS = {
    "ingresos": {
        "oct": Decimal("57962976182.07"),
        "nov": Decimal("58686016433.97"),
    },
    "gastos": {
        "oct": Decimal("39864134263.25"),
        "nov": Decimal("57926381561.59"),
    },
}

MONTH_ORDER = {
    "ene": 1, "feb": 2, "mar": 3, "abr": 4, "may": 5, "jun": 6,
    "jul": 7, "ago": 8, "sep": 9, "oct": 10, "nov": 11, "dic": 12,
}

MONTH_LABELS = {
    "ene": "Enero", "feb": "Febrero", "mar": "Marzo", "abr": "Abril",
    "may": "Mayo", "jun": "Junio", "jul": "Julio", "ago": "Agosto",
    "sep": "Septiembre", "oct": "Octubre", "nov": "Noviembre", "dic": "Diciembre",
}


def q2(value: Decimal) -> Decimal:
    return value.quantize(QUANT_2, rounding=ROUND_HALF_UP)


def to_float(value: Optional[Decimal]) -> Optional[float]:
    if value is None:
        return None
    return float(q2(value))


def safe_pct_change(current: Decimal, previous: Decimal) -> Optional[Decimal]:
    """Compute (current - previous) / previous * 100. Returns None when denominator is 0."""
    if previous == ZERO:
        return None
    return ((current - previous) / abs(previous)) * Decimal("100")


def safe_ratio_pct(numerator: Decimal, denominator: Decimal) -> Optional[Decimal]:
    """Compute numerator / denominator * 100. Returns None when denominator is 0."""
    if denominator == ZERO:
        return None
    return (numerator / denominator) * Decimal("100")


def fmt_cop(value: Optional[Decimal], decimals: int = 2) -> str:
    if value is None:
        return "No aplicable"
    neg = value < ZERO
    v = abs(q2(value))
    s = f"{v:,.{decimals}f}"
    # Convert to Colombian format: . for thousands, , for decimals
    s = s.replace(",", "_").replace(".", ",").replace("_", ".")
    return f"-${s}" if neg else f"${s}"


def fmt_cop_m(value: Optional[Decimal]) -> str:
    if value is None:
        return "N/A"
    millions = value / Decimal("1000000")
    return f"{fmt_cop(millions, 1)} M"


@dataclass
class RawAuditEvent:
    file_name: str
    line_number: int
    severity: str  # INFO | OBSERVACION | ALERTA | CRITICO
    category: str
    detail: str
    oct_value: Optional[str] = None
    nov_value: Optional[str] = None
    action_taken: str = ""


@dataclass
class LongitudinalRecord:
    record_id: str
    source_file: str
    source_line: int
    vigencia: str
    mes_code: str
    mes_label: str
    mes_order: int
    tipo_movimiento: str  # INGRESO | GASTO
    unidad: str
    seccion: str
    codigo_presupuestal: str
    recurso: str
    concepto: str
    valor: Decimal
    es_negativo: bool = False
    es_duplicado_potencial: bool = False
    naturaleza_dato: str = "Reportado (por confirmar si es recaudo/pago efectivo)"
    estado_validacion: str = "Validado"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "record_id": self.record_id,
            "source_file": self.source_file,
            "source_line": self.source_line,
            "vigencia": self.vigencia,
            "mes_code": self.mes_code,
            "mes_label": self.mes_label,
            "mes_order": self.mes_order,
            "tipo_movimiento": self.tipo_movimiento,
            "unidad": self.unidad,
            "seccion": self.seccion,
            "codigo_presupuestal": self.codigo_presupuestal,
            "recurso": self.recurso,
            "concepto": self.concepto,
            "valor": float(q2(self.valor)),
            "valor_exacto": str(q2(self.valor)),
            "es_negativo": self.es_negativo,
            "es_duplicado_potencial": self.es_duplicado_potencial,
            "naturaleza_dato": self.naturaleza_dato,
            "estado_validacion": self.estado_validacion,
        }


@dataclass
class FileDiagnostics:
    file_name: str
    tipo_movimiento: str
    encoding_detected: str
    delimiter_detected: str
    headers_raw: List[str]
    headers_normalized: List[str]
    month_columns_detected: List[str]
    total_raw_rows: int
    valid_rows: int
    empty_rows: int
    subtotal_total_rows_excluded: int
    missing_key_rows: int
    negative_value_rows: int
    potential_duplicate_groups: int
    exact_nonzero_duplicate_groups: int
    sum_gross_including_totals: Dict[str, str]
    sum_valid_depurado: Dict[str, str]
    control_expected: Dict[str, str]
    control_diff: Dict[str, str]
    reconciliation_bridge: List[Dict[str, Any]]
    audit_events: List[RawAuditEvent] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        d = asdict(self)
        return d
