/**
 * formulaEngine.js
 * Replicates the production workbook formulas (live: Production Sheet 12.10.26.xlsx;
 * Sumesh: PRO-DX.xlsx) and Stock Production Register.xlsx
 * as pure JavaScript computation functions.
 */

// ─── Constants ────────────────────────────────────────────────────────────────

/**
 * Canonical rating set — the ONLY list. Owner confirmed 2026-09-10: "upto 200 kva".
 * Chintamani and Sumesh have sheet columns for 10..100 only, so 200 kVA work is currently
 * recorded nowhere (see the hand-written note at Chintamani!EH5:EI9). The app carries it.
 */
export const KVA_RATINGS = [10, 16, 25, 63, 100, 200];

/**
 * Chintamani pipeline: each stage definition with its output destinations.
 * "outputsTo" = the stage whose WIP this feeds INTO (i.e. this stage's output reduces the NEXT stage's WIP)
 * "subcontractKey" = key in stages for the Sumesh sub-contract output
 *
 * MS PLATE (BEND), MS TANK and TANK/SUMESH are deliberately absent: tanks are bought in from
 * vendors, not fabricated here, which is why those three blocks hold zero entries across all
 * 185 rows of the sheet. Confirmed by the owner 2026-09-10.
 */
export const CHINTAMANI_STAGES = [
  { key: 'CORE',               label: 'CORE',               outputsTo: 'CORE_COIL_ASSEMBLY', subcontractKey: 'CORE_SUMESH' },
  { key: 'LV_BARE',            label: 'LV BARE',            outputsTo: 'LV_DPC',             subcontractKey: null },
  { key: 'LV_DPC',             label: 'LV DPC',             outputsTo: 'LV_WINDING',         subcontractKey: 'LV_DPC_SUMESH' },
  { key: 'LV_WINDING',         label: 'LV WINDING',         outputsTo: 'CORE_COIL_ASSEMBLY', subcontractKey: 'LV_WDG_SUMESH' },
  { key: 'HV_WIRE_SEM',        label: 'HV WIRE SEM',        outputsTo: 'HV_WINDING',         subcontractKey: 'HV_SEM_SUMESH' },
  { key: 'HV_WINDING',         label: 'HV WINDING',         outputsTo: 'CORE_COIL_ASSEMBLY', subcontractKey: 'HV_WDG_SUMESH' },
  { key: 'CORE_COIL_ASSEMBLY', label: 'CORE COIL ASSEMBLY', outputsTo: 'TANKING',            subcontractKey: null },
  { key: 'TANKING',            label: 'TANKING',            outputsTo: 'DISPATCH',           subcontractKey: null },
  { key: 'DISPATCH',           label: 'DISPATCH',           outputsTo: null,                 subcontractKey: null },
];

/**
 * kg (or coils) per job, per rating — the operator keys weight, the app derives jobs.
 * These are the divisors the live workbook (Production Sheet 12.10.26, CTPL tab) uses
 * today in its "=kg/factor" cells. LV BARE now uses the same factors as LV DPC.
 */
export const CONVERSION_FACTORS = {
  LV_BARE:     { 10: 11, 16: 9,  25: 12, 63: 25, 100: 45, 200: 70 },
  LV_DPC:      { 10: 11, 16: 9,  25: 12, 63: 25, 100: 45, 200: 70 },
  HV_WIRE_SEM: { 10: 18, 16: 17, 25: 21, 63: 44, 100: 70, 200: 130 },
  LV_WINDING:  { 10: 3,  16: 3,  25: 3,  63: 3,  100: 3,  200: 3 },   // a set is 3 LV coils
  HV_WINDING:  { 10: 12, 16: 12, 25: 12, 63: 12, 100: 12, 200: 12 },  // a set is 12 HV coils
};

/**
 * Converts a keyed weight (or coil count) into jobs for one stage and rating.
 * Returns null when no factor is known, so the caller can require a job count instead
 * of silently inventing one.
 */
export function weightToJobs(stageKey, kva, weight) {
  const factor = CONVERSION_FACTORS[stageKey]?.[kva];
  if (!factor || factor <= 0) return null;
  return (weight || 0) / factor;
}

/**
 * Sumesh pipeline — simpler, fewer stages.
 */
