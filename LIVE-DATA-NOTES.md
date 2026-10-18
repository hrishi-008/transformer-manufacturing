# Live Data Notes — Production Sheet 12.10.26

**Date:** 18 October 2026
**Branch:** `claude/tender-shannon-kdycnt`
**Source:** `sheets/Production Sheet 12.10.26.xlsx` (the owner's current workbook)

This note covers how the live sheet was loaded into the app, what was checked, what is
needed before the client can test, and what in the sheet needs the owner's answer.

---

## 1 · In short

- The app now runs from the **live** sheet, not the old PRO-DX file.
- Chintamani: opening on **31 May 2026**, then every day up to **12 Oct 2026**. All six ratings, including 200 kVA.
- Al rod: **1 Jun → 11 Oct 2026**. Closing stock is **6,923.65 kg**, the same as the sheet.
- Tanks: a new **Tank stock** row, from the tank tab's count on **4 Oct 2026**.
- **Checked against Excel:** the app's own engine was run over the data and compared with Excel's
  numbers. **7,068 balance cells, 0 differences.** The new check page's reader agrees with Excel
  on **23,450 cells**.
- **New page: "Check against sheet".** The client uploads their latest workbook and sees, day by
  day, whether the app and the sheet agree. This page is the test.

---

## 2 · Before the client can test (two steps, you do these)

I can't reach your Supabase project or Vercel from here. There are no keys in this environment,
and that's correct. So these two steps are yours:

### Step 1 — run the migration (once)
Open the Supabase SQL editor and run **`inventory-process-mgmt/supabase_migration_prodx.sql`**.
It creates three tables if they don't exist yet: `production_entries`, `vendor_receipts`, and the
new **`stock_adjustments`**. It is safe to run more than once.

If you ran the old `supabase_seed.sql` before, its 2025 rows are still in `production_entries`.
The app now **ignores** any row dated on or before 31 May 2026 and shows a yellow note with
the count. If you want to remove them:

```sql
DELETE FROM production_entries WHERE entry_date <= '2026-05-31';
```

### Step 2 — put the branch live
Merge `claude/tender-shannon-kdycnt` into `main` (or tell me to open the pull request).
If Vercel deploys from `main`, the live data goes out with the deploy. **The sheet's history
lives inside the app's code (`src/lib/seedData.js`), not in the database.** So nothing needs to be
uploaded to Supabase. The database only holds what people key into the app from 13 Oct onwards.

> Why not put the history in the database? The old approach did that, and the history got
> counted twice (once as the opening balance, once as rows). Keeping history in the code and
> new keying in the database means each number has exactly one home.

---

## 3 · What changed in the app

| Area | Change |
|---|---|
| Data | Chintamani, Al rod and tanks come from the live workbook. Sumesh is unchanged (see §5). |
| Engine | Understands the sheet's three kinds of hand-typed `+N / −N` (see §4). |
| Engine | A receipt or adjustment on a day with no production still moves the balance (before, it was lost). |
| Engine | Tank stock starts on the day it was first counted; blank (`·`) before that. |
| Tracker | **Balances now use every app row**, not just the month on screen. Before, moving to a new month quietly dropped last month's entries from the balance. |
| Tracker | An entry on a date the sheet already covers is **added**, not thrown away. The form warns you. |
| Tracker | The daily grid shows the sheet's history (grey) and app entries (purple). |
| Tracker | New **"Adjust"** mode, for stock-count corrections and items sent out or scrapped. A reason is required. |
| Tracker | Snapshot has an **"As of" date**, so you can hold any day against that day's row in the sheet. |
| Dashboard | Same balances as the tracker. The invented "recent activity" rows and the fixed 96.6 % pass rate are gone. |
| kg factors | Updated to what the live sheet divides by today (table below). |
| New page | **Check against sheet.** |

**kg (or coils) per job, as the live sheet uses them now:**

| Stage | 10 | 16 | 25 | 63 | 100 | 200 |
|---|---|---|---|---|---|---|
| LV BARE | 11 | 9 | 12 | 25 | 45 | 70 |
| LV DPC | 11 | 9 | 12 | 25 | 45 | 70 |
| HV SEM | 18 | 17 | 21 | 44 | 70 | 130 |
| LV / HV winding | 3 coils / 12 coils | | | | | |

LV BARE used to have its own factors (10.5, 8.5 …). The live sheet now divides LV BARE by the same
numbers as LV DPC.

---

## 4 · The hand-typed `+N / −N` in the live sheet

The sheet adds numbers by hand to the end of balance formulas, for example `=SUM(ER15+BB16-CL16)+40`.
There are 210 of these, and they come in three kinds:

| Kind | How the app tells them apart | Count | Goes to |
|---|---|---|---|
| **Stock count** | One date where most balances get a correction: **30 Jul, 31 Aug, 30 Sep** | 121 | `stock_adjustments` |
| **Bought in** | A plus on any other day. Mostly **10 kVA finished jobs, +33 to +86**, two or three times a week | 41 | `vendor_receipts` |
| **Taken out** | A minus on any other day: **CCA 25 / 100**, **jobs 25 / 100**, and twice **−48/12 HV winding coils** | 48 | `stock_adjustments` |

Tank deliveries from the tank tab (14 more) also go to `vendor_receipts`, as tank stock.
The full list, with each cell and its formula, is in `sheets/seed_data.json` → `chintamani.movement_ledger`.

---

## 5 · Things found in the sheet — need the owner's answer

1. **The minuses (taken out).** CCA at 25 and 100 kVA, and finished jobs at 25 and 100 kVA, are taken
   off by hand often (−20, −35, −81 …). Where do they go? Sent to another plant for tanking?
   Returned? Sold as CCA? The app records them as "sent out / scrapped" either way. But if
   there's a real destination, it should be its own stage.

2. **The tank tab and the CTPL tab disagree on 10 Oct.** Tanking that day: CTPL says
   **8 / 16 / 4** (10 / 16 / 200 kVA); the tank tab says **7 / 7 / 0**. The tank tab copies tanking
   by hand, and it was copied wrong. The app keys tanking once, so its tank stock follows CTPL.
   It is **1, 9 and 4 lower** than the tank tab. Which figure is right?

3. **The sheet's 200 kVA formulas stop at 31 Dec 2026.** From **1 Jan 2027**, most 200 kVA balance
   columns have no formula. CORE 200 starts subtracting an empty column (AQ instead of BA).
   CCA 200 stops on 1 Apr 2027. The app is not affected. But if the client keeps the sheet going
   past New Year, its 200 kVA figures will be wrong, and the check page will show it.

4. **Sumesh.** The live workbook's Sumesh tab is hidden and has an opening row but no daily
   entries. The app still shows Sumesh from the old PRO-DX file (to 15 Apr 2025). Is Sumesh still
   running? If yes, where is it recorded now?

5. **1000 kVA tanks.** The tank tab's opening has **6 × 1000 kVA** tanks (and columns for 800 and
   1250). The app tracks ratings up to 200 kVA, so these are not shown. Are bigger ratings coming?

