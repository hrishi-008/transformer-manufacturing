# PRO-DX.xlsx — Formula Specification (for verification)

Scope: `sheets/PRO-DX.xlsx` only — sheets `Chintamani`, `Sumesh`, `Al rod`.
Inventory / Stock Production Register is out of scope for this document.

**Status of this document:** every formula below was re-derived from the workbook and then
re-computed independently in Python and diffed against Excel's own cached results:

| Sheet | Cells checked | Mismatches |
|---|---|---|
| Chintamani — 9 WIP blocks × 5 kVA × 184 rows | 8,280 | **0** |
| Sumesh — 6 WIP blocks × 5 kVA × 92 rows | 2,760 | **0** |
| Al rod — rod stock + 12 cumulative columns × 184 rows | 2,392 | **0** |

So the table is a faithful description of the sheet. What it does **not** claim is that the sheet is
*right* — see §5.

---

## 0. Reading conventions

- Every sheet is **one row per calendar date**. `Date = previous row's Date + 1`, seeded from row 3.
- Row 3 is the **opening row**: every yellow column simply copies its own block's row-3 input.
  There is no prior stock — day one's production *is* the opening balance.
- White columns (left side) = **hand-entered daily production**. Yellow columns (right side) =
  **computed running balance**, i.e. what is left standing at that stage at end of day.
- Every formula operates **within one kVA rating**. `CORE[63]` only ever talks to `CORE COIL
  ASSEMBLY[63]`. Read every row of the tables below as "for each of the ratings listed".
- `prev` = the same column, previous row.

---

## 1. Chintamani

Ratings: **10, 16, 25, 63, 100** (5 columns per block).

### 1.1 Input blocks — hand-entered (white)

| Block | Cols | Meaning | Consumed by |
|---|---|---|---|
| CORE | B–F | cores built today | WIP CORE |
| LV BARE | G–K | LV bare wire drawn today | WIP LV BARE |
| LV DPC | L–P | LV wire DPC-covered today | WIP LV BARE (out), WIP LV DPC (in) |
| LV WINDING | Q–U | LV coils wound today | WIP LV DPC (out), WIP LV WINDING (in) |
| HV WIRE SEM | V–Z | HV wire super-enamelled today | WIP HV SEM |
| HV WINDING | AA–AE | HV coils wound today | WIP HV SEM (out), WIP HV WINDING (in) |
| CORE COIL ASSEMBLY | AF–AJ | core+coil assemblies built today | WIP CORE / LV WDG / HV WDG (out), WIP CCA (in) |
| MS PLATE (BEND) | AK–AO | plates bent today | **nothing — see §5.3** |
| MS TANK | AP–AT | tanks fabricated today | WIP TANK |
| TANKING | AU–AY | units tanked today | WIP CCA + WIP TANK (out), WIP JOBS (in) |
| CORE / SUMESH | AZ–BD | cores sent out to Sumesh | WIP CORE |
| LV DPC / SUMESH | BE–BI | DPC wire sent out to Sumesh | WIP LV DPC |
| LV WINDING / SUMESH | BJ–BN | LV coils sent out to Sumesh | WIP LV WINDING |
| HV SEM / SUMESH | BO–BS | SEM wire sent out to Sumesh | WIP HV SEM |
| HV WDG / SUMESH | BT–BX | HV coils sent out to Sumesh | WIP HV WINDING |
| TANK / SUMESH | BY–CC | tanks sent out to Sumesh | **nothing — see §5.2** |
| DISPATCH | CD–CH | finished units dispatched today | WIP JOBS |

### 1.2 Yellow blocks — computed balance

Read each as: `<block> = prev <block> + <plus> − <minus> − <sent to Sumesh>`

