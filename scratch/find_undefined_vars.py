import re

with open('src/lib/presupuestoComparativoEngine.ts') as f:
    text = f.read()

# Extract buildPresupuestoComparativo
start = text.find('export function buildPresupuestoComparativo(')
end = text.find('export function exportComparativoToCSV(')
code = text[start:end]

# Remove single-line comments
code = re.sub(r'//.*', '', code)
# Remove multi-line comments
code = re.sub(r'/\*[\s\S]*?\*/', '', code)
# Remove strings: single-quoted, double-quoted, and backtick template literals
code = re.sub(r"'[^'\\]*(?:\\.[^'\\]*)*'", "''", code)
code = re.sub(r'"[^"\\]*(?:\\.[^"\\]*)*"', '""', code)
code = re.sub(r'`[^`\\]*(?:\\.[^`\\]*)*`', '``', code)

# Let's find all defined variables (const, let, var, function params, catch params, for/forEach params)
defined = set()
for m in re.finditer(r'\b(?:const|let|var)\s+([a-zA-Z_][a-zA-Z0-9_]*)', code):
    defined.add(m.group(1))

# Also function parameters
defined.update(['data2025', 'data2026', 'data2027Param', 'ipcReferencia', 'ipcRate', 'data2027'])
# Also arrow function parameters (common patterns)
for m in re.finditer(r'\(([a-zA-Z_][a-zA-Z0-9_]*)(?:\s*:\s*[^)]+)?\)\s*=>', code):
    defined.add(m.group(1))
for m in re.finditer(r'\b([a-zA-Z_][a-zA-Z0-9_]*)\s*=>', code):
    defined.add(m.group(1))
for m in re.finditer(r'\.forEach\(\(?([a-zA-Z_][a-zA-Z0-9_]*)', code):
    defined.add(m.group(1))
for m in re.finditer(r'\.map\(\(?([a-zA-Z_][a-zA-Z0-9_]*)', code):
    defined.add(m.group(1))
for m in re.finditer(r'\.filter\(\(?([a-zA-Z_][a-zA-Z0-9_]*)', code):
    defined.add(m.group(1))
for m in re.finditer(r'\.reduce\(\(?([a-zA-Z_][a-zA-Z0-9_]*),\s*([a-zA-Z_][a-zA-Z0-9_]*)', code):
    defined.add(m.group(1))
    defined.add(m.group(2))

# Global JS objects and keywords
globals_js = {
    'true', 'false', 'null', 'undefined', 'Math', 'Number', 'Set', 'Array', 'Date', 'String', 'Object', 'Boolean',
    'console', 'loadDefaultData', 'formatCOP', 'formatCOPM', 'formatPercent', 'formatPP', 'exportComparativoToExcel',
    'PresupuestoItem', 'ComparisonRow', 'RecursoComparison', 'RubroAggregatedComparison', 'UnidadComparison',
    'ComponenteGastoComparison', 'IndicadorPresupuestal', 'AlertaPresupuestal', 'DeltaComparativoItem',
    'AnalisisCPS', 'AnalisisPosgrados', 'AnalisisInversionNorma', 'AnalisisProyecto2027', 'PresupuestoComparativoResult',
    'return', 'if', 'else', 'for', 'while', 'switch', 'case', 'break', 'new', 'typeof', 'instanceof', 'void', 'delete',
    'throw', 'try', 'catch', 'finally', 'default', 'function', 'class', 'import', 'export', 'as', 'from', 'in', 'of',
    'this', 'super', 'extends', 'implements', 'interface', 'type', 'keyof'
}

# Now let's inspect usage
# We find usages in object properties or expressions: e.g., 'prop: foo' or 'foo +' or '(foo)'
usage_patterns = [
    r':\s*([a-zA-Z_][a-zA-Z0-9_]*)',  # e.g. base2025: total2025
    r'\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*[+\-*/<>=]',
    r'[+\-*/<>=]\s*([a-zA-Z_][a-zA-Z0-9_]*)\b',
    r'\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\)',
    r'\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\?',
    r'\?\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*:',
    r':\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*;'
]

candidates = set()
for p in usage_patterns:
    for m in re.finditer(p, code):
        candidates.add(m.group(1))

# Also object property names that might be shorthand, or plain variable statements
undefined = []
for c in sorted(candidates):
    if c not in defined and c not in globals_js:
        # Check if it's a property on an object (e.g. obj.c) - ignore if preceding char is '.'
        # Let's see if c appears anywhere standalone
        standalone = re.findall(rf'(?<!\.)\b{c}\b(?!\s*:)', code)
        if standalone:
            undefined.append(c)

print("Detected potentially undefined variables in buildPresupuestoComparativo:")
for u in undefined:
    print(" -", u)
