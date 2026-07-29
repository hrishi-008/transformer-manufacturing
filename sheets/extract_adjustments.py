"""
Fix: use data_only=True ws for dates and data_only=False ws for formulas.
Extract all WIP manual adjustments correctly.
"""
import openpyxl
import json
import re
from datetime import datetime

wb_data    = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
wb_formula = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=False)

ws_chin_d = wb_data['Chintamani']
ws_chin_f = wb_formula['Chintamani']

KVA_STRS = ['10', '16', '25', '63', '100']

WIP_COL_STARTS = {
    'WIP_CORE':     87, 'WIP_LV_BARE':  92, 'WIP_LV_DPC':   97,
    'WIP_LV_WDG':   102,'WIP_HV_SEM':   107,'WIP_HV_WDG':   112,
    'WIP_ASSEMBLY': 117,'WIP_BEND':      122,'WIP_TANK':     127,'WIP_JOBS': 132,
}

def get_date_from_data_ws(ws, row):
    v = ws.cell(row, 1).value
    if isinstance(v, datetime):
        return v.strftime('%Y-%m-%d')
    if isinstance(v, str) and len(v) >= 10:
        return v[:10]
    return None

adjustments = {}  # {date: {wip_key: {kva: net_adj}}}

for row in range(4, ws_chin_d.max_row + 1):
    date_str = get_date_from_data_ws(ws_chin_d, row)  # USE DATA WS FOR DATES
    if not date_str:
        continue

    for wip_key, start_col in WIP_COL_STARTS.items():
        for i, kva in enumerate(KVA_STRS):
            col = start_col + i
            formula = ws_chin_f.cell(row, col).value  # USE FORMULA WS FOR FORMULAS
            if formula and isinstance(formula, str) and formula.startswith('=') and ')' in formula:
                after_paren = formula[formula.rfind(')') + 1:]
                parts = re.findall(r'([+-]\d+(?:\.\d+)?)', after_paren)
                if parts:
                    net_adj = sum(float(p) for p in parts)
                    if date_str not in adjustments:
                        adjustments[date_str] = {}
                    if wip_key not in adjustments[date_str]:
                        adjustments[date_str][wip_key] = {}
                    adjustments[date_str][wip_key][kva] = net_adj
                    print(f"ADJ: {date_str} {wip_key}[{kva}] = {net_adj:+.1f}  (formula: {formula})")

print(f"\nTotal adjustment days: {len(adjustments)}")
net_jobs_10 = sum(
    v.get('WIP_JOBS', {}).get('10', 0)
    for v in adjustments.values()
)
print(f"Net WIP_JOBS[10] adjustment: {net_jobs_10:+.1f}")
print(f"Expected discrepancy fix: +378.0")

# Save to a temp file for verification
with open(r'd:\Practice Projects\transformer-manufacturing\sheets\adjustments.json', 'w') as f:
    json.dump(adjustments, f, indent=2)
print("\nWritten adjustments.json")
