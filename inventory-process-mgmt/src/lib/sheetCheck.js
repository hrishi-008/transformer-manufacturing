/**
 * sheetCheck.js — holds the app's numbers against a production workbook the client uploads.
 *
 * The trial runs like this: the client keeps their Excel sheet going AND keys the same days
 * into the app. At any point they upload the latest workbook here, and for every day we report:
 *   1. entries   — a stage quantity the sheet has and the app doesn't (or a different figure)
 *   2. movements — a hand-typed "+N / -N" on a sheet balance with no matching app
 *                  receipt or adjustment
 *   3. balances  — closing WIP that differs; the first such day is where to look
 * A clean run means the software reproduces the sheet. A difference names the day, the
 * stage and the rating, so the client can see whether the app or the sheet is wrong.
 *
 * The column layout mirrors sheets/extract_prodx.py (CTPL_IN / CTPL_WIP). Change both together.
 * Pure functions, no React — sheets/check_sheet.mjs runs them in Node as a test.
 */
import { computeLineWIP, computeAlRodRunningBalance, alRodSeedRows, KVA_RATINGS, CHINTAMANI_WIP_STAGES } from './formulaEngine.js';

const RATINGS = KVA_RATINGS;   // [10, 16, 25, 63, 100, 200] — the CTPL tab's order

// Excel column letters -> 0-based index
export function colIndex(letters) {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}
const block = (first, n = 6) => Array.from({ length: n }, (_, j) => colIndex(first) + j);
const colName = (idx) => {
  let s = '', n = idx + 1;
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
};

// A 5-column block is 10..100 only. CCA's 200 kVA input sits at BA, not beside AP.
export const CTPL_IN = {
  CORE:               block('B'),
  LV_BARE:            block('H'),
  LV_DPC:             block('N'),
  LV_WINDING:         block('T'),
  HV_WIRE_SEM:        block('Z'),
  HV_WINDING:         block('AF'),
  CORE_COIL_ASSEMBLY: [...block('AL', 5), colIndex('BA')],
  TANKING:            block('BB'),
  CORE_SUMESH:        block('BH', 5),
  LV_DPC_SUMESH:      block('BM', 5),
  LV_WDG_SUMESH:      block('BR', 5),
  HV_SEM_SUMESH:      block('BW', 5),
  HV_WDG_SUMESH:      block('CB', 5),
  DISPATCH:           block('CL'),
};
export const CTPL_WIP = {
  WIP_CORE:     block('CR'),
  WIP_LV_BARE:  block('CX'),
  WIP_LV_DPC:   block('DD'),
  WIP_LV_WDG:   block('DJ'),
  WIP_HV_SEM:   block('DP'),
  WIP_HV_WDG:   block('DV'),
  WIP_ASSEMBLY: [...block('EB', 5), colIndex('EQ')],
  WIP_JOBS:     block('ER'),
};

const STAGE_LABEL = {
  CORE: 'CORE', LV_BARE: 'LV BARE', LV_DPC: 'LV DPC', LV_WINDING: 'LV WINDING', HV_WIRE_SEM: 'HV SEM',
  HV_WINDING: 'HV WINDING', CORE_COIL_ASSEMBLY: 'CCA', TANKING: 'TANKING', DISPATCH: 'DISPATCH',
  CORE_SUMESH: 'CORE → Sumesh', LV_DPC_SUMESH: 'LV DPC → Sumesh', LV_WDG_SUMESH: 'LV WDG → Sumesh',
  HV_SEM_SUMESH: 'HV SEM → Sumesh', HV_WDG_SUMESH: 'HV WDG → Sumesh',
};
const WIP_LABEL = Object.fromEntries(CHINTAMANI_WIP_STAGES.map(w => [w.wipKey, w.label]));
export const stageLabel = k => STAGE_LABEL[k] || k;
export const wipLabel = k => WIP_LABEL[k] || k;

// ── cell access over a SheetJS worksheet ─────────────────────────────────────

const addr = (r, c) => `${colName(c)}${r + 1}`;       // r, c are 0-based
function cell(ws, r, c) { return ws[addr(r, c)]; }
function num(ws, r, c) {
  const x = cell(ws, r, c);
  return x && typeof x.v === 'number' && isFinite(x.v) ? x.v : 0;
}
function text(ws, r, c) {
  const x = cell(ws, r, c);
  return x && x.v !== undefined && x.v !== null ? String(x.v).trim() : '';
}

