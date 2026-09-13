"""
validate_prodx.py — regression test for the corrected engine.

Replays seedData.js through the SAME recurrence formulaEngine.js implements, then diffs
every resulting cell against Excel's own cached values.

Tolerance is 1e-6. The old validate_wip.py used `> 1.0`, which is exactly why the
+3.79 and +0.97 vendor receipts shipped undetected.

Buffers the owner has taken out of scope (WIP TANK on Chintamani — tanks are bought in)
are not checked against the sheet, because the sheet's own figure there is meaningless.

    python sheets/validate_prodx.py        -> exit 0 on success, 1 on any mismatch
"""
import json, os, sys
import openpyxl
from openpyxl.utils import column_index_from_string as ci

HERE = os.path.dirname(os.path.abspath(__file__))
TOL = 1e-6

CH_WIP = {'WIP_CORE':'CI','WIP_LV_BARE':'CN','WIP_LV_DPC':'CS','WIP_LV_WDG':'CX',
          'WIP_HV_SEM':'DC','WIP_HV_WDG':'DH','WIP_ASSEMBLY':'DM','WIP_JOBS':'EB'}
CH_RULE = {
 'WIP_CORE':      ('CORE',               ['CORE_COIL_ASSEMBLY','CORE_SUMESH']),
 'WIP_LV_BARE':   ('LV_BARE',            ['LV_DPC']),
 'WIP_LV_DPC':    ('LV_DPC',             ['LV_WINDING','LV_DPC_SUMESH']),
 'WIP_LV_WDG':    ('LV_WINDING',         ['CORE_COIL_ASSEMBLY','LV_WDG_SUMESH']),
 'WIP_HV_SEM':    ('HV_WIRE_SEM',        ['HV_WINDING','HV_SEM_SUMESH']),
 'WIP_HV_WDG':    ('HV_WINDING',         ['CORE_COIL_ASSEMBLY','HV_WDG_SUMESH']),
 'WIP_ASSEMBLY':  ('CORE_COIL_ASSEMBLY', ['TANKING']),
 'WIP_JOBS':      ('TANKING',            ['DISPATCH']),
}
SU_WIP = {'WIP_CORE':'AK','WIP_LV_WINDING':'AP','WIP_HV_WINDING':'AU',
          'WIP_ASSEMBLY':'AZ','WIP_TANK':'BE','WIP_JOBS':'BJ'}
SU_RULE = {'WIP_CORE':('CORE',['ASSEMBLY']),'WIP_LV_WINDING':('LV_WINDING',['ASSEMBLY']),
           'WIP_HV_WINDING':('HV_WINDING',['ASSEMBLY']),'WIP_ASSEMBLY':('ASSEMBLY',['TANKING']),
           'WIP_TANK':('TANK',['TANKING']),'WIP_JOBS':('TANKING',['DISPATCH'])}

SHEET_RATINGS = [10, 16, 25, 63, 100]


def check(ws, line, wipmap, rule, label, fails):
    """Replay computeRunningWIP and compare with the sheet."""
    running = {k: {r: line['opening_balances'][k][str(r)] for r in SHEET_RATINGS} for k in wipmap}
    checked = 0
    for i, entry in enumerate(line['entries']):
        row = i + 4                                   # entries start at sheet row 4
        receipts = line['vendor_receipts'].get(entry['date'], {})
        for wip_key, (in_key, out_keys) in rule.items():
            for r in SHEET_RATINGS:
                val = running[wip_key][r]
                val += entry['stages'].get(in_key, {}).get(str(r), 0)
                val += receipts.get(wip_key, {}).get(str(r), 0)
                for o in out_keys:
                    val -= entry['stages'].get(o, {}).get(str(r), 0)
                running[wip_key][r] = val

                cell = ws.cell(row, ci(wipmap[wip_key]) + SHEET_RATINGS.index(r)).value
                excel = float(cell) if isinstance(cell, (int, float)) else 0.0
                checked += 1
                if abs(val - excel) > TOL:
                    fails.append(f"{label} {entry['date']} {wip_key} {r}kVA: "
                                 f"app={val:.6f} excel={excel:.6f}")
    return checked


def main():
    seed = json.load(open(os.path.join(HERE, 'seed_data.json')))
    wb = openpyxl.load_workbook(os.path.join(HERE, 'PRO-DX.xlsx'), data_only=True)
    fails = []

    n1 = check(wb['Chintamani'], seed['chintamani'], CH_WIP, CH_RULE, 'Chintamani', fails)
    n2 = check(wb['Sumesh'],     seed['sumesh'],     SU_WIP, SU_RULE, 'Sumesh',     fails)

    # Al rod: rod stock balance only (cumulative columns dropped per Q13)
    ar = wb['Al rod']
    bal = seed['al_rod']['opening_stock_kg']
    by_date = {e['date']: e for e in seed['al_rod']['entries']}
    day0 = ar.cell(3, 1).value.date()
    n3 = 0
    import datetime
    for row in range(4, 4 + 184):
        d = (day0 + datetime.timedelta(days=row - 3)).isoformat()
        e = by_date.get(d)
        if e:
            bal += e['receipt_kg'] - e['dispatch_kg']
            bal -= sum(e['lv_drawn_kg'].values()) + sum(e['hv_drawn_kg'].values())
        cell = ar.cell(row, ci('P')).value
        excel = float(cell) if isinstance(cell, (int, float)) else 0.0
        n3 += 1
        if abs(bal - excel) > TOL:
            fails.append(f"Al rod {d} rod stock: app={bal:.4f} excel={excel:.4f}")

    total = n1 + n2 + n3
    print(f"Chintamani : {n1:>5} cells")
    print(f"Sumesh     : {n2:>5} cells")
    print(f"Al rod     : {n3:>5} cells")
    print(f"{'-'*28}\nchecked    : {total:>5} cells   tolerance {TOL}")

    if fails:
        print(f"\nFAILED — {len(fails)} mismatch(es):")
        for f in fails[:25]:
            print("  ", f)
        if len(fails) > 25:
            print(f"   ... and {len(fails)-25} more")
        sys.exit(1)
    print("\nPASS — 0 mismatches against Excel.")


if __name__ == '__main__':
    main()
