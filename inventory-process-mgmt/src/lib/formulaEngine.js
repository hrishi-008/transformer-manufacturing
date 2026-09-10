/**
 * formulaEngine.js
 * Replicates all formulas from PRO-DX.xlsx and Stock Production Register.xlsx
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
 * Owner confirmed the factors and the weight-first flow on 2026-09-10 (Q10/Q11/Q12).
 * LV BARE is lighter than LV DPC at the same rating because DPC covering adds weight.
 * Blanks are ratings the sheet has never exercised; ask before keying weight there.
 */
export const CONVERSION_FACTORS = {
  LV_BARE:     { 10: 10.5, 16: 8.5, 25: 12, 63: 25,   100: 39.5 },
  LV_DPC:      { 10: 11,   16: 9,   25: 12, 63: 25,   100: 45,   200: 40 },
  HV_WIRE_SEM: { 10: 18.3, 16: 17,  25: 21, 63: 44.5, 100: 70,   200: 140 },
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
  // WIP_TANK removed — tanks are purchased, not made here, so there is no tank balance
  // to carry. The sheet's DW..EA column produced -33 / -98 / -62 purely by subtracting
  // consumption from a stock nobody ever recorded receiving.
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
 * Given a sorted array of daily production entries for one production line,
 * compute the full WIP running balance for all stages and all kVA ratings.
 *
 * @param {Array}  entries       - Sorted by date ascending. Each entry: { date, stages: { CORE: {10: n, ...}, ... } }
 * @param {Object} openingWIP    - { WIP_CORE: {10: n, ...}, WIP_LV_BARE: ..., ... }
 * @param {Array}  wipStageDefs  - CHINTAMANI_WIP_STAGES or SUMESH_WIP_STAGES
 * @param {Object} vendorReceipts - Optional. { 'YYYY-MM-DD': { WIP_JOBS: { '10': 68, ... }, ... } }
 *                                 Finished units and materials bought in from outside vendors.
 *                                 These enter a buffer without passing through any production
 *                                 stage, which is why the sheet carries them as a bare "+N"
 *                                 typed onto the end of the formula. Owner confirmed the
 *                                 meaning on 2026-09-10; they are receipts, not corrections.
 * @returns {Array}              - Same as entries but each row has a .wip property
 */
export function computeRunningWIP(entries, openingWIP, wipStageDefs, vendorReceipts = {}) {
  if (!entries || entries.length === 0) return [];

  // Initialise running balances from opening WIP
  const running = {};
  wipStageDefs.forEach(({ wipKey }) => {
    running[wipKey] = {};
    KVA_RATINGS.forEach(kva => {
      running[wipKey][kva] = openingWIP?.[wipKey]?.[String(kva)] ?? 0;
    });
  });

  return entries.map(entry => {
    const wip    = {};
    const stages = entry.stages || {};
    // receipts recorded against this date, plus any carried on the entry itself
    // (so a receipt keyed in the app lands the same way a sheet "+N" does)
    const dateReceipts = { ...(vendorReceipts?.[entry.date] || {}), ...(entry.vendor_receipts || {}) };

    wipStageDefs.forEach(({ wipKey, inputKey, outputKey, subKey }) => {
      wip[wipKey] = {};
      KVA_RATINGS.forEach(kva => {
        const prev    = running[wipKey][kva];
        const input   = stages[inputKey]?.[String(kva)] ?? 0;
        const output  = outputKey ? (stages[outputKey]?.[String(kva)] ?? 0) : 0;
        const sub     = subKey    ? (stages[subKey]?.[String(kva)] ?? 0) : 0;
        const receipt = dateReceipts?.[wipKey]?.[String(kva)] ?? 0;
        const newVal  = calcWIP(prev, input, output, sub, receipt);
        wip[wipKey][kva]    = newVal;
        running[wipKey][kva] = newVal;
      });
    });

    return { ...entry, wip };
  });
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
 * The seed data as extracted from PRO-DX.xlsx.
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
