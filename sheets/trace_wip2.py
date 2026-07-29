"""
Deep analysis of WIP formula mismatches.
The CORE WIP diff = -25 (exactly the TANKING[10] value on row 3).
The ASSEMBLY WIP diff = -805 (exactly the TANKING[10] value on row 3).
The JOBS WIP diff = -378 (half of 805 + some dispatches).

Key insight: The WIP formula for ASSEMBLY in Excel is:
WIP_ASSEMBLY[n] = WIP_ASSEMBLY[n-1] + CCA[n] - TANKING[n]

But our WIP_TANK formula is:
WIP_TANK[n] = WIP_TANK[n-1] + MS_TANK[n] - TANKING[n]

AND the TANKING input feeds BOTH WIP_ASSEMBLY (as output) AND WIP_TANK (as output)!
That's double-subtracting TANKING.

Actually the CORRECT formula structure from the Excel header groups is:
- WIP_ASSEMBLY is incremented by CCA (col 32-36) and DECREMENTED by... what?
  Looking at Excel: ASSEMBLY WIP (col 117-121) feeds into TANKING stage.
  So WIP_ASSEMBLY output = TANKING input? NO — that's the oil-filling/tanking operation.

Let me re-examine: what does each WIP stage actually feed into?
"""
import openpyxl
import json

wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
ws = wb['Chintamani']

KVA_IDX = {'10': 0, '16': 1, '25': 2, '63': 3, '100': 4}
KVA = ['10', '16', '25', '63', '100']

# Column groups
groups = {
    'input': {
        'CORE':               (2,7),
        'LV_BARE':            (7,12),
        'LV_DPC':             (12,17),
        'LV_WINDING':         (17,22),
        'HV_WIRE_SEM':        (22,27),
        'HV_WINDING':         (27,32),
        'CCA':                (32,37),
        'MS_PLATE':           (37,42),
        'MS_TANK':            (42,47),
        'TANKING':            (47,52),
        'CORE_SUB':           (52,57),
        'LVDPC_SUB':          (57,62),
        'LVWDG_SUB':          (62,67),
        'HVSEM_SUB':          (67,72),
        'HVWDG_SUB':          (72,77),
        'TANK_SUB':           (77,82),
        'DISPATCH':           (82,87),
    },
    'wip': {
        'WIP_CORE':     (87,92),
        'WIP_LV_BARE':  (92,97),
        'WIP_LV_DPC':   (97,102),
        'WIP_LV_WDG':   (102,107),
        'WIP_HV_SEM':   (107,112),
        'WIP_HV_WDG':   (112,117),
        'WIP_ASSEMBLY': (117,122),
        'WIP_BEND':     (122,127),
        'WIP_TANK':     (127,132),
        'WIP_JOBS':     (132,137),
    }
}

def row_val(row, start_col, kva_str):
    col = start_col + KVA_IDX[kva_str]
    v = ws.cell(row, col).value
    return float(v) if v else 0.0

# Trace ASSEMBLY WIP formula for rows 3-10 to find what actually drives it
print("=== ASSEMBLY WIP TRACE (col 117=10kVA) ===")
print("Formula test: WIP_ASSEMBLY[n] = WIP_ASSEMBLY[n-1] + CCA[n] - X[n]")
print()
for row in range(3, 12):
    date = ws.cell(row, 1).value
    cca    = row_val(row, 32, '10')
    tanking = row_val(row, 47, '10')
    ms_tank = row_val(row, 42, '10')
    dispatch = row_val(row, 82, '10')
    wip_asm  = row_val(row, 117, '10')
    prev_asm = row_val(row-1, 117, '10') if row > 3 else 0
    
    # What was subtracted to get from prev to current?
    if row > 3:
        actual_sub = prev_asm + cca - wip_asm
        print(f"Row {row}: prev={prev_asm:.1f} + CCA={cca:.1f} - sub=? = WIP={wip_asm:.1f}")
        print(f"  => sub = {actual_sub:.1f}  (TANKING={tanking:.1f}, MS_TANK={ms_tank:.1f})")
    else:
        print(f"Row {row}: CCA={cca:.1f}, TANKING={tanking:.1f}, WIP_ASSEMBLY={wip_asm:.1f} (opening=0)")
        print(f"  => 0 + {cca:.1f} - {tanking:.1f} = {cca-tanking:.1f} vs {wip_asm:.1f}")

print()
print("=== TANK WIP TRACE (col 127=10kVA) ===")
for row in range(3, 12):
    ms_tank = row_val(row, 42, '10')
    tanking = row_val(row, 47, '10')
    tank_sub = row_val(row, 77, '10')
    wip_tank = row_val(row, 127, '10')
    prev_tank = row_val(row-1, 127, '10') if row > 3 else 0
    
    if row > 3:
        actual_sub = prev_tank + ms_tank - wip_tank
        print(f"Row {row}: prev={prev_tank:.1f} + MS_TANK={ms_tank:.1f} - sub=? = WIP_TANK={wip_tank:.1f}")
        print(f"  => sub = {actual_sub:.1f}  (TANKING={tanking:.1f}, TANK_SUB={tank_sub:.1f}, SUM={tanking+tank_sub:.1f})")
    else:
        print(f"Row {row}: MS_TANK={ms_tank:.1f}, TANKING={tanking:.1f}, WIP_TANK={wip_tank:.1f} (opening=0)")
        print(f"  => 0 + {ms_tank:.1f} - {tanking:.1f} = {ms_tank-tanking:.1f} vs {wip_tank:.1f}")

print()
print("=== JOBS WIP TRACE (col 132=10kVA) ===")
for row in range(3, 12):
    tanking  = row_val(row, 47, '10')
    dispatch = row_val(row, 82, '10')
    wip_jobs = row_val(row, 132, '10')
    prev_jobs = row_val(row-1, 132, '10') if row > 3 else 0
    
    if row > 3:
        expected = prev_jobs + tanking - dispatch
        print(f"Row {row}: prev={prev_jobs:.1f} + TANK={tanking:.1f} - DISP={dispatch:.1f} = {expected:.1f} vs Excel={wip_jobs:.1f}")
    else:
        print(f"Row {row}: TANK={tanking:.1f}, DISP={dispatch:.1f}, WIP_JOBS={wip_jobs:.1f} (opening=0)")
        print(f"  => 0 + {tanking:.1f} - {dispatch:.1f} = {tanking-dispatch:.1f}")
