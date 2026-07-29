/**
 * formulaEngine.js
 * Replicates all formulas from PRO-DX.xlsx and Stock Production Register.xlsx
 * as pure JavaScript computation functions.
 */

// ─── Constants ────────────────────────────────────────────────────────────────

export const KVA_RATINGS = [10, 16, 25, 63, 100];

/**
 * Chintamani pipeline: each stage definition with its output destinations.
 * "outputsTo" = the stage whose WIP this feeds INTO (i.e. this stage's output reduces the NEXT stage's WIP)
 * "subcontractKey" = key in stages for the Sumesh sub-contract output
 */
export const CHINTAMANI_STAGES = [
  { key: 'CORE',               label: 'CORE',               outputsTo: 'CORE_COIL_ASSEMBLY', subcontractKey: 'CORE_SUMESH' },
  { key: 'LV_BARE',            label: 'LV BARE',            outputsTo: 'LV_DPC',             subcontractKey: null },
  { key: 'LV_DPC',             label: 'LV DPC',             outputsTo: 'LV_WINDING',         subcontractKey: 'LV_DPC_SUMESH' },
  { key: 'LV_WINDING',         label: 'LV WINDING',         outputsTo: 'CORE_COIL_ASSEMBLY', subcontractKey: 'LV_WDG_SUMESH' },
  { key: 'HV_WIRE_SEM',        label: 'HV WIRE SEM',        outputsTo: 'HV_WINDING',         subcontractKey: 'HV_SEM_SUMESH' },
  { key: 'HV_WINDING',         label: 'HV WINDING',         outputsTo: 'CORE_COIL_ASSEMBLY', subcontractKey: 'HV_WDG_SUMESH' },
  { key: 'CORE_COIL_ASSEMBLY', label: 'CORE COIL ASSEMBLY', outputsTo: 'TANKING',            subcontractKey: null },
  { key: 'MS_PLATE_BEND',      label: 'MS PLATE (BEND)',    outputsTo: 'MS_TANK',            subcontractKey: null },
  { key: 'MS_TANK',            label: 'MS TANK',            outputsTo: 'TANKING',            subcontractKey: 'TANK_SUMESH' },
  { key: 'TANKING',            label: 'TANKING',            outputsTo: 'DISPATCH',           subcontractKey: null },
  { key: 'DISPATCH',           label: 'DISPATCH',           outputsTo: null,                 subcontractKey: null },
];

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
  {
    wipKey:       'WIP_TANK',
    inputKey:     'MS_TANK',
    outputKey:    'TANKING',
    subKey:       'TANK_SUMESH',
    label:        'TANK WIP',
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
export function calcWIP(prevBalance, stageInput, outputQty, subQty = 0, manualAdj = 0) {
  return (prevBalance || 0) + (stageInput || 0) - (outputQty || 0) - (subQty || 0) + (manualAdj || 0);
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
 * @param {Object} adjustments   - Optional. { 'YYYY-MM-DD': { WIP_JOBS: { '10': 68, ... }, ... } }
 *                                 Manual corrections baked into the Excel WIP formula cells (e.g. +68).
 * @returns {Array}              - Same as entries but each row has a .wip property
 */
export function computeRunningWIP(entries, openingWIP, wipStageDefs, adjustments = {}) {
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
    const dateAdj = adjustments?.[entry.date] || {};

    wipStageDefs.forEach(({ wipKey, inputKey, outputKey, subKey }) => {
      wip[wipKey] = {};
      KVA_RATINGS.forEach(kva => {
        const prev    = running[wipKey][kva];
        const input   = stages[inputKey]?.[String(kva)] ?? 0;
        const output  = outputKey ? (stages[outputKey]?.[String(kva)] ?? 0) : 0;
        const sub     = subKey    ? (stages[subKey]?.[String(kva)] ?? 0) : 0;
        const adj     = dateAdj?.[wipKey]?.[String(kva)] ?? 0;
        const newVal  = calcWIP(prev, input, output, sub, adj);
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
    const qty = e.quantity_kg || 0;
    if (e.entry_type === 'receipt')     balance += qty;
    if (e.entry_type === 'consumption') balance -= qty;
    if (e.entry_type === 'dispatch')    balance -= qty;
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
