# ARCHITECTURE.md — Arquitectura Actualizada de la Plataforma VAFI

## 1. Visión Arquitectónica por Capas

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ CAPA DE PRESENTACIÓN (React 19 + Tailwind 4 + Recharts + Code Splitting) │
│  • 20 pantallas lazy-loaded (React.lazy + Suspense)                      │
│  • Layout global: Sidebar + Topnav (Búsqueda Global + Dark/Light)        │
│  • CentavitoGlobalDrawer (Voz STT/TTS + 18 Tools + Widgets + Navigator)  │
│  • SettingsScreen → Tab 5: CentavitoAdminObservabilityPanel              │
└───────────────────────────────┬──────────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────────┐
│ CAPA COGNITIVA Y DE VERDAD FINANCIERA (TypeScript Determinístico)        │
│  • vafiFinancialTruthEngine.ts  (Fuente Única de Verdad memoizada)       │
│  • cierreFiscal2026Engine.ts    (3 CSV, 9 Agentes, 15 Valid., Estrés)    │
│  • derechoPeticionComplementEngine.ts (Oficio 2 dic, Num. 5/10/11/16)    │
│  • centavito2CognitiveEngine.ts (18 Tools, RAG, Memoria, Seguridad)      │
│  • centavitoVoiceService.ts     (Web Speech API STT/TTS es-CO)           │
└───────────────────────────────┬──────────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────────┐
│ CAPA SERVIDOR Y MOTOR ANALÍTICO PYTHON (Auditable / Decimal Exacto)      │
│  • server.ts (Express hardened: headers, rate-limit, anti-injection,     │
│    enrutador Gemini Flash/Lite, caché TTL 5m, /api/health, /api/ai/...)  │
│  • vafi_cashflow_intelligence/ (ETL Decimal, Backtesting, Exportadores   │
│    PDF ReportLab, DOCX python-docx, XLSX fórmulas vivas XlsxWriter)      │
└──────────────────────────────────────────────────────────────────────────┘
```

## 2. Principios de Diseño Implementados
- **Fuente Única de Verdad:** toda consulta sobre aforo, apropiación, recaudo, compromisos, obligaciones, pagos, caja, rezago, reaforos y balance 2027 fluye desde `getVafiFinancialTruth()` (memoizado en memoria), eliminando divergencias entre vistas.
- **Separación Cálculo vs Lenguaje:** toda operación aritmética se ejecuta en código determinístico validado (`Decimal` en Python y centavos/redondeo controlado en TypeScript). El LLM únicamente interpreta o redacta sobre contexto estructurado verificado.
- **Carga Diferida (Code Splitting):** `App.tsx` difiere los 20 módulos y `Layout.tsx` difiere `CentavitoGlobalDrawer.tsx`, reduciendo la carga inicial en un 97,0%.
- **Aislamiento de Fuentes y Reglas Presupuestales:** exclusión auditada de `03 - UNISALUD`, aislamiento de `PRESUPUESTO - SGR` (`R15`, `$480 M`), separación estricta de recursos de inversión (`R12`, `R15`, `R16.*`, `R40` = `$0` en nómina) y prohibición de subsidio cruzado entre fuentes incompatibles.
