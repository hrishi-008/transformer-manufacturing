"""
Scan all WIP column formulas for hardcoded adjustments.
These are manual corrections the user entered directly in the Excel formula.
We need to extract all of them and include them in our seed data.
"""
import openpyxl
import re

wb_f = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=False)
ws_f = wb_f['Chintamani']

# WIP column starts (first column of each group = kVA 10)
WIP_COL_STARTS = {
    'WIP_CORE':     87,
    'WIP_LV_BARE':  92,
    'WIP_LV_DPC':   97,
    'WIP_LV_WDG':   102,
    'WIP_HV_SEM':   107,
    'WIP_HV_WDG':   112,
    'WIP_ASSEMBLY': 117,
    'WIP_BEND':     122,
    'WIP_TANK':     127,
    'WIP_JOBS':     132,
}
KVA_STRS = ['10', '16', '25', '63', '100']

adjustments = {}  # {wip_key: {kva: [(date, row, adj_value)]}}
for wip_key, start_col in WIP_COL_STARTS.items():
    adjustments[wip_key] = {k: [] for k in KVA_STRS}

print("=== HARDCODED ADJUSTMENTS IN WIP FORMULAS ===")
print("Format: WIP_KEY[kVA] Row(date): formula with adjustment")
print()

for row in range(4, ws_f.max_row + 1):
    date_val = ws_f.cell(row, 1).value
    if date_val is None:
        continue
    date_str = str(date_val)[:10]
    
    for wip_key, start_col in WIP_COL_STARTS.items():
        for i, kva_str in enumerate(KVA_STRS):
            col = start_col + i
            cell = ws_f.cell(row, col)
            formula = cell.value
            if formula and isinstance(formula, str) and formula.startswith('='):
                # Look for hardcoded additions/subtractions beyond the SUM pattern
                # Pattern: =SUM(X+Y-Z)+NUMBER or =SUM(X+Y-Z)-NUMBER
                extra = re.findall(r'\)([-+]\d+(?:\.\d+)?)', formula)
                if extra:
                    for adj in extra:
                        adj_val = float(adj)
                        adjustments[wip_key][kva_str].append((date_str, row, adj_val))
                        print(f"  {wip_key}[{kva_str}] Row {row} ({date_str}): {formula} => adj={adj_val}")

print()
print("=== SUMMARY ===")
total_adj = 0
for wip_key, kva_dict in adjustments.items():
    for kva, adjs in kva_dict.items():
        if adjs:
            net = sum(a for _, _, a in adjs)
            total_adj += 1
            print(f"  {wip_key}[{kva}]: {len(adjs)} adjustments, net = {net:.1f}")
            for date_str, row, adj in adjs:
                print(f"    Row {row} ({date_str}): {adj:+.1f}")
