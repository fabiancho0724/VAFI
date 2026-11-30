import json

with open('src/data/presupuestoInicial2025.json') as f:
    raw2025 = json.load(f)
with open('src/data/presupuestoInicial2026.json') as f:
    raw2026 = json.load(f)
with open('src/data/proyectoPresupuesto2027.json') as f:
    raw2027 = json.load(f)

print(f"Loaded: 2025={len(raw2025)}, 2026={len(raw2026)}, 2027={len(raw2027)}")