6. **"Sheet3"** is a broken copy of the CTPL tab (every balance formula reads `#REF!`), starting
   5 Oct. It was ignored. Was it meant to replace the CTPL tab? If so, it needs fixing first.

7. **HV SEM factors drift.** 10 kVA is divided by 18, 18.3 and 19 on different days; 63 kVA by 44 and
   44.5. The app uses the latest (18, 44). Which is right?

8. **LV BARE at 16 kVA went to −10.5 on 11 Oct.** More 16 kVA LV bare was turned into DPC that day than
   the sheet shows as made. Probably a missing LV BARE entry.

---

## 6 · Tests you can run

```bash
python3 sheets/extract_prodx.py     # re-read the workbook -> seed_data.json + seedData.js
python3 sheets/validate_prodx.py    # app engine vs Excel: 7,068 cells, must say PASS
node    sheets/check_sheet.mjs      # the check page's logic on the workbook, must say CLEAN
node    sheets/check_sheet.mjs "Production Sheet 20.10.26.xlsx"   # any later copy
```

When the owner sends a newer workbook **and you want the app's history to move forward**
(rather than keep checking against the old import), save it in `sheets/` and change `LIVE_XLSX` at the top of
`extract_prodx.py`. Then run all three. If the sheet's layout changed, the extractor stops and
says which column.
