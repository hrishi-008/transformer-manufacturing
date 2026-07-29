"""Find the exact row where JOBS[10] first diverges from Excel."""
import openpyxl

wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx', data_only=True)
ws = wb['Chintamani']

opening = float(ws.cell(3, 47).value or 0)
running = opening
print(f"Opening: {opening}")

for row in range(4, ws.max_row + 1):
    date_val = ws.cell(row, 1).value
    if date_val is None:
        continue
    
    tank  = float(ws.cell(row, 47).value or 0)
    disp  = float(ws.cell(row, 82).value or 0)
    excel = ws.cell(row, 132).value
    
    running += tank - disp
    
    if excel is not None:
        excel_f = float(excel)
        diff = running - excel_f
        print(f"Row {row} ({str(date_val)[:10]}): +{tank:.0f} -{disp:.0f} => {running:.0f} | Excel={excel_f:.0f} | diff={diff:.0f}")
        if abs(diff) > 0.5:
            # Look at other cols near dispatch that day
            print(f"  *** FIRST DIVERGENCE ***")
            for c in range(79, 90):
                v = ws.cell(row, c).value
                if v:
                    print(f"    Col {c}: {v}")
            break
