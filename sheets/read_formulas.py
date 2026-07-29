"""Read the actual formula string from the Excel cell (before data_only=True strips it)."""
import openpyxl

# Load WITHOUT data_only to get formulas
wb_f = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=False)
ws_f = wb_f['Chintamani']

print("=== Formula in WIP_JOBS col 132 (kVA=10) for rows 3-12 ===")
for row in range(3, 14):
    cell = ws_f.cell(row, 132)
    date = ws_f.cell(row, 1).value
    print(f"Row {row} ({str(date)[:10]}): {cell.value}")

print()
print("=== Formula in DISPATCH col 82 (kVA=10) for rows 3-12 ===")
for row in range(3, 14):
    cell = ws_f.cell(row, 82)
    date = ws_f.cell(row, 1).value
    print(f"Row {row} ({str(date)[:10]}): {cell.value}")
