"""
extract_seed_data.py
Extracts all data from PRO-DX.xlsx and Stock Production Register.xlsx
Outputs a JSON file with structured seed data for Supabase insertion.
"""
import openpyxl
from openpyxl.utils import get_column_letter
import json
from datetime import datetime, date

def safe_float(val):
    """Convert formula result or raw value to float safely."""
    if val is None:
        return 0.0
    if isinstance(val, (int, float)):
        return float(val)
    # If it's a string that looks like a formula result stored as string, skip
    if isinstance(val, str):
        try:
            return float(val)
        except ValueError:
            return 0.0
    return 0.0

def safe_date(val):
    """Convert Excel date to ISO string."""
    if val is None:
        return None
    if isinstance(val, (datetime, date)):
        if isinstance(val, datetime):
            return val.date().isoformat()
        return val.isoformat()
    return str(val)

def extract_prodx_chintamani():
    """
    Chintamani sheet structure:
    Row 1: Stage headers (merged cells, groups of 5 columns per stage)
    Row 2: kVA sub-headers: 10, 16, 25, 63, 100 repeating
    Row 3: Opening balances (starting date)
    Row 4+: Daily entries

    Column layout:
    A = Date
    B-F   = CORE (10,16,25,63,100 kVA)
    G-K   = LV BARE
    L-P   = LV DPC
    Q-U   = LV WINDING
    V-Z   = HV WIRE SEM
    AA-AE = HV WINDING
    AF-AJ = CORE COIL ASSEMBLY
    AK-AO = MS PLATE (BEND)
    AP-AT = MS TANK
    AU-AY = TANKING
    AZ-BD = CORE / SUMESH (subcontract)
    BE-BI = LV DPC / SUMESH (subcontract)
    BJ-BN = LV WINDING / SUMESH (subcontract)
    BO-BS = HV SEM / SUMESH (subcontract)
    BT-BX = HV WDG / SUMESH (subcontract)
    BY-CC = TANK / SUMESH (subcontract)
    CD-CH = DISPATCH
    CI-CM = WIP CORE (computed)
    CN-CR = WIP LV BARE (computed)
    CS-CW = WIP LV DPC (computed)
    CX-DB = WIP LV WINDING (computed)
    DC-DG = WIP HV WIRE SEM (computed)
    DH-DL = WIP HV WINDING (computed)
    DM-DQ = WIP ASSEMBLY (computed)
    DW-EA = WIP TANK (computed)
    EB-EF = WIP JOBS (computed)
    """
    wb = openpyxl.load_workbook(
        r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx',
        data_only=True
    )
    ws = wb['Chintamani']

    KVA_RATINGS = [10, 16, 25, 63, 100]

    # Stage column start indices (1-based)
    STAGE_COLS = {
        'CORE':               {'start': 2,  'end': 6},   # B-F
        'LV_BARE':            {'start': 7,  'end': 11},  # G-K
        'LV_DPC':             {'start': 12, 'end': 16},  # L-P
        'LV_WINDING':         {'start': 17, 'end': 21},  # Q-U
        'HV_WIRE_SEM':        {'start': 22, 'end': 26},  # V-Z
        'HV_WINDING':         {'start': 27, 'end': 31},  # AA-AE
        'CORE_COIL_ASSEMBLY': {'start': 32, 'end': 36},  # AF-AJ
        'MS_PLATE_BEND':      {'start': 37, 'end': 41},  # AK-AO
        'MS_TANK':            {'start': 42, 'end': 46},  # AP-AT
        'TANKING':            {'start': 47, 'end': 51},  # AU-AY
        'CORE_SUMESH':        {'start': 52, 'end': 56},  # AZ-BD
        'LV_DPC_SUMESH':      {'start': 57, 'end': 61},  # BE-BI
        'LV_WDG_SUMESH':      {'start': 62, 'end': 66},  # BJ-BN
        'HV_SEM_SUMESH':      {'start': 67, 'end': 71},  # BO-BS
        'HV_WDG_SUMESH':      {'start': 72, 'end': 76},  # BT-BX
        'TANK_SUMESH':        {'start': 77, 'end': 81},  # BY-CC
        'DISPATCH':           {'start': 82, 'end': 86},  # CD-CH
    }

    # WIP computed columns (for verification/opening balances)
    WIP_COLS = {
        'WIP_CORE':       {'start': 87,  'end': 91},   # CI-CM
        'WIP_LV_BARE':    {'start': 92,  'end': 96},   # CN-CR
        'WIP_LV_DPC':     {'start': 97,  'end': 101},  # CS-CW
        'WIP_LV_WDG':     {'start': 102, 'end': 106},  # CX-DB
        'WIP_HV_SEM':     {'start': 107, 'end': 111},  # DC-DG
        'WIP_HV_WDG':     {'start': 112, 'end': 116},  # DH-DL
        'WIP_ASSEMBLY':   {'start': 117, 'end': 121},  # DM-DQ
        'WIP_TANK':       {'start': 119, 'end': 123},  # DW-EA (actual: cols 119=DW=119, check)
        'WIP_JOBS':       {'start': 134, 'end': 138},  # EB-EF
    }

    # Recalculate WIP columns properly from column letters
    def col_to_idx(letter):
        """Convert column letter(s) to 1-based index."""
        result = 0
        for c in letter.upper():
            result = result * 26 + (ord(c) - ord('A') + 1)
        return result

    WIP_COLS_FIXED = {
        'WIP_CORE':     {'start': col_to_idx('CI'), 'end': col_to_idx('CM')},
        'WIP_LV_BARE':  {'start': col_to_idx('CN'), 'end': col_to_idx('CR')},
        'WIP_LV_DPC':   {'start': col_to_idx('CS'), 'end': col_to_idx('CW')},
        'WIP_LV_WDG':   {'start': col_to_idx('CX'), 'end': col_to_idx('DB')},
        'WIP_HV_SEM':   {'start': col_to_idx('DC'), 'end': col_to_idx('DG')},
        'WIP_HV_WDG':   {'start': col_to_idx('DH'), 'end': col_to_idx('DL')},
        'WIP_ASSEMBLY': {'start': col_to_idx('DM'), 'end': col_to_idx('DQ')},
        'WIP_TANK':     {'start': col_to_idx('DW'), 'end': col_to_idx('EA')},
        'WIP_JOBS':     {'start': col_to_idx('EB'), 'end': col_to_idx('EF')},
    }

    entries = []
    opening_balances = {}

    for r in range(3, ws.max_row + 1):
        date_val = ws.cell(r, 1).value
        row_date = safe_date(date_val)
        if not row_date:
            continue

        row_data = {'date': row_date, 'production_line': 'Chintamani', 'stages': {}}

        # Extract input quantities for each stage and each kVA
        for stage_name, cols in STAGE_COLS.items():
            stage_data = {}
            for i, kva in enumerate(KVA_RATINGS):
                col = cols['start'] + i
                val = safe_float(ws.cell(r, col).value)
                stage_data[str(kva)] = val
            row_data['stages'][stage_name] = stage_data

        # Extract WIP computed values (for opening balance on row 3)
        if r == 3:
            for wip_name, cols in WIP_COLS_FIXED.items():
                wip_data = {}
                for i, kva in enumerate(KVA_RATINGS):
                    col = cols['start'] + i
                    if col <= ws.max_column:
                        val = safe_float(ws.cell(r, col).value)
                        wip_data[str(kva)] = val
                opening_balances[wip_name] = wip_data

        entries.append(row_data)

    wb.close()
    return entries, opening_balances


