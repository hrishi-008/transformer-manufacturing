"""Debug why adjustments weren't found - print exact formula strings for rows 10, 12, 16."""
import openpyxl

wb_f = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=False)
ws_f = wb_f['Chintamani']

print("Exact formula repr for col 132 (WIP_JOBS kVA=10):")
for row in [10, 12, 16, 17, 18, 19, 22]:
    formula = ws_f.cell(row, 132).value
    date = ws_f.cell(row, 1).value
    print(f"  Row {row} ({str(date)[:10]}): repr={repr(formula)}")

print()
print("Checking if formulas start with '=':")
for row in [10, 12]:
    formula = ws_f.cell(row, 132).value
    if formula:
        print(f"  Row {row}: starts with '='? {str(formula).startswith('=')}, type={type(formula)}")
        print(f"  Contains ')'? {')'  in str(formula)}")
        print(f"  After last ')': {str(formula)[str(formula).rfind(')')+1:]!r}")
