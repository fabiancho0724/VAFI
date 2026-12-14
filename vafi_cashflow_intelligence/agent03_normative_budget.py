"""AGENTE 3. ESPECIALISTA NORMATIVO Y PRESUPUESTAL — Catálogo Maestro de Recursos y Matriz de Compatibilidad."""
from __future__ import annotations

from dataclasses import dataclass, asdict
from decimal import Decimal
from typing import Any, Dict, List

from .models import LongitudinalRecord, ZERO, q2


@dataclass
class ResourceRule:
    codigo: str
    denominacion_preliminar: str
    denominacion_contrastada_csv: str
    agrupacion_macro: str  # Transferencias Nacionales | Inversión | Recursos Propios | Fondos Especiales | Convenios
    tipo_destinacion: str  # Libre / Funcionamiento | Destinación Específica | Destinación Específica - Inversión | Pendiente de validación
    es_restringido: bool
    gastos_autorizados: List[str]
    gastos_restringidos: List[str]
    excepciones: str
    fundamento_normativo: str
    estado_verificacion: str  # Validado | Validado con observaciones | Pendiente de validación institucional
    fecha_actualizacion: str = "2026-12-14"


MASTER_RESOURCE_CATALOG: Dict[str, ResourceRule] = {
    "10.0": ResourceRule(
        codigo="10.0",
        denominacion_preliminar="Aportes Nación – Funcionamiento",
        denominacion_contrastada_csv="Aportes para Funcionamiento (1.1.02.06.006.01.01)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Funcionamiento recurrente",
        es_restringido=False,
        gastos_autorizados=["2.1.1 Gastos de personal", "2.1.2 Gastos de funcionamiento", "2.1.3 Transferencias corrientes", "2.1.8 Tasas y multas"],
        gastos_restringidos=["2.3 Gastos de inversión (requiere autorización presupuestal explícita)"],
        excepciones="Sujeto a distribución aprobada en el presupuesto anual de la UPTC y principio de especialización presupuestal.",
        fundamento_normativo="Constitución Política Art. 69; Ley 30 de 1992 Arts. 84-86; Estatuto Presupuestal UPTC.",
        estado_verificacion="Validado",
    ),
    "10.1": ResourceRule(
        codigo="10.1",
        denominacion_preliminar="PIC Convencional",
        denominacion_contrastada_csv="Aportes PIC Convencional (1.1.02.06.006.01.06)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Destinación Específica (Plan Integral de Cobertura)",
        es_restringido=True,
        gastos_autorizados=["2.1.1 Gastos de personal asociados a ampliación de cobertura", "2.1.2 Funcionamiento asociado al PIC"],
        gastos_restringidos=["Gastos ajenos al plan de cobertura aprobado por MEN/UPTC"],
        excepciones="Verificar acto administrativo MEN / resolución de asignación vigente.",
        fundamento_normativo="Ley 30 de 1992; lineamientos MEN Plan Integral de Cobertura (verificar resolución específica de vigencia 2026).",
        estado_verificacion="Validado con observaciones",
    ),
    "10.2": ResourceRule(
        codigo="10.2",
        denominacion_preliminar="PIC Territorial",
        denominacion_contrastada_csv="Aportes PIC Territorial (1.1.02.06.006.01.07)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Destinación Específica (Cobertura Territorial)",
        es_restringido=True,
        gastos_autorizados=["2.1.1 Personal de programas territoriales", "2.1.2 Funcionamiento y dotación sede/regional"],
        gastos_restringidos=["Traslados a gastos generales sin relación territorial"],
        excepciones="Verificar convenio/resolución MEN de asignación territorial vigente.",
        fundamento_normativo="Ley 30 de 1992; lineamientos MEN cobertura regional (soporte documental de vigencia por verificar).",
        estado_verificacion="Validado con observaciones",
    ),
    "10.3": ResourceRule(
        codigo="10.3",
        denominacion_preliminar="Pendiente de validación institucional",
        denominacion_contrastada_csv="Aportes Procesos de fortalecimiento a la gestión (1.1.02.06.006.01.08)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Pendiente de validación institucional",
        es_restringido=True,
        gastos_autorizados=["Por validar según acto administrativo de asignación MEN (en CSV ejecuta 2.1.1 y 2.1.2)"],
        gastos_restringidos=["No compensar automáticamente otras fuentes hasta validar destinación"],
        excepciones="Requiere cargar resolución de incorporación presupuestal 2026.",
        fundamento_normativo="Pendiente de verificación documental en Estatuto Presupuestal UPTC y resolución MEN.",
        estado_verificacion="Pendiente de validación institucional",
    ),
    "10.5": ResourceRule(
        codigo="10.5",
        denominacion_preliminar="Política de Gratuidad",
        denominacion_contrastada_csv="Matrículas Pregrado - Política de Gratuidad (1.1.02.06.006.01.10)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Destinación Específica (Compensación Matrículas Pregrado)",
        es_restringido=True,
        gastos_autorizados=["2.1.1 Personal", "2.1.2 Funcionamiento misional cubierto por derechos de matrícula compensados"],
        gastos_restringidos=["Uso ajeno a la compensación del valor de matrícula pregrado y reglas del reglamento operativo"],
        excepciones="Sujeto a liquidación y giros del Ministerio de Educación Nacional.",
        fundamento_normativo="Ley 2307 de 2023 y reglamentación vigente de la Política de Gratuidad en Educación Superior.",
        estado_verificacion="Validado con observaciones",
    ),
    "12": ResourceRule(
        codigo="12",
        denominacion_preliminar="Estampilla otras universidades",
        denominacion_contrastada_csv="Estampilla Pro-Universidad Nacional y Demás Entidades Estatales de Colombia (1.1.02.06.006.07.01)",
        agrupacion_macro="Inversión",
        tipo_destinacion="Destinación Específica - Inversión",
        es_restringido=True,
        gastos_autorizados=["2.3 Gastos de inversión (infraestructura, laboratorios, dotación, proyectos de inversión)"],
        gastos_restringidos=["2.1.1 Gastos de personal de planta", "2.1.2 Gastos corrientes de funcionamiento ordinario"],
        excepciones="Estricto cumplimiento de destinación legal de la Estampilla Pro-UNAL.",
        fundamento_normativo="Ley 1697 de 2013 (creación Estampilla Pro-Universidad Nacional y demás universidades estatales).",
        estado_verificacion="Validado",
    ),
    "13": ResourceRule(
        codigo="13",
        denominacion_preliminar="Excedentes de cooperativas",
        denominacion_contrastada_csv="Excedentes Cooperativas Art. 142, Ley 1819 del 2016 (1.1.02.06.006.06.00)",
        agrupacion_macro="Destinación Específica",
        tipo_destinacion="Destinación Específica",
        es_restringido=True,
        gastos_autorizados=["Programas de educación superior / becas / proyectos definidos por norma y acuerdo institucional"],
        gastos_restringidos=["Gastos ordinarios no compatibles con destinación legal"],
        excepciones="Sin movimientos en octubre-noviembre 2026; validar saldos de balance si existen.",
        fundamento_normativo="Ley 1819 de 2016 Art. 142 (destinación de excedentes cooperativos a educación superior pública).",
        estado_verificacion="Validado con observaciones",
    ),
    "14": ResourceRule(
        codigo="14",
        denominacion_preliminar="Pendiente de validación institucional",
        denominacion_contrastada_csv="Matrículas Pregrado FSE (1.1.02.06.006.01.03) y Política Gratuidad (1.1.02.06.006.06.02)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Pendiente de validación institucional",
        es_restringido=True,
        gastos_autorizados=["En CSV ejecuta 2.1.1 (seguridad social/cesantías), 2.1.2 y 2.1.3; validar regla exacta FSE/Gratuidad"],
        gastos_restringidos=["No mezclar automáticamente con recursos propios hasta conciliar ajuste negativo de -$5.455,99 M"],
        excepciones="Presenta reclasificación/ajuste negativo en noviembre de -$5.455.989.166,50 que requiere soporte contable.",
        fundamento_normativo="Pendiente de validación documental (Fondo Solidario para la Educación / Política de Gratuidad).",
        estado_verificacion="Pendiente de validación institucional",
    ),
    "15": ResourceRule(
        codigo="15",
        denominacion_preliminar="Sistema General de Regalías",
        denominacion_contrastada_csv="Asignaciones del Sistema General de Regalías / Extensión SGR (1.1.02.06.002.01.03.00)",
        agrupacion_macro="Inversión",
        tipo_destinacion="Destinación Específica - Proyecto SGR",
        es_restringido=True,
        gastos_autorizados=["2.3 Gastos de inversión de proyectos aprobados SGR (en CSV también aparece línea 2.1.2 por validar)"],
        gastos_restringidos=["Todo gasto por fuera del proyecto SGR aprobado y su presupuesto bienal"],
        excepciones="Se maneja en presupuesto bienal independiente (unidad PRESUPUESTO - SGR).",
        fundamento_normativo="Constitución Política Art. 361; Ley 2056 de 2020 (Régimen del Sistema General de Regalías).",
        estado_verificacion="Validado",
    ),
    "16.0": ResourceRule(
        codigo="16.0",
        denominacion_preliminar="Aportes de inversión",
        denominacion_contrastada_csv="Aportes para Inversión y Rendimientos Financieros CREE/Inversión (1.1.02.06.006.01.02)",
        agrupacion_macro="Inversión",
        tipo_destinacion="Destinación Específica - Inversión",
        es_restringido=True,
        gastos_autorizados=["2.3 Gastos de inversión"],
        gastos_restringidos=["2.1.1 Gastos de personal de planta", "2.1.2 Funcionamiento general"],
        excepciones="Solo proyectos inscritos en banco de proyectos institucional.",
        fundamento_normativo="Ley 30 de 1992; Estatuto Presupuestal UPTC; disposiciones de inversión pública.",
        estado_verificacion="Validado",
    ),
    "16.1": ResourceRule(
        codigo="16.1",
        denominacion_preliminar="Recursos de inversión – clasificación específica por validar",
        denominacion_contrastada_csv="Inversión PFB Plan de Fomento al Bienestar (1.1.02.06.006.01.11)",
        agrupacion_macro="Inversión",
        tipo_destinacion="Destinación Específica - Inversión (Por validar resolución)",
        es_restringido=True,
        gastos_autorizados=["2.3 Inversión en Plan de Fomento al Bienestar"],
        gastos_restringidos=["Funcionamiento ordinario y nómina de planta"],
        excepciones="Clasificación específica sujeta a validación de resolución MEN / PFB.",
        fundamento_normativo="Pendiente verificación de acto administrativo MEN Plan de Fomento al Bienestar (PFB).",
        estado_verificacion="Pendiente de validación institucional",
    ),
    "16.2": ResourceRule(
        codigo="16.2",
        denominacion_preliminar="Recursos de inversión – clasificación específica por validar",
        denominacion_contrastada_csv="Inversión PFC Plan de Fomento a la Calidad (1.1.02.06.006.01.12)",
        agrupacion_macro="Inversión",
        tipo_destinacion="Destinación Específica - Inversión (Por validar resolución)",
        es_restringido=True,
        gastos_autorizados=["2.3 Inversión en Plan de Fomento a la Calidad"],
        gastos_restringidos=["Funcionamiento ordinario y nómina de planta"],
        excepciones="En oct-nov solo registra rendimientos financieros; sin ejecución de gasto reportada en el período.",
        fundamento_normativo="Pendiente verificación de acto administrativo MEN Plan de Fomento a la Calidad (PFC).",
        estado_verificacion="Pendiente de validación institucional",
    ),
    "17": ResourceRule(
        codigo="17",
        denominacion_preliminar="Devolución descuento electoral",
        denominacion_contrastada_csv="Devolución de descuento por votación (1.1.02.06.006.01.04)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Compensación de ingresos de matrícula (Funcionamiento)",
        es_restringido=False,
        gastos_autorizados=["2.1.1 Personal", "2.1.2 Funcionamiento institucional"],
        gastos_restringidos=["Verificar restricciones internas del Estatuto Presupuestal UPTC"],
        excepciones="Compensa el 10% de descuento electoral otorgado a estudiantes votantes.",
        fundamento_normativo="Ley 403 de 1997 (estímulos al sufragante y compensación a IES públicas).",
        estado_verificacion="Validado",
    ),
    "18": ResourceRule(
        codigo="18",
        denominacion_preliminar="Artículo 87 – CESU",
        denominacion_contrastada_csv="Artículo 87 CESU (1.1.02.06.006.01.05)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Funcionamiento / Fortalecimiento según distribución CESU",
        es_restringido=True,
        gastos_autorizados=["2.1.1 Personal / pensiones", "2.1.2 Funcionamiento según metas Art. 87"],
        gastos_restringidos=["Verificar metas e indicadores acordados con el CESU"],
        excepciones="Sujeto a fórmula de distribución del CESU.",
        fundamento_normativo="Ley 30 de 1992 Art. 87.",
        estado_verificacion="Validado",
    ),
    "20": ResourceRule(
        codigo="20",
        denominacion_preliminar="Recursos propios",
        denominacion_contrastada_csv="Recursos Propios (Pregrado inscripciones, matrículas, grados, arrendamientos, rendimientos)",
        agrupacion_macro="Recursos Propios",
        tipo_destinacion="Libre destinación institucional (sujeta a presupuesto)",
        es_restringido=False,
        gastos_autorizados=["2.1.1 Personal", "2.1.2 Funcionamiento", "2.1.3 Transferencias", "2.1.8 Tasas/GMF", "2.3 Inversión autorizada"],
        gastos_restringidos=["Requiere apropiación vigente en el Estatuto Presupuestal UPTC"],
        excepciones="Principal colchón de flexibilidad operativa de la Universidad.",
        fundamento_normativo="Constitución Política Art. 69; Ley 30 de 1992; Estatuto General y Presupuestal UPTC.",
        estado_verificacion="Validado",
    ),
    "21": ResourceRule(
        codigo="21",
        denominacion_preliminar="Devolución IVA",
        denominacion_contrastada_csv="Devolución IVA - Instituciones de Educación Superior (1.1.02.06.006.02)",
        agrupacion_macro="Transferencias Nacionales",
        tipo_destinacion="Funcionamiento / Devolución tributaria IES",
        es_restringido=False,
        gastos_autorizados=["2.1.1 Personal", "2.1.2 Funcionamiento (validar acuerdos internos sobre destino específico)"],
        gastos_restringidos=["Sujeto a aprobación presupuestal del Consejo Superior"],
        excepciones="En oct-nov 2026 presenta recaudos por $2.576,2 M sin gastos ejecutados en el bimestre.",
        fundamento_normativo="Estatuto Tributario Art. 92 (devolución de IVA a IES estatales).",
        estado_verificacion="Validado con observaciones",
    ),
    "31": ResourceRule(
        codigo="31",
        denominacion_preliminar="Posgrados",
        denominacion_contrastada_csv="Posgrados (Matrículas, Derechos de grado, Inscripciones, Certificaciones)",
        agrupacion_macro="Fondos Especiales",
        tipo_destinacion="Fondo Especial / Destinación Específica por Facultad y Programa",
        es_restringido=True,
        gastos_autorizados=["2.1.2 Operación de posgrados, cátedras posgrados, dotación, viáticos, apoyos de cada programa"],
        gastos_restringidos=["No compensar déficits generales de funcionamiento fuera del porcentaje institucional parametrizado"],
        excepciones="Distribución interna parametrizable (ej. porcentaje administración central vs facultad/programa según acuerdo CSU vigente — validar porcentaje exacto).",
        fundamento_normativo="Estatuto General UPTC; Acuerdos del Consejo Superior sobre Fondos Especiales y Posgrados (verificar número y vigencia).",
        estado_verificacion="Validado con observaciones",
    ),
    "32": ResourceRule(
        codigo="32",
        denominacion_preliminar="Extensión",
        denominacion_contrastada_csv="Extensión y venta de bienes/servicios agropecuarios y técnicos (32)",
        agrupacion_macro="Fondos Especiales",
        tipo_destinacion="Fondo Especial de Extensión",
        es_restringido=True,
        gastos_autorizados=["2.1.2 Gastos operativos de proyectos de extensión y servicios"],
        gastos_restringidos=["Nómina ordinaria de planta ajena a proyectos de extensión"],
        excepciones="Sujeto a distribución de administración institucional definida en reglamento de extensión UPTC.",
        fundamento_normativo="Estatuto General UPTC y Reglamento de Extensión Universitaria (verificar acuerdo vigente).",
        estado_verificacion="Validado con observaciones",
    ),
    "33": ResourceRule(
        codigo="33",
        denominacion_preliminar="Convenios con derechos",
        denominacion_contrastada_csv="Convenios con derechos económicos e Investigación (33)",
        agrupacion_macro="Convenios",
        tipo_destinacion="Destinación Específica Contractual (por convenio)",
        es_restringido=True,
        gastos_autorizados=["Exclusivamente gastos previstos en el presupuesto de cada convenio específico"],
        gastos_restringidos=["Prohibido usar saldos de un convenio para pagar obligaciones de otro convenio o de funcionamiento general"],
        excepciones="Solo el porcentaje de administración/estampilla pactado ingresa como recurso institucional.",
        fundamento_normativo="Estatuto de Contratación UPTC; cláusulas contractuales de cada convenio; Estatuto Presupuestal UPTC.",
        estado_verificacion="Validado",
    ),
    "34": ResourceRule(
        codigo="34",
        denominacion_preliminar="Convenios sin derechos",
        denominacion_contrastada_csv="Convenios sin derechos económicos / ICETEX Acuerdo 001 de 2019 (34)",
        agrupacion_macro="Convenios",
        tipo_destinacion="Destinación Específica Contractual",
        es_restringido=True,
        gastos_autorizados=["Exclusivamente objeto del convenio específico y apoyos estudiantiles vinculados"],
        gastos_restringidos=["Cualquier gasto ajeno al convenio"],
        excepciones="En oct-nov 2026 no registró ingresos nuevos; ejecuta contra saldos previos de convenios.",
        fundamento_normativo="Estatuto de Contratación UPTC; Acuerdos institucionales específicos (ej. Acuerdo 001 de 2019 ICETEX).",
        estado_verificacion="Validado",
    ),
    "35": ResourceRule(
        codigo="35",
        denominacion_preliminar="Educación continuada",
        denominacion_contrastada_csv="Educación continuada (1.1.02.05.001.09.01.05)",
        agrupacion_macro="Fondos Especiales",
        tipo_destinacion="Fondo Especial de Educación Continuada",
        es_restringido=True,
        gastos_autorizados=["2.1.2 Honorarios, materiales, logística y operación de cursos/diplomados"],
        gastos_restringidos=["Gastos ordinarios ajenos al programa salvo porcentaje institucional reglamentado"],
        excepciones="Verificar reglamento vigente de educación continuada UPTC.",
        fundamento_normativo="Estatuto General y reglamentación interna de Educación Continuada UPTC.",
        estado_verificacion="Validado con observaciones",
    ),
    "40": ResourceRule(
        codigo="40",
        denominacion_preliminar="Estampilla Pro UPTC",
        denominacion_contrastada_csv="Estampilla pro Universidad Pedagógica y Tecnológica de Colombia (1.1.01.02.300.32)",
        agrupacion_macro="Inversión",
        tipo_destinacion="Destinación Específica - Inversión UPTC",
        es_restringido=True,
        gastos_autorizados=["2.3 Gastos de inversión (infraestructura física, tecnológica, investigación, dotación según ley estampilla)"],
        gastos_restringidos=["2.1.1 Nómina ordinaria y gastos corrientes de funcionamiento"],
        excepciones="Destinación legal obligatoria; no compensable con funcionamiento.",
        fundamento_normativo="Leyes autorizadoras de la Estampilla Pro-UPTC y ordenanzas departamentales aplicables (verificar compilación vigente).",
        estado_verificacion="Validado",
    ),
}


