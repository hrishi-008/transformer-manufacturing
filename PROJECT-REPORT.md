# Project Report — 13 September 2026

**Branch:** `fix/prodx-engine-and-vendor-receipts` (2 commits ahead of `main`, pushed)
**Local:** http://localhost:5173 — running, log in with your existing account
**Scope:** PRO-DX production side only. Inventory / Stock Register is parked by your decision.

---

## 1 · Before you touch anything: run the migration

Open the Supabase SQL editor and run **`inventory-process-mgmt/supabase_migration_prodx.sql`**.

Until you do, **every save on the Production Tracker fails** — and not just the new vendor
receipts. `production_entries` has never existed in your database: it was RLS-altered at
`supabase_schema.sql:234` and seeded with 188 rows, but nobody ever wrote the `CREATE TABLE`.
Reads fail silently (the page falls back to seed data and looks fine); writes surface an alert.

The migration is idempotent. Run it twice and nothing bad happens.

---

## 2 · What is done

### Engine — verified against Excel

| Cells replayed | Tolerance | Mismatches |
|---|---|---|
| 1,834 | 1e-6 | **0** |

`python sheets/validate_prodx.py` reproduces this on demand. The previous validator used a
tolerance of `1.0`, which is exactly why the two LV BARE receipts (+3.79, +0.97) shipped unnoticed
and 357 cells were wrong.

| Change | Why |
|---|---|
| All nine `+N` constants extracted | Old regex was anchored on a closing paren and only saw the `SUM(...)`-wrapped JOBS block — structurally blind to nine of ten buffers |
| Six ratings, one exported list | Owner: "upto 200 kva". Engine, AlRodTracker and Dashboard now share `KVA_RATINGS` |
| MS PLATE / MS TANK / TANK-SUMESH / WIP TANK removed | Tanks are bought in. Those blocks held zero entries in 185 rows because there was never anything to enter |
| Sumesh's tank buffer **kept** | Real data there (19 / 13). Your answer covered Chintamani. Flagged, not assumed |
| Al rod running balance unfrozen | Matched `'receipt'`, UI wrote `'Receipt'`. Now case-insensitive both ways |
| Seed truncated at last real entry | Chintamani 5 Dec 2025 · Sumesh 15 Apr 2025 · Al rod 9 May 2025. Everything after was formula carry-forward loaded as history. `seedData.js` went from 29,043 lines to ~600 |

### New — vendor receipts
"Made here / Bought in" toggle on the tracker's entry form. A receipt names the vendor, the stock
it lands in, the date, and quantities per rating. It enters the running balance exactly as a sheet
`+N` does, but is stored as a purchase with a vendor name instead of a number typed into a formula.

### New — weight entry
On LV BARE, LV DPC, HV WIRE SEM, LV WINDING and HV WINDING, tick **"Enter kilograms — work out
the jobs for me"** and the form takes kg and shows `÷ factor = jobs` live. Where no factor is known
for a rating, that row disables itself and says so rather than guessing.

### New — pipeline and tests
- `sheets/extract_prodx.py` — one extraction, writes `seed_data.json` **and** `seedData.js` in the
  same run so they cannot drift apart again
- `sheets/validate_prodx.py` — regression test above
- `supabase_migration_prodx.sql` — `production_entries` (missing) and `vendor_receipts` (new), with
  tenant-isolation RLS matching every other table

### Documents
- `PRO-DX-FORMULA-SPEC.md` — the formula spec, with your answers recorded as Part 7
- `PRO-DX Sheet - Review and Questions.docx` — the plain-language version you sent him
- `EXCEL-APP-DIFFERENCE-AUDIT.md` — the original audit, checked in for reference

---

## 3 · A test walkthrough

Do these in order; each builds on the last.

