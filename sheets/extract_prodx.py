"""
extract_prodx.py — single source of truth for production-sheet extraction.

Source workbooks
  * Production Sheet 12.10.26.xlsx   LIVE workbook, supplied 18 Oct 2026
        "01.06.2026 CTPL"  Chintamani daily production, 31 May 2026 -> today
        "Sheet1"           Al wire rod stock, 1 Jun 2026 -> today
        "Sheet4"           Bought-in tank stock, 4 Oct 2026 -> today
  * PRO-DX.xlsx                       OLD workbook, kept only for Sumesh. The live
        workbook's Sumesh tab is hidden and holds an opening row with no daily data.

Ignored on purpose (see LIVE-DATA-NOTES.md)
  * "Sheet3"  a broken copy of the CTPL tab; every WIP formula is #REF!
  * "Sheet2"  a planning note, not a ledger
  * "MTR", "PLN"  hidden, 2024 history of retired lines

What the live CTPL tab adds over PRO-DX
  * 200 kVA columns on every stage (CCA's 200 kVA input sits at BA, not next to AP)
  * hand-typed "+N / -N" on the end of WIP formulas, in three kinds:
        - a stock count: a single date where most WIP cells carry a correction
        - a bought-in receipt: a positive N on any other date
        - a removal: a negative N on any other date (CCA or jobs sent out, coils scrapped)
    Receipts go to vendor_receipts; counts and removals go to stock_adjustments.

Writes  sheets/seed_data.json  and  inventory-process-mgmt/src/lib/seedData.js
in the same run so the two cannot drift apart.

    python sheets/extract_prodx.py
"""
import json, re, datetime, os
import openpyxl
from openpyxl.utils import column_index_from_string as ci

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LIVE_XLSX = os.path.join(HERE, 'Production Sheet 12.10.26.xlsx')
OLD_XLSX  = os.path.join(HERE, 'PRO-DX.xlsx')
CTPL_SHEET, ALROD_SHEET, TANK_SHEET = '01.06.2026 CTPL', 'Sheet1', 'Sheet4'

RATINGS = [10, 16, 25, 63, 100, 200]
SUMESH_RATINGS = [10, 16, 25, 63, 100]     # the old Sumesh tab has no 200 kVA column

# A date is a stock count when at least this many WIP cells carry a constant.
# Real counts touch 40+ cells; the busiest ordinary day touches 3.
STOCK_COUNT_MIN_CELLS = 10

# ── Live CTPL column map: first column of each six-rating block ──────────────
# A block with a 5-tuple of columns is 10..100 only (the Sumesh transfer blocks).
# CCA is irregular: 10..100 at AL..AP, 200 at BA. AQ..AZ are two dead copies of the
# block that no live formula reads.
def block(first, n=6):
    return [ci(first) + j for j in range(n)]

CTPL_IN = {
    'CORE':               block('B'),
    'LV_BARE':            block('H'),
    'LV_DPC':             block('N'),
    'LV_WINDING':         block('T'),
    'HV_WIRE_SEM':        block('Z'),
    'HV_WINDING':         block('AF'),
    'CORE_COIL_ASSEMBLY': block('AL', 5) + [ci('BA')],
    'TANKING':            block('BB'),
    'CORE_SUMESH':        block('BH', 5),
    'LV_DPC_SUMESH':      block('BM', 5),
    'LV_WDG_SUMESH':      block('BR', 5),
    'HV_SEM_SUMESH':      block('BW', 5),
    'HV_WDG_SUMESH':      block('CB', 5),
    'DISPATCH':           block('CL'),
}
# TANK / SUMESH (CG..CK) is not read by any WIP formula, and is empty.
CTPL_WIP = {
    'WIP_CORE':     block('CR'),
    'WIP_LV_BARE':  block('CX'),
    'WIP_LV_DPC':   block('DD'),
    'WIP_LV_WDG':   block('DJ'),
    'WIP_HV_SEM':   block('DP'),
    'WIP_HV_WDG':   block('DV'),
    'WIP_ASSEMBLY': block('EB', 5) + [ci('EQ')],
    'WIP_JOBS':     block('ER'),
}
DEAD_COLUMNS = [ci('AQ') + j for j in range(10)] + [ci('CG') + j for j in range(5)]

# ── Old PRO-DX Sumesh map ────────────────────────────────────────────────────
SU_IN  = {'CORE':'B','LV_WINDING':'G','HV_WINDING':'L','ASSEMBLY':'Q','TANK':'V',
          'TANKING':'AA','DISPATCH':'AF'}