export const SUMESH_STAGES = [
  { key: 'CORE',       label: 'CORE',        outputsTo: 'ASSEMBLY' },
  { key: 'LV_WINDING', label: 'LV WINDING',  outputsTo: 'ASSEMBLY' },
  { key: 'HV_WINDING', label: 'HV WINDING',  outputsTo: 'ASSEMBLY' },
  { key: 'ASSEMBLY',   label: 'ASSEMBLY',    outputsTo: 'TANKING' },
  { key: 'TANK',       label: 'TANK',        outputsTo: 'TANKING' },
  { key: 'TANKING',    label: 'TANKING',     outputsTo: 'DISPATCH' },
  { key: 'DISPATCH',   label: 'DISPATCH',    outputsTo: null },
];

/**
 * WIP stage keys for Chintamani (maps Excel WIP columns to logical stages)
 * Formula: WIP[stage][kva][day] = WIP[stage][kva][day-1] + input - output - subcontract
 */
export const CHINTAMANI_WIP_STAGES = [
  {
    wipKey:       'WIP_CORE',
    inputKey:     'CORE',
    outputKey:    'CORE_COIL_ASSEMBLY',
    subKey:       'CORE_SUMESH',
    label:        'CORE WIP',
  },
  {
    wipKey:       'WIP_LV_BARE',
    inputKey:     'LV_BARE',
    outputKey:    'LV_DPC',
    subKey:       null,
    label:        'LV BARE WIP',
  },
  {
    wipKey:       'WIP_LV_DPC',
    inputKey:     'LV_DPC',
    outputKey:    'LV_WINDING',
    subKey:       'LV_DPC_SUMESH',
    label:        'LV DPC WIP',
  },
  {
    wipKey:       'WIP_LV_WDG',
    inputKey:     'LV_WINDING',
    outputKey:    'CORE_COIL_ASSEMBLY',
    subKey:       'LV_WDG_SUMESH',
    label:        'LV WINDING WIP',
  },
  {
    wipKey:       'WIP_HV_SEM',
    inputKey:     'HV_WIRE_SEM',
    outputKey:    'HV_WINDING',
    subKey:       'HV_SEM_SUMESH',
    label:        'HV WIRE SEM WIP',
  },
  {
    wipKey:       'WIP_HV_WDG',
    inputKey:     'HV_WINDING',
    outputKey:    'CORE_COIL_ASSEMBLY',
    subKey:       'HV_WDG_SUMESH',
    label:        'HV WINDING WIP',
  },
  {
    wipKey:       'WIP_ASSEMBLY',
    inputKey:     'CORE_COIL_ASSEMBLY',
    outputKey:    'TANKING',
    subKey:       null,
    label:        'ASSEMBLY WIP',
  },
  // Bought-in tanks. The live workbook started counting them on 4 Oct 2026 (its tank tab),
  // so this buffer has a late opening: blank before that date, the counted stock on it,
  // then + tanks received (vendor receipts) − tanks used (TANKING). The opening date and
  // count come from the seed as a lateOpening, not from the line's main opening row.
  {
    wipKey:       'WIP_TANK',
    inputKey:     null,
    outputKey:    'TANKING',
    subKey:       null,
    label:        'TANK STOCK (bought in)',
  },
  {
    wipKey:       'WIP_JOBS',
    inputKey:     'TANKING',
    outputKey:    'DISPATCH',
    subKey:       null,
    label:        'JOBS (Finished Goods)',
  },
];

export const SUMESH_WIP_STAGES = [
  { wipKey: 'WIP_CORE',       inputKey: 'CORE',       outputKey: 'ASSEMBLY',  label: 'CORE WIP' },
  { wipKey: 'WIP_LV_WINDING', inputKey: 'LV_WINDING', outputKey: 'ASSEMBLY',  label: 'LV WINDING WIP' },
  { wipKey: 'WIP_HV_WINDING', inputKey: 'HV_WINDING', outputKey: 'ASSEMBLY',  label: 'HV WINDING WIP' },
  { wipKey: 'WIP_ASSEMBLY',   inputKey: 'ASSEMBLY',   outputKey: 'TANKING',   label: 'ASSEMBLY WIP' },
  { wipKey: 'WIP_TANK',       inputKey: 'TANK',       outputKey: 'TANKING',   label: 'TANK WIP' },
  { wipKey: 'WIP_JOBS',       inputKey: 'TANKING',    outputKey: 'DISPATCH',  label: 'JOBS (Finished Goods)' },
];

// ─── Core WIP Formula ─────────────────────────────────────────────────────────

