"""
extract_prodx.py — single source of truth for PRO-DX extraction.

Replaces the ad-hoc scripts (extract_adjustments / extract_seed_data / scan_adjustments /
regen_seeddata_js / trace_* / debug_*) for the PRO-DX side. Those encode a debugging arc,
not a pipeline, and several assert conclusions that were later overturned.

Reflects the owner's answers of 2026-09-10 (see PRO-DX-FORMULA-SPEC.md Part 7):
  * six ratings, 10..200                    (Q3)
  * MS PLATE / MS TANK / TANK-SUMESH dropped — tanks are bought in, not made  (Q4/5/6, Part2 1-5)
  * the hard-coded "+N" constants are VENDOR RECEIPTS of outsourced product   (Part2 pt6, Q8)
  * Al rod cumulative columns dropped                                          (Q13)
  * data truncated at the last hand-entered row per sheet; the tail is
    formula carry-forward, not history

Writes  sheets/seed_data.json  and  inventory-process-mgmt/src/lib/seedData.js
in the same run so the two cannot drift apart.

    python sheets/extract_prodx.py
"""
import json, re, datetime, os
import openpyxl
from openpyxl.utils import column_index_from_string as ci

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
XLSX = os.path.join(HERE, 'PRO-DX.xlsx')

RATINGS = [10, 16, 25, 63, 100, 200]      # Q3: "upto 200 kva"
SHEET_RATINGS = [10, 16, 25, 63, 100]     # what Chintamani/Sumesh actually have columns for

# ── Chintamani column map ────────────────────────────────────────────────────
CH_IN = {
    'CORE':'B', 'LV_BARE':'G', 'LV_DPC':'L', 'LV_WINDING':'Q', 'HV_WIRE_SEM':'V',
    'HV_WINDING':'AA', 'CORE_COIL_ASSEMBLY':'AF', 'TANKING':'AU',
    'CORE_SUMESH':'AZ', 'LV_DPC_SUMESH':'BE', 'LV_WDG_SUMESH':'BJ',
    'HV_SEM_SUMESH':'BO', 'HV_WDG_SUMESH':'BT', 'DISPATCH':'CD',
}
# deliberately excluded: MS PLATE (BEND) AK, MS TANK AP, TANK/SUMESH BY  -> bought in
CH_WIP = {
    'WIP_CORE':'CI', 'WIP_LV_BARE':'CN', 'WIP_LV_DPC':'CS', 'WIP_LV_WDG':'CX',
    'WIP_HV_SEM':'DC', 'WIP_HV_WDG':'DH', 'WIP_ASSEMBLY':'DM', 'WIP_JOBS':'EB',
}
# excluded: WIP MS PLATE DR (never had a formula), WIP TANK DW (tanks not stocked)

SU_IN  = {'CORE':'B','LV_WINDING':'G','HV_WINDING':'L','ASSEMBLY':'Q','TANK':'V',
          'TANKING':'AA','DISPATCH':'AF'}
SU_WIP = {'WIP_CORE':'AK','WIP_LV_WINDING':'AP','WIP_HV_WINDING':'AU',
          'WIP_ASSEMBLY':'AZ','WIP_TANK':'BE','WIP_JOBS':'BJ'}

# ── kg / coils per job, per rating.  §1.4 + the 200 kVA note at Chintamani!EH5:EI9 ──
FACTORS = {
    'LV_BARE':    {10:10.5, 16:8.5,  25:12,  63:25,   100:39.5, 200:None},
    'LV_DPC':     {10:11,   16:9,    25:12,  63:25,   100:45,   200:40},
    'HV_WIRE_SEM':{10:18.3, 16:17,   25:21,  63:44.5, 100:70,   200:140},
    'LV_WINDING': {r:3  for r in RATINGS},   # Q2: a set is 3 LV coils
    'HV_WINDING': {r:12 for r in RATINGS},   # Q2: a set is 12 HV coils
}

CELLREF = re.compile(r'\$?[A-Z]{1,3}\$?\d+')
CONST   = re.compile(r'([+-])\s*(\d+(?:\.\d+)?)')


def trailing_constants(formula):
    """Return the sum of any hard-coded +N / -N appended after the last cell reference.

    Handles BOTH shapes present in the workbook -- the old scrapers anchored on a closing
    paren and were therefore blind to 9 of the 10 WIP groups:
        =CQ6+J7-O7+3.79                  (bare recurrence)
        =SUM(EB15+AU16-CD16)+32+51       (SUM-wrapped)
    """
    if not isinstance(formula, str) or not formula.startswith('='):
        return 0.0
    refs = list(CELLREF.finditer(formula))
    if not refs:
        return 0.0
    tail = formula[refs[-1].end():].lstrip(') ')
    if not tail:
        return 0.0
    total = 0.0
    for sign, num in CONST.findall(tail):
        total += float(num) * (1 if sign == '+' else -1)
    return round(total, 6)


def num(ws, row, col_letter, offset=0):
    v = ws.cell(row, ci(col_letter) + offset).value
    return round(float(v), 8) if isinstance(v, (int, float)) else 0.0


def last_real_row(ws, first_col, last_col, start=3):
    """Last row a human actually typed into. Beyond it the sheet is carry-forward."""
    last = start
    for r in range(start, ws.max_row + 1):
        for c in range(ci(first_col), ci(last_col) + 1):
            v = ws.cell(r, c).value
            if isinstance(v, (int, float)) and v != 0:
                last = r; break
            if isinstance(v, str) and v.startswith('='):
                last = r; break
    return last


