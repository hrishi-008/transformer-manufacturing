"""
validate_prodx.py — regression test: the APP'S OWN engine vs Excel's own numbers.

1. Reads Excel's cached values for every running-balance cell:
     live workbook  CTPL WIP (CR..EW), tank stock (Sheet4 T..Y), Al rod stock (Sheet1 P)
     PRO-DX         Sumesh WIP
2. Runs sheets/replay_engine.mjs, which imports the real formulaEngine.js and seedData.js
   and replays them exactly as the pages do.
3. Diffs every cell at tolerance 1e-6.

Tank stock has one known, explained difference: the tank tab copies tanking by hand from
the CTPL tab, and on 10 Oct 2026 it copied 7/7/0 where CTPL says 8/16/4. The app keys
tanking once, so its tank figure follows CTPL. The check allows exactly that drift and
nothing else.

    python sheets/validate_prodx.py        -> exit 0 on success, 1 on any mismatch
"""
import json, os, sys, subprocess, datetime, tempfile
import openpyxl
from openpyxl.utils import column_index_from_string as ci

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import extract_prodx as X  # noqa: E402

TOL = 1e-6


def cell_num(ws, r, c):
    v = ws.cell(r, c).value
    return float(v) if isinstance(v, (int, float)) else 0.0


def expected():
    seed = json.load(open(os.path.join(HERE, 'seed_data.json')))
    live = openpyxl.load_workbook(X.LIVE_XLSX, data_only=True)
    old  = openpyxl.load_workbook(X.OLD_XLSX, data_only=True)
    exp = {'chintamani': {}, 'sumesh': {}, 'al_rod': {}}

    ch = seed['chintamani']
    ws = live[X.CTPL_SHEET]
    day0 = datetime.date.fromisoformat(ch['opening_date'])
    end_row = 3 + len(ch['entries'])
    for row in range(4, end_row + 1):
        d = (day0 + datetime.timedelta(days=row - 3)).isoformat()
        exp['chintamani'][d] = {k: {str(r): cell_num(ws, row, c) for r, c in zip(X.RATINGS, cols)}
                                for k, cols in X.CTPL_WIP.items()}

    # tank: sheet balance, shifted by the cumulative tank-tab-vs-CTPL tanking difference
    t = ch['tank']
    wt = live[X.TANK_SHEET]
    t0 = datetime.date.fromisoformat(t['opens_on'])
    drift = {str(r): 0.0 for r in X.RATINGS}
    mism = {}
    for m in t['tanking_mismatches']:
        mism.setdefault(m['date'], {})[str(m['kva'])] = m['tank_tab'] - m['ctpl_tab']
    row = 3
    while True:
        d = (t0 + datetime.timedelta(days=row - 3)).isoformat()
        if d > ch['last_real_date']:
            break
        for k, delta in mism.get(d, {}).items():
            drift[k] += delta
        sheet = {str(r): cell_num(wt, row, ci('T') + j) for j, r in enumerate(X.RATINGS)}
        exp['chintamani'].setdefault(d, {})['WIP_TANK'] = {k: sheet[k] + drift[k] for k in sheet}
        row += 1
    exp['tank_drift_at_end'] = drift

    su = seed['sumesh']
    ws = old['Sumesh']
    day0 = datetime.date.fromisoformat(su['opening_date'])
    for row in range(4, 4 + len(su['entries'])):
        d = (day0 + datetime.timedelta(days=row - 3)).isoformat()
        exp['sumesh'][d] = {k: {str(r): cell_num(ws, row, ci(c) + j) for j, r in enumerate(X.SUMESH_RATINGS)}
                            for k, c in X.SU_WIP.items()}

    ar = seed['al_rod']
    wa = live[X.ALROD_SHEET]
    day0 = datetime.date.fromisoformat(ar['opening_date'])
    last = ar['last_real_date']
    row = 4
    while True:
        d = (day0 + datetime.timedelta(days=row - 3)).isoformat()
        if d > last:
            break
        exp['al_rod'][d] = cell_num(wa, row, ci('P'))
        row += 1
    return exp


def main():
    exp = expected()
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
        json.dump(exp, f)
        path = f.name
    r = subprocess.run(['node', os.path.join(HERE, 'replay_engine.mjs'), path, str(TOL)])
    os.unlink(path)
    d = exp['tank_drift_at_end']
    if any(d.values()):
        print(f"\nnote: app tank stock differs from the tank tab by "
              f"{ {k: -v for k, v in d.items() if v} } — the tank tab's 10 Oct tanking copy slip.")
    sys.exit(r.returncode)


if __name__ == '__main__':
    main()