/**
 * Replicates the core Excel WIP formula:
 *   WIP[n] = WIP[n-1] + stageInput[n] - nextStageOutput[n] - subcontractOutput[n]
 *
 * @param {number} prevBalance  - Previous day's WIP for this stage & kVA
 * @param {number} stageInput   - This stage's input qty for today
 * @param {number} outputQty    - Output consumed by the next stage today
 * @param {number} subQty       - Output sent to Sumesh subcontract today (default 0)
 * @returns {number}
 */
export function calcWIP(prevBalance, stageInput, outputQty, subQty = 0, vendorReceipt = 0) {
  return (prevBalance || 0) + (stageInput || 0) + (vendorReceipt || 0)
       - (outputQty || 0) - (subQty || 0);
}

/**
 * JOBS balance formula (EB-EF columns in Excel):
 *   JOBS[n] = JOBS[n-1] + TANKING_output[n] - DISPATCH_qty[n] + manualAdjustment[n]
 *
 * Note: The Excel sometimes has manual "+N" adjustments hard-coded into the formula cell.
 * We store these as a separate manualAdjustment field if needed.
 */
export function calcJobsBalance(prevJobs, tankingOutput, dispatchQty, manualAdj = 0) {
  return (prevJobs || 0) + (tankingOutput || 0) - (dispatchQty || 0) + (manualAdj || 0);
}

// ─── Running WIP Computation ──────────────────────────────────────────────────

/**
 * Given daily production entries for one production line, compute the full WIP running
 * balance for all stages and all kVA ratings.
 *
 * @param {Array}  entries        - Each entry: { date, stages: { CORE: {10: n, ...}, ... } }.
 *                                  Order does not matter; one row is produced per date.
 * @param {Object} openingWIP     - { WIP_CORE: {10: n, ...}, WIP_LV_BARE: ..., ... }
 * @param {Array}  wipStageDefs   - CHINTAMANI_WIP_STAGES or SUMESH_WIP_STAGES
 * @param {Object} vendorReceipts - { 'YYYY-MM-DD': { WIP_JOBS: { '10': 68, ... }, ... } }
 *                                  Finished units and materials bought in from outside vendors.
 *                                  They enter a buffer without passing through any production
 *                                  stage, which is why the sheet carries them as a bare "+N"
 *                                  typed onto the end of the formula.
 * @param {Object} stockAdjustments - same shape, signed. Month-end stock-count corrections and
 *                                  removals (CCA or jobs sent out, coils scrapped) — the sheet's
 *                                  other hand-typed "+N / -N".
 * @param {Object} lateOpenings   - { WIP_TANK: { date: 'YYYY-MM-DD', balances: {10: n, ...} } }
 *                                  A buffer the sheet started counting after the line's opening.
 *                                  Before `date` it is null (not tracked); on `date` it is set
 *                                  to the count; after, it runs like any other buffer.
 * @returns {Array}               - One row per date, ascending: { date, stages, wip }
 */
export function computeRunningWIP(entries, openingWIP, wipStageDefs, vendorReceipts = {},
                                  stockAdjustments = {}, lateOpenings = {}) {
  // A receipt or adjustment on a day with no production still moves the balance,
  // so walk the union of every dated thing, not just the production rows.
  const byDate = {};
  (entries || []).forEach(e => {
    byDate[e.date] = byDate[e.date] || { ...e, stages: {} };
    Object.entries(e.stages || {}).forEach(([stage, vals]) => {
      const into = (byDate[e.date].stages[stage] = { ...(byDate[e.date].stages[stage] || {}) });
      Object.entries(vals || {}).forEach(([k, q]) => { into[k] = (into[k] || 0) + (+q || 0); });
    });
  });
  [vendorReceipts, stockAdjustments].forEach(tree => Object.keys(tree || {}).forEach(d => {
    if (!byDate[d]) byDate[d] = { date: d, stages: {} };
  }));
  Object.values(lateOpenings || {}).forEach(o => {
    if (o?.date && !byDate[o.date]) byDate[o.date] = { date: o.date, stages: {} };
  });
  const dates = Object.keys(byDate).sort();
  if (dates.length === 0) return [];

  // Initialise running balances from opening WIP (null for a buffer not yet counted)
  const running = {};
  wipStageDefs.forEach(({ wipKey }) => {
    running[wipKey] = {};
    KVA_RATINGS.forEach(kva => {
      running[wipKey][kva] = lateOpenings?.[wipKey] ? null : (openingWIP?.[wipKey]?.[String(kva)] ?? 0);
    });
  });

  return dates.map(date => {
    const entry  = byDate[date];
    const wip    = {};
    const stages = entry.stages || {};

    wipStageDefs.forEach(({ wipKey, inputKey, outputKey, subKey }) => {
      wip[wipKey] = {};
      const late = lateOpenings?.[wipKey];
      KVA_RATINGS.forEach(kva => {
        const k = String(kva);
        let newVal;
        if (late && date < late.date) {
          newVal = null;
        } else if (late && date === late.date) {
          newVal = +(late.balances?.[k] ?? 0);
        } else {
          const input   = inputKey  ? (stages[inputKey]?.[k]  ?? 0) : 0;
          const output  = outputKey ? (stages[outputKey]?.[k] ?? 0) : 0;
          const sub     = subKey    ? (stages[subKey]?.[k]    ?? 0) : 0;
          const receipt = vendorReceipts?.[date]?.[wipKey]?.[k] ?? 0;
          const adjust  = stockAdjustments?.[date]?.[wipKey]?.[k] ?? 0;
          newVal = calcWIP(running[wipKey][kva], input, output, sub, receipt + adjust);
        }
        wip[wipKey][kva]     = newVal;
        running[wipKey][kva] = newVal;
      });
    });

    return { ...entry, wip };
  });
}