| # | Yellow block | Cols | prev | + produced | − consumed by | − sent to Sumesh |
|---|---|---|---|---|---|---|
| 1 | **WIP CORE** | CI–CM | WIP CORE | CORE | CORE COIL ASSEMBLY | CORE / SUMESH |
| 2 | **WIP LV BARE** | CN–CR | WIP LV BARE | LV BARE | LV DPC | *(none)* |
| 3 | **WIP LV DPC** | CS–CW | WIP LV DPC | LV DPC | LV WINDING | LV DPC / SUMESH |
| 4 | **WIP LV WINDING** | CX–DB | WIP LV WINDING | LV WINDING | CORE COIL ASSEMBLY | LV WINDING / SUMESH |
| 5 | **WIP HV SEM** | DC–DG | WIP HV SEM | HV WIRE SEM | HV WINDING | HV SEM / SUMESH |
| 6 | **WIP HV WINDING** | DH–DL | WIP HV WINDING | HV WINDING | CORE COIL ASSEMBLY | HV WDG / SUMESH |
| 7 | **WIP CORE COIL ASSEMBLY** | DM–DQ | WIP CCA | CORE COIL ASSEMBLY | TANKING | *(none)* |
| 8 | **WIP MS PLATE (BEND)** | DR–DV | — | — | — | — · **no formula exists** |
| 9 | **WIP TANK** | DW–EA | WIP TANK | MS TANK | TANKING | *(none — TANK/SUMESH is NOT subtracted)* |
| 10 | **WIP JOBS** | EB–EF | WIP JOBS | TANKING | DISPATCH | *(none)* |

Notes on the shape:
- **CORE COIL ASSEMBLY is subtracted from three buckets at once** (CORE, LV WINDING, HV WINDING) —
  one assembly consumes one core + one LV coil set + one HV coil set.
- **TANKING is subtracted from two buckets at once** (CCA and TANK) — one tanking consumes one
  assembly + one tank.
- Row 3 (opening): `WIP CORE = CORE`, `WIP LV BARE = LV BARE`, … `WIP JOBS = TANKING`.

### 1.3 Manual adjustment constants baked into the formulas

Nine cells carry a hard-coded `+ N` on the end of the running-balance formula. They are part of the
arithmetic — drop them and the balance is wrong from that date forward, permanently.

| Date | Row | Block | kVA | Adjustment |
|---|---|---|---|---|
| 2025-11-09 | 7 | WIP LV BARE | 63 | **+3.79** |
| 2025-11-14 | 12 | WIP LV BARE | 100 | **+0.97** |
| 2025-11-12 | 10 | WIP JOBS | 10 | +68 |
| 2025-11-14 | 12 | WIP JOBS | 10 | +66 |
| 2025-11-18 | 16 | WIP JOBS | 10 | +32 +51 (= +83) |
| 2025-11-19 | 17 | WIP JOBS | 10 | +34 |
| 2025-11-20 | 18 | WIP JOBS | 10 | +66 |
| 2025-11-21 | 19 | WIP JOBS | 10 | +27 |
| 2025-11-24 | 22 | WIP JOBS | 10 | +34 |

**Q for you:** what do these mean physically? Stock found on a recount, a returned lot, a correction
to an earlier miscount? Whatever they are, the app needs a place to record them going forward —
right now they can only be entered by editing a formula.

### 1.4 Weight → jobs conversion on the input side

Many input cells are typed as `= kilograms / kg-per-job` rather than as a plain count. The divisors
in use, per kVA:

| Input block | 10 | 16 | 25 | 63 | 100 | Unit of divisor |
|---|---|---|---|---|---|---|
| LV BARE | 10.5 | 8.5 | — | 25 | 39.5 | kg of bare wire per job |
| LV DPC | 11 | — | 12 | 25 *(one cell 25.5)* | — | kg of DPC wire per job |
| HV WIRE SEM | 18.5 | 17 | — | 44.5 | 70 | kg of SEM wire per job |
| LV WINDING | 3 | 3 | — | 3 | — | coils per job |
| HV WINDING | 12 | 12 | — | 12 | — | coils per job |

These agree with the standalone planner table on the `Al rod` sheet at **AD31:AH32**:

| | 10 | 16 | 25 | 63 | 100 |
|---|---|---|---|---|---|
| LV kg/job | 11 | 9 | 12 | 25 | 45 |
| HV kg/job | 18.3 | 17 | 21 | 44.5 | 70 |

**Q for you:** are these the official BOM factors? If so they belong in a rating master table in the
app, and the operator should key **kg** while the app derives jobs — instead of the operator typing
a division into a cell. Note LV BARE uses slightly lower factors than LV DPC (10.5 vs 11, 8.5 vs 9,
39.5 vs 45), which is consistent with DPC covering adding weight — please confirm that's deliberate.

---

## 2. Sumesh

