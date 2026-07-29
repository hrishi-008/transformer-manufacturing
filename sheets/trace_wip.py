"""
CORRECTED extract_seed_data.py
Key fixes:
1. The Excel sheet has TWO halves:
   - Cols 2-86: daily INPUT quantities (what was produced each day)
   - Cols 87-136: WIP running BALANCE (cumulative, Excel-computed)
2. Opening balances = WIP balance from the row BEFORE first data row (i.e., row 2 in Excel = row before row 3)
   Since row 3 is the first data row, the true opening balance is row 3's WIP column values MINUS
   the effect of row 3's inputs. But the simplest correct approach:
   - Opening WIP = col 87-136 values for row 3 (they ARE the WIP AFTER processing row 3)
     Actually no: the WIP cols in row 3 already include row 3's inputs.
   - TRUE opening balance = 0 for everything (period starts fresh on 2025-11-05)
     OR we read the WIP row PRIOR to row 3 if it exists.

3. Looking at the data: row 3 WIP JOBS = 805, and row 3 TANKING = 805.
   This means WIP_JOBS = 0 (prev) + 805 (tanking) - 0 (dispatch) = 805. So opening is 0.
   Row 3 WIP CORE = 19, CORE input = 19, CCA output = 25. WIP = 0 + 19 - 25 = -6. But actual = 19.
   WAIT - that means CORE WIP in row 3 = CORE input only (no CCA output yet subtracted on day 1).
   Actually: WIP_CORE[row3] = WIP_CORE[prev] + CORE[row3] - CCA[row3]
             19 = 0 + 19 - 25? No. 19 != -6.
   So opening WIP_CORE must be 25: 25 + 19 - 25 = 19. YES!
   That means opening_balances["WIP_CORE"][10] = 25 (from WIP col before row 3).

The ACTUAL correct approach: read the WIP columns (col 87-136) which contain running balances.
The opening_balance for WIP computation = value in WIP col for the ROW BEFORE first data.
Since row 3 is the first data row and row 2 is the header row, there's no prior data row.
The Excel formulas for row 3 WIP = opening + row3_input - row3_output.
We need to find what opening was.

SIMPLEST CORRECT APPROACH:
- Opening balances are ALL ZERO (the period starts fresh on 2025-11-05)
- entries[0] = row 3 data as daily inputs (col 2-86) — this is correct
- The WIP cols (87-136) in row 3 are the result AFTER processing row 3 inputs
- Our JS formula engine will compute this correctly from zero opening + row3 inputs

Let's verify: if opening=0, WIP_CORE[row3] = 0 + CORE[10]=19 - CCA[10]=25 = -6. But Excel shows 19.
Hmm, that means CCA[10]=25 is NOT subtracted on the same day (different timing convention?)
OR opening is non-zero.

Let me check: WIP_ASSEMBLY[row3] (col117) = 25. CCA input[row3] = 25.
If opening_ASSEMBLY = 0: WIP_ASSEMBLY = 0 + 25 - TANKING[row3] 
TANKING[row3][10] = 805. So WIP_ASSEMBLY = 0 + 25 - 805 = -780. But shows 25.

This strongly suggests: the SAME DAY CCA output does NOT flow into TANKING on the same day.
i.e., WIP_ASSEMBLY in Excel = prev_WIP_ASSEMBLY + CCA_today - TANKING_today
But the Excel formula probably does NOT subtract TANKING on day 1 from CCA on day 1.

MOST LIKELY: The WIP columns in the Excel are simply CUMULATIVE SUMS, not running balances.
WIP_CORE[row_n] = SUM(CORE col, all rows up to n) - SUM(CCA col, all rows up to n) + opening

Actually let's just check row 4 (2025-11-06) WIP to understand the formula:
"""
import openpyxl

wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
ws = wb['Chintamani']

# WIP column mapping (from header analysis):
# Col 87-91: CORE WIP (10,16,25,63,100)
# Col 92-96: LV BARE WIP
# Col 97-101: LV DPC WIP
# Col 102-106: LV WINDING WIP
# Col 107-111: HV SEM WIP
# Col 112-116: HV WINDING WIP
# Col 117-121: CORE COIL ASSEMBLY (ASSEMBLY) WIP
# Col 122-126: MS PLATE (BEND) WIP
# Col 127-131: TANK WIP
# Col 132-136: JOBS WIP

wip_cols = {
    'CORE':    [87,88,89,90,91],
    'LV_BARE': [92,93,94,95,96],
    'LV_DPC':  [97,98,99,100,101],
    'LV_WDG':  [102,103,104,105,106],
    'HV_SEM':  [107,108,109,110,111],
    'HV_WDG':  [112,113,114,115,116],
    'ASSEMBLY':[117,118,119,120,121],
    'TANK':    [127,128,129,130,131],
    'JOBS':    [132,133,134,135,136],
}
input_cols = {
    'CORE':         [2,3,4,5,6],
    'LV_BARE':      [7,8,9,10,11],
    'LV_DPC':       [12,13,14,15,16],
    'LV_WINDING':   [17,18,19,20,21],
    'HV_WIRE_SEM':  [22,23,24,25,26],
    'HV_WINDING':   [27,28,29,30,31],
    'CCA':          [32,33,34,35,36],
    'TANKING':      [47,48,49,50,51],
    'DISPATCH':     [82,83,84,85,86],
}
kvas = [10,16,25,63,100]

print("=== ROWS 3-10, WIP columns (col 87-136) for kVA=10 (first column of each group) ===")
for row in range(3, 12):
    date = ws.cell(row, 1).value
    print(f"\nRow {row} ({str(date)[:10] if date else 'empty'}):")
    for stage, cols in wip_cols.items():
        vals = [ws.cell(row, c).value for c in cols]
        nonzero = [(kvas[i], v) for i,v in enumerate(vals) if v is not None and v != 0]
        if nonzero:
            print(f"  WIP_{stage}: {nonzero}")

print()
print("=== TRACE: CORE WIP formula for rows 3-8 (kVA=10: col2 input, col32 CCA output, col87 WIP) ===")
for row in range(3, 9):
    core_in = ws.cell(row, 2).value or 0
    cca_out = ws.cell(row, 32).value or 0
    wip     = ws.cell(row, 87).value
    prev_wip = ws.cell(row-1, 87).value if row > 3 else '?'
    print(f"  Row {row}: CORE_in={core_in}, CCA_out={cca_out}, WIP={wip}, prev_WIP={prev_wip}")
    if row > 3 and prev_wip is not None:
        expected = (prev_wip or 0) + core_in - cca_out
        print(f"    => prev + in - out = {prev_wip} + {core_in} - {cca_out} = {expected} (Excel shows {wip})")

print()
print("=== TRACE: JOBS WIP formula (tanking input col47, dispatch col82, WIP col132) ===")
for row in range(3, 9):
    tank_in  = ws.cell(row, 47).value or 0
    disp_out = ws.cell(row, 82).value or 0
    wip      = ws.cell(row, 132).value
    prev_wip = ws.cell(row-1, 132).value if row > 3 else '?'
    print(f"  Row {row}: TANK_in={tank_in}, DISP_out={disp_out}, WIP={wip}, prev={prev_wip}")
    if row > 3 and prev_wip is not None:
        expected = (prev_wip or 0) + tank_in - disp_out
        print(f"    => {prev_wip} + {tank_in} - {disp_out} = {expected} (Excel shows {wip})")