1. **Log in.** Dashboard loads. "Finished Jobs in Stock" reads **−946**. That is correct — see §4.
2. **Production Tracker → Chintamani → WIP view.** Confirm the snapshot table has:
   - six rating columns, the 200 kVA column all zeros
   - **no TANK row**
   - JOBS at −377 / −580 / 0 / 11 / 0 / 0
   - LV BARE at 63 kVA reading **−0.0**, not −3.79 (that's the fix)
3. **Add Entry → Made here → CORE → 63 kVA → 5 → Save.** Expect success (after migration).
   WIP CORE 63 kVA goes 16 → 21.
4. **Add Entry → Made here → LV BARE → tick the kg box → 10 kVA → 105 → Save.**
   The hint reads `÷ 10.5 kg per job = 10.00 jobs`. WIP LV BARE 10 kVA goes 2.6 → 12.6.
5. **Add Entry → Bought in → Finished jobs → vendor "test" → 10 kVA → 50 → Save.**
   WIP JOBS 10 kVA goes −377 → −327 (plus whatever step 3 didn't touch). This is the path the
   nine `+N` constants will take from now on.
6. **Switch line to Sumesh Engineers.** Snapshot shows six buffers including TANK. Correct.
7. **Al Rod → add a Receipt of 100 kg.** The running-balance column and the chart both move.
   Before this branch, only the KPI card moved.

---

## 4 · What will break, or look broken, while you test

Ordered by how soon you will hit it.

### Certain

| # | What you'll see | Why | Fix |
|---|---|---|---|
| 1 | **"Save failed: relation … does not exist"** on the tracker | Migration not run | §1 |
| 2 | **Three tables render with empty headers and empty cells** — Inward "Recent Receipts", Issue "Live Stock Summary", Items Master grid | They pass `header`/`accessor`; `DataTable.jsx` reads `key`/`label`. Inventory side, parked, but you will see it | Known, not on this branch |
| 3 | **Dashboard "Quality" doughnut says 96.6 %** while the Inspection page computes 0 % from the same empty table | The doughnut is hardcoded `[96.6, 3.4]` at `Dashboard.jsx:102` | Not on this branch |
| 4 | **Tenders page shows two tenders and ₹37 Cr / ₹25 Cr** | Invented. The real tender (TN 2549/50, ₹140.56 Cr) was on a sheet you have since deleted from the workbook. Save button has no handler | Not on this branch |

### Looks wrong, is correct

| # | What you'll see | Why |
|---|---|---|
| 5 | **Finished jobs −377 / −580; dashboard −946 in a green card** | Q7: "copy sheet exactly." The sheet says this. If you want a green card to stop being green below zero, that's a one-line ask |
| 6 | **200 kVA column is all zeros on both lines** | The sheet has no 200 kVA column. This is the first place that work can be recorded |
| 7 | **No TANK row on Chintamani; TANK row present on Sumesh** | Deliberate, per §2 |
| 8 | **The daily grid is empty — for September 2026 and for November 2025 alike** | The daily grid shows **live database entries only**. Seed data feeds the WIP snapshot, not the grid. So history from the sheet is visible as balances but not as day-by-day cells. Worth a decision: do you want the seed rendered into the grid too? |
| 9 | **Al Rod opens at 2,296 kg with no history** | Opening is hardcoded; the 34 seeded Al rod days are extracted but the page does not read them yet. Same decision as #8 |

### Possible

| # | What you'll see | Why | What to do |
|---|---|---|---|
| 10 | **Login spins forever** or dashboard never loads | `AuthContext` waits on `profiles` → `tenants`. If your user's profile row has no `tenant_id`, `tenant` stays null | Check the `profiles` row for your user in Supabase. A tenant is required for RLS |
| 11 | **"Your profile has no workspace (tenant) yet"** on save | Same cause as #10, caught earlier with a readable message instead of an RLS error | Same fix |
| 12 | **Migration fails at the policy step** with `function current_tenant_id() does not exist` | That function is defined in `supabase_schema.sql:243`. If the schema was never fully applied, it's missing | Run the function definition from the schema first, then the migration |
| 13 | **WIP snapshot doesn't change after a save** | Tracker fetches entries for the **displayed month** only. If you save with a date outside the month you're looking at, it lands but isn't in the month you're viewing | Navigate to that month |

---

## 5 · What is left

### Waiting on the owner
- **Q9** — 25 kVA LV DPC: 115.9 made, 221.2 issued, −105.3. Unrecorded production, or wrong issues?
- **Part 2 point 7** — the four typing slips, including `BG6 = 1390/5/12`
- **Six missing kg-per-job factors** — LV bare at 25 and 200; LV DPC at 16 and 100; HV SEM at 25
  and 200. The kg toggle refuses those cells until they arrive
- **Sumesh's tanks** — bought in like Chintamani's, or genuinely stocked there?
- **The gating question** — when a transformer is bought from another vendor and dispatched, who
  records the purchase and where? This decides whether the −377 is neglect or arithmetic

### Engineering, PRO-DX side
- `supabase_seed.sql` is **stale** — generated from the old extraction, still has the
  `REPLACE_WITH_YOUR_TENANT_ID` placeholder, and inserts a row at 2025-11-05 that the tracker then
  applies on top of the opening balance, doubling it. Needs regenerating from `extract_prodx.py`
- Render seed history into the daily grid (item #8 above), and wire the Al rod seed to its page (#9)
- Delete the superseded extraction scripts and `sheets/adjustments.json` — left in place because
  removing a dozen files shouldn't be slipped into a commit
- `Inspection.jsx` and `ItemsMaster.jsx` each still carry their own rating list

### UX
- The phone prototype is invalidated by "office computer". The schematic, the guardrail at entry
  and kg-in-conversion-shown survive; the numpad, tap-first flow and streak do not. A desktop
  redesign waits on the gating question above, because the answer decides what the primary screen is

### Not started, by your decision
- Everything in the Stock Register / inventory side: `REQ PER JOB`, per-item kVA applicability,
  closing balance unit error, the fabricated `DEFAULT_REQ_PER_JOB` map, the `category` column that
  is actually a receipt quantity
- Tenders, DISCOM allocation, inspection rate formulas — their source sheets are gone from the workbook

---

## 6 · Commits on this branch

```
b07e591  fix(tracker): set tenant_id on production and receipt inserts
ff05bf5  fix(prodx): correct WIP engine and add vendor receipts
```

The second commit was found while writing this report. Without it, every save would have been
rejected by RLS the moment the migration ran — the inserts didn't carry `tenant_id`, though
Inspection and Inward already did.
