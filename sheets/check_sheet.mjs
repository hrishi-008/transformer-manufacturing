// check_sheet.mjs — runs the in-app "Check against sheet" logic from the command line.
//
//     node sheets/check_sheet.mjs                        # the committed live workbook
//     node sheets/check_sheet.mjs "path/to/newer.xlsx"   # any later copy of it
//
// With no app rows, the committed workbook must come back clean: that proves the browser
// reads the sheet the same way the Python extractor did. Exit 1 on any difference.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { checkWorkbook, stageLabel, wipLabel } from '../inventory-process-mgmt/src/lib/sheetCheck.js';
import SEED from '../inventory-process-mgmt/src/lib/seedData.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, '../inventory-process-mgmt/package.json'));
const XLSX = require('xlsx');

const file = process.argv[2] || path.join(here, 'Production Sheet 12.10.26.xlsx');
const wb = XLSX.read(readFileSync(file), { type: 'buffer' });
const rep = checkWorkbook(wb, SEED, {});
if (rep.error) { console.log(rep.error); process.exit(1); }

console.log(`tab ${rep.tab} · opens ${rep.opening} · sheet through ${rep.lastDate} · app import through ${rep.importedThrough}`);
console.log(`${rep.days.length} days, ${rep.cellsChecked} cells checked`);
rep.notes.forEach(n => console.log('note:', n));
for (const d of rep.withDiffs.slice(0, 15)) {
  console.log(`\n${d.date} (row ${d.row})`);
  d.entries.forEach(x => console.log(`  entry   ${stageLabel(x.stage)} ${x.kva} kVA: sheet ${x.sheet} app ${x.app} [${x.cell}]`));
  d.movements.forEach(x => console.log(`  +N/-N   ${wipLabel(x.wipKey)} ${x.kva} kVA: sheet ${x.sheet} app ${x.app} [${x.cell}]`));
  d.balances.slice(0, 5).forEach(x => console.log(`  balance ${wipLabel(x.wipKey)} ${x.kva} kVA: sheet ${x.sheet} app ${x.app} [${x.cell}]`));
}
rep.alRod.slice(0, 10).forEach(x => console.log(`Al rod ${x.date}: sheet ${x.sheet} app ${x.app}`));
const bad = rep.withDiffs.length + rep.alRod.length;
console.log(bad ? `\n${rep.withDiffs.length} day(s) differ, ${rep.alRod.length} Al rod day(s) differ` : '\nCLEAN — the app matches the sheet on every day.');
process.exit(bad ? 1 : 0);