/**
 * Adds a list of database rows into a { date: { key: { kva: qty } } } tree.
 * Used to lay app-keyed production, receipts and adjustments over the sheet's history.
 */
export function addRowsToTree(tree, rows, dateField, keyField) {
  const out = JSON.parse(JSON.stringify(tree || {}));
  (rows || []).forEach(r => {
    const d = r[dateField], key = r[keyField], k = String(r.kva_rating);
    out[d] = out[d] || {};
    out[d][key] = out[d][key] || {};
    out[d][key][k] = (out[d][key][k] || 0) + (+r.quantity || 0);
  });
  return out;
}

/**
 * App rows dated on or before the sheet's opening day cannot be laid over it: the opening
 * balance already includes everything up to that day. Such rows are leftovers from an older
 * import (the 2025 PRO-DX history once loaded by supabase_seed.sql). They are left out of
 * every balance and counted, so a page can say so instead of drifting quietly.
 */
export function afterOpening(seedLine, live = {}) {
  const open = seedLine?.opening_date || '';
  const split = (rows, field) => {
    const kept = [], dropped = [];
    (rows || []).forEach(r => ((r[field] || '') > open ? kept : dropped).push(r));
    return [kept, dropped];
  };
  const [entries, e0]     = split(live.entries, 'entry_date');
  const [receipts, r0]    = split(live.receipts, 'receipt_date');
  const [adjustments, a0] = split(live.adjustments, 'adjustment_date');
  return { kept: { ...live, entries, receipts, adjustments }, ignored: e0.length + r0.length + a0.length };
}

/**
 * Full WIP history for one line: the sheet's history (seed) with everything keyed in the
 * app laid on top. Every page that shows a balance goes through here, so the dashboard,
 * the tracker and the sheet check can never disagree.
 *
 * @param {Object} seedLine - SEED_DATA.chintamani or SEED_DATA.sumesh
 * @param {Array}  wipDefs
 * @param {Object} live     - { entries, receipts, adjustments }: rows from production_entries,
 *                            vendor_receipts and stock_adjustments. Entries on a date the sheet
 *                            already covers are ADDED to that day, never silently dropped.
 */
export function computeLineWIP(seedLine, wipDefs, live = {}) {
  if (!seedLine) return [];
  live = afterOpening(seedLine, live).kept;
  const prodTree = addRowsToTree({}, live.entries, 'entry_date', 'stage_key');
  const liveEntries = Object.entries(prodTree).map(([date, stages]) => ({ date, stages, _live: true }));
  const receipts    = addRowsToTree(seedLine.vendor_receipts, live.receipts, 'receipt_date', 'wip_key');
  const adjustments = addRowsToTree(seedLine.stock_adjustments, live.adjustments, 'adjustment_date', 'wip_key');
  const lateOpenings = seedLine.tank
    ? { WIP_TANK: { date: seedLine.tank.opens_on, balances: seedLine.tank.opening } }
    : {};
  const defs = seedLine.tank ? wipDefs : wipDefs.filter(d => d.wipKey !== 'WIP_TANK' || d.inputKey);
  return computeRunningWIP([...(seedLine.entries || []), ...liveEntries],
                           seedLine.opening_balances, defs, receipts, adjustments, lateOpenings);
}

// ─── Inventory Formulas ───────────────────────────────────────────────────────

