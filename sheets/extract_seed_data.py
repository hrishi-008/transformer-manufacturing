"""
TRULY FINAL extract_seed_data.py
- Opening balances = row 3 input col values (= row 3 WIP col values, verified)
- Entries = rows 4+ (daily production inputs)
- Adjustments = manual corrections baked into WIP formula cells (e.g. +68, +66...)
"""
import openpyxl, json, re
from datetime import datetime

wb_data    = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
wb_formula = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=False)
KVA = [10, 16, 25, 63, 100]
KVA_STRS = ['10', '16', '25', '63', '100']

def cell_float(ws, r, c):
    v = ws.cell(r, c).value
    return float(v) if v else 0.0

def row_kva(ws, row, start):
    return {str(KVA[i]): round(cell_float(ws, row, start + i), 8) for i in range(5)}

def get_date(ws, row):
    v = ws.cell(row, 1).value
    if isinstance(v, datetime): return v.strftime('%Y-%m-%d')
    if isinstance(v, str) and len(v) >= 10: return v[:10]
    return None

# ── CHINTAMANI ────────────────────────────────────────────────────────────────
ws_cd = wb_data['Chintamani']
ws_cf = wb_formula['Chintamani']

CHIN_IN = {
    'CORE': 2, 'LV_BARE': 7, 'LV_DPC': 12, 'LV_WINDING': 17,
    'HV_WIRE_SEM': 22, 'HV_WINDING': 27, 'CORE_COIL_ASSEMBLY': 32,
    'MS_PLATE_BEND': 37, 'MS_TANK': 42, 'TANKING': 47,
    'CORE_SUMESH': 52, 'LV_DPC_SUMESH': 57, 'LV_WDG_SUMESH': 62,
    'HV_SEM_SUMESH': 67, 'HV_WDG_SUMESH': 72, 'TANK_SUMESH': 77, 'DISPATCH': 82,
}
WIP_COLS = {
    'WIP_CORE': 87, 'WIP_LV_BARE': 92, 'WIP_LV_DPC': 97, 'WIP_LV_WDG': 102,
    'WIP_HV_SEM': 107, 'WIP_HV_WDG': 112, 'WIP_ASSEMBLY': 117,
    'WIP_BEND': 122, 'WIP_TANK': 127, 'WIP_JOBS': 132,
}

chin_opening = {
    'WIP_CORE': row_kva(ws_cd,3,2), 'WIP_LV_BARE': row_kva(ws_cd,3,7),
    'WIP_LV_DPC': row_kva(ws_cd,3,12), 'WIP_LV_WDG': row_kva(ws_cd,3,17),
    'WIP_HV_SEM': row_kva(ws_cd,3,22), 'WIP_HV_WDG': row_kva(ws_cd,3,27),
    'WIP_ASSEMBLY': row_kva(ws_cd,3,32), 'WIP_TANK': row_kva(ws_cd,3,42),
    'WIP_JOBS': row_kva(ws_cd,3,47),
}

# Manual adjustments baked into WIP formulas
chin_adj = {}
for row in range(4, ws_cd.max_row + 1):
    ds = get_date(ws_cd, row)
    if not ds: continue
    for wip_key, sc in WIP_COLS.items():
        for i, kva in enumerate(KVA_STRS):
            fm = ws_cf.cell(row, sc + i).value
            if fm and isinstance(fm, str) and fm.startswith('=') and ')' in fm:
                after = fm[fm.rfind(')') + 1:]
                parts = re.findall(r'([+-]\d+(?:\.\d+)?)', after)
                if parts:
                    net = sum(float(p) for p in parts)
                    chin_adj.setdefault(ds, {}).setdefault(wip_key, {})[kva] = net

# Daily entries (rows 4+)
chin_entries = []
for row in range(4, ws_cd.max_row + 1):
    ds = get_date(ws_cd, row)
    if not ds: continue
    stages = {sk: row_kva(ws_cd, row, sc) for sk, sc in CHIN_IN.items()}
    chin_entries.append({'date': ds, 'production_line': 'Chintamani', 'stages': stages})

# ── SUMESH ─────────────────────────────────────────────────────────────────────
ws_sd = wb_data['Sumesh']
SUM_IN = {'CORE':2,'LV_WINDING':7,'HV_WINDING':12,'ASSEMBLY':17,'TANK':22,'TANKING':27,'DISPATCH':32}

sum_opening = {
    'WIP_CORE': row_kva(ws_sd,3,2), 'WIP_LV_WINDING': row_kva(ws_sd,3,7),
    'WIP_HV_WINDING': row_kva(ws_sd,3,12), 'WIP_ASSEMBLY': row_kva(ws_sd,3,17),
    'WIP_TANK': row_kva(ws_sd,3,22), 'WIP_JOBS': row_kva(ws_sd,3,27),
}

sum_entries = []
for row in range(4, ws_sd.max_row + 1):
    ds = get_date(ws_sd, row)
    if not ds: continue
    stages = {sk: row_kva(ws_sd, row, sc) for sk, sc in SUM_IN.items()}
    sum_entries.append({'date': ds, 'production_line': 'Sumesh Engineers', 'stages': stages})

# ── INVENTORY ──────────────────────────────────────────────────────────────────
try:
    wb2 = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\Stock Production Register.xlsx', data_only=True)
    ws2 = wb2.worksheets[0]
    items = []
    for row in range(4, ws2.max_row + 1):
        name = ws2.cell(row, 2).value
        if not name or not str(name).strip(): continue
        sr = ws2.cell(row, 1).value
        items.append({
            'sr_no': int(sr) if sr and str(sr).strip().isdigit() else 0,
            'name': str(name).strip(),
            'description': str(ws2.cell(row,3).value or '').strip(),
            'unit': str(ws2.cell(row,4).value or 'Nos').strip(),
            'opening_balance': float(ws2.cell(row,5).value or 0),
            'category': str(ws2.cell(row,6).value or 'GENERAL').strip(),
        })
except Exception as e:
    print(f"Items error: {e}"); items = []

# ── WRITE ──────────────────────────────────────────────────────────────────────
seed = {
    'chintamani': {
        'opening_balances': chin_opening,
        'adjustments': chin_adj,
        'entries': chin_entries,
    },
    'sumesh': {
        'opening_balances': sum_opening,
        'entries': sum_entries,
    },
    'inventory': {'items': items}
}

with open(r'd:\Practice Projects\transformer-manufacturing\sheets\seed_data.json', 'w', encoding='utf-8') as f:
    json.dump(seed, f, ensure_ascii=False, indent=2)

print(f"Chintamani: {len(chin_entries)} entries, {len(chin_adj)} adjustment days")
print(f"Sumesh: {len(sum_entries)} entries")
print(f"Items: {len(items)}")
adj_net = {kva: 0 for kva in KVA_STRS}
for ds, wd in chin_adj.items():
    for wk, kd in wd.items():
        for kva, v in kd.items():
            adj_net[kva] = adj_net.get(kva, 0) + v
print(f"Adjustment net: {adj_net}")
print("Done: seed_data.json written")
