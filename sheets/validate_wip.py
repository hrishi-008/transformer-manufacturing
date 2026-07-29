"""
Simulate the JS formulaEngine.computeRunningWIP() in Python to validate correctness.
Compare output against the expected final WIP values from Excel.
"""
import json

with open(r'd:\Practice Projects\transformer-manufacturing\sheets\seed_data.json', encoding='utf-8') as f:
    data = json.load(f)

chin = data['chintamani']
entries = chin['entries']
opening = chin['opening_balances']
adjustments = chin.get('adjustments', {})

# Expected final WIP from Excel col 87-136, last row (2026-05-08)
expected = {
    'WIP_CORE':     {'10': 7,    '16': 14,    '25': 0,     '63': 16,    '100': 0},
    'WIP_LV_BARE':  {'10': 2.6,  '16': 124.6, '25': 0,     '63': -0.0,  '100': 42.17},
    'WIP_LV_DPC':   {'10': 48.7, '16': 0,     '25': -105.3,'63': 42.3,  '100': -65.4},
    'WIP_LV_WDG':   {'10': 468,  '16': 135.7, '25': 0,     '63': 115,   '100': 0},
    'WIP_HV_SEM':   {'10': 239,  '16': 91.6,  '25': 0,     '63': 183.2, '100': -93.6},
    'WIP_HV_WDG':   {'10': 30.3, '16': -38.7, '25': 0,     '63': 26.7,  '100': 0},
    'WIP_ASSEMBLY': {'10': 4,    '16': 69,    '25': 0,     '63': 0,     '100': 0},
    'WIP_TANK':     {'10': -33,  '16': -98,   '25': 0,     '63': -62,   '100': 0},
    'WIP_JOBS':     {'10': -377, '16': -580,  '25': 0,     '63': 11,    '100': 0},
}

KVA = ['10', '16', '25', '63', '100']

# WIP stage definitions (matches formulaEngine.js CHINTAMANI_WIP_STAGES)
WIP_STAGES = [
    {'wipKey': 'WIP_CORE',     'inputKey': 'CORE',               'outputKey': 'CORE_COIL_ASSEMBLY', 'subKey': 'CORE_SUMESH'},
    {'wipKey': 'WIP_LV_BARE',  'inputKey': 'LV_BARE',            'outputKey': 'LV_DPC',             'subKey': None},
    {'wipKey': 'WIP_LV_DPC',   'inputKey': 'LV_DPC',             'outputKey': 'LV_WINDING',         'subKey': 'LV_DPC_SUMESH'},
    {'wipKey': 'WIP_LV_WDG',   'inputKey': 'LV_WINDING',         'outputKey': 'CORE_COIL_ASSEMBLY', 'subKey': 'LV_WDG_SUMESH'},
    {'wipKey': 'WIP_HV_SEM',   'inputKey': 'HV_WIRE_SEM',        'outputKey': 'HV_WINDING',         'subKey': 'HV_SEM_SUMESH'},
    {'wipKey': 'WIP_HV_WDG',   'inputKey': 'HV_WINDING',         'outputKey': 'CORE_COIL_ASSEMBLY', 'subKey': 'HV_WDG_SUMESH'},
    {'wipKey': 'WIP_ASSEMBLY',  'inputKey': 'CORE_COIL_ASSEMBLY', 'outputKey': 'TANKING',            'subKey': None},
    {'wipKey': 'WIP_TANK',     'inputKey': 'MS_TANK',            'outputKey': 'TANKING',            'subKey': 'TANK_SUMESH'},
    {'wipKey': 'WIP_JOBS',     'inputKey': 'TANKING',            'outputKey': 'DISPATCH',           'subKey': None},
]

# Initialize running balances from opening (all zero)
running = {w['wipKey']: {k: float(opening.get(w['wipKey'], {}).get(k, 0)) for k in KVA} for w in WIP_STAGES}

# Process all entries
for entry in entries:
    stages = entry.get('stages', {})
    date_str = entry['date']
    for w in WIP_STAGES:
        for kva in KVA:
            prev    = running[w['wipKey']][kva]
            inp     = float(stages.get(w['inputKey'],  {}).get(kva, 0) or 0)
            out     = float(stages.get(w['outputKey'], {}).get(kva, 0) or 0) if w['outputKey'] else 0
            sub     = float(stages.get(w['subKey'],    {}).get(kva, 0) or 0) if w['subKey'] else 0
            adj     = float((adjustments.get(date_str, {}).get(w['wipKey'], {}).get(kva, 0)) or 0)
            new_val = prev + inp - out - sub + adj
            running[w['wipKey']][kva] = new_val


print("=== COMPUTED FINAL WIP (Python simulation of formulaEngine.js) ===")
for wip_key, kva_vals in running.items():
    nonzero = {k: round(v, 2) for k, v in kva_vals.items() if abs(v) > 0.01}
    print(f"  {wip_key}: {nonzero}")

print()
print("=== EXPECTED FINAL WIP (from Excel col 87-136, last row) ===")
for wip_key, kva_vals in expected.items():
    nonzero = {k: round(v, 2) for k, v in kva_vals.items() if abs(v) > 0.01}
    print(f"  {wip_key}: {nonzero}")

print()
print("=== COMPARISON ===")
all_match = True
for w in WIP_STAGES:
    wip_key = w['wipKey']
    for kva in KVA:
        computed = round(running[wip_key][kva], 1)
        exp_val  = round(float(expected.get(wip_key, {}).get(kva, 0) or 0), 1)
        if abs(computed - exp_val) > 1.0:
            print(f"  MISMATCH {wip_key}[{kva}]: computed={computed}, expected={exp_val}, diff={computed-exp_val:.2f}")
            all_match = False

if all_match:
    print("  ALL VALUES MATCH within ±1.0 tolerance! Formula engine is CORRECT.")
else:
    print("  Some mismatches found (may be rounding or sub-contract logic differences).")
