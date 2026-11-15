/**
 * The one form for everything that moves production stock:
 *
 *   We made it     → the whole day in one grid (stages down, kVA across), like a row of the sheet
 *   We bought it   → finished jobs, tanks or parts from a vendor (the sheet's typed "+N")
 *   Fix the stock  → type what you physically counted and the app works out the difference,
 *                    or record items sent out / scrapped (the sheet's typed "−N")
 *
 * Writes exactly the same rows as before (production_entries, vendor_receipts,
 * stock_adjustments); only the way people fill them in has changed.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Factory, Truck, ClipboardList } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { KVA_RATINGS, CONVERSION_FACTORS, weightToJobs } from '../../lib/formulaEngine';
import { todayISO, friendlyDate } from '../../lib/dates';
import { recall, remember, rememberInList, suggestionsFor } from '../../lib/formMemory';
import Modal from '../../components/Modal';
import {
  Step, Field, ChoiceCards, ChoiceChips, DateQuick, KvaQuantities, SuggestInput,
  MoreDetails, FormMessage, FormActions, focusNextCell,
} from '../../components/form/FormKit';
import { useToast, friendlyError } from '../../components/form/Toast';

const MODES = [
  { value: 'production', label: 'We made it',    icon: Factory,       description: "Record the day's work at each stage" },
  { value: 'receipt',    label: 'We bought it',  icon: Truck,         description: 'Finished jobs, tanks or parts from a vendor' },
  { value: 'adjustment', label: 'Fix the stock', icon: ClipboardList, description: 'Physical count is different, or items sent out / scrapped' },
];

const FIX_KINDS = [
  { value: 'count',   label: 'We counted the stock', hint: 'Type what you counted; the app works out the difference. Leave a box empty if you did not count that kVA' },
  { value: 'removal', label: 'Sent out or scrapped', hint: 'Type how many went out; they are taken off the stock' },
];

const REASON_SUGGESTIONS = {
  count:   ['Month-end physical count', 'Weekly stock check'],
  removal: ['Scrapped / damaged', 'Sent to another unit', 'Returned to vendor'],
};

const STAGE_HINTS = {
  CORE: 'Cores built',
  LV_BARE: 'LV bare wire drawn',
  LV_DPC: 'LV wire covered with DPC',
  LV_WINDING: 'LV coils wound (sets)',
  HV_WIRE_SEM: 'HV enamelled wire',
  HV_WINDING: 'HV coils wound (sets)',
  CORE_COIL_ASSEMBLY: 'Core and coils put together',
  ASSEMBLY: 'Core and coils put together',
  TANKING: 'Assembly put into the tank — becomes a finished job',
  TANK: 'Tanks made or received',
  DISPATCH: 'Finished transformers sent out',
};

// Plain names for the stocks a receipt or correction lands in.
function stockName(w) {
  if (w.wipKey === 'WIP_JOBS') return 'Finished jobs';
  if (w.wipKey === 'WIP_TANK') return 'Tanks';
  return w.label.replace(/\s*WIP$/, '');
}

const blankRow = () => KVA_RATINGS.reduce((a, k) => ({ ...a, [k]: '' }), {});
const fmt = n => (Number.isInteger(n) ? String(n) : (+n).toFixed(2));
const round2 = n => Math.round(n * 100) / 100;

export default function ProductionEntry({
  open, onClose, initialMode = 'production', initialDate,
  lineName, inputStages, wipDefs, wipData = [], sheetThrough, vendorsSeen = [],
  tenant, user, onSaved,
}) {
  const toast = useToast();
  const [mode, setMode]       = useState(initialMode);
  const [date, setDate]       = useState(initialDate || todayISO());
  const [grid, setGrid]       = useState({});        // production: { stageKey: { kva: '' } }
  const [inKg, setInKg]       = useState({});        // production: { stageKey: true } when typing kg
  const [stock, setStock]     = useState('WIP_JOBS');
  const [qty, setQty]         = useState(blankRow());
  const [vendor, setVendor]   = useState('');
  const [fixKind, setFixKind] = useState('count');
  const [notes, setNotes]     = useState('');
  const [error, setError]     = useState('');
  const [saving, setSaving]   = useState(false);

  // Fresh form every time it opens
  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setDate(initialDate || todayISO());
    setGrid({});
    setInKg(recall('prod.inKg', {}));
    setStock(wipDefs.some(w => w.wipKey === 'WIP_JOBS') ? 'WIP_JOBS' : wipDefs[0]?.wipKey);
    setQty(blankRow());
    setVendor('');
    setFixKind('count');
    setNotes('');
    setError('');
  }, [open, initialMode, initialDate, wipDefs]);

  useEffect(() => { setError(''); }, [mode, date, grid, qty, vendor, notes, fixKind, stock]);

  // ── Production grid ────────────────────────────────────────────────────────
  const factor = (stage, kva) => CONVERSION_FACTORS[stage]?.[kva] ?? null;
  const takesKg = stage => !!CONVERSION_FACTORS[stage];
  // Wire stages convert by weight; winding stages convert coils into sets (3 LV / 12 HV coils = 1 set).
  const altUnit = stage => (/WINDING/.test(stage) ? 'coils' : 'kg');

  const cellJobs = (stage, kva) => {
    const raw = parseFloat(grid[stage]?.[kva]);
    if (!raw || raw <= 0) return 0;
    if (inKg[stage]) return weightToJobs(stage, Number(kva), raw) ?? 0;
    return raw;
  };

  const groups = useMemo(() => {
    const ours = inputStages.filter(s => !s.key.endsWith('_SUMESH'));
    const sumesh = inputStages.filter(s => s.key.endsWith('_SUMESH'));
    return [
      { title: sumesh.length ? 'Made in our factory' : null, stages: ours },
      ...(sumesh.length ? [{ title: 'Sent to Sumesh Engineers', stages: sumesh }] : []),
    ];
  }, [inputStages]);

  const productionRows = useMemo(() => {
    const out = [];
    inputStages.forEach(s => KVA_RATINGS.forEach(kva => {
      const q = cellJobs(s.key, kva);
      if (q) out.push({ stage: s.key, kva, qty: q });
    }));
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, inKg, inputStages]);

  const setCell = (stage, kva, v) => setGrid(g => ({ ...g, [stage]: { ...(g[stage] || {}), [kva]: v } }));
  const toggleKg = (stage, on) => {
    const next = { ...inKg, [stage]: on };
    setInKg(next);
    remember('prod.inKg', next);
  };

  // ── Balances, for "Fix the stock" ──────────────────────────────────────────
  const balanceOn = useMemo(() => {
    let found = null;
    for (const r of wipData) { if (r.date <= date) found = r; else break; }
    return found?.wip?.[stock] || {};
  }, [wipData, date, stock]);

  const appHas = kva => {
    const v = balanceOn[kva];
    return v === null || v === undefined ? null : round2(+v);
  };

  // Signed change per kVA for receipts and corrections
  const change = kva => {
    const raw = parseFloat(qty[kva]);
    if (qty[kva] === '' || Number.isNaN(raw)) return 0;
    if (mode === 'receipt') return raw > 0 ? raw : 0;
    if (fixKind === 'removal') return raw > 0 ? -raw : 0;
    const has = appHas(kva);
    return has === null ? 0 : round2(raw - has);   // count: counted − what the app shows
  };

  const stockRows = KVA_RATINGS.map(kva => ({ kva, qty: change(kva) })).filter(r => r.qty !== 0);

  // ── Save ───────────────────────────────────────────────────────────────────
  const validate = () => {
    if (!date) return 'Choose the date.';
    if (mode === 'production') {
      const negative = inputStages.some(s => KVA_RATINGS.some(k => parseFloat(grid[s.key]?.[k]) < 0));
      if (negative) return "Numbers can't be below zero here. To take stock away, use “Fix the stock”.";
      if (!productionRows.length) return 'Type at least one number in the grid.';
    } else {
      if (KVA_RATINGS.some(k => parseFloat(qty[k]) < 0)) return 'Type numbers without a minus sign — the app adds the sign for you.';
      if (mode === 'receipt' && !vendor.trim()) return 'Write who it was bought from.';
      if (mode === 'adjustment' && !notes.trim()) return 'Write a short reason, or tap one of the suggestions.';
      if (!stockRows.length) {
        return mode === 'adjustment' && fixKind === 'count' && KVA_RATINGS.some(k => qty[k] !== '')
          ? 'Your count matches what the app already shows, so there is nothing to change.'
          : 'Type a number for at least one kVA.';
      }
    }
    if (!tenant?.id) return 'Your login is not linked to the company yet. Sign out and back in, or ask your admin.';
    return '';
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const problem = validate();
    if (problem) { setError(problem); return; }
    setSaving(true);
    try {
      if (mode === 'production') {
        const { error: err } = await supabase.from('production_entries').insert(
          productionRows.map(r => ({
            tenant_id:   tenant.id,
            production_line_name: lineName,
            entry_date:  date,
            stage_key:   r.stage,
            kva_rating:  r.kva,
            quantity:    r.qty,
            created_by:  user?.id,
          })));
        if (err) throw err;
        toast.success(`Saved ${productionRows.length} number${productionRows.length === 1 ? '' : 's'} for ${friendlyDate(date)}.`);
      } else if (mode === 'receipt') {
        const { error: err } = await supabase.from('vendor_receipts').insert(
          stockRows.map(r => ({
            tenant_id:    tenant.id,
            production_line_name: lineName,
            receipt_date: date,
            wip_key:      stock,
            kva_rating:   r.kva,
            quantity:     r.qty,
            vendor:       vendor.trim(),
            notes:        notes.trim() || null,
            created_by:   user?.id,
          })));
        if (err) throw err;
        rememberInList('vendors', vendor);
        toast.success(`Saved: bought from ${vendor.trim()} on ${friendlyDate(date)}.`);
      } else {
        const { error: err } = await supabase.from('stock_adjustments').insert(
          stockRows.map(r => ({
            tenant_id:       tenant.id,
            production_line_name: lineName,
            adjustment_date: date,
            wip_key:         stock,
            kva_rating:      r.kva,
            quantity:        r.qty,
            kind:            fixKind === 'removal' ? 'removal' : 'stock_count',
            notes:           notes.trim(),
            created_by:      user?.id,
          })));
        if (err) throw err;
        toast.success(`Stock corrected for ${friendlyDate(date)}.`);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  // Ask before throwing away typed numbers
  const dirty = productionRows.length > 0 || KVA_RATINGS.some(k => qty[k] !== '') || vendor || notes;
  const close = () => {
    if (!dirty || window.confirm('Close without saving? The numbers you typed will be lost.')) onClose();
  };

  // ── Summary line next to Save ──────────────────────────────────────────────
  const stockDef = wipDefs.find(w => w.wipKey === stock);
  let summary = null;
  if (mode === 'production' && productionRows.length) {
    const stagesUsed = new Set(productionRows.map(r => r.stage)).size;
    summary = <><strong>{productionRows.length}</strong> number{productionRows.length === 1 ? '' : 's'} across <strong>{stagesUsed}</strong> stage{stagesUsed === 1 ? '' : 's'} · {friendlyDate(date)}</>;
  } else if (mode !== 'production' && stockRows.length && stockDef) {
    const net = round2(stockRows.reduce((s, r) => s + r.qty, 0));
    summary = <><strong>{net > 0 ? '+' : ''}{fmt(net)}</strong> {stockName(stockDef)} · {friendlyDate(date)}</>;
  }

  const sheetWarning = sheetThrough && date && date <= sheetThrough;

  return (
    <Modal
      isOpen={open}
      onClose={close}
      closeOnOverlay={false}
      size={mode === 'production' ? 'xl' : 'lg'}
      title="Add to production"
      subtitle={lineName}
      bodyClassName="fk-modal-body"
    >
      <form className="fk-form" onSubmit={handleSubmit} noValidate>
        <Step n={1} title="What happened?">
          <ChoiceCards options={MODES} value={mode} onChange={setMode} ariaLabel="What happened" />
        </Step>

        <Step n={2} title="Which day?">
          <DateQuick value={date} onChange={setDate} />
          {sheetWarning && (
            <FormMessage tone="warn">
              The Excel sheet already covers this day (up to {friendlyDate(sheetThrough)}). Numbers saved here are
              <strong> added on top</strong> of the sheet&apos;s figures. Only continue if the sheet missed them.
            </FormMessage>
          )}
        </Step>

        {mode === 'production' && (
          <Step
            n={3}
            title="How many at each stage?"
            hint="Type only the boxes you need — leave the rest empty. Press Enter to move to the next box."
          >
            <div className="fk-grid-wrap" data-cell-scope>
              <table className="fk-grid">
                <thead>
                  <tr>
                    <th>Stage</th>
                    {KVA_RATINGS.map(k => <th key={k}>{k} kVA</th>)}
                    <th style={{ textAlign: 'right', paddingRight: '0.75rem' }}>Jobs</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map(g => (
                    <React.Fragment key={g.title || 'main'}>
                      {g.title && (
                        <tr className="fk-grid-group"><td colSpan={KVA_RATINGS.length + 2}>{g.title}</td></tr>
                      )}
                      {g.stages.map(s => {
                        const kg = !!inKg[s.key];
                        const rowJobs = KVA_RATINGS.reduce((t, k) => t + cellJobs(s.key, k), 0);
                        return (
                          <tr key={s.key} className={rowJobs ? 'fk-row-active' : ''}>
                            <td className="fk-grid-stage" title={STAGE_HINTS[s.key.replace(/_SUMESH$/, '')] || ''}>
                              <div className="fk-grid-stage-name">{s.label.replace(/\s*→\s*Sumesh$/, '')}</div>
                              {takesKg(s.key) && (
                                <div className="fk-unit-toggle">
                                  <span className="fk-seg" role="group" aria-label={`${s.label}: count in`}>
                                    <button type="button" className={!kg ? 'active' : ''} onClick={() => toggleKg(s.key, false)}>Jobs</button>
                                    <button type="button" className={kg ? 'active' : ''} onClick={() => toggleKg(s.key, true)}>{altUnit(s.key)}</button>
                                  </span>
                                </div>
                              )}
                            </td>
                            {KVA_RATINGS.map(kva => {
                              const v = grid[s.key]?.[kva] ?? '';
                              const f = factor(s.key, kva);
                              const noFactor = kg && f === null;
                              const jobs = cellJobs(s.key, kva);
                              return (
                                <td key={kva} className={`fk-grid-cell${v !== '' && +v ? ' filled' : ''}`}>
                                  <input
                                    type="number" inputMode="decimal" step="any" min={0}
                                    className="input"
                                    data-cell
                                    value={v}
                                    disabled={noFactor}
                                    placeholder={noFactor ? '—' : kg ? altUnit(s.key) : ''}
                                    aria-label={`${s.label}, ${kva} kVA${kg ? `, ${altUnit(s.key)}` : ''}`}
                                    onWheel={e => e.currentTarget.blur()}
                                    onFocus={e => e.currentTarget.select()}
                                    onKeyDown={focusNextCell}
                                    onChange={e => setCell(s.key, kva, e.target.value)}
                                  />
                                  {kg && (
                                    <span className={`fk-cell-sub${noFactor ? ' warn' : ''}`}
                                      title={noFactor ? `No ${altUnit(s.key)}-per-job figure known for ${kva} kVA. Switch this row to Jobs.` : `${f} ${altUnit(s.key)} = 1 job`}>
                                      {noFactor ? `no ${altUnit(s.key)} figure` : jobs ? `= ${jobs.toFixed(2)} jobs` : `${f} ${altUnit(s.key)}/job`}
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                            <td className="fk-grid-total">{rowJobs ? fmt(round2(rowJobs)) : ''}</td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="fk-hint">
              Wire rows have a <strong>Jobs | kg</strong> switch and winding rows a <strong>Jobs | coils</strong> switch. Choose kg or coils to type
              what you weighed or counted — the app divides by the same figure as the sheet. It remembers your choice.
            </div>
          </Step>
        )}

        {mode === 'receipt' && (
          <>
            <Step n={3} title="What came in?">
              <ChoiceChips
                ariaLabel="Which stock"
                options={[...wipDefs]
                  .sort((a, b) => (b.wipKey === 'WIP_JOBS') - (a.wipKey === 'WIP_JOBS') || (b.wipKey === 'WIP_TANK') - (a.wipKey === 'WIP_TANK'))
                  .map(w => ({ value: w.wipKey, label: stockName(w), hint: w.label }))}
                value={stock}
                onChange={setStock}
              />
              <Field label="Bought from" required htmlFor="pe-vendor">
                <SuggestInput id="pe-vendor" value={vendor} onChange={setVendor}
                  placeholder="Vendor name" suggestions={suggestionsFor('vendors', vendorsSeen)} />
              </Field>
            </Step>
            <Step n={4} title="How many of each kVA?">
              <KvaQuantities ratings={KVA_RATINGS} values={qty} onChange={setQty} unit="" />
            </Step>
            <MoreDetails filled={notes ? 1 : 0}>
              <Field label="Note" hint="Invoice number, lot, or anything useful later" htmlFor="pe-note">
                <input id="pe-note" type="text" className="input" value={notes} onChange={e => setNotes(e.target.value)} />
              </Field>
            </MoreDetails>
          </>
        )}

        {mode === 'adjustment' && (
          <>
            <Step n={3} title="Which stock, and what happened?">
              <ChoiceChips
                ariaLabel="Which stock"
                options={wipDefs.map(w => ({ value: w.wipKey, label: stockName(w), hint: w.label }))}
                value={stock}
                onChange={setStock}
              />
              <ChoiceChips ariaLabel="What happened" options={FIX_KINDS} value={fixKind} onChange={k => { setFixKind(k); setQty(blankRow()); }} />
              <div className="fk-hint">{FIX_KINDS.find(k => k.value === fixKind)?.hint}.</div>
            </Step>
            <Step n={4} title={fixKind === 'count' ? 'How many did you count?' : 'How many went out?'}>
              <KvaQuantities
                ratings={KVA_RATINGS}
                values={qty}
                onChange={setQty}
                placeholder={fixKind === 'count' ? '' : '0'}
                isOff={kva => fixKind === 'count' && appHas(kva) === null}
                totalLabel={fixKind === 'count' ? 'Total counted' : 'Total going out'}
                sub={kva => {
                  const has = appHas(kva);
                  if (has === null) return { text: 'not counted yet', warn: true };
                  const c = change(kva);
                  if (fixKind === 'count') {
                    return qty[kva] === '' ? `App shows ${fmt(has)}` : { text: c === 0 ? 'matches ✓' : `${c > 0 ? '+' : ''}${fmt(c)} change`, warn: c !== 0 };
                  }
                  return qty[kva] === '' ? `App shows ${fmt(has)}` : `leaves ${fmt(round2(has + c))}`;
                }}
              />
            </Step>
            <Step n={5} title="Why?">
              <SuggestInput value={notes} onChange={setNotes} label="Tap one:" placeholder="Short reason (needed)"
                suggestions={REASON_SUGGESTIONS[fixKind]} />
            </Step>
          </>
        )}

        <FormActions
          summary={summary}
          error={error}
          onCancel={close}
          saving={saving}
          saveLabel={mode === 'production' ? 'Save the day' : 'Save'}
        />
      </form>
    </Modal>
  );
}