def extract_prodx_sumesh():
    """
    Sumesh sheet structure:
    Row 1: Stage headers
    Row 2: kVA: 10,16,25,63,100 repeating
    Row 3: Opening balance
    Row 4+: Daily

    Column layout:
    A = Date
    B-F   = CORE
    G-K   = LV WINDING
    L-P   = HV WINDING
    Q-U   = ASSEMBLY
    V-Z   = TANK
    AA-AE = TANKING
    AF-AJ = DISPATCH
    AK-AO = WIP CORE (computed)
    AP-AT = WIP LV WINDING (computed)
    AU-AY = WIP HV WINDING (computed)
    AZ-BD = WIP ASSEMBLY (computed)
    BE-BI = WIP TANK (computed)
    BJ-BN = WIP JOBS (computed)
    """
    wb = openpyxl.load_workbook(
        r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx',
        data_only=True
    )
    ws = wb['Sumesh']

    KVA_RATINGS = [10, 16, 25, 63, 100]

    def col_to_idx(letter):
        result = 0
        for c in letter.upper():
            result = result * 26 + (ord(c) - ord('A') + 1)
        return result

    STAGE_COLS = {
        'CORE':       {'start': col_to_idx('B'),  'end': col_to_idx('F')},
        'LV_WINDING': {'start': col_to_idx('G'),  'end': col_to_idx('K')},
        'HV_WINDING': {'start': col_to_idx('L'),  'end': col_to_idx('P')},
        'ASSEMBLY':   {'start': col_to_idx('Q'),  'end': col_to_idx('U')},
        'TANK':       {'start': col_to_idx('V'),  'end': col_to_idx('Z')},
        'TANKING':    {'start': col_to_idx('AA'), 'end': col_to_idx('AE')},
        'DISPATCH':   {'start': col_to_idx('AF'), 'end': col_to_idx('AJ')},
    }

    WIP_COLS = {
        'WIP_CORE':       {'start': col_to_idx('AK'), 'end': col_to_idx('AO')},
        'WIP_LV_WINDING': {'start': col_to_idx('AP'), 'end': col_to_idx('AT')},
        'WIP_HV_WINDING': {'start': col_to_idx('AU'), 'end': col_to_idx('AY')},
        'WIP_ASSEMBLY':   {'start': col_to_idx('AZ'), 'end': col_to_idx('BD')},
        'WIP_TANK':       {'start': col_to_idx('BE'), 'end': col_to_idx('BI')},
        'WIP_JOBS':       {'start': col_to_idx('BJ'), 'end': col_to_idx('BN')},
    }

    entries = []
    opening_balances = {}

    for r in range(3, ws.max_row + 1):
        date_val = ws.cell(r, 1).value
        row_date = safe_date(date_val)
        if not row_date:
            continue

        row_data = {'date': row_date, 'production_line': 'Sumesh Engineers', 'stages': {}}

        for stage_name, cols in STAGE_COLS.items():
            stage_data = {}
            for i, kva in enumerate(KVA_RATINGS):
                col = cols['start'] + i
                val = safe_float(ws.cell(r, col).value)
                stage_data[str(kva)] = val
            row_data['stages'][stage_name] = stage_data

        if r == 3:
            for wip_name, cols in WIP_COLS.items():
                wip_data = {}
                for i, kva in enumerate(KVA_RATINGS):
                    col = cols['start'] + i
                    if col <= ws.max_column:
                        val = safe_float(ws.cell(r, col).value)
                        wip_data[str(kva)] = val
                opening_balances[wip_name] = wip_data

        entries.append(row_data)

    wb.close()
    return entries, opening_balances


