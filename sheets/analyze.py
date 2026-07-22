import openpyxl

# ===== STOCK PRODUCTION REGISTER - DEEP DIVE =====
wb = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\Stock Production Register.xlsx')

# INWARD sheet - get ALL item names and categories
ws = wb['INWARD']
print('===== INWARD SHEET: ALL ITEMS =====')
current_category = None
items = []
categories = set()
for r in range(1, ws.max_row + 1):
    sr = ws.cell(r, 1).value
    name = ws.cell(r, 2).value
    desc = ws.cell(r, 3).value
    unit = ws.cell(r, 4).value
    opening = ws.cell(r, 5).value
    
    if sr is None and name is not None and unit is None and opening is None and r > 2:
        current_category = name
        categories.add(name)
        print(f"\n  >> CATEGORY: {name}")
    elif sr is not None and name is not None and r > 2:
        items.append({
            "sr": sr, "name": name, "desc": desc, 
            "unit": unit, "opening": opening, "category": current_category
        })
        print(f"    {sr}. {name} | {desc} | {unit} | Opening: {opening}")

print(f"\nTotal unique items in INWARD: {len(items)}")
print(f"Unique categories: {categories}")

# ===== ISSUE SHEET - CHECK kVA sub-rows and computed columns =====
ws2 = wb['ISSUE']
print("\n\n===== ISSUE SHEET: COLUMN HEADERS =====")
# Row 2 has all column headers
for c in range(1, ws2.max_column + 1):
    val = ws2.cell(2, c).value
    if val is not None:
        print(f"  Col {c}: {val}")

# Check kVA sub-categories in rows 4-11
print("\nkVA sub-rows (rows 4-11):")
for r in range(4, 12):
    name = ws2.cell(r, 2).value
    print(f"  Row {r}: {name}")

# Check a few actual item rows for their formula structure
print("\nSample item row 12 (full):")
for c in range(1, ws2.max_column + 1):
    val = ws2.cell(12, c).value
    if val is not None:
        print(f"  Col {c}: {val}")

print("\n\n===== PRO-DX ANALYSIS =====")
wb2 = openpyxl.load_workbook(r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx')

# Chintamani - get full header row to see ALL production stages
ws3 = wb2['Chintamani']
print("\n--- Chintamani: ALL column headers (Row 1) ---")
stages = []
for c in range(1, ws3.max_column + 1):
    val = ws3.cell(1, c).value
    if val is not None:
        stages.append((c, val))
        print(f"  Col {c}: {val}")

print("\n--- Chintamani: kVA per stage (Row 2) ---")
for c in range(1, ws3.max_column + 1):
    val = ws3.cell(2, c).value
    if val is not None:
        print(f"  Col {c}: {val}")

# Sumesh - full headers
ws4 = wb2['Sumesh']
print("\n--- Sumesh: ALL column headers (Row 1) ---")
for c in range(1, ws4.max_column + 1):
    val = ws4.cell(1, c).value
    if val is not None:
        print(f"  Col {c}: {val}")

print("\n--- Sumesh: kVA per stage (Row 2) ---")
for c in range(1, ws4.max_column + 1):
    val = ws4.cell(2, c).value
    if val is not None:
        print(f"  Col {c}: {val}")

# Sheet1 - inspection/dispatch details
ws5 = wb2['Sheet1']
print("\n--- Sheet1: ALL column headers (Row 1) ---")
for c in range(1, ws5.max_column + 1):
    val = ws5.cell(1, c).value
    if val is not None:
        print(f"  Col {c}: {val}")

# Al rod - full headers
ws6 = wb2['Al rod']
print("\n--- Al rod: ALL column headers (Row 1) ---")
for c in range(1, ws6.max_column + 1):
    val = ws6.cell(1, c).value
    if val is not None:
        print(f"  Col {c}: {val}")

print("\n--- Al rod: Row 2 ---")
for c in range(1, ws6.max_column + 1):
    val = ws6.cell(2, c).value
    if val is not None:
        print(f"  Col {c}: {val}")

# Sheet6, Sheet5, Sheet7
for sname in ['Sheet6', 'Sheet5', 'Sheet7']:
    ws7 = wb2[sname]
    print(f"\n--- {sname} (rows={ws7.max_row}, cols={ws7.max_column}): Row 1-3 ---")
    for r in range(1, min(4, ws7.max_row + 1)):
        vals = [ws7.cell(r, c).value for c in range(1, min(20, ws7.max_column + 1))]
        print(f"  Row {r}: {vals}")