SU_WIP = {'WIP_CORE':'AK','WIP_LV_WINDING':'AP','WIP_HV_WINDING':'AU',
          'WIP_ASSEMBLY':'AZ','WIP_TANK':'BE','WIP_JOBS':'BJ'}

# ── kg / coils per job, per rating — the divisors the live sheet uses today ──
# Read off the "=kg/factor" cells of the CTPL tab (latest use per column).
# LV BARE now uses the same factors as LV DPC.
FACTORS = {
    'LV_BARE':     {10: 11,   16: 9,  25: 12, 63: 25, 100: 45, 200: 70},
    'LV_DPC':      {10: 11,   16: 9,  25: 12, 63: 25, 100: 45, 200: 70},
    'HV_WIRE_SEM': {10: 18,   16: 17, 25: 21, 63: 44, 100: 70, 200: 130},
    'LV_WINDING':  {r: 3  for r in RATINGS},   # a set is 3 LV coils
    'HV_WINDING':  {r: 12 for r in RATINGS},   # a set is 12 HV coils
}

CELLREF = re.compile(r'\$?[A-Z]{1,3}\$?\d+')
TERM    = re.compile(r'([+-])\s*(\d+(?:\.\d+)?(?:\s*/\s*\d+(?:\.\d+)?)?)')


def trailing_constants(formula):
    """Sum of the hard-coded +N / -N appended after the last cell reference.

    Handles every shape in the workbooks:
        =CQ6+J7-O7+3.79                  bare recurrence
        =SUM(EB15+AU16-CD16)+32+51       SUM-wrapped
        =DW8+AG9-AM9-CC9-48/12           a coil count keyed as coils/12
    """
    if not isinstance(formula, str) or not formula.startswith('='):
        return 0.0
    refs = list(CELLREF.finditer(formula))
    if not refs:
        return 0.0
    tail = formula[refs[-1].end():].lstrip(') ')
    total = 0.0
    for sign, term in TERM.findall(tail):
        if '/' in term:
            a, b = term.split('/')
            val = float(a) / float(b)
        else:
            val = float(term)
        total += val if sign == '+' else -val
    return round(total, 9)


def num_at(ws, row, col):
    v = ws.cell(row, col).value
    return round(float(v), 9) if isinstance(v, (int, float)) and not isinstance(v, bool) else 0.0


def as_date(v):
    return v.date() if isinstance(v, datetime.datetime) else v


def last_real_row(ws, cols, start):
    """Last row a human actually typed into. Beyond it the sheet is carry-forward."""
    last = start
    for r in range(start, ws.max_row + 1):
        for c in cols:
            v = ws.cell(r, c).value
            if (isinstance(v, (int, float)) and v != 0) or (isinstance(v, str) and v.startswith('=')):
                last = r
                break
    return last


def put(tree, date, wip_key, kva, qty):
    b = tree.setdefault(date, {}).setdefault(wip_key, {})
    b[str(kva)] = round(b.get(str(kva), 0) + qty, 9)


# ── Chintamani (live CTPL tab) ───────────────────────────────────────────────

def extract_ctpl(wbv, wbf):
    wsv, wsf = wbv[CTPL_SHEET], wbf[CTPL_SHEET]
    in_cols = sorted(c for cols in CTPL_IN.values() for c in cols)
    end_row = last_real_row(wsf, in_cols, start=4)

    for r in range(3, end_row + 1):
        for c in DEAD_COLUMNS:
            if num_at(wsv, r, c):
                raise SystemExit(f'{CTPL_SHEET}: data in an unmapped column at row {r}, col {c}')

    day0 = as_date(wsv.cell(3, 1).value)
    opening = {k: {str(r): num_at(wsv, 3, c) for r, c in zip(RATINGS, cols)}
               for k, cols in CTPL_WIP.items()}

    entries, receipts, adjustments, ledger = [], {}, {}, []
    for row in range(4, end_row + 1):
        date = (day0 + datetime.timedelta(days=row - 3)).isoformat()
        stages = {}
        for key, cols in CTPL_IN.items():
            vals = {str(r): num_at(wsv, row, c) for r, c in zip(RATINGS, cols) if num_at(wsv, row, c)}
            if vals:
                stages[key] = vals
        entries.append({'date': date, 'stages': stages})

        found = []
        for wip_key, cols in CTPL_WIP.items():
            for r, c in zip(RATINGS, cols):
                f = wsf.cell(row, c).value
                k = trailing_constants(f)
                if k:
                    found.append((wip_key, r, k, wsf.cell(row, c).coordinate, f))
        is_count = len(found) >= STOCK_COUNT_MIN_CELLS
        for wip_key, r, k, cell, f in found:
            kind = 'stock_count' if is_count else ('receipt' if k > 0 else 'removal')
            put(receipts if kind == 'receipt' else adjustments, date, wip_key, r, k)
            ledger.append({'date': date, 'wip_key': wip_key, 'kva': r, 'qty': k,
                           'kind': kind, 'cell': cell, 'formula': f})

    return {
        'source': f'{os.path.basename(LIVE_XLSX)} / {CTPL_SHEET}',
        'opening_date': day0.isoformat(),
        'opening_balances': opening,
        'vendor_receipts': receipts,
        'stock_adjustments': adjustments,
        'movement_ledger': ledger,
        'entries': entries,
        'last_real_date': entries[-1]['date'] if entries else day0.isoformat(),
    }


