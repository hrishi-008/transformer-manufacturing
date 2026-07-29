"""
FINAL CORRECTED understanding:
Row 3 (2025-11-05) = OPENING BALANCE ROW. The values in the input cols (2-86)
are the STARTING STOCK, not today's production. The WIP col values ARE the opening WIP.
Data entries = rows 4+ (from 2025-11-06 onwards).

This perfectly explains all the WIP values in the trace:
- WIP_CORE[row3][10] = 19 = opening CORE stock
- WIP_JOBS[row3][10] = 805 = opening JOBS stock 
- WIP_ASSEMBLY[row3][10] = 25 = opening ASSEMBLY stock (CCA already done, not yet tanked)
- WIP_TANK[row3][10] = 0 = no finished tanks

The formula WIP[row3] = input_cols_row3 (no subtraction because opening stock = what was there)
- WIP_CORE = 19: just the CORE opening stock; CCA = 25 is ALSO an opening stock value for assembly
- WIP_ASSEMBLY = 25: that IS the CCA value (25 units assembled but not yet tanked)

So the correct approach:
- opening_balances["WIP_CORE"] = row3's CORE input values (19, 39, 0, 28, 0)
- opening_balances["WIP_LV_BARE"] = row3's LV_BARE input values
- opening_balances["WIP_ASSEMBLY"] = row3's CCA input values (25, 42, 0, 20, 0)
- opening_balances["WIP_JOBS"] = row3's TANKING input values (805, 230, 0, 85, 0)
- opening_balances["WIP_TANK"] = 0 (row3's MS_TANK = 0)
- entries start from row 4 (2025-11-06)
"""
import openpyxl
import json
from datetime import datetime

wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
ws = wb['Chintamani']
KVA = [10, 16, 25, 63, 100]

def row_vals(row, start_col):
    """Get 5 kVA values starting at start_col"""
    return {str(KVA[i]): (float(ws.cell(row, start_col + i).value or 0)) for i in range(5)}

# Opening balances from row 3 input columns
# (The WIP col values = input col values for row 3 because prev_WIP = 0 at start, no output on opening day)
opening = {
    'WIP_CORE':     row_vals(3, 2),   # CORE input (19,39,0,28,0)
    'WIP_LV_BARE':  row_vals(3, 7),   # LV_BARE input
    'WIP_LV_DPC':   row_vals(3, 12),  # LV_DPC input
    'WIP_LV_WDG':   row_vals(3, 17),  # LV_WINDING input
    'WIP_HV_SEM':   row_vals(3, 22),  # HV_WIRE_SEM input
    'WIP_HV_WDG':   row_vals(3, 27),  # HV_WINDING input
    'WIP_ASSEMBLY': row_vals(3, 32),  # CCA input = assemblies waiting to be tanked
    'WIP_TANK':     row_vals(3, 42),  # MS_TANK input (0 = no finished tanks in opening)
    'WIP_JOBS':     row_vals(3, 47),  # TANKING input (805 finished jobs waiting to dispatch)
}

print("Opening balances (from row 3):")
for k, v in opening.items():
    nonzero = {kk: vv for kk, vv in v.items() if vv != 0}
    if nonzero:
        print(f"  {k}: {nonzero}")

# Verify against WIP cols (87-136) for row 3
print("\nVerification against WIP cols row 3:")
wip_cols_row3 = {
    'WIP_CORE':     row_vals(3, 87),
    'WIP_LV_BARE':  row_vals(3, 92),
    'WIP_LV_DPC':   row_vals(3, 97),
    'WIP_LV_WDG':   row_vals(3, 102),
    'WIP_HV_SEM':   row_vals(3, 107),
    'WIP_HV_WDG':   row_vals(3, 112),
    'WIP_ASSEMBLY': row_vals(3, 117),
    'WIP_TANK':     row_vals(3, 127),
    'WIP_JOBS':     row_vals(3, 132),
}

all_ok = True
for k in opening:
    for kva in ['10', '16', '25', '63', '100']:
        ob = opening[k][kva]
        wip = wip_cols_row3[k][kva]
        if abs(ob - wip) > 0.001:
            print(f"  MISMATCH {k}[{kva}]: input_col={ob:.3f}, wip_col={wip:.3f}")
            all_ok = False
if all_ok:
    print("  ALL MATCH: Opening balance = WIP col for row 3 (confirmed)")
