# Excel ⇄ App Difference Audit — transformer-manufacturing

## Context

The app in `inventory-process-mgmt/` was scaffolded by Antigravity from two workbooks the factory
actually runs on: `sheets/PRO-DX.xlsx` (daily production / WIP) and
`sheets/Stock Production Register.xlsx` (material inward / issue). The user reports the numbers on
screen are wrong.

I verified this by extracting the ground-truth formulas and values straight from the workbooks with
openpyxl, then re-implementing the app's `formulaEngine.js` in Python and diffing its output
cell-by-cell against Excel's own computed WIP columns over all 184 dates × 9 stages × 5 kVA.

**Headline result: the WIP engine is largely correct.** 8 of 9 Chintamani buckets and all 6 Sumesh
buckets match Excel exactly (0 mismatches). The wrongness the user sees comes from four other
places: two dropped adjustment constants, a truncated kVA set, a fabricated inventory BOM, and a
persistence layer that does not exist. Deliverable below is the difference table; fixes are
sequenced after it but not yet agreed.

---

## Ground truth extracted from the workbooks

### `PRO-DX.xlsx`

| Sheet | Rows | What it is | Real data through |
|---|---|---|---|
| `Chintamani` | 189 | Main line. Date col A, then 11 input stages × 5 kVA (10/16/25/63/100), 6 `/SUMESH` subcontract blocks, DISPATCH, then 10 computed WIP blocks + JOBS | 2025-11-05 → **2025-12-05** (31 days) |
| `Sumesh` | 114 | Job-worker line ("SUMESH ENGINEERS"). 7 stages, 6 WIP blocks | 2025-03-31 → **2025-04-15** |
| `Al rod` | 189 | Aluminium rod stock in **kg**, consumed into LV BARE / HV Bare Wire per kVA. Ratings include **200** | 2025-03-31 → **2025-05-09** |
| `Sheet6` | 189 | Same layout as Chintamani but **8 kVA ratings** (10/16/25/63/100/**200/315/500**) + a `Rediator` block. Successor template | opening row only |
| `Sheet1` | 24 | Inspection + IC call tracking, DISCOM-wise | real |
| `Sheet5` | 137 | Tender 2549/50, bid 2024-12-20 | real |

Rows beyond the "real data through" date are formula carry-forward — the same value repeated. The
sheet is pre-filled to 2026-05-08 but **nobody has entered anything since 2025-12-05**.

### Verified WIP recurrence (Chintamani, e.g. row 5)

```
CORE      CI5 = CI4 + B5(CORE)      − AF5(CCA)      − AZ5(CORE/SUMESH)
LV BARE   CN5 = CN4 + G5(LV BARE)   − L5(LV DPC)
LV DPC    CS5 = CS4 + L5(LV DPC)    − Q5(LV WDG)    − BE5(LV DPC/SUMESH)
LV WDG    CX5 = CX4 + Q5(LV WDG)    − AF5(CCA)      − BJ5(LV WDG/SUMESH)
HV SEM    DC5 = DC4 + V5(HV SEM)    − AA5(HV WDG)   − BO5(HV SEM/SUMESH)
HV WDG    DH5 = DH4 + AA5(HV WDG)   − AF5(CCA)      − BT5(HV WDG/SUMESH)
ASSEMBLY  DM5 = DM4 + AF5(CCA)      − AU5(TANKING)
TANK      DW5 = DW4 + AP5(MS TANK)  − AU5(TANKING)          ← NO subcontract term
JOBS      EB5 = SUM(EB4 + AU5(TANKING) − CD5(DISPATCH))
MS PLATE  DR..DV — ZERO formulas. Stage is captured but never balanced.
```

### `Stock Production Register.xlsx` — the register logic

```
ISSUE row n:  G = INWARD!E(n)                     opening
              H..AL = SUM of the applicable "kVA PRO" production rows for that day
              AM = SUM(H:AL)                      total issued, in JOBS
              AN = AM × F                         total consumed, in MATERIAL  ← F = REQ PER JOB
              AO = INWARD!AK(n)                   total inward
              AP = G − AN + AO                    closing balance
              AQ = AP / F                         available stock expressed in jobs
```

**Critical:** this workbook is a **blank template**, not live data. All 102 items have opening
balance exactly 100, one inward of 10 on day 1, and every "kVA PRO" production row holds a single
`1` on day 1. The real content here is the **item master (102 rows), the per-item `RATING (kVA)`
applicability, and the per-item `REQ PER JOB` BOM** — none of which reached the app.

---

## THE DIFFERENCE TABLE

Severity: **P0** = numbers on screen are wrong or the feature cannot work · **P1** = real domain
data lost · **P2** = latent / cosmetic.

### A. Production & WIP engine

| # | Area | Excel (truth) | App | Impact | Sev |
|---|---|---|---|---|---|
| A1 | LV BARE adjustments | `CQ7 = …+3.79` (63 kVA, 2025-11-09) and `CR12 = …+0.97` (100 kVA, 2025-11-14) | `adjustments.json` / `seedData.adjustments` contain **only the 7 `WIP_JOBS` @ 10 kVA** entries. Both LV BARE constants dropped | **357 of 920 WIP_LV_BARE cells wrong.** Running balance ⇒ error persists forever. 63 kVA reads −3.794 vs Excel −0.004 | **P0** |
| A1b | *root cause of A1* | Only the `WIP_JOBS` group is written `=SUM(prev+in−out)+N`; the other 9 groups are bare `=prev+in−out+N` | The scraper regex is anchored on a closing paren — `extract_adjustments.py:43` (`and ')' in formula`), `extract_seed_data.py:61`, `scan_adjustments.py:49` (`r'\)([-+]\d+…)'`) — so it is **structurally blind to adjustments in 9 of the 10 WIP groups** | Any future adjustment outside JOBS will also be silently dropped. `validate_wip.py:80` uses a `> 1.0` tolerance, which is exactly why +3.79 and +0.97 passed validation | **P0** |
| A2 | TANK WIP | `DW5 = DW4 + AP5 − AU5` — two terms | `WIP_TANK` has `subKey: 'TANK_SUMESH'` (formulaEngine.js:101) — subtracts a third term | Currently masked (TANK_SUMESH is all-zero in seed) but wrong the moment tank subcontracting is entered | P2 |
| A3 | MS PLATE (BEND) | No WIP formula — stage deliberately unbalanced | `CHINTAMANI_STAGES` asserts `outputsTo: 'MS_TANK'` (:24); no WIP bucket exists | Data is captured in the UI and silently discarded. The claimed link is invented | P1 |
| A4 | Sumesh line | 6 buckets, verified | Matches Excel **exactly, 0 mismatches over 92 dates** | — | ✅ |
| A4b | Sumesh `WIP_HV_WINDING` rows 16–17 | **Excel itself is wrong here**: `AV16 = AV15+N16−R16` should be `+M16`; `AW16` uses `O16`, `AX16`/`AY16` both use `P16`. Column reference drifts one kVA right | App uses the correct mapping | No numeric effect today — the referenced input cells (`L16:P17`) are all empty, which is why the diff is clean. Latent: will diverge the moment 16/63/100 kVA HV winding is entered on those rows | P2 |
| A5 | Chintamani CORE/LV_DPC/LV_WDG/HV_SEM/HV_WDG/ASSEMBLY/TANK/JOBS | verified | Match Excel **exactly** | — | ✅ |
| A6 | Data recency | Real entry stops **2025-12-05**; the rest is carry-forward | Seed loads all **184 rows to 2026-05-08** as if real | Dashboard/tracker present ~5 months of flat-lined phantom history as current state | P1 |
| A7 | Negative balances | Excel itself ends at JOBS 10 kVA = **−377**, 16 kVA = **−580**, TANK = −33, LV DPC 25 kVA = −105.3 | Faithfully reproduced → Dashboard "Finished Jobs in Stock" renders **−946** in a green success card | Engine is right; **the source sheet is unreconciled**. Not an app bug — a data-governance one | P1 |

### B. kVA rating coverage

| # | Excel | App | Impact | Sev |
|---|---|---|---|---|
| B1 | Chintamani 5 · **Al rod 6 (incl. 200)** · **Sheet6 & Stock Register 8 (incl. 200/315/500)** | `formulaEngine.js:9` hardcodes `[10,16,25,63,100]` and every per-kVA loop uses it | All 200/315/500 kVA production and **43 of 102 items** whose applicability is 200/315/500 are unreachable. This is where the business is heading (Sheet6, tender rows R10/R11) | **P0** |
| B2 | one canonical list | Three disagreeing lists: engine `[10..100]`, `AlRodTracker.jsx:24` `[10..200]`, `ItemsMaster.jsx:10` `['ALL','10'..'500']`; DB `kva_ratings` seeds all 8 and is never queried | Same rating renders differently per page | P1 |

### C. Inventory / Stock Register

| # | Area | Excel | App | Impact | Sev |
|---|---|---|---|---|---|
| C1 | Consumption | `AN = AM × F` — issued jobs **×** req-per-job | `calcClosingBalance(opening, in, issued)` = `opening + in − issued` (formulaEngine.js:203) — subtracts a **job count from a material count** | Unit error. Closing balance wrong for every item with `REQ PER JOB ≠ 1` | **P0** |
| C2 | `REQ PER JOB` | Real per-item BOM in col F: values 0.6, 1, 1.1, 3, 4, 8, 12, 18, 24, 36, **74** (transformer oil) | **Not extracted at all.** `seedData.items` has no `req_per_job`. `Issue.jsx:16-23` substitutes a made-up map keyed by *unit*: `{Nos:1, Kgs:5, Mtr:2, Ltrs:10, Set:1, Pairs:2}` | The "Avail. Jobs" column is fabricated. Keys `Mtr`/`Ltrs`/`Pairs` match no real unit (data uses lowercase `ltrs`) so ~78 items silently fall through to `1` | **P0** |
| C3 | Per-item kVA applicability | Encoded two ways — `RATING (kVA)` text (22 labels: `ALL`, `10-100`, `200/315`, `315/500`…) **and** the day-formula range (`=SUM(H4:H11)` vs `=H9+H10` vs `=H11`, 32 variants) | Dropped. `item_kva_requirements` table exists, is never populated, never queried | Cannot compute per-rating consumption at all | **P0** |
| C4 | `category` | Sections `TANK MATERIAL`, `CCA MATERIAL`, `DISPATCH MATERIAL` (header rows, detected correctly by the oldest script `analyze.py:19-22`) | **`extract_seed_data.py:108` reads `INWARD` column 6 — which is day-1 receipt quantity, not a category.** I verified: `app.category == INWARD!F` for **102 of 102 items**. Hence 101 items = `"10"` (they each received 10 on day 1) and TRANSFORMER OIL = `"200"` | `ItemsMaster` category pills match zero rows; the Category column displays a receipt quantity. Flows on into `supabase_seed.sql` | P1 |
| C5 | Two production blocks | Rows 4-11 drive TANK/DISPATCH items; rows 141-148 drive **CCA MATERIAL** items separately | Not modelled | CCA consumption cannot be computed | P1 |
| C6 | `AQ = AP / F` | plain division — Excel shows 1.167, 21.667, 32.667 | `Math.floor(...)` (formulaEngine.js:213) | Understates available jobs; disagrees with the sheet operators read | P2 |
| C7 | Opening balances = 100 | **Template placeholder in the source workbook** | Copied faithfully (101×100, oil 5000) | Not the app's fault, but it means Dashboard "Low Stock (<50)" is permanently 0 and Issue shows 102 identical rows | P1 |
| C8 | Item master (102 names, descriptions, units) | real | **Extracted correctly** | — | ✅ |

### D. Al Rod

| # | Excel | App | Impact | Sev |
|---|---|---|---|---|
| D1 | `P8 = P7 + B8 − C8..N8 − O8` (rod balance, kg); `Q8 = Q7 + C8` (**cumulative** LV/HV bare drawn per kVA, never decremented) | Only the rod balance is modelled. The 12 cumulative per-kVA columns are absent | Per-rating wire-drawing history lost | P1 |
| D2 | 6 ratings incl. 200 | `AlRodTracker.jsx:24` has 200, engine's loop does not | inconsistent | P1 |
| D3 | — | `computeAlRodRunningBalance` matches `'receipt'`/`'consumption'`/`'dispatch'` (formulaEngine.js:236-238); UI writes `'Receipt'`/`'Consumption'`/`'Dispatch'` (AlRodTracker.jsx:22) | Running-balance column and trend chart **frozen at opening stock**, while the KPI card (own capitalised sum) moves — two contradictory numbers on one screen. Also violates the DB `CHECK` constraint, so inserts fail | **P0** |
| D4 | Opening 2296 kg at 2025-03-31 | Hardcoded correctly at `AlRodTracker.jsx:15-19`; LV/HV openings are placeholder `0` | minor | P2 |

### E. Inspection

| # | Excel `Sheet1` | App | Impact | Sev |
|---|---|---|---|---|
| E1 | Two tables: inspection (kVA, DISCOM, Nos., Insp. Date, G, NG) **and** IC calls (kVA, DISCOM, Nos., IC Date, OK, OUT) | Both modelled (`inspections` + `ic_certificates`) | — | ✅ |
| E2 | Computed cols G/H are **not** pass rates: `=E*160/0.95`, `=49*E/0.95`, `=45*F/0.95`, `=E*59/0.95`, `=F*55/0.95` — per-kVA unit rates over a 0.95 factor | App computes `passRate = good/offered×100` instead | The sheet's actual derived quantity (rate × qty ÷ 0.95, per kVA) is not reproduced anywhere | P1 |
| E3 | DISCOMs: PGVCL, MGVCL, UGVCL, DGVCL (Gujarat) | `Inspection.jsx:14` adds **BESCOM, HESCOM** (Karnataka) | invented options | P2 |
| E4 | — | `Dashboard.jsx:102` doughnut is hardcoded `[96.6, 3.4]` | Dashboard claims 96.6% pass while Inspection page computes 0% from the same (empty) table | **P0** |

### F. Tenders

| # | Excel `Sheet5` | App `Tenders.jsx` | Sev |
|---|---|---|---|
| F1 | TN **2549/50**, bid **2024-12-20**, 7 ratings, quote 29,990 / offered 140,234 / allotted 23,732, total **₹140.56 Cr**, BG **₹8.29 Cr** | Two invented rows `TN-001-2023`, `TN-045-2023`; KPI tiles hardcoded `₹37.0 Cr` / `₹25.0 Cr` / `67%` | **P0** |
| F2 | DISCOM-wise allotment matrix (DGVCL/MGVCL/PGVCL/UGVCL × 5 ratings) + month-wise dispatch schedule (May–Oct) | Not modelled. `tenders`/`tender_lines`/`discom_allocations` tables exist, entirely unwired | **P0** |
| F3 | — | "Save Tender" button has no `onClick`; search input has no handler | P1 |

### G. Persistence — blocks everything above

| # | Issue | Sev |
|---|---|---|
| G1 | **`production_entries` has no `CREATE TABLE` anywhere.** It is RLS-altered (`supabase_schema.sql:234`), seeded with 188 INSERTs, and read by ProductionTracker + Dashboard. Running `supabase_schema.sql` fresh **fails at line 234** | **P0** |
| G2 | Pages write `date` / `kva_rating` / `job_reference` / `vendor` / `discom`; schema defines `entry_date` / `kva_rating_id` / `job_ref` / `vendor_id` / `discom_id`. `supabase_seed.sql:9-21` patches only `production_entries`, `al_rod_entries`, `inspections`, `dispatches` — **`inward_entries` and `issue_entries` are never patched**, and `NOT NULL` on `entry_date`/`dispatch_date` still rejects the inserts | **P0** |
| G3 | `supabase_seed.sql:38` still contains the literal `'REPLACE_WITH_YOUR_TENANT_ID'` | **P0** |
| G4 | `supabase_seed.sql` inserts Chintamani rows at **2025-11-05** whose values *are* `seedData.opening_balances`; `ProductionTracker.jsx:184-188` dedupes only against seed dates (which start 11-06), so that row is applied **on top of** the opening balance. Every affected bucket doubles (CORE 10 kVA: 19 → 38) | **P0** (latent until G1 fixed) |
| G5 | `item_balances` view (`supabase_schema.sql:350-370`) joins `inward_entries` and `issue_entries` to `items` in one query — cartesian product inflates both SUMs. Latent (never queried) | P2 |
| G5b | **`supabase_seed.sql` is stale by one correction cycle** — mtime Jul 29 23:05, but `seed_data.json` was regenerated at 23:16 after the opening-balance fix landed. It was generated from the superseded extraction | **P0** |
| G5c | `production_entries` idempotency guards in `supabase_seed.sql` filter on line+date+stage+kVA but **omit `tenant_id`** (the `items` guards include it) — a second tenant's seed silently no-ops | P1 |
| G6 | Three DataTables (Inward Recent Receipts, Issue Live Stock Summary, ItemsMaster grid) pass `header`/`accessor`; `DataTable.jsx` reads `key`/`label` → **render completely blank** | **P0** |
| G7 | `supabase_fix.sql:13-14,30-31` grants `FOR INSERT WITH CHECK (true)` on `tenants` and `profiles` — any authenticated user can insert arbitrary tenants/profiles | P1 |
| G8 | `ic_certificates` (created only in `supabase_seed.sql:24-35`) has no RLS and no tenant policy — cross-tenant leak | P1 |

---

## Summary

| Verdict | Items |
|---|---|
| ✅ Correct | Chintamani WIP recurrence (8/9 buckets), all Sumesh WIP, item master names/units, Al rod opening |
| 🔴 Wrong numbers on screen | A1, B1, C1, C2, C3, D3, E4, F1 |
| 🔴 Cannot work at all | G1, G2, G3, G6 |
| 🟠 Real Excel data never extracted | REQ PER JOB, per-item kVA applicability, Al rod per-kVA cumulatives, tender + DISCOM allocation, Sheet1 rate formulas, Sheet6 8-rating layout |
| 🟠 Source-sheet problems, not app bugs | negative WIP, opening balances of 100, data stale since 2025-12-05 |

The engine was built carefully — the arithmetic that was ported is right. What failed is
**extraction coverage** (whole columns of real data left behind, replaced by plausible-looking
invented constants) and **the persistence layer** (never actually run against a real Supabase).

---

## Proposed fix sequence — for discussion, not yet agreed

**Phase 0 — decide scope.** Two questions change everything downstream: (a) should the app
*replicate* the Excel including its negative balances and 100-unit placeholders, or *correct* them?
(b) is 8-rating support (200/315/500, per Sheet6 and the live tender) in scope now or later?

**Phase 1 — make it run.** Add `CREATE TABLE production_entries`; reconcile column names in one
direction (recommend: rename in the JSX to the schema's `entry_date`/`*_id`, not more `ALTER`
patches); replace the tenant placeholder with a lookup; fix the `header`/`accessor` → `key`/`label`
contract in the three broken DataTables. Files: `supabase_schema.sql`, `supabase_seed.sql`,
`Inward.jsx`, `Issue.jsx`, `ItemsMaster.jsx`, `AlRodTracker.jsx`, `Inspection.jsx`.

**Phase 2 — re-extract from the workbooks.** One script replacing the ~20 ad-hoc ones in `sheets/`
(they encode a debugging arc, not a pipeline — several assert conclusions that were later
overturned, e.g. `extract_corrected.py` still claims openings are all zero). It must:
- read the `ISSUE` sheet at all — today's extractor never opens it, which is why the entire
  consumption model is missing;
- pull `REQ PER JOB` (col F), `RATING (kVA)` (col E) **and** the per-item day-formula applicability
  ranges (`=SUM(H4:H11)` vs `=H9+H10` vs `=H11`, 32 variants) into `item_kva_requirements`;
- take `category` from the section-header rows, not `INWARD` col F (see C4) — `analyze.py:19-22`
  already has the correct heuristic;
- drop the paren anchor from the adjustment regex so all 10 WIP groups are scanned (see A1b);
- stop at the last real-entry date per sheet rather than the carry-forward tail;
- regenerate `supabase_seed.sql` **and** `seedData.js` in the same run so they cannot drift apart
  again (see G5b).

**Phase 3 — correct the engine.** Drop `TANK_SUMESH` from `WIP_TANK`; make `KVA_RATINGS` one
exported list (or read `kva_ratings` from the DB) and delete the two local copies; change
`calcClosingBalance` to take `totalConsumed = totalIssued × reqPerJob`; drop the `Math.floor`;
delete `DEFAULT_REQ_PER_JOB` in favour of real BOM; normalise Al rod `entry_type` casing to the
schema's lowercase.

**Phase 4 — replace fabrications.** Dashboard doughnut → real `inspections` aggregate; Dashboard
fallback activity rows → remove; Tenders → wire to `tenders`/`tender_lines`/`discom_allocations`
seeded from Sheet5; ItemsMaster "mock closing balance" → real; Reports → real or hidden.

## Verification

1. Re-run the Python harness used for this audit: replicate `computeRunningWIP` against
   `seedData.js` and assert **0 mismatches vs Excel** across all dates × 9 buckets × N ratings —
   currently 357 fail, all in `WIP_LV_BARE`. Keep it as a checked-in regression test. Use a tight
   tolerance (`1e-6`); `validate_wip.py:80`'s existing `> 1.0` is what let this ship.
2. Assert `closing = opening − issued×reqPerJob + inward` and `availJobs = closing/reqPerJob`
   reproduce `ISSUE!AP`/`AQ` for all 102 items.
3. `psql -f supabase_schema.sql && psql -f supabase_seed.sql` on a clean database must exit 0.
4. `npm run dev` → Dashboard "Finished Jobs in Stock" must equal Excel `EB..EF` at the last real
   entry date, and the three blank DataTables must render rows.