/**
 * Closing balance formula (from Stock Production Register ISSUE sheet):
 *   closing = opening + totalInward - totalIssued
 */
export function calcClosingBalance(opening, totalInward, totalIssued) {
  return (opening || 0) + (totalInward || 0) - (totalIssued || 0);
}

/**
 * Available jobs formula:
 *   availableJobs = floor(closingBalance / reqPerJob)
 */
export function calcAvailableJobs(closingBalance, reqPerJob) {
  if (!reqPerJob || reqPerJob <= 0) return 0;
  return Math.floor((closingBalance || 0) / reqPerJob);
}

// ─── Al Rod Formulas ──────────────────────────────────────────────────────────

/**
 * Al rod running stock formula (from Al rod sheet):
 *   stock[n] = stock[n-1] + receipt[n] - consumption[n] - dispatch[n]
 */
export function calcAlRodBalance(prevStock, receipt, consumption, dispatch) {
  return (prevStock || 0) + (receipt || 0) - (consumption || 0) - (dispatch || 0);
}

/**
 * Compute Al rod running balance across a list of entries.
 * @param {Array} entries - Each: { entry_type: 'receipt'|'consumption'|'dispatch', wire_type, quantity_kg }
 * @param {number} openingStock
 * @returns {Array} entries with .runningBalance added
 */
export function computeAlRodRunningBalance(entries, openingStock = 0) {
  let balance = openingStock;
  return entries.map(e => {
    const qty  = e.quantity_kg || 0;
    // Case-insensitive: the UI writes 'Receipt', the schema's CHECK wants 'receipt'.
    // Matching only lowercase froze this column at opening stock while the KPI card moved.
    const type = String(e.entry_type || '').toLowerCase();
    if (type === 'receipt')     balance += qty;
    if (type === 'consumption') balance -= qty;
    if (type === 'dispatch')    balance -= qty;
    return { ...e, runningBalance: balance };
  });
}

/**
 * The Al rod sheet's daily rows, flattened into the same shape as al_rod_entries so the
 * page treats sheet history and app entries alike. Drawing rod into LV or HV bare wire is a
 * consumption OF ROD; wire type and rating record what the rod became.
 */
export function alRodSeedRows(alRodSeed) {
  const rows = [];
  (alRodSeed?.entries || []).forEach(d => {
    const base = { date: d.date, notes: 'from sheet', _seed: true };
    if (d.receipt_kg)  rows.push({ ...base, entry_type: 'receipt',  wire_type: 'Raw Rod', kva_rating: null, quantity_kg: d.receipt_kg });
    Object.entries(d.lv_drawn_kg || {}).forEach(([k, kg]) =>
      rows.push({ ...base, entry_type: 'consumption', wire_type: 'LV BARE',      kva_rating: +k, quantity_kg: kg }));
    Object.entries(d.hv_drawn_kg || {}).forEach(([k, kg]) =>
      rows.push({ ...base, entry_type: 'consumption', wire_type: 'HV Bare Wire', kva_rating: +k, quantity_kg: kg }));
    if (d.dispatch_kg) rows.push({ ...base, entry_type: 'dispatch', wire_type: 'Raw Rod', kva_rating: null, quantity_kg: d.dispatch_kg });
  });
  return rows;
}

// ─── Inspection Formulas ──────────────────────────────────────────────────────

/**
 * Inspection pass rate formula:
 *   passRate = (qtyGood / qtyOffered) * 100
 */
export function calcPassRate(qtyGood, qtyOffered) {
  if (!qtyOffered || qtyOffered === 0) return 0;
  return ((qtyGood || 0) / qtyOffered) * 100;
}

// ─── Raw Material Conversion ──────────────────────────────────────────────────

/**
 * Converts raw material weight to unit count (the =weight/factor formula in the Excel).
 * e.g. =853.6/10.5 → 81.3 units
 */
export function convertWeightToUnits(totalWeight, weightPerUnit) {
  if (!weightPerUnit || weightPerUnit <= 0) return 0;
  return (totalWeight || 0) / weightPerUnit;
}

// ─── Seed Data Helpers ────────────────────────────────────────────────────────

/**
 * The seed data as extracted from the production workbooks (sheets/extract_prodx.py).
 * Used to prefill opening balances and historical entries.
 * Loaded lazily to avoid bundling large JSON unnecessarily.
 */
export async function loadSeedData() {
  try {
    const mod = await import('./seedData.js');
    return mod.default;
  } catch {
    return null;
  }
}