/** Excel date serial -> 'YYYY-MM-DD' (no time zone involved). */
export function serialToISO(serial) {
  const ms = Math.round((serial - 25569) * 86400000);
  return new Date(ms).toISOString().slice(0, 10);
}
function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const CELLREF = /\$?[A-Z]{1,3}\$?\d+/g;
const TERM = /([+-])\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?)/g;

/** Sum of the hard-coded +N / -N after the last cell reference — same rule as the extractor. */
export function trailingConstants(formula) {
  if (typeof formula !== 'string') return 0;
  const f = formula.startsWith('=') ? formula : `=${formula}`;
  let last = null, m;
  CELLREF.lastIndex = 0;
  while ((m = CELLREF.exec(f))) last = m;
  if (!last) return 0;
  const tail = f.slice(last.index + last[0].length).replace(/^[)\s]+/, '');
  let total = 0;
  TERM.lastIndex = 0;
  while ((m = TERM.exec(tail))) {
    const [a, b] = m[2].split('/').map(Number);
    const v = b ? a / b : a;
    total += m[1] === '+' ? v : -v;
  }
  return total;
}

// ── finding the tabs ─────────────────────────────────────────────────────────

/** The daily production tab: CORE inputs at B, CORE balance at CR, JOBS at ER, and working formulas. */
export function findProductionTab(wb) {
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    if (text(ws, 0, colIndex('B')) !== 'CORE' || text(ws, 0, colIndex('CR')) !== 'CORE'
        || text(ws, 0, colIndex('ER')) !== 'JOBS') continue;
    const f = cell(ws, 3, colIndex('CR'))?.f || '';
    if (f.includes('#REF!')) continue;                // a broken copy (the workbook's "Sheet3")
    return name;
  }
  return null;
}

/** The Al rod tab: "Al Wire Rod" at B1 and at P1. */
export function findAlRodTab(wb) {
  return wb.SheetNames.find(n => {
    const ws = wb.Sheets[n];
    return /al wire rod/i.test(text(ws, 0, 1)) && /al wire rod/i.test(text(ws, 0, colIndex('P')));
  }) || null;
}

function lastTypedRow(ws, cols, startRow) {
  const range = ws['!ref'] ? ws['!ref'].split(':')[1] : 'A1';
  const maxRow = parseInt(range.replace(/[A-Z]/g, ''), 10) - 1;
  let last = startRow;
  for (let r = startRow; r <= maxRow; r++) {
    for (const c of cols) {
      const x = cell(ws, r, c);
      if (x && ((typeof x.v === 'number' && x.v !== 0) || x.f)) { last = r; break; }
    }
  }
  return last;
}

// ── the check ────────────────────────────────────────────────────────────────

const TOL = 0.005;   // half of the second decimal: a hand-rounded 18.15 vs =199.7/11 still counts

function treeAdd(tree, date, key, kva, q) {
  if (!q) return;
  tree[date] = tree[date] || {};
  tree[date][key] = tree[date][key] || {};
  tree[date][key][kva] = (tree[date][key][kva] || 0) + q;
}

/**
 * @param {Object} wb    SheetJS workbook (XLSX.read(buf, { type: 'array' }))
 * @param {Object} seed  SEED_DATA
 * @param {Object} live  { entries, receipts, adjustments, alRod } — the app's own rows
 */
