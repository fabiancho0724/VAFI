import json

with open('src/data/presupuestoInicial2025.json') as f:
    raw2025 = json.load(f)
with open('src/data/presupuestoInicial2026.json') as f:
    raw2026 = json.load(f)
with open('src/data/proyectoPresupuesto2027.json') as f:
    raw2027 = json.load(f)

# Normalize like loadDefaultData
def normalize(items, year):
    result = []
    for it in items:
        # Handle minified or full keys
        val = it.get('valorInicial', it.get('v', 0))
        rec = it.get('recurso', it.get('r', ''))
        cod = it.get('codigo', it.get('c', ''))
        und = it.get('unidad', it.get('u', ''))
        con = it.get('concepto', it.get('n', ''))
        rec_cod = it.get('codigoRecurso', rec.split(' ')[0] if rec else '')
        tipo = it.get('tipoGasto', 'Inversión' if rec_cod in ['12', '16.0', '16.1', '16.2', '15', '40'] else 'Funcionamiento')
        result.append({
            'unidad': und,
            'codigo': cod,
            'concepto': con,
            'recurso': rec,
            'codigoRecurso': rec_cod,
            'valorInicial': float(val),
            'tipoGasto': tipo,
            'grupoRecurso': it.get('grupoRecurso', 'Aportes Directos Nación'),
            'subprefijo': cod[:3] if cod else '',
            'year': year
        })
    return result

data2025 = normalize(raw2025, 2025)
data2026 = normalize(raw2026, 2026)
data2027 = normalize(raw2027, 2027)

tot25 = sum(it['valorInicial'] for it in data2025)
tot26 = sum(it['valorInicial'] for it in data2026)
tot27 = sum(it['valorInicial'] for it in data2027)

print(f"Total 2025: {tot25:,.2f}")
print(f"Total 2026: {tot26:,.2f}")
print(f"Total 2027: {tot27:,.2f}")
assert abs(tot25 - 432628979793.0) < 1.0, f"2025 mismatch: {tot25}"
assert abs(tot26 - 489266925925.0) < 1.0, f"2026 mismatch: {tot26}"
assert abs(tot27 - 523289951391.0) < 1.0, f"2027 mismatch: {tot27}"
print("All 3 budget datasets verified with 100% precision!")