Ratings: **10, 16, 25, 63, 100**. Same layout, simpler: **no subcontract columns and no
adjustment constants anywhere.**

### 2.1 Input blocks (white)

| Block | Cols |
|---|---|
| CORE | B–F |
| LV WINDING | G–K |
| HV WINDING | L–P |
| ASSEMBLY | Q–U |
| TANK | V–Z |
| TANKING | AA–AE |
| DISPATCH | AF–AJ |

### 2.2 Yellow blocks

| # | Yellow block | Cols | prev | + produced | − consumed by |
|---|---|---|---|---|---|
| 1 | **WIP CORE** | AK–AO | WIP CORE | CORE | ASSEMBLY |
| 2 | **WIP LV WINDING** | AP–AT | WIP LV WINDING | LV WINDING | ASSEMBLY |
| 3 | **WIP HV WINDING** | AU–AY | WIP HV WINDING | HV WINDING | ASSEMBLY |
| 4 | **WIP ASSEMBLY** | AZ–BD | WIP ASSEMBLY | ASSEMBLY | TANKING |
| 5 | **WIP TANK** | BE–BI | WIP TANK | TANK | TANKING |
| 6 | **WIP JOBS** | BJ–BN | WIP JOBS | TANKING | DISPATCH |

`ASSEMBLY` is subtracted from three buckets; `TANKING` from two. Row 3 opening = same-row input.

---

## 3. Al rod

Unit is **kilograms**, not jobs. Ratings here are **10, 16, 25, 63, 100, 200** — six, not five.

### 3.1 Input columns (white)

| Block | Cols | Meaning |
|---|---|---|
| Al Wire Rod (receipt) | B | rod received today, kg — no kVA breakdown |
| LV BARE (drawn) | C–H | rod drawn into LV bare wire, kg, per kVA |
| HV Bare Wire (drawn) | I–N | rod drawn into HV bare wire, kg, per kVA |
| Dispatch | O | rod sent out as-is, kg — no kVA breakdown |

### 3.2 Yellow columns

| Yellow column | Cols | Formula |
|---|---|---|
| **Al Wire Rod Stock** | P | `prev + Al Wire Rod receipt − Σ LV BARE drawn (all 6 ratings) − Σ HV Bare drawn (all 6 ratings) − Dispatch` |
| **LV BARE cumulative** | Q–V | `prev + LV BARE drawn[same kVA]` — **cumulative only, never decremented** |
| **HV Bare cumulative** | W–AB | `prev + HV Bare drawn[same kVA]` — **cumulative only, never decremented** |

So P is a true stock balance; Q–AB are lifetime "how much wire have we ever drawn for this rating"
counters. They are not inventory and must not be shown as inventory.

Opening: `Al Wire Rod Stock = 2296 kg` at 2025-03-31 (row 3, col B); all cumulatives start at 0.

### 3.3 The side region AC–AU (not part of the daily grid)

Two standalone reference tables, not a time series:

- **AC21:AH32** — a wire-requirement planner: outstanding / job / CCA / LV / HV counts per kVA, then
  `LV kg = (Job + CCA + LV) × LV kg-per-job` and `HV kg = (Job + CCA + HV) × HV kg-per-job`.
  This is the source of the factor table in §1.4.
- **AK29:AQ37** — a month-wise supplier ledger (Al rod / Sunlite / Avocab / Ked / NGG / O/W) with
  rate × qty totals, Feb–May.

**Q for you:** should either of these live in the app, and if so as what — a settings/BOM page and a
purchase ledger? Or do they stay in Excel?

---

## 4. What the app currently gets wrong (PRO-DX only)

Re-verified against the workbook as it stands today.