def full_ratings(d):
    """Widen a 5-rating dict to the canonical 6; 200 kVA has no column in these sheets."""
    return {str(r): d.get(r, 0.0) for r in RATINGS}


def extract_line(wsv, wsf, inmap, wipmap, end_row):
    opening, receipts, entries = {}, {}, []

    for wip_key, col in wipmap.items():
        opening[wip_key] = full_ratings(
            {r: num(wsv, 3, col, j) for j, r in enumerate(SHEET_RATINGS)})

    day0 = wsv.cell(3, 1).value
    if isinstance(day0, datetime.datetime):
        day0 = day0.date()

    for row in range(4, end_row + 1):
        date = (day0 + datetime.timedelta(days=row - 3)).isoformat()

        stages = {}
        for stage_key, col in inmap.items():
            vals = {str(r): num(wsv, row, col, j)
                    for j, r in enumerate(SHEET_RATINGS) if num(wsv, row, col, j)}
            if vals:
                stages[stage_key] = vals
        entries.append({'date': date, 'stages': stages})

        # vendor receipts -- scan EVERY wip column, not just the SUM-wrapped one
        for wip_key, col in wipmap.items():
            for j, r in enumerate(SHEET_RATINGS):
                c = trailing_constants(wsf.cell(row, ci(col) + j).value)
                if c:
                    receipts.setdefault(date, {}).setdefault(wip_key, {})[str(r)] = c

    return {'opening_balances': opening, 'vendor_receipts': receipts,
            'entries': entries, 'last_real_date': entries[-1]['date'] if entries else None}


def main():
    wbv = openpyxl.load_workbook(XLSX, data_only=True)
    wbf = openpyxl.load_workbook(XLSX, data_only=False)

    ch_end = last_real_row(wbv['Chintamani'], 'B', 'CH')
    su_end = last_real_row(wbv['Sumesh'], 'B', 'AJ')
    chin = extract_line(wbv['Chintamani'], wbf['Chintamani'], CH_IN, CH_WIP, ch_end)
    sume = extract_line(wbv['Sumesh'], wbf['Sumesh'], SU_IN, SU_WIP, su_end)

    # ── Al rod: rod balance only. Cumulative cols Q..AB dropped per Q13. ──
    ar = wbv['Al rod']
    ar_end = last_real_row(ar, 'B', 'O')
    ar_day0 = ar.cell(3, 1).value
    if isinstance(ar_day0, datetime.datetime):
        ar_day0 = ar_day0.date()
    ar_ratings = [10, 16, 25, 63, 100, 200]          # this sheet does have all six
    al_entries = []
    for row in range(4, ar_end + 1):
        lv = {str(r): num(ar, row, 'C', j) for j, r in enumerate(ar_ratings) if num(ar, row, 'C', j)}
        hv = {str(r): num(ar, row, 'I', j) for j, r in enumerate(ar_ratings) if num(ar, row, 'I', j)}
        rec, dis = num(ar, row, 'B'), num(ar, row, 'O')
        if lv or hv or rec or dis:
            al_entries.append({
                'date': (ar_day0 + datetime.timedelta(days=row - 3)).isoformat(),
                'receipt_kg': rec, 'dispatch_kg': dis,
                'lv_drawn_kg': lv, 'hv_drawn_kg': hv,
            })
    al = {'opening_stock_kg': num(ar, 3, 'B'), 'entries': al_entries,
          'last_real_date': al_entries[-1]['date'] if al_entries else None}

    prev = {}
    p = os.path.join(HERE, 'seed_data.json')
    if os.path.exists(p):
        prev = json.load(open(p))

    out = {
        'kva_ratings': RATINGS,
        'conversion_factors': {k: {str(r): v for r, v in d.items() if v is not None}
                               for k, d in FACTORS.items()},
        'chintamani': chin,
        'sumesh': sume,
        'al_rod': al,
        'inventory': prev.get('inventory', {'items': []}),   # out of scope, carried through
    }

    json.dump(out, open(p, 'w'), indent=1)

    js = os.path.join(ROOT, 'inventory-process-mgmt', 'src', 'lib', 'seedData.js')
    with open(js, 'w', encoding='utf-8') as f:
        f.write('// AUTO-GENERATED by sheets/extract_prodx.py -- do not edit by hand.\n')
        f.write('// Source: sheets/PRO-DX.xlsx. Re-run the script after the workbook changes.\n')
        f.write('const SEED_DATA = ')
        json.dump(out, f, indent=2)
        f.write(';\n\nexport default SEED_DATA;\n')

    nrec = sum(len(v) for d in (chin, sume) for v in d['vendor_receipts'].values())
    print(f"Chintamani : {len(chin['entries'])} days -> {chin['last_real_date']}")
    print(f"Sumesh     : {len(sume['entries'])} days -> {sume['last_real_date']}")
    print(f"Al rod     : {len(al['entries'])} days -> {al['last_real_date']}")
    print(f"vendor receipts found : {nrec} across all WIP buffers")
    for date, buckets in sorted(chin['vendor_receipts'].items()):
        for b, vals in buckets.items():
            print(f"   {date}  {b:14} {vals}")
    print(f"\nwrote {p}\nwrote {js}")


if __name__ == '__main__':
    main()
