// replay_engine.mjs — runs the app's real formula engine over the seed and diffs it
// against Excel's cached values. Called by validate_prodx.py; not meant to be run alone.
//
//     node sheets/replay_engine.mjs <expected.json> <tolerance>
import { readFileSync } from 'node:fs';
import {
  computeLineWIP, computeAlRodRunningBalance, alRodSeedRows,
  CHINTAMANI_WIP_STAGES, SUMESH_WIP_STAGES,
} from '../inventory-process-mgmt/src/lib/formulaEngine.js';
import SEED from '../inventory-process-mgmt/src/lib/seedData.js';

const exp = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const TOL = parseFloat(process.argv[3] || '1e-6');
const fails = [];
const counts = {};

function checkLine(label, seedLine, defs, expected) {
  const rows = computeLineWIP(seedLine, defs, {});
  const byDate = Object.fromEntries(rows.map(r => [r.date, r.wip]));
  let n = 0;
  for (const [date, buffers] of Object.entries(expected)) {
    for (const [wipKey, vals] of Object.entries(buffers)) {
      for (const [kva, want] of Object.entries(vals)) {
        const got = byDate[date]?.[wipKey]?.[kva];
        n++;
        if (got === undefined || got === null || Math.abs(got - want) > TOL) {
          fails.push(`${label} ${date} ${wipKey} ${kva}kVA: app=${got} excel=${want}`);
        }
      }
    }
  }
  counts[label] = n;
}

checkLine('Chintamani', SEED.chintamani, CHINTAMANI_WIP_STAGES, exp.chintamani);
checkLine('Sumesh', SEED.sumesh, SUMESH_WIP_STAGES, exp.sumesh);

// Al rod: closing stock per day = the last running balance on or before that day
{
  const rows = computeAlRodRunningBalance(alRodSeedRows(SEED.al_rod), SEED.al_rod.opening_stock_kg);
  let i = 0, bal = SEED.al_rod.opening_stock_kg, n = 0;
  for (const date of Object.keys(exp.al_rod).sort()) {
    while (i < rows.length && rows[i].date <= date) bal = rows[i++].runningBalance;
    n++;
    if (Math.abs(bal - exp.al_rod[date]) > TOL) fails.push(`Al rod ${date}: app=${bal} excel=${exp.al_rod[date]}`);
  }
  counts['Al rod'] = n;
}

let total = 0;
for (const [k, n] of Object.entries(counts)) { console.log(`${k.padEnd(11)}: ${String(n).padStart(5)} cells`); total += n; }
console.log(`${'-'.repeat(28)}\nchecked    : ${String(total).padStart(5)} cells   tolerance ${TOL}`);
if (fails.length) {
  console.log(`\nFAILED — ${fails.length} mismatch(es):`);
  fails.slice(0, 30).forEach(f => console.log('  ', f));
  if (fails.length > 30) console.log(`   ... and ${fails.length - 30} more`);
  process.exit(1);
}
console.log('\nPASS — 0 mismatches against Excel.');