export function checkWorkbook(wb, seed, live = {}) {
  const tab = findProductionTab(wb);
  if (!tab) {
    return { error: 'No production tab found. Expected a tab with CORE at B1 and CR1 and JOBS at ER1, like "01.06.2026 CTPL".' };
  }
  const ws = wb.Sheets[tab];
  const chin = seed.chintamani;
  const openingSerial = cell(ws, 2, 0)?.v;
  if (typeof openingSerial !== 'number') return { error: `${tab}: no date in A3.` };
  const opening = serialToISO(openingSerial);
  const notes = [];
  if (opening !== chin.opening_date) {
    notes.push(`The sheet opens on ${opening} but the app's history opens on ${chin.opening_date}. Balances can only match if both start from the same day.`);
  }

  const inCols = Object.values(CTPL_IN).flat();
  const lastRow = lastTypedRow(ws, inCols, 3);

  // App side: the very same merge every page uses
  const appRows = computeLineWIP(chin, CHINTAMANI_WIP_STAGES, live);
  const appWip = Object.fromEntries(appRows.map(r => [r.date, r.wip]));
  const appInputs = {};
  (chin.entries || []).forEach(e => Object.entries(e.stages || {}).forEach(([s, v]) =>
    Object.entries(v).forEach(([k, q]) => treeAdd(appInputs, e.date, s, k, +q))));
  (live.entries || []).forEach(e => treeAdd(appInputs, e.entry_date, e.stage_key, String(e.kva_rating), +e.quantity));
  const appMoves = {};
  [chin.vendor_receipts, chin.stock_adjustments].forEach(tree => Object.entries(tree || {}).forEach(([d, b]) =>
    Object.entries(b).forEach(([w, v]) => Object.entries(v).forEach(([k, q]) => treeAdd(appMoves, d, w, k, +q)))));
  (live.receipts || []).forEach(r => treeAdd(appMoves, r.receipt_date, r.wip_key, String(r.kva_rating), +r.quantity));
  (live.adjustments || []).forEach(r => treeAdd(appMoves, r.adjustment_date, r.wip_key, String(r.kva_rating), +r.quantity));

  const days = [];
  let firstBalanceDiff = null;
  for (let r = 3; r <= lastRow; r++) {
    const date = addDays(opening, r - 2);
    const day = { date, row: r + 1, fromImport: date <= chin.last_real_date, entries: [], movements: [], balances: [] };

    for (const [stage, cols] of Object.entries(CTPL_IN)) {
      cols.forEach((c, j) => {
        const k = String(RATINGS[j]);
        const sheet = num(ws, r, c), app = appInputs[date]?.[stage]?.[k] || 0;
        if (Math.abs(sheet - app) > TOL) day.entries.push({ stage, kva: +k, sheet, app, cell: addr(r, c) });
      });
    }
    for (const [wipKey, cols] of Object.entries(CTPL_WIP)) {
      cols.forEach((c, j) => {
        const k = String(RATINGS[j]);
        const x = cell(ws, r, c);
        const sheetMove = trailingConstants(x?.f);
        const appMove = appMoves[date]?.[wipKey]?.[k] || 0;
        if (Math.abs(sheetMove - appMove) > TOL) day.movements.push({ wipKey, kva: +k, sheet: sheetMove, app: appMove, cell: addr(r, c), formula: x?.f });
        const sheetBal = num(ws, r, c);
        const appBal = appWip[date]?.[wipKey]?.[RATINGS[j]];
        if (appBal === undefined || appBal === null || Math.abs(sheetBal - appBal) > TOL) {
          day.balances.push({ wipKey, kva: +k, sheet: sheetBal, app: appBal ?? null, cell: addr(r, c) });
        }
      });
    }
    if (day.balances.length && !firstBalanceDiff) firstBalanceDiff = date;
    days.push(day);
  }

  // Al rod: closing rod stock per day
  const alRod = [];
  const alTab = findAlRodTab(wb);
  if (alTab && seed.al_rod) {
    const wa = wb.Sheets[alTab];
    const a0 = cell(wa, 2, 0)?.v;
    if (typeof a0 === 'number') {
      const aOpen = serialToISO(a0);
      const rows = computeAlRodRunningBalance(
        [...alRodSeedRows(seed.al_rod), ...(live.alRod || []).filter(e => String(e.date) > seed.al_rod.opening_date)].sort((x, y) => String(x.date).localeCompare(String(y.date))),
        seed.al_rod.opening_stock_kg);
      const last = lastTypedRow(wa, Array.from({ length: 14 }, (_, j) => 1 + j), 3);
      let i = 0, bal = seed.al_rod.opening_stock_kg;
      for (let r = 3; r <= last; r++) {
        const date = addDays(aOpen, r - 2);
        while (i < rows.length && rows[i].date <= date) bal = rows[i++].runningBalance;
        const sheet = num(wa, r, colIndex('P'));
        if (Math.abs(sheet - bal) > TOL) alRod.push({ date, sheet, app: bal, row: r + 1 });
      }
    }
  }

  const withDiffs = days.filter(d => d.entries.length || d.movements.length || d.balances.length);
  return {
    tab, alTab, opening, notes,
    lastDate: days.length ? days[days.length - 1].date : opening,
    importedThrough: chin.last_real_date,
    days, withDiffs, firstBalanceDiff, alRod,
    cellsChecked: days.length * (inCols.length + 2 * Object.values(CTPL_WIP).flat().length),
  };
}