class Agent03NormativeBudget:
    """Agente 3: Especialista Normativo y Presupuestal."""

    def __init__(self, custom_rules: Dict[str, ResourceRule] | None = None):
        self.catalog: Dict[str, ResourceRule] = dict(MASTER_RESOURCE_CATALOG)
        if custom_rules:
            self.catalog.update(custom_rules)

    def get_rule(self, recurso_code: str) -> ResourceRule:
        if recurso_code in self.catalog:
            return self.catalog[recurso_code]
        return ResourceRule(
            codigo=recurso_code,
            denominacion_preliminar="Recurso no catalogado — Pendiente de validación institucional",
            denominacion_contrastada_csv="No encontrado en catálogo maestro",
            agrupacion_macro="Pendiente de validación",
            tipo_destinacion="Pendiente de validación institucional",
            es_restringido=True,
            gastos_autorizados=["Pendiente de verificación normativa"],
            gastos_restringidos=["No autorizar compensación automática"],
            excepciones="Clasificado preventivamente como restringido.",
            fundamento_normativo="Sin evidencia documental suficiente; pendiente de validación.",
            estado_verificacion="Pendiente de validación institucional",
        )

    def evaluate_compatibility(self, records: List[LongitudinalRecord]) -> Dict[str, Any]:
        """
        Inspect all expense records against normative compatibility rules.
        Flags potential incompatibilities (e.g., investment resource executing 2.1.x, or unverified resources).
        """
        incompatibilities: List[Dict[str, Any]] = []
        observed_resources = sorted({r.recurso for r in records})

        for r in records:
            if r.tipo_movimiento != "GASTO" or r.valor == ZERO:
                continue
            rule = self.get_rule(r.recurso)
            cod = r.codigo_presupuestal
            # Check investment-only resources executing functioning codes (2.1.*)
            if rule.agrupacion_macro == "Inversión" and cod.startswith("2.1."):
                incompatibilities.append(
                    {
                        "record_id": r.record_id,
                        "mes": r.mes_code,
                        "recurso": r.recurso,
                        "denominacion": rule.denominacion_preliminar,
                        "unidad": r.unidad,
                        "codigo": cod,
                        "concepto": r.concepto,
                        "valor": float(q2(r.valor)),
                        "severidad": "ALERTA_NORMATIVA",
                        "motivo": f"Recurso clasificado como Inversión ({r.recurso} - {rule.denominacion_preliminar}) registra gasto en código 2.1.x ({cod}). Verificar soporte presupuestal y compatibilidad legal.",
                    }
                )
            # Check functioning resource executing investment (2.3.*)
            elif r.recurso in ("10.0", "10.1", "10.2") and cod.startswith("2.3."):
                incompatibilities.append(
                    {
                        "record_id": r.record_id,
                        "mes": r.mes_code,
                        "recurso": r.recurso,
                        "denominacion": rule.denominacion_preliminar,
                        "unidad": r.unidad,
                        "codigo": cod,
                        "concepto": r.concepto,
                        "valor": float(q2(r.valor)),
                        "severidad": "OBSERVACION_NORMATIVA",
                        "motivo": f"Recurso de funcionamiento ({r.recurso}) registra gasto en código 2.3.x ({cod}). Verificar autorización presupuestal.",
                    }
                )

        pending_validation_resources = [
            rec for rec in observed_resources
            if self.get_rule(rec).estado_verificacion == "Pendiente de validación institucional"
        ]

        return {
            "catalogo_recursos": [asdict(self.get_rule(rec)) for rec in observed_resources],
            "total_recursos_catalogados": len(observed_resources),
            "recursos_restringidos_count": sum(1 for rec in observed_resources if self.get_rule(rec).es_restringido),
            "recursos_pendientes_validacion": pending_validation_resources,
            "alertas_compatibilidad": incompatibilities,
            "principios_activos": [
                "No compensación automática entre fuentes con destinación específica y funcionamiento.",
                "Principio de especialización y anualidad presupuestal (Estatuto Presupuestal UPTC).",
                "Las reglas preliminares son controles analíticos y no constituyen autorización automática de gasto.",
                "Recursos 10.3, 14, 16.1 y 16.2 clasificados como Pendiente de validación institucional hasta carga de acto administrativo.",
            ],
        }
