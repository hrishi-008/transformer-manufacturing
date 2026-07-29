"""
Trace JOBS WIP for 10 kVA to find the 378-unit discrepancy.
Total TANKING[10] - Total DISPATCH[10] + Opening JOBS[10] = WIP_JOBS final
"""
import openpyxl

wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
ws = wb['Chintamani']

# TANKING = col 47 (10kVA), DISPATCH = col 82 (10kVA)
# WIP_JOBS = col 132 (10kVA)
# Also check TANK_SUMESH = col 77 (10kVA) - could this also dispatch?

total_tanking = 0
total_dispatch = 0
total_tank_sub = 0
opening_jobs = ws.cell(3, 47).value or 0  # row 3 TANKING = opening JOBS

print(f"Opening WIP_JOBS[10] = {opening_jobs}")
print()

# Track cumulative from row 4
running = float(opening_jobs)
for row in range(4, ws.max_row + 1):
    date_val = ws.cell(row, 1).value
    if date_val is None:
        continue
    
    tank   = float(ws.cell(row, 47).value or 0)  # TANKING
    disp   = float(ws.cell(row, 82).value or 0)  # DISPATCH
    tsub   = float(ws.cell(row, 77).value or 0)  # TANK_SUMESH subcontract
    wip    = ws.cell(row, 132).value              # Excel WIP_JOBS
    
    total_tanking += tank
    total_dispatch += disp
    total_tank_sub += tsub
    
    prev = running
    running = running + tank - disp
    
    if wip is not None:
        excel_wip = float(wip)
        diff = running - excel_wip
        if abs(diff) > 0.5:
            print(f"Row {row} ({str(date_val)[:10]}): +TANK={tank:.1f} -DISP={disp:.1f} tsub={tsub:.1f}")
            print(f"  Computed={running:.1f}, Excel={excel_wip:.1f}, DIFF={diff:.1f}")
            # Excel might subtract TANK_SUMESH (subcontract outflow) from JOBS too
            running_with_sub = prev + tank - disp - tsub
            if abs(running_with_sub - excel_wip) < 0.5:
                print(f"  => With TANK_SUB subtracted: {running_with_sub:.1f} matches Excel!")
                running = running_with_sub

print()
print(f"Total TANKING[10]   = {total_tanking:.1f}")
print(f"Total DISPATCH[10]  = {total_dispatch:.1f}")
print(f"Total TANK_SUB[10]  = {total_tank_sub:.1f}")
print(f"Opening JOBS[10]    = {opening_jobs:.1f}")
print(f"My Final JOBS[10]   = {opening_jobs + total_tanking - total_dispatch:.1f}")
print(f"Excel Final JOBS[10]= -377.0")
print(f"Discrepancy = {opening_jobs + total_tanking - total_dispatch - (-377):.1f}")