def extract_prodx_alrod():
    """
    Al rod sheet:
    Row 1: Headers
    Row 2: Sub-headers or kVA
    Row 3+: Daily data
    """
    wb = openpyxl.load_workbook(
        r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx',
        data_only=True
    )
    ws = wb['Al rod']

    entries = []
    # Print first few rows to understand structure
    headers_r1 = [ws.cell(1, c).value for c in range(1, min(ws.max_column + 1, 30))]
    headers_r2 = [ws.cell(2, c).value for c in range(1, min(ws.max_column + 1, 30))]

    entries.append({'_headers_row1': headers_r1, '_headers_row2': headers_r2})

    for r in range(3, min(ws.max_row + 1, 50)):
        row = {}
        for c in range(1, min(ws.max_column + 1, 30)):
            val = ws.cell(r, c).value
            if val is not None:
                row[get_column_letter(c)] = val if not isinstance(val, (datetime, date)) else safe_date(val)
        if row:
            entries.append(row)

    wb.close()
    return entries


def extract_prodx_sheet1():
    """Sheet1 — Inspection / IC / Dispatch records."""
    wb = openpyxl.load_workbook(
        r'd:\Practice Projects\transformer-manufacturing\sheets\PRO-DX.xlsx',
        data_only=True
    )
    ws = wb['Sheet1']

    entries = []
    headers = [ws.cell(1, c).value for c in range(1, min(ws.max_column + 1, 30))]
    entries.append({'_headers': headers})

    for r in range(2, ws.max_row + 1):
        row = {}
        for c in range(1, min(ws.max_column + 1, 30)):
            val = ws.cell(r, c).value
            if val is not None:
                key = str(headers[c-1]) if c <= len(headers) and headers[c-1] else f'col_{c}'
                row[key] = val if not isinstance(val, (datetime, date)) else safe_date(val)
        if row:
            entries.append(row)

    wb.close()
    return entries


