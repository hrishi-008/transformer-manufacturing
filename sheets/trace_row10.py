"""Row 10 (2025-11-12): DISPATCH[10]=100 but Excel didn't subtract it all. Why?
Excel shows 556 but 488+0=488 if DISP=100. Let's check: 488 = 488. Excel=556. Diff = 488-556 = -68.
So Excel added 68 more than us? Or subtracted 68 less?
488 + 68 = 556. Excel subtracted 32 but we subtracted 100.
Or: 488 = 588 - 100. Excel shows 556 = 488 + 68.
So Excel formula for this row: 556 = 588 + something - something.
Tanking[10] col47 for row 10?
"""
import openpyxl

wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
ws = wb['Chintamani']

print("Row 10 (2025-11-12) ALL non-zero cols:")
for col in range(1, ws.max_column + 1):
    v = ws.cell(10, col).value
    if v is not None and v != 0:
        print(f"  Col {col}: {v}")

print()
print("Looking for a col 83 value (DISPATCH 16kVA) and whether DISPATCH columns include more:")
print(f"  Col 82 (DISPATCH 10kVA): {ws.cell(10, 82).value}")
print(f"  Col 83 (DISPATCH 16kVA): {ws.cell(10, 83).value}")
print(f"  Col 84 (DISPATCH 25kVA): {ws.cell(10, 84).value}")
print(f"  Col 85 (DISPATCH 63kVA): {ws.cell(10, 85).value}")
print(f"  Col 86 (DISPATCH 100kVA): {ws.cell(10, 86).value}")

print()
print("What WIP_JOBS Excel formula gives for row 10?")
print(f"  Previous (row 9) WIP_JOBS[10] = {ws.cell(9, 132).value}")
print(f"  Row 10 TANKING[10] = {ws.cell(10, 47).value}")  
print(f"  Row 10 DISPATCH[10] = {ws.cell(10, 82).value}")
print(f"  Row 10 WIP_JOBS[10] Excel = {ws.cell(10, 132).value}")

prev = float(ws.cell(9, 132).value or 0)
tank = float(ws.cell(10, 47).value or 0)
disp = float(ws.cell(10, 82).value or 0)
print(f"  Check: {prev} + {tank} - {disp} = {prev + tank - disp}")
print(f"  Excel says: {ws.cell(10, 132).value}")

# Check a wider range of cols near dispatch
print()
print("Checking rows 9-12 for ALL dispatch-like columns (cols 80-90):")
for row in range(8, 14):
    date = ws.cell(row, 1).value
    vals = []
    for col in range(44, 90):
        v = ws.cell(row, col).value
        if v is not None and v != 0:
            vals.append(f"c{col}={v}")
    if vals:
        print(f"  Row {row} ({str(date)[:10]}): {', '.join(vals)}")
