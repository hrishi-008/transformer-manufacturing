"""
Analyze the ACTUAL Excel PRO-DX sheet structure to understand:
1. What row is the 'opening balance' row in the sheet?
2. What do the WIP columns look like — are they cumulative running balances or daily deltas?
3. Correct the opening_balances assignment.
"""
import openpyxl
from openpyxl import load_workbook

wb = load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)

# List all sheets
print("=== SHEETS ===")
for name in wb.sheetnames:
    print(f"  {name}")

# Inspect the Chintamani sheet header rows
sheet_name = wb.sheetnames[0]
ws = wb[sheet_name]
print(f"\n=== SHEET: {sheet_name} ===")
print(f"Dimensions: {ws.dimensions}")
print(f"Max row: {ws.max_row}, Max col: {ws.max_column}")

# Print rows 1-10, columns A-Z to understand structure
print("\n=== FIRST 10 ROWS (cols A-Z) ===")
for row_idx in range(1, 11):
    row_data = []
    for col_idx in range(1, 30):
        cell = ws.cell(row=row_idx, column=col_idx)
        val = cell.value
        if val is not None:
            row_data.append(f"[{col_idx}]{val}")
    if row_data:
        print(f"Row {row_idx}: {' | '.join(row_data[:20])}")
    else:
        print(f"Row {row_idx}: (empty)")

# Find WIP columns by looking for 'WIP' in headers
print("\n=== SEARCHING FOR WIP COLUMNS ===")
for col_idx in range(1, ws.max_column + 1):
    for row_idx in range(1, 6):
        cell = ws.cell(row=row_idx, column=col_idx)
        if cell.value and 'WIP' in str(cell.value).upper():
            print(f"  Row {row_idx}, Col {col_idx}: '{cell.value}'")
