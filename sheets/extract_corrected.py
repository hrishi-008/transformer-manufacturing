"""
CORRECTED seed data extractor.
Key insight from tracing the Excel:
- Cols 2-86: daily INPUT quantities per stage (what was produced/moved each day)
- Cols 87-136: WIP running balance (computed by Excel formula = prev_WIP + input - output)
- Opening balances (before row 3) are ALL ZERO for all WIP stages
- Row 3 WIP = 0 + row3_inputs (because no CCA output happened on day 1 that depleted CORE, etc.)

The correct seed data approach:
- opening_balances: all zeros (state before 2025-11-05)
- entries: each row's daily INPUT columns (cols 2-86) — same as before
- The JS formula engine will recompute WIP correctly from zero opening + daily inputs
"""
import openpyxl
import json
from datetime import datetime

wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)

# ── CHINTAMANI ────────────────────────────────────────────────────────────────

ws_chin = wb['Chintamani']
KVA = [10, 16, 25, 63, 100]

# Column mapping for INPUT stages
CHIN_INPUT_COLS = {
    'CORE':               [2,3,4,5,6],
    'LV_BARE':            [7,8,9,10,11],
    'LV_DPC':             [12,13,14,15,16],
    'LV_WINDING':         [17,18,19,20,21],
    'HV_WIRE_SEM':        [22,23,24,25,26],
    'HV_WINDING':         [27,28,29,30,31],
    'CORE_COIL_ASSEMBLY': [32,33,34,35,36],
    'MS_PLATE_BEND':      [37,38,39,40,41],
    'MS_TANK':            [42,43,44,45,46],
    'TANKING':            [47,48,49,50,51],
    'CORE_SUMESH':        [52,53,54,55,56],
    'LV_DPC_SUMESH':      [57,58,59,60,61],
    'LV_WDG_SUMESH':      [62,63,64,65,66],
    'HV_SEM_SUMESH':      [67,68,69,70,71],
    'HV_WDG_SUMESH':      [72,73,74,75,76],
    'TANK_SUMESH':        [77,78,79,80,81],
    'DISPATCH':           [82,83,84,85,86],
}

# WIP column mapping (cols 87-136) — used ONLY for reference/validation
CHIN_WIP_COLS = {
    'WIP_CORE':     [87,88,89,90,91],
    'WIP_LV_BARE':  [92,93,94,95,96],
    'WIP_LV_DPC':   [97,98,99,100,101],
    'WIP_LV_WDG':   [102,103,104,105,106],
    'WIP_HV_SEM':   [107,108,109,110,111],
    'WIP_HV_WDG':   [112,113,114,115,116],
    'WIP_ASSEMBLY': [117,118,119,120,121],
    'WIP_TANK':     [127,128,129,130,131],
    'WIP_JOBS':     [132,133,134,135,136],
}

def extract_entries(ws, input_cols):
    entries = []
    for row in range(3, ws.max_row + 1):
        date_val = ws.cell(row, 1).value
        if date_val is None:
            continue
        if isinstance(date_val, datetime):
            date_str = date_val.strftime('%Y-%m-%d')
        elif isinstance(date_val, str):
            date_str = date_val[:10]
        else:
            continue

        stages = {}
        for stage_key, cols in input_cols.items():
            kva_data = {}
            for i, col in enumerate(cols):
                val = ws.cell(row, col).value
                if val is not None and val != 0:
                    kva_data[str(KVA[i])] = round(float(val), 6)
                else:
                    kva_data[str(KVA[i])] = 0
            stages[stage_key] = kva_data

        entries.append({'date': date_str, 'stages': stages})
    return entries

# Extract LAST ROW WIP values (end of period) for reference
def extract_last_wip(ws, wip_cols):
    last_row_with_data = 3
    for row in range(3, ws.max_row + 1):
        if ws.cell(row, 1).value is not None:
            last_row_with_data = row
    
    wip = {}
    for wip_key, cols in wip_cols.items():
        kva_data = {}
        for i, col in enumerate(cols):
            val = ws.cell(last_row_with_data, col).value
            kva_data[str(KVA[i])] = round(float(val), 4) if val is not None else 0
        wip[wip_key] = kva_data
    return wip

print("Extracting Chintamani entries...")
chin_entries = extract_entries(ws_chin, CHIN_INPUT_COLS)
chin_last_wip = extract_last_wip(ws_chin, CHIN_WIP_COLS)
print(f"  {len(chin_entries)} rows extracted")
print(f"  Date range: {chin_entries[0]['date']} to {chin_entries[-1]['date']}")
print(f"  Last WIP (reference): {json.dumps({k: {kv: v for kv,v in d.items() if v != 0} for k,d in chin_last_wip.items()}, indent=4)}")

# ── SUMESH ─────────────────────────────────────────────────────────────────────

ws_sum = wb['Sumesh']
print("\nAnalyzing Sumesh sheet...")
print(f"Dimensions: {ws_sum.dimensions}")

# Get Sumesh column headers
print("Sumesh Row 1 headers:")
for col in range(1, ws_sum.max_column + 1):
    val = ws_sum.cell(1, col).value
    if val is not None:
        print(f"  Col {col}: '{val}'")

print("Sumesh Row 2:")
for col in range(1, min(ws_sum.max_column+1, 80)):
    val = ws_sum.cell(2, col).value
    if val is not None:
        print(f"  Col {col}: '{val}'")