def extract_stock_register():
    """
    Stock Production Register:
    INWARD sheet: items with opening balances, categories
    ISSUE sheet: per-item, per-kVA requirements
    """
    wb = openpyxl.load_workbook(
        r'd:\Practice Projects\transformer-manufacturing\sheets\Stock Production Register.xlsx',
        data_only=True
    )

    # --- INWARD SHEET ---
    ws_inward = wb['INWARD']
    items = []
    current_category = None

    for r in range(1, ws_inward.max_row + 1):
        sr = ws_inward.cell(r, 1).value
        name = ws_inward.cell(r, 2).value
        desc = ws_inward.cell(r, 3).value
        unit = ws_inward.cell(r, 4).value
        opening = ws_inward.cell(r, 5).value

        if sr is None and name is not None and unit is None and opening is None and r > 2:
            current_category = str(name).strip()
        elif sr is not None and name is not None and r > 2:
            items.append({
                'sr_no': int(sr) if isinstance(sr, (int, float)) else sr,
                'name': str(name).strip(),
                'description': str(desc).strip() if desc else '',
                'unit': str(unit).strip() if unit else 'Nos',
                'opening_balance': safe_float(opening),
                'category': current_category or 'GENERAL'
            })

    # --- ISSUE SHEET ---
    ws_issue = wb['ISSUE']
    # Row 2 = column headers, Rows 4-11 = kVA sub-rows
    issue_headers = {}
    for c in range(1, ws_issue.max_column + 1):
        val = ws_issue.cell(2, c).value
        if val is not None:
            issue_headers[c] = str(val).strip()

    # Get kVA sub-rows (rows 4-11 indicate how many of each kVA per item)
    kva_rows = {}
    for r in range(4, 12):
        kva_label = ws_issue.cell(r, 2).value
        if kva_label:
            kva_rows[r] = str(kva_label).strip()

    # Get item requirements
    item_requirements = []
    for r in range(12, ws_issue.max_row + 1):
        name = ws_issue.cell(r, 2).value
        if name is None:
            continue
        req_entry = {'item_name': str(name).strip(), 'kva_requirements': {}}
        for kva_row, kva_label in kva_rows.items():
            # Find the column for this kVA in the issue sheet
            # The structure has item-specific columns per kVA
            for c in range(3, ws_issue.max_column + 1):
                col_header = issue_headers.get(c, '')
                if str(kva_label) in str(col_header):
                    val = ws_issue.cell(r, c).value
                    req_entry['kva_requirements'][kva_label] = safe_float(val)
                    break
        item_requirements.append(req_entry)

    wb.close()
    return items, item_requirements


def main():
    print("Extracting Chintamani data...")
    chin_entries, chin_opening = extract_prodx_chintamani()
    print(f"  -> {len(chin_entries)} rows extracted")

    print("Extracting Sumesh data...")
    sum_entries, sum_opening = extract_prodx_sumesh()
    print(f"  -> {len(sum_entries)} rows extracted")

    print("Extracting Al Rod data...")
    alrod_entries = extract_prodx_alrod()
    print(f"  -> {len(alrod_entries)} rows extracted")

    print("Extracting Sheet1 (Inspection/Dispatch) data...")
    sheet1_entries = extract_prodx_sheet1()
    print(f"  -> {len(sheet1_entries)} rows extracted")

    print("Extracting Stock Production Register...")
    items, item_requirements = extract_stock_register()
    print(f"  -> {len(items)} items, {len(item_requirements)} item requirement rows")

    seed_data = {
        'chintamani': {
            'opening_balances': chin_opening,
            'entries': chin_entries
        },
        'sumesh': {
            'opening_balances': sum_opening,
            'entries': sum_entries
        },
        'al_rod': alrod_entries,
        'inspection_dispatch': sheet1_entries,
        'inventory': {
            'items': items,
            'item_requirements': item_requirements
        }
    }

    out_path = r'd:\Practice Projects\transformer-manufacturing\sheets\seed_data.json'
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(seed_data, f, indent=2, default=str, ensure_ascii=False)

    print(f"\nSeed data written to {out_path}")

    # Print summary
    print("\n=== SUMMARY ===")
    print(f"Chintamani entries: {len(chin_entries)}")
    print(f"Chintamani opening WIP keys: {list(chin_opening.keys())}")
    if chin_entries:
        print(f"Chintamani date range: {chin_entries[0]['date']} to {chin_entries[-1]['date']}")
    print(f"Sumesh entries: {len(sum_entries)}")
    if sum_entries:
        print(f"Sumesh date range: {sum_entries[0]['date']} to {sum_entries[-1]['date']}")
    print(f"Items (Stock Register): {len(items)}")
    if items:
        print(f"  Categories: {list(set(i['category'] for i in items))}")


if __name__ == '__main__':
    main()
