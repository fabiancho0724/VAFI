"""AGENTE 1. INGENIERÍA Y CALIDAD DE DATOS — ETL Determinístico y Auditoría de Carga."""
from __future__ import annotations

import csv
import io
import re
import unicodedata
from collections import Counter, defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any, Dict, List, Tuple

from .models import (
    CONTROL_TOTALS,
    FileDiagnostics,
    LongitudinalRecord,
    MONTH_LABELS,
    MONTH_ORDER,
    RawAuditEvent,
    ZERO,
    q2,
)

# Detect Spanish month keywords in headers like "Valor oct", "Valor nov", "Valor dic", "Valor ene 2027"
MONTH_HEADER_RE = re.compile(
    r"(?:valor\s+)?(ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|may(?:o)?|jun(?:io)?|"
    r"jul(?:io)?|ago(?:sto)?|sep(?:tiembre|t)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)",
    re.IGNORECASE,
)


def detect_encoding_and_decode(raw_bytes: bytes) -> Tuple[str, str]:
    """
    Detect file encoding automatically prioritizing UTF-8 (with/without BOM),
    MacRoman (common in macOS Excel CSV exports in Colombia), and Windows-1252.
    """
    if raw_bytes.startswith(b"\xef\xbb\xbf"):
        return "utf-8-sig", raw_bytes.decode("utf-8-sig")

    try:
        return "utf-8", raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        pass

    # Compare MacRoman vs Windows-1252 using Spanish diacritic scoring
    mac_text = raw_bytes.decode("mac_roman", errors="replace")
    win_text = raw_bytes.decode("cp1252", errors="replace")

    spanish_markers = [
        "Código", "código", "gestión", "Matrículas", "Política", "básico",
        "Bonificación", "representación", "alimentación", "Educación",
        "económicos", "Construcción", "producción", "Viáticos", "Cátedras",
        "técnica", "académica", "cesantías", "Pedagógica", "Tecnológica",
    ]
    mac_score = sum(mac_text.count(m) for m in spanish_markers)
    win_score = sum(win_text.count(m) for m in spanish_markers)

    # Also penalize mojibake em-dash '—' or '‡' or '’' inside words typical of MacRoman decoded as cp1252
    win_mojibake = sum(win_text.count(c) for c in ["C—digo", "b‡sico", "ci—n", "Matr’culas", "Ž"])
    if mac_score > win_score or win_mojibake > 0:
        return "mac_roman", mac_text
    return "cp1252", win_text


def detect_delimiter(text: str) -> str:
    sample_lines = [ln for ln in text.splitlines()[:10] if ln.strip()]
    sample = "\n".join(sample_lines)
    counts = {sep: sample.count(sep) for sep in [";", ",", "\t", "|"]}
    best = max(counts, key=counts.get)
    return best if counts[best] > 0 else ";"


def normalize_header(h: str) -> str:
    s = (h or "").strip()
    s_nfkd = unicodedata.normalize("NFKD", s)
    s_ascii = "".join(ch for ch in s_nfkd if not unicodedata.combining(ch))
    s_clean = re.sub(r"\s+", " ", s_ascii).strip().lower()
    return s_clean


def extract_month_code(header_raw: str) -> str | None:
    norm = normalize_header(header_raw)
    m = MONTH_HEADER_RE.search(norm)
    if not m:
        return None
    token = m.group(1)[:3].lower()
    return token if token in MONTH_ORDER else None


def parse_colombian_currency(raw_val: str) -> Decimal:
    """
    Parse Colombian currency strings (e.g., '$ 45.956.164.345,00', '-$ 5.455.989.166,50')
    AND US/Excel total formats (e.g., '$39,864,134,263.25') into exact Decimal.
    """
    if raw_val is None:
        return ZERO
    s = str(raw_val).strip()
    if not s:
        return ZERO

    # Protect against formula injection prefixes if present in raw text
    is_neg = "-" in s or (s.startswith("(") and s.endswith(")"))
    cleaned = re.sub(r"[^0-9.,]", "", s)
    if not cleaned:
        return ZERO

    if "," in cleaned and "." in cleaned:
        if cleaned.rfind(",") > cleaned.rfind("."):
            # Colombian format: 45.956.164.345,00
            num_str = cleaned.replace(".", "").replace(",", ".")
        else:
            # US format: 39,864,134,263.25
            num_str = cleaned.replace(",", "")
    elif "," in cleaned:
        parts = cleaned.split(",")
        if len(parts) == 2 and len(parts[1]) <= 2:
            num_str = cleaned.replace(",", ".")
        else:
            num_str = cleaned.replace(",", "")
    else:
        parts = cleaned.split(".")
        if len(parts) > 2 or (len(parts) == 2 and len(parts[1]) == 3):
            num_str = cleaned.replace(".", "")
        else:
            num_str = cleaned

    try:
        dec = Decimal(num_str)
    except InvalidOperation:
        return ZERO
    return q2(-dec if is_neg else dec)


