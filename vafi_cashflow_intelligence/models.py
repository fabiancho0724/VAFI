"""VAFI Cash Flow Intelligence System — Core Models & Exact Monetary Utilities."""
from __future__ import annotations

from dataclasses import dataclass, field, asdict
from decimal import Decimal, ROUND_HALF_UP
from typing import Any, Dict, List, Optional

QUANT_2 = Decimal("0.01")
ZERO = Decimal("0.00")

# Section 3 & Section 4 Preliminary Gross Import Controls (exact to the cent from 12-month Flujo CSVs, ex-UNISALUD)
CONTROL_TOTALS = {
    "ingresos": {
        "aforo": Decimal("584523318802.95"),
        "ene": Decimal("42891979270.65"),
        "feb": Decimal("43458314752.41"),
        "mar": Decimal("50477031037.94"),
        "abr": Decimal("36427329930.42"),
        "may": Decimal("38876410697.40"),
        "jun": Decimal("44775932572.79"),
        "jul": Decimal("54610224171.90"),
        "ago": Decimal("50910476969.66"),
        "sep": Decimal("56921187309.32"),
        "oct": Decimal("57962976182.07"),
        "nov": Decimal("58686016433.97"),
        "dic": Decimal("1323418138.43"),
    },
    "gastos": {
        "apropiacion": Decimal("585003318802.95"),
        "ene": Decimal("88736291649.10"),
        "feb": Decimal("34255072597.28"),
        "mar": Decimal("32500290167.80"),
        "abr": Decimal("44327251391.78"),
        "may": Decimal("34467955490.08"),
        "jun": Decimal("41884012510.72"),
        "jul": Decimal("35967223311.62"),
        "ago": Decimal("33134350768.10"),
        "sep": Decimal("38888750580.89"),
        "oct": Decimal("39864134263.25"),
        "nov": Decimal("57926381561.59"),
        "dic": Decimal("2208147257.03"),
        "personal_apropiacion": Decimal("363198742136.80"),
        "personal_ene": Decimal("5793666795.00"),
        "personal_feb": Decimal("22314810605.00"),
        "personal_mar": Decimal("24761827593.00"),
        "personal_abr": Decimal("29659873302.00"),
        "personal_may": Decimal("26163184104.00"),
        "personal_jun": Decimal("38250455778.00"),
        "personal_jul": Decimal("25171645394.00"),
        "personal_ago": Decimal("23508032352.00"),
        "personal_sep": Decimal("27069502189.00"),
        "personal_oct": Decimal("27429932836.00"),
        "personal_nov": Decimal("39153082310.00"),
        "personal_dic": Decimal("69967700.00"),
        "personal_dic_proyectado": Decimal("76000000000.00"),
    },
}

# Section 14 Historical Treasury Reference Balances (subject to official bank statement reconciliation & ex-UNISALUD verification)
REFERENCE_TREASURY_BALANCES = {
    "global_bancos": {
        "2026-10-29": Decimal("112486991250.86"),
        "2026-10-31": Decimal("129879989440.92"),
        "2026-11-30": Decimal("139484667136.95"),
    },
    "propios_y_funcionamiento": {
        "2026-10-29": Decimal("61951661731.25"),
        "2026-11-30": Decimal("88864805713.23"),
    },
}

# Resources legally restricted / incompatible with payroll (2.1.1) and general functioning
RESTRICTED_NON_PAYROLL_RESOURCES = {"12", "15", "16.0", "16.1", "16.2", "34", "40"}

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
class BudgetLineRecord:
    """Line-level budget record (Valor aforo for INGRESO, Valor apropiacion for GASTO) without monthly duplication."""
    line_id: str
    source_file: str
    source_line: int
    vigencia: str
    tipo_movimiento: str  # INGRESO | GASTO
    unidad: str
    seccion: str
    codigo_presupuestal: str
    recurso: str
    concepto: str
    valor_presupuestal: Decimal  # Valor aforo (INGRESO) or Valor apropiacion (GASTO)
    valores_mensuales: Dict[str, Decimal] = field(default_factory=dict)
    es_recurso_balance: bool = False
    es_presupuesto_negativo: bool = False
    es_duplicado_potencial: bool = False
    estado_validacion: str = "Validado"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "line_id": self.line_id,
            "source_file": self.source_file,
            "source_line": self.source_line,
            "vigencia": self.vigencia,
            "tipo_movimiento": self.tipo_movimiento,
            "unidad": self.unidad,
            "seccion": self.seccion,
            "codigo_presupuestal": self.codigo_presupuestal,
            "recurso": self.recurso,
            "concepto": self.concepto,
            "valor_presupuestal": float(q2(self.valor_presupuestal)),
            "valor_presupuestal_exacto": str(q2(self.valor_presupuestal)),
            "valores_mensuales": {k: float(q2(v)) for k, v in self.valores_mensuales.items()},
            "es_recurso_balance": self.es_recurso_balance,
            "es_presupuesto_negativo": self.es_presupuesto_negativo,
            "es_duplicado_potencial": self.es_duplicado_potencial,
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
    vigencia_metadata: str = "2026"
    vigencia_source: str = "Columna CSV"
    fecha_corte_efectiva: str = "No especificada (requiere confirmación documental)"
    has_budget_column: bool = False
    budget_column_name: str = ""
    budget_sum_valid: str = "0.00"
    budget_negative_rows: int = 0
    unisalud_rows_excluded: int = 0
    unisalud_exclusions: List[Dict[str, Any]] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        d = asdict(self)
        return d