def extract_tank(wbv, wbf, ctpl):
    """Bought-in tanks: opening + received - used in tanking. Tanking is the CTPL column,
    which the tank tab copies by hand; a mismatch between the two is reported, not fixed."""
    wsv, wsf = wbv[TANK_SHEET], wbf[TANK_SHEET]
    rec_cols  = [ci('B') + j for j in range(6)]   # 10..200 (800/1000/1250 at H..J)
    tank_cols = [ci('K') + j for j in range(6)]
    big_cols  = [ci('H'), ci('I'), ci('J')]
    end_row = last_real_row(wsf, rec_cols + tank_cols + big_cols, start=4)
    day0 = as_date(wsv.cell(3, 1).value)
    opening = {str(r): num_at(wsv, 3, c) for r, c in zip(RATINGS, rec_cols)}
    over_200 = {lbl: num_at(wsv, 3, c) for lbl, c in zip(['800', '1000', '1250'], big_cols) if num_at(wsv, 3, c)}

    ctpl_tanking = {e['date']: e['stages'].get('TANKING', {}) for e in ctpl['entries']}
    receipts, mismatches = {}, []
    for row in range(4, end_row + 1):
        date = (day0 + datetime.timedelta(days=row - 3)).isoformat()
        for r, c in zip(RATINGS, rec_cols):
            q = num_at(wsv, row, c)
            if q:
                put(receipts, date, 'WIP_TANK', r, q)
                ctpl['movement_ledger'].append({'date': date, 'wip_key': 'WIP_TANK', 'kva': r, 'qty': q,
                    'kind': 'receipt', 'cell': f'{TANK_SHEET}!{wsf.cell(row, c).coordinate}', 'formula': None})
        for r, c in zip(RATINGS, tank_cols):
            here, there = num_at(wsv, row, c), ctpl_tanking.get(date, {}).get(str(r), 0)
            if abs(here - there) > 1e-9:
                mismatches.append({'date': date, 'kva': r, 'tank_tab': here, 'ctpl_tab': there})

    for date, b in receipts.items():
        for wip_key, vals in b.items():
            for kva, q in vals.items():
                put(ctpl['vendor_receipts'], date, wip_key, kva, q)

    return {'opens_on': day0.isoformat(), 'opening': opening, 'opening_over_200kva': over_200,
            'tanking_mismatches': mismatches,
            'last_real_date': (day0 + datetime.timedelta(days=end_row - 3)).isoformat()}


def extract_al_rod(wbv):
    ar = wbv[ALROD_SHEET]
    end = last_real_row(ar, range(ci('B'), ci('O') + 1), start=4)
    day0 = as_date(ar.cell(3, 1).value)
    out = []
    for row in range(4, end + 1):
        lv = {str(r): num_at(ar, row, ci('C') + j) for j, r in enumerate(RATINGS) if num_at(ar, row, ci('C') + j)}
        hv = {str(r): num_at(ar, row, ci('I') + j) for j, r in enumerate(RATINGS) if num_at(ar, row, ci('I') + j)}
        rec, dis = num_at(ar, row, ci('B')), num_at(ar, row, ci('O'))
        if lv or hv or rec or dis:
            out.append({'date': (day0 + datetime.timedelta(days=row - 3)).isoformat(),
                        'receipt_kg': rec, 'dispatch_kg': dis, 'lv_drawn_kg': lv, 'hv_drawn_kg': hv})
    return {'source': f'{os.path.basename(LIVE_XLSX)} / {ALROD_SHEET}',
            'opening_date': day0.isoformat(), 'opening_stock_kg': num_at(ar, 3, ci('P')),
            'entries': out, 'last_real_date': out[-1]['date'] if out else None}