def sanitize_text_cell(val: str) -> str:
    """Trim whitespace and neutralize CSV formula injection characters while preserving content."""
    s = re.sub(r"\s+", " ", (val or "").strip())
    if s and s[0] in ("=", "+", "@") and not re.match(r"^[+-]?\d", s):
        s = "'" + s
    return s


def preserve_code_text(val: str) -> str:
    """Preserve budget and resource codes strictly as text (e.g., '10.0', '10.1', '10.2', '2.1.1...')."""
    return (val or "").strip()


class Agent01ETLQuality:
    """Agente 1: Ingeniería y Calidad de Datos."""

    def process_file(
        self,
        file_path: str | Path,
        tipo_movimiento: str,  # 'INGRESO' or 'GASTO'
    ) -> Tuple[List[LongitudinalRecord], FileDiagnostics]:
        path = Path(file_path)
        raw_bytes = path.read_bytes()
        encoding, text = detect_encoding_and_decode(raw_bytes)
        delimiter = detect_delimiter(text)

        reader = csv.reader(io.StringIO(text), delimiter=delimiter)
        all_rows = list(reader)
        if not all_rows:
            raise ValueError(f"El archivo {path.name} está vacío.")

        headers_raw = [h.strip() for h in all_rows[0]]
        headers_norm = [normalize_header(h) for h in headers_raw]
        data_rows = all_rows[1:]

        # Map columns dynamically
        col_map: Dict[str, int] = {}
        month_cols: List[Tuple[int, str, str]] = []  # (idx, mes_code, header_raw)

        for idx, (h_raw, h_norm) in enumerate(zip(headers_raw, headers_norm)):
            m_code = extract_month_code(h_raw)
            if m_code and ("valor" in h_norm or h_norm in MONTH_ORDER or len(h_norm) <= 10):
                month_cols.append((idx, m_code, h_raw))
                continue
            if "vigencia" in h_norm:
                col_map["vigencia"] = idx
            elif "unidad" in h_norm:
                col_map["unidad"] = idx
            elif "seccion" in h_norm:
                col_map["seccion"] = idx
            elif ("codigo" in h_norm and "recurso" in h_norm) or h_norm == "recurso":
                col_map["recurso"] = idx
            elif ("codigo" in h_norm and "concepto" in h_norm) or h_norm == "codigo":
                col_map["codigo"] = idx
            elif "concepto" in h_norm:
                col_map["concepto"] = idx

        audit_events: List[RawAuditEvent] = []
        audit_events.append(
            RawAuditEvent(
                file_name=path.name,
                line_number=1,
                severity="INFO",
                category="ENCODING_DELIMITADOR",
                detail=f"Codificación detectada: {encoding}; delimitador: '{delimiter}'; columnas mensuales detectadas: {[m[1] for m in month_cols]}.",
                action_taken="Decodificación normalizada a UTF-8 interno y preservación textual de códigos presupuestales y de recurso.",
            )
        )

        empty_rows = 0
        subtotal_total_rows = 0
        missing_key_rows = 0
        negative_value_rows = 0

        sum_gross: Dict[str, Decimal] = {m[1]: ZERO for m in month_cols}
        sum_valid: Dict[str, Decimal] = {m[1]: ZERO for m in month_cols}
        subtotal_excluded_sums: Dict[str, Decimal] = {m[1]: ZERO for m in month_cols}

        valid_parsed_rows: List[Dict[str, Any]] = []
        semantic_key_counts: Counter = Counter()
        exact_row_counts: Counter = Counter()

        for line_num, row in enumerate(data_rows, start=2):
            if not row or all(c.strip() == "" for c in row):
                empty_rows += 1
                audit_events.append(
                    RawAuditEvent(
                        file_name=path.name,
                        line_number=line_num,
                        severity="OBSERVACION",
                        category="FILA_VACIA",
                        detail="Fila completamente vacía detectada.",
                        action_taken="Excluida del dataset longitudinal.",
                    )
                )
                continue

            def get_col(name: str) -> str:
                i = col_map.get(name)
                if i is None or i >= len(row):
                    return ""
                return row[i]

            vigencia = sanitize_text_cell(get_col("vigencia"))
            unidad = sanitize_text_cell(get_col("unidad"))
            seccion = sanitize_text_cell(get_col("seccion")) if "seccion" in col_map else ""
            codigo = preserve_code_text(get_col("codigo"))
            recurso = preserve_code_text(get_col("recurso"))
            concepto = sanitize_text_cell(get_col("concepto"))

            month_vals: Dict[str, Decimal] = {}
            for m_idx, m_code, _ in month_cols:
                raw_v = row[m_idx] if m_idx < len(row) else ""
                val_dec = parse_colombian_currency(raw_v)
                month_vals[m_code] = val_dec
                sum_gross[m_code] += val_dec

            # Detect subtotal / total row (e.g., line 1967 in Gastos Mensuales.csv)
            all_keys_empty = (not vigencia and not unidad and not codigo and not recurso and not concepto)
            has_nonzero = any(v != ZERO for v in month_vals.values())
            explicit_total_kw = any(
                kw in f"{unidad} {concepto}".upper()
                for kw in ["TOTAL GENERAL", "SUBTOTAL", "GRAN TOTAL"]
            )
            if (all_keys_empty and has_nonzero) or explicit_total_kw:
                subtotal_total_rows += 1
                for m_code, v in month_vals.items():
                    subtotal_excluded_sums[m_code] += v
                audit_events.append(
                    RawAuditEvent(
                        file_name=path.name,
                        line_number=line_num,
                        severity="ALERTA",
                        category="FILA_TOTAL_EXCLUIDA",
                        detail="Fila de total/subtotal detectada sin identificadores presupuestales (prevención de doble contabilización).",
                        oct_value=str(month_vals.get("oct", ZERO)),
                        nov_value=str(month_vals.get("nov", ZERO)),
                        action_taken="Excluida de la tabla longitudinal y documentada en el puente de conciliación.",
                    )
                )
                continue

            # Detect missing key attributes (kept, not silently deleted)
            missing_fields = [
                fname for fname, fval in [
                    ("Vigencia", vigencia), ("Unidad", unidad), ("Recurso", recurso), ("Concepto", concepto)
                ] if not fval
            ]
            if missing_fields:
                missing_key_rows += 1
                audit_events.append(
                    RawAuditEvent(
                        file_name=path.name,
                        line_number=line_num,
                        severity="OBSERVACION",
                        category="ATRIBUTOS_FALTANTES",
                        detail=f"Campos vacíos: {', '.join(missing_fields)}.",
                        oct_value=str(month_vals.get("oct", ZERO)),
                        nov_value=str(month_vals.get("nov", ZERO)),
                        action_taken="Conservado con marca de observación para trazabilidad.",
                    )
                )

            has_negative = any(v < ZERO for v in month_vals.values())
            if has_negative:
                negative_value_rows += 1
                audit_events.append(
                    RawAuditEvent(
                        file_name=path.name,
                        line_number=line_num,
                        severity="OBSERVACION",
                        category="VALOR_NEGATIVO_AJUSTE",
                        detail=f"Registro negativo/reversión conservado: Recurso {recurso} | {codigo} | {concepto[:60]}.",
                        oct_value=str(month_vals.get("oct", ZERO)),
                        nov_value=str(month_vals.get("nov", ZERO)),
                        action_taken="Conservado e identificado como ajuste o reversión presupuestal/contable.",
                    )
                )

            for m_code, v in month_vals.items():
                sum_valid[m_code] += v

            sem_key = (vigencia, unidad, seccion, codigo, recurso, concepto)
            exact_key = sem_key + tuple(str(month_vals[m[1]]) for m in month_cols)
            semantic_key_counts[sem_key] += 1
            exact_row_counts[exact_key] += 1

            valid_parsed_rows.append(
                {
                    "line_num": line_num,
                    "vigencia": vigencia or "2026",
                    "unidad": unidad or "SIN UNIDAD",
                    "seccion": seccion or ("NO APLICA (INGRESOS)" if tipo_movimiento == "INGRESO" else "SIN SECCIÓN"),
                    "codigo": codigo or "SIN CÓDIGO",
                    "recurso": recurso or "SIN RECURSO",
                    "concepto": concepto or "SIN CONCEPTO",
                    "month_vals": month_vals,
                    "exact_key": exact_key,
                    "missing_fields": missing_fields,
                }
            )

        # Flag exact non-zero duplicates (do NOT delete automatically)
        exact_nonzero_dups = {
            k: cnt for k, cnt in exact_row_counts.items()
            if cnt > 1 and any(Decimal(x) != ZERO for x in k[6:])
        }
        for k, cnt in exact_nonzero_dups.items():
            audit_events.append(
                RawAuditEvent(
                    file_name=path.name,
                    line_number=0,
                    severity="OBSERVACION",
                    category="DUPLICADO_EXACTO_NO_CERO",
                    detail=f"Registro idéntico repetido {cnt} veces (conservado sin eliminación automática): {k[1]} | Rec {k[4]} | {k[3]} | {k[5][:45]}.",
                    oct_value=k[6] if len(k) > 6 else None,
                    nov_value=k[7] if len(k) > 7 else None,
                    action_taken="Marcado como duplicado potencial; requiere verificación en sistema financiero origen (SIIF/ERP) porque puede corresponder a múltiples proyectos/subcuentas.",
                )
            )

        # Build longitudinal records
        records: List[LongitudinalRecord] = []
        naturaleza = (
            "Ingreso reportado (pendiente confirmar si es recaudo efectivo en bancos)"
            if tipo_movimiento == "INGRESO"
            else "Gasto reportado (pendiente confirmar si corresponde a compromiso, obligación o pago efectivo)"
        )
        for idx_row, item in enumerate(valid_parsed_rows, start=1):
            is_exact_dup = item["exact_key"] in exact_nonzero_dups
            for _, m_code, _ in month_cols:
                val = item["month_vals"][m_code]
                estado = "Validado"
                if item["missing_fields"] or is_exact_dup or val < ZERO:
                    estado = "Validado con observaciones"
                records.append(
                    LongitudinalRecord(
                        record_id=f"{tipo_movimiento[:3]}-{item['line_num']}-{m_code}",
                        source_file=path.name,
                        source_line=item["line_num"],
                        vigencia=item["vigencia"],
                        mes_code=m_code,
                        mes_label=MONTH_LABELS.get(m_code, m_code.capitalize()),
                        mes_order=MONTH_ORDER.get(m_code, 99),
                        tipo_movimiento=tipo_movimiento,
                        unidad=item["unidad"],
                        seccion=item["seccion"],
                        codigo_presupuestal=item["codigo"],
                        recurso=item["recurso"],
                        concepto=item["concepto"],
                        valor=val,
                        es_negativo=val < ZERO,
                        es_duplicado_potencial=is_exact_dup,
                        naturaleza_dato=naturaleza,
                        estado_validacion=estado,
                    )
                )

        # Build Reconciliation Bridge against Section 18 Controls
        ctrl_key = "ingresos" if tipo_movimiento == "INGRESO" else "gastos"
        ctrl_expected = CONTROL_TOTALS[ctrl_key]
        control_diff: Dict[str, str] = {}
        reconciliation_bridge: List[Dict[str, Any]] = []

        for _, m_code, _ in month_cols:
            gross_v = sum_gross[m_code]
            excl_v = subtotal_excluded_sums[m_code]
            valid_v = sum_valid[m_code]
            exp_v = ctrl_expected.get(m_code)
            diff_v = (valid_v - exp_v) if exp_v is not None else ZERO
            control_diff[m_code] = str(q2(diff_v))
            reconciliation_bridge.append(
                {
                    "mes": m_code,
                    "mes_label": MONTH_LABELS.get(m_code, m_code),
                    "suma_bruta_todas_las_filas": str(q2(gross_v)),
                    "ajuste_exclusion_filas_totalizadoras": str(q2(-excl_v)),
                    "suma_depurada_registros_validos": str(q2(valid_v)),
                    "control_referencia_seccion_18": str(q2(exp_v)) if exp_v is not None else "N/A (mes adicional)",
                    "diferencia_contra_control": str(q2(diff_v)),
                    "conciliado_exacto": (diff_v == ZERO) if exp_v is not None else True,
                }
            )

        diagnostics = FileDiagnostics(
            file_name=path.name,
            tipo_movimiento=tipo_movimiento,
            encoding_detected=encoding,
            delimiter_detected=delimiter,
            headers_raw=headers_raw,
            headers_normalized=headers_norm,
            month_columns_detected=[m[1] for m in month_cols],
            total_raw_rows=len(data_rows),
            valid_rows=len(valid_parsed_rows),
            empty_rows=empty_rows,
            subtotal_total_rows_excluded=subtotal_total_rows,
            missing_key_rows=missing_key_rows,
            negative_value_rows=negative_value_rows,
            potential_duplicate_groups=sum(1 for cnt in semantic_key_counts.values() if cnt > 1),
            exact_nonzero_duplicate_groups=len(exact_nonzero_dups),
            sum_gross_including_totals={k: str(q2(v)) for k, v in sum_gross.items()},
            sum_valid_depurado={k: str(q2(v)) for k, v in sum_valid.items()},
            control_expected={k: str(q2(v)) for k, v in ctrl_expected.items()},
            control_diff=control_diff,
            reconciliation_bridge=reconciliation_bridge,
            audit_events=audit_events,
        )
        return records, diagnostics
