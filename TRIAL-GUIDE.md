# Trial Guide — testing the app with live production data

**For:** the production team at Chintamani
**Goal:** keep the Excel sheet going exactly as you do today, **and** key the same days into the
app. Every few days, upload the sheet to the app. If the numbers agree, the app works. If they
don't, the app shows you the exact day, stage, rating and Excel cell.

Think of it like two cashiers counting the same till. If both counts match every evening, you
can trust either one. If they differ, you look at the receipts for that day only.

---

## What is already in the app

Your sheet **"Production Sheet 12.10.26"** is already loaded:

| | From | To |
|---|---|---|
| Daily production (CTPL tab) | 31 May 2026 (opening) | **12 Oct 2026** |
| Al rod (Sheet1) | 1 Jun 2026 | 11 Oct 2026 |
| Tank stock (Sheet4) | 4 Oct 2026 (opening count) | 12 Oct 2026 |

So **start keying from 13 October 2026.** Don't re-key days up to 12 Oct. The app already has
them, and keying them again would count them twice. (The form warns you if you pick such a date.)

---

## Every day — keying

**Production Tracker → Add Entry**

| What happened | Choose | Then |
|---|---|---|
| Something was made (core, winding, CCA, tanking, dispatch, sent to Sumesh) | **Made here** | Pick the stage and type the number for each kVA |
| Wire made, and you have the weight | **Made here**, tick **"Enter kilograms"** | Type kg. The app divides by the same factor the sheet uses and shows the result |
| Finished jobs or material bought from outside (the sheet's `+33`, `+40` …) | **Bought in** | Pick the stock it goes into, name the vendor |
| Tanks received | **Bought in** → TANK STOCK | Name the vendor |
| Month-end physical count shows a different figure | **Adjust** → Stock count correction | Type **+** if you found more, **−** if less. Give a reason |
| CCA or jobs sent out, coils scrapped (the sheet's `−20`, `−81` …) | **Adjust** → Sent out / scrapped | Type a **−** number. Give a reason |

**Al Rod Tracker → Add Entry** for rod received, rod drawn into LV or HV wire, and rod dispatched.

> Rule of thumb: **anything you type by hand onto the end of an Excel formula has a button in
> the app.** Use the button instead.

---

## Every few days — checking

1. Save the Excel workbook (Excel must have recalculated it, so just open it and save).
2. In the app open **Check against sheet** → **Choose workbook** → pick the file.
3. Read the result:

| You see | Meaning | What to do |
|---|---|---|
| **Green: "The app matches the sheet on every day."** | Both agree | Nothing. The app works for these days |
| **Entry** row | The sheet and the app have different quantities for one stage, rating and day | Look at that Excel cell (shown). One of the two was keyed wrong. Fix whichever is wrong |
| **+N / −N** row | The sheet has a hand-typed number on a balance that the app doesn't have (or the reverse) | Add it in the app with **Bought in** or **Adjust** |
| **Balance** rows only, no Entry or +N rows | The difference came from an earlier day | Scroll up to the **first** day with a difference. Fix that one and the rest follow |
| **Al rod** table | Rod stock differs on those days | Compare that day's rod entries |

The file is read on your computer. It is not uploaded or stored anywhere.

**Daily spot-check (optional):** Production Tracker → **WIP Snapshot** → set **As of** to any date.
The table shows that day's closing balance for every stage. Put it beside the same date's row in Excel.

---

## Things that will look different, on purpose

- **Tank stock follows the CTPL tanking column.** On 10 Oct your tank tab copied tanking as 7 / 7 / 0
  where the CTPL tab says 8 / 16 / 4. So the app's tank stock is 1, 9 and 4 lower than the tank tab
  (10, 16 and 200 kVA). In the app, tanking is keyed once and used in both places.
- **Tank stock shows `·` before 4 Oct.** Tanks were not counted before that date.
- **Sumesh** shows old 2025 data. Your live workbook has no Sumesh daily figures.
- **Ratings above 200 kVA** (the 6 × 1000 kVA tanks) are not in the app yet.
- **From 1 Jan 2027, the Excel sheet's 200 kVA balances stop working** (missing formulas). If the
  check page starts showing 200 kVA differences in January, the sheet is the side that's wrong.

---

## If something goes wrong

| Problem | Likely cause |
|---|---|
| "Save failed: relation … does not exist" | The database setup step hasn't been run yet. Tell the admin |
| "Your profile has no workspace (tenant) yet" | Your login isn't linked to the company yet. Tell the admin |
| A yellow note says some database rows are "left out of every balance" | Old test data from before 31 May 2026. It does no harm. The admin can delete it |
| Check page says "No production tab found" | Wrong file, or the CTPL tab's layout was changed. Send the file to the admin |