| # | Issue | Effect | Severity |
|---|---|---|---|
| **P1** | The two **WIP LV BARE** adjustments (+3.79, +0.97) were never extracted — only the seven WIP JOBS ones were | **357 of 920 WIP LV BARE cells wrong**, and because it is a running balance the error never clears. 63 kVA shows −3.794 where Excel shows −0.004 | 🔴 |
| **P1b** | *Root cause:* the extraction scripts look for `+N` only **after a closing bracket**. Only WIP JOBS is written `=SUM(prev+in−out)+N`; the other nine blocks are bare `=prev+in−out+N`. The scripts are structurally blind to nine of ten blocks. The validator's tolerance is `> 1.0`, which is exactly why +3.79 and +0.97 slipped through | any future adjustment outside JOBS is silently dropped too | 🔴 |
| **P2** | `WIP_TANK` in `formulaEngine.js:101` subtracts `TANK_SUMESH`. Excel does not (see §1.2 row 9) | masked today because TANK/SUMESH is all zeros; wrong the first day a tank is subcontracted | 🟠 |
| **P3** | `CHINTAMANI_STAGES` declares `MS_PLATE_BEND → outputsTo: 'MS_TANK'` (`formulaEngine.js:24`). Excel encodes no such link and has no MS PLATE WIP block | the UI collects MS PLATE (BEND) and discards it; the stated link is invented | 🟠 |
| **P4** | `KVA_RATINGS = [10,16,25,63,100]` is hardcoded and used for Al rod too; `AlRodTracker.jsx:24` keeps its own list *with* 200 | Al rod **200 kVA** is unreachable through the engine; two pages disagree about the rating set. Correct answer: Chintamani/Sumesh = 5 ratings, Al rod = 6 | 🟠 |
| **P5** | The 12 Al rod cumulative columns (Q–AB) are not modelled at all | per-rating wire-drawing history is lost | 🟠 |
| **P6** | `computeAlRodRunningBalance` matches `'receipt'` / `'consumption'` / `'dispatch'`; `AlRodTracker.jsx:22` writes `'Receipt'` / `'Consumption'` / `'Dispatch'` | the running-balance column and trend chart sit frozen at opening stock while the KPI card (which sums with its own capitalisation) moves — two contradictory numbers on one screen | 🔴 |
| **P7** | The app loads **all** rows as real history. Actual last hand-entered date: Chintamani **2025-12-05** (row 33), Sumesh **2025-04-15** (row 18), Al rod **2025-05-09** (row 42). Everything after is formula carry-forward of a flat line | ~5 months of phantom "current" history on the dashboard | 🟠 |
| **P8** | Al rod's data model. The sheet is one row per date with 14 numeric cells; the app is an entry list keyed `entry_type` / `wire_type` / `kva_rating`. A "Consumption" entry has no kVA-aware cumulative counterpart | the app cannot reproduce Q–AB even after P5/P6 are fixed without a model change | 🟠 |

Everything else in the WIP engine reproduces Excel exactly. The recurrence relations were ported
correctly; what failed was extraction coverage and the Al rod layer.

---

## 5. Problems in the sheet itself — your call, not the app's

These are places where PRO-DX is internally inconsistent. The app can either faithfully replicate
them or correct them, but that is a decision for you.

### 5.1 MS TANK and MS PLATE (BEND) are never filled in

Across all 185 rows, `MS PLATE (BEND)` (AK–AO) and `MS TANK` (AP–AT) contain **zero entries**. But
`TANKING` consumes tanks, so `WIP TANK` just counts downward:

> TANK stock at 2025-12-05 → 10 kVA **−33**, 16 kVA **−98**, 63 kVA **−62**

Any "tank stock" figure on any screen is meaningless until tank fabrication is actually recorded.

### 5.2 TANK / SUMESH is a dead column

`TANK / SUMESH` (BY–CC) is captured but referenced by nothing, and is empty anyway. Either wire it
into WIP TANK (`WIP TANK = prev + MS TANK − TANKING − TANK/SUMESH`) or delete the column. **Which?**

### 5.3 MS PLATE (BEND) has a yellow block with no formula

DR–DV is formatted yellow like every other balance block but contains no formulas at all. Presumably
it should be `WIP MS PLATE = prev + MS PLATE (BEND) − MS TANK`. **Confirm and I'll add it**, or
confirm plate bending is not tracked as stock and the columns should go.

### 5.4 WIP JOBS is deeply negative

At 2025-12-05: 10 kVA **−377**, 16 kVA **−580**. Dispatches exceed tankings by more than the seven
`+N` corrections cover. The engine reproduces this faithfully — the dashboard then shows
"Finished Jobs in Stock: −946" in a green card. Reconciliation needed at source.

### 5.5 LV DPC 25 kVA is over-issued

115.875 was produced once (row 3). Then 23.17 + 80.58 + 117.42 = **221.17** was sent to Sumesh,
leaving **−105.3**. Either LV DPC 25 kVA production went unrecorded, or the Sumesh issues are wrong.

