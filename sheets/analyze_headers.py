"""
Find ALL column headers including WIP columns in the Chintamani sheet.
The WIP columns are likely further right (past col 27 shown so far).
"""
import openpyxl

wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
ws = wb['Chintamani']

print(f"Max cols: {ws.max_column}")

# Print ALL row 1 and row 2 headers
print("\n=== ROW 1 (Section Headers) ===")
for col in range(1, ws.max_column + 1):
    val = ws.cell(1, col).value
    if val is not None:
        print(f"  Col {col}: '{val}'")

print("\n=== ROW 2 (Sub-headers / kVA ratings) ===")
for col in range(1, ws.max_column + 1):
    val = ws.cell(2, col).value
    if val is not None:
        print(f"  Col {col}: '{val}'")

# Show row 3 (first data row) for all columns
print("\n=== ROW 3 (First data row - 2025-11-05) ===")
for col in range(1, ws.max_column + 1):
    val = ws.cell(3, col).value
    if val is not None:
        print(f"  Col {col}: {val}")