# ── Sumesh (old PRO-DX tab, unchanged) ───────────────────────────────────────

def extract_sumesh(wbv, wbf):
    wsv, wsf = wbv['Sumesh'], wbf['Sumesh']
    end_row = last_real_row(wsv, range(ci('B'), ci('AJ') + 1), start=3)
    day0 = as_date(wsv.cell(3, 1).value)
    opening = {k: {str(r): (num_at(wsv, 3, ci(c) + j) if r in SUMESH_RATINGS else 0.0)
                   for j, r in enumerate(RATINGS)} for k, c in SU_WIP.items()}
    entries, receipts = [], {}
    for row in range(4, end_row + 1):
        date = (day0 + datetime.timedelta(days=row - 3)).isoformat()
        stages = {}
        for key, col in SU_IN.items():
            vals = {str(r): num_at(wsv, row, ci(col) + j) for j, r in enumerate(SUMESH_RATINGS)
                    if num_at(wsv, row, ci(col) + j)}
            if vals:
                stages[key] = vals
        entries.append({'date': date, 'stages': stages})
        for wip_key, col in SU_WIP.items():
            for j, r in enumerate(SUMESH_RATINGS):
                k = trailing_constants(wsf.cell(row, ci(col) + j).value)
                if k:
                    put(receipts, date, wip_key, r, k)
    return {'source': f'{os.path.basename(OLD_XLSX)} / Sumesh', 'opening_date': day0.isoformat(),
            'opening_balances': opening, 'vendor_receipts': receipts, 'stock_adjustments': {},
            'entries': entries, 'last_real_date': entries[-1]['date'] if entries else None}


def main():
    live_v = openpyxl.load_workbook(LIVE_XLSX, data_only=True)
    live_f = openpyxl.load_workbook(LIVE_XLSX, data_only=False)
    old_v  = openpyxl.load_workbook(OLD_XLSX, data_only=True)
    old_f  = openpyxl.load_workbook(OLD_XLSX, data_only=False)

    chin = extract_ctpl(live_v, live_f)
    chin['tank'] = extract_tank(live_v, live_f, chin)
    chin['movement_ledger'].sort(key=lambda m: (m['date'], m['wip_key'], m['kva']))
    al = extract_al_rod(live_v)
    sume = extract_sumesh(old_v, old_f)

    p = os.path.join(HERE, 'seed_data.json')
    prev = json.load(open(p)) if os.path.exists(p) else {}

    out = {
        'extracted_on': datetime.date.today().isoformat(),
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
        f.write(f'// Source: sheets/{os.path.basename(LIVE_XLSX)} (Chintamani, Al rod, tanks)\n')
        f.write(f'//         sheets/{os.path.basename(OLD_XLSX)} (Sumesh). Re-run the script after a workbook changes.\n')
        f.write('const SEED_DATA = ')
        json.dump(out, f, indent=1)
        f.write(';\n\nexport default SEED_DATA;\n')

    kinds = {}
    for m in chin['movement_ledger']:
        kinds[m['kind']] = kinds.get(m['kind'], 0) + 1
    print(f"Chintamani : opening {chin['opening_date']}, {len(chin['entries'])} days -> {chin['last_real_date']}")
    print(f"   hand-typed movements: {kinds}")
    print(f"   stock-count dates   : {sorted({m['date'] for m in chin['movement_ledger'] if m['kind']=='stock_count'})}")
    t = chin['tank']
    print(f"Tanks      : opening {t['opens_on']} {t['opening']} (+ over 200 kVA: {t['opening_over_200kva']}) -> {t['last_real_date']}")
    print(f"   tank-tab tanking vs CTPL tanking mismatches: {len(t['tanking_mismatches'])}")
    print(f"Al rod     : opening {al['opening_date']} {al['opening_stock_kg']} kg, {len(al['entries'])} days -> {al['last_real_date']}")
    print(f"Sumesh     : {len(sume['entries'])} days -> {sume['last_real_date']}  (old PRO-DX, no live data)")
    print(f"\nwrote {p}\nwrote {js}")


if __name__ == '__main__':
    main()