### 5.6 Suspected typos

| Cell | Formula | Probably meant | Impact |
|---|---|---|---|
| `Chintamani!BG6` (LV DPC/SUMESH, 25 kVA) | `=1390/5/12` → 23.17 | `=1390.5/12` → 115.875 | Real. Note that "fixing" it makes 5.5 worse (−105.3 → −198.0), so it needs to be resolved together with 5.5 |
| `Chintamani!O7` (LV DPC, 63 kVA) | `=323.7/25.5` | `/25` like every other LV DPC 63 cell? | small |
| `Al rod!M2` (header) | `2.1` | `100` — it's the HV Bare Wire 100 kVA column | header label only; the column's arithmetic is fine |
| `Al rod!D16` | `=306.6` | `306.6` | none |
| `Sumesh!AV16:AX17` | WIP HV WINDING reads the **next** rating's input column (AV uses N not M, AW uses O not N, AX uses P not O) | one-column drift | zero today — those input cells are empty — but it will diverge the moment 16/63/100 kVA HV winding is entered on 2025-04-13/14 |

---

## 6. What I need from you before touching code

1. **Sign off on §1.2, §2.2, §3.2** — the three balance tables. That's the core of it.
2. **§1.3** — what the `+N` adjustments represent, and how you want to enter them in future.
3. **§1.4** — are those kg-per-job factors the real BOM? Should the app take kg and derive jobs?
4. **§5.2, §5.3** — TANK / SUMESH and MS PLATE (BEND): wire them in, or drop the columns?
5. **§5.1, §5.4, §5.5** — replicate the sheet as-is (negatives and all), or correct at source first?
6. **§3.3** — do the AC–AU side tables belong in the app?

---

# Part 7 · Owner's answers — received, and what they settle

Answers received 10 September 2026. This section supersedes §6.

## 7.1 Confirmed — no further action

| Ref | Question | Answer | Consequence |
|---|---|---|---|
| Q1 / Part 1 | Are the three balance tables right? | **Yes** | §1.2, §2.2, §3.2 are now the agreed specification. The engine is built against these. |
| Q2 | Does one job = 1 core + 1 LV set + 1 HV set? | **Yes — a set is 3 LV coils and 12 HV coils** | Confirms the ÷3 and ÷12 divisors are coils-per-job, not weight. Independently corroborated by the 200 kVA scratch note at `Chintamani!EH5:EI9`. |
| Q11 | Is LV bare lighter than LV DPC because of the paper covering? | **Yes** | Resolves the apparent conflict in Q10: 10.5 and 11 are not two versions of one number — 10.5 is bare wire, 11 is after covering. Both tables in §1.4 are correct and describe different materials. |
| Q12 | Enter kg and let the software divide? | **Yes** | Weight-first entry with live conversion. Removes the `=1390/5/12` class of defect. |
| Q13 | Are the 12 "wire drawn to date" columns used? | **No** | Al rod columns Q–AB are dropped entirely. Only the rod stock balance (col P) is carried forward. |
| Q14 | Do the Al rod side tables belong in the software? | **No — stay in Excel** | The supplier ledger is out of scope. **Exception:** the kg-per-job planner at `AD31:AH32` is the source of the conversion factors Q12 depends on, so those factors are still needed as configuration. |
| Q16 | Anything the sheet doesn't track that you wish it did? | **No** | Scope is a faithful replacement, not an extension. |

## 7.2 Changes to scope

### Tanks and plates are bought in, not made
> *Part 2 points 1–5: "irrelevant coz we dont stock for that" · Q4, Q5, Q6: irrelevant*

The MS PLATE (BEND) and MS TANK stages are not manufacturing steps at this factory — tanks arrive from vendors. This explains cleanly why those two input blocks hold **zero entries across all 185 rows**.

Therefore:
- **Drop** input blocks `MS PLATE (BEND)` (AK–AO) and `MS TANK` (AP–AT)
- **Drop** `TANK / SUMESH` (BY–CC) — the dead column of §5.2
- **Drop** the empty yellow block DR–DV — §5.3 is answered: there is nothing to calculate
- **Drop** `WIP TANK` (DW–EA) as a manufactured buffer. The −33 / −98 / −62 figures are an artefact of subtracting consumption from a stock that was never meant to be tracked.
- The app's invented `MS_PLATE_BEND → MS_TANK` link (`formulaEngine.js:24`) goes with them — audit item **A3 / P3 is closed by removal**, not by correction.

### The nine `+N` constants are outsourced purchases
> *Part 2 point 6: "these are the products that are outsourced directly from other vendors" · Q8: "outsourcing already mentioned"*

The hand-typed `+68`, `+66`, `+3.79` … are **finished units and materials bought in from other vendors**, added straight to the buffer without passing through any production stage. That is exactly why they are written as a bare constant — there is no production event behind them to record.

This makes **"Received from vendor" a first-class entry type**, not an edge case:

```
Buffer = previous + produced + received from vendor − consumed − sent to Sumesh
```

It applies to any buffer (finished jobs and LV bare wire both appear in the nine), and it must capture vendor, quantity, rating and date so a purchase is never again typed into a formula.

### Ratings run to 200 kVA
> *Q3: "upto 200 kva"*

Canonical rating set is **10, 16, 25, 63, 100, 200** — six, not five, and not the eight in the deleted Sheet6.

**This is a structural gap in the sheet, not just the app.** Chintamani and Sumesh have no 200 kVA columns at all; the only trace of 200 kVA production is a hand-written note beside the grid:

```
Chintamani!EH5:EI9      200kVA
  LV DPC   = 399/40   =  9.98 jobs      → 40 kg/job
  HV Coil  =  94/12   =  7.83 jobs      → 12 coils/job
  LV Coil  =  19/3    =  6.33 jobs      →  3 coils/job
  HV wire  = 919/140  =  6.56 jobs      → 140 kg/job
```

So 200 kVA work is happening and is invisible to every balance in the workbook. Audit items **B1 / B2 / P4** resolve to: one shared list of six ratings, applied everywhere.

Known 200 kVA factors: **LV DPC 40 kg/job, HV wire 140 kg/job.** LV bare and HV SEM at 200 kVA are still unknown.

### Replicate the sheet as it stands
> *Q7: "copy sheet exactly"*

The negative balances are carried across as-is rather than rebased on a physical count. Noted that this was against the recommendation in §5.4; the decision is the owner's and is recorded here as taken deliberately.

Practical effect: finished jobs opens at −377 (10 kVA) and −580 (16 kVA), and the software will display those figures. See §7.4 — the outsourcing answer may substantially explain them.

### Entry is on an office computer
> *Q15: "office computer"*

Not the shop floor and not a phone. Desktop, keyboard, near-certainly transcribed from paper rather than captured live at the station. The prototype's phone framing does not hold; see §7.4.

## 7.3 Still open

| Ref | Question | Status |
|---|---|---|
| Q9 / Part 2 pt 3 | 25 kVA LV DPC: 115.9 made, 221.2 issued to Sumesh, −105.3. Unrecorded production, or wrong issues? | **"Will let you know after checking."** Note this was also covered by "points 1–5 irrelevant", which cannot apply here — this is winding wire, not tanks. Treating it as genuinely open. |
| Part 2 pt 7 | Four suspected typing slips, incl. `BG6 = 1390/5/12` | **"Will let you know after seeing properly."** |
| §1.4 | Full kg-per-job table | Partially known. Missing: LV bare at 25 and 200 kVA; LV DPC at 16 and 100 kVA; HV SEM at 25 and 200 kVA. Needed before weight entry can work at every rating. |
| — | Why did production logging stop? | **Never asked.** Now the highest-value unknown — see §7.4. |

## 7.4 The one question that now gates the design

Nine of the last twelve days recorded dispatch and nothing else. Two explanations fit that, and they lead to opposite designs:

1. **Logging is tedious and unrewarded** — the original reading. Fix: make entry fast and pay it back immediately.
2. **The office never receives the numbers** — with entry on an office computer, the clerk can only key what reaches the desk. Fix: capture at the station, or a daily slip that closes the loop.

A third possibility now has direct evidence behind it, and would partly explain the finished-jobs hole without either of the above: if outsourced units are bought in, dispatched, and only *sometimes* recorded as a `+N`, then dispatch exceeding production is arithmetic, not neglect. The nine constants are the ones that got written down. Nobody knows how many did not.

**Ask before building:** when a transformer is bought in from another vendor and dispatched, who records the purchase, and where?
