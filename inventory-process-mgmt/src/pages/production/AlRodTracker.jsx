import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { Line } from 'react-chartjs-2';
import KPICard from '../../components/KPICard';
import { Layers, ArrowDownToLine, ArrowUpFromLine, Activity, Cable } from 'lucide-react';
import { useAuth } from '../../lib/AuthContext';
import { todayISO, friendlyDate } from '../../lib/dates';
import { recall, remember } from '../../lib/formMemory';
import {
  Step, Field, ChoiceCards, ChoiceChips, DateQuick, NumberInput, MoreDetails, FormMessage, FormActions,
} from '../../components/form/FormKit';
import { useToast, friendlyError } from '../../components/form/Toast';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend,
} from 'chart.js';
import { computeAlRodRunningBalance, alRodSeedRows, KVA_RATINGS } from '../../lib/formulaEngine';
import SEED_DATA from '../../lib/seedData.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

// There is ONE stock on this page: aluminium rod, in kg. Drawing rod into LV or HV bare wire
// is a consumption OF ROD -- the sheet's column P is  prev + received - all LV drawn - all HV
// drawn - dispatched. Wire type and rating on a consumption entry record what the rod became;
// they are not separate stocks. (The sheet's per-rating "drawn to date" counters are not
// carried -- the owner confirmed on 2026-09-10 that they are unused.)
const OPENING_KG   = SEED_DATA.al_rod?.opening_stock_kg ?? 0;
const OPENING_DATE = SEED_DATA.al_rod?.opening_date ?? '—';
const SEED_THROUGH = SEED_DATA.al_rod?.last_real_date ?? null;

// The sheet's daily rows, in the same shape as al_rod_entries (see alRodSeedRows)
const SEED_ROWS = alRodSeedRows(SEED_DATA.al_rod);

// What the rod was drawn into. Receipts and dispatches are always plain rod.
const DRAWN_INTO = ['LV BARE', 'HV Bare Wire'];
const titleCase = s => s.charAt(0).toUpperCase() + s.slice(1);

// entry_type values are stored lowercase to satisfy the al_rod_entries CHECK constraint.
const ROD_ACTIONS = [
  { value: 'receipt',     label: 'Rod received',        icon: ArrowDownToLine, description: 'A delivery of aluminium rod came in' },
  { value: 'consumption', label: 'Rod drawn into wire', icon: Cable,           description: 'Rod used to make LV or HV bare wire' },
  { value: 'dispatch',    label: 'Rod sent out',        icon: ArrowUpFromLine, description: 'Rod sent out of the factory' },
];


export default function AlRodTracker() {
  const { user, tenant } = useAuth();
  const toast = useToast();
  const [entries, setEntries]   = useState([]);   // live rows from al_rod_entries
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState(() => ({
    entry_type: 'receipt',
    wire_type:  recall('alrod.wire', 'LV BARE'),
    kva_rating: '',
    date:       todayISO(),
    quantity_kg: '',
    notes:      '',
  }));
  const set = patch => { setFormError(''); setFormData(f => ({ ...f, ...patch })); };

  useEffect(() => { fetchEntries(); }, []);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('al_rod_entries')
        .select('*')
        .order('date', { ascending: true });
      if (!error) setEntries(data || []);
    } catch { setEntries([]); }
    finally { setLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const kg = parseFloat(formData.quantity_kg);
    if (!formData.date) return setFormError('Choose the date.');
    if (!(kg > 0)) return setFormError('Type the weight in kg (more than zero).');
    // RLS on al_rod_entries checks tenant_id = current_tenant_id(); without it every save is refused.
    if (!tenant?.id) return setFormError('Your login is not linked to the company yet. Sign out and back in, or ask your admin.');
    const isUse = formData.entry_type === 'consumption';
    setSaving(true);
    try {
      const { error } = await supabase.from('al_rod_entries').insert([{
        tenant_id:   tenant.id,
        entry_type:  formData.entry_type,
        wire_type:   isUse ? formData.wire_type : 'Raw Rod',
        kva_rating:  isUse && formData.kva_rating ? parseInt(formData.kva_rating) : null,
        date:        formData.date,
        quantity_kg: kg,
        notes:       formData.notes,
        created_by:  user?.id,
      }]);
      if (error) throw error;
      if (isUse) remember('alrod.wire', formData.wire_type);
      const what = ROD_ACTIONS.find(a => a.value === formData.entry_type)?.label.toLowerCase();
      toast.success(`Saved: ${kg} kg ${what} on ${friendlyDate(formData.date)}.`);
      setFormData(f => ({ ...f, quantity_kg: '', notes: '' }));
      fetchEntries();
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  // ── Rod stock:  stock[n] = stock[n-1] + receipt[n] - consumption[n] - dispatch[n] ──
  // Sheet rows first, then anything keyed in the app, in date order. No dedupe: the sheet's
  // Al rod history was never loaded into the database, so a live row is always an addition.
  // App rows dated on or before the opening are already inside the opening stock (or are
  // leftovers of the old 2025 import), so they are left out and counted instead.
  const liveRows = useMemo(() => entries.filter(e => String(e.date) > OPENING_DATE), [entries]);
  const ignoredCount = entries.length - liveRows.length;
  const wireEntries = useMemo(() => {
    const merged = [...SEED_ROWS, ...liveRows].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return computeAlRodRunningBalance(merged, OPENING_KG);
  }, [liveRows]);

  const kpis = useMemo(() => {
    let received = 0, consumed = 0, dispatched = 0;
    wireEntries.forEach(e => {
      const t = String(e.entry_type || '').toLowerCase();
      if (t === 'receipt')     received   += e.quantity_kg || 0;
      if (t === 'consumption') consumed   += e.quantity_kg || 0;
      if (t === 'dispatch')    dispatched += e.quantity_kg || 0;
    });
    return { received, consumed, dispatched, stock: OPENING_KG + received - consumed - dispatched };
  }, [wireEntries]);

  // Trend chart data
  const chartData = useMemo(() => {
    const recent = wireEntries.slice(-30);
    return {
      labels: recent.map(e => e.date),
      datasets: [{
        label: 'Rod stock (kg)',
        data:   recent.map(e => +(e.runningBalance || 0).toFixed(2)),
        borderColor: '#00d4aa',
        backgroundColor: 'rgba(0,212,170,0.12)',
        tension: 0.4,
        pointRadius: 3,
        fill: true,
      }],
    };
  }, [wireEntries]);

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `${ctx.raw} kg` } } },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#888', maxTicksLimit: 10 } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#888' } },
    },
  };

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Layers size={24} color="var(--color-primary)" /> Aluminium Rod Tracker
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Running stock balance · Formula: stock = opening + receipts − consumption − dispatch
          </p>
        </div>
      </div>

      <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: '0 0 1.25rem' }}>
        Opening <strong style={{ color: 'var(--color-text)' }}>{OPENING_KG} kg</strong> on {OPENING_DATE}
        {SEED_THROUGH && <> · {SEED_ROWS.length} movements from the sheet through <strong style={{ color: 'var(--color-text)' }}>{SEED_THROUGH}</strong></>}
        {liveRows.length > 0 && <> · {liveRows.length} entered here</>}
        {ignoredCount > 0 && <span style={{ color: 'var(--color-warning)' }}> · {ignoredCount} older row{ignoredCount === 1 ? '' : 's'} (on or before {OPENING_DATE}) left out</span>}
      </p>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <KPICard title="Total Received"  value={`${kpis.received.toFixed(1)} kg`}   icon={ArrowDownToLine} color="success"  loading={loading} />
        <KPICard title="Total Consumed"  value={`${kpis.consumed.toFixed(1)} kg`}   icon={Activity}        color="warning"  loading={loading} />
        <KPICard title="Dispatched"      value={`${kpis.dispatched.toFixed(1)} kg`} icon={ArrowUpFromLine} color="danger"   loading={loading} />
        <KPICard title="Current Stock"   value={`${kpis.stock.toFixed(1)} kg`}      icon={Layers}          color="primary"  loading={loading} />
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>

        {/* Chart */}
        <div className="card" style={{ flex: 2 }}>
          <div className="card-header"><h3 style={{ fontWeight: 600, margin: 0 }}>Rod Stock Trend</h3></div>
          <div style={{ padding: '1rem', height: '220px' }}>
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* Add Entry form */}
        <div className="card" style={{ flex: 1, minWidth: '340px' }}>
          <div className="card-header"><h3 style={{ fontWeight: 600, margin: 0 }}>Add a rod movement</h3></div>
          <div className="card-body">
            <form onSubmit={handleSave} className="fk-form" noValidate>
              <Step n={1} title="What happened?">
                <ChoiceCards options={ROD_ACTIONS} value={formData.entry_type} onChange={v => set({ entry_type: v })} ariaLabel="What happened" />
              </Step>

              {formData.entry_type === 'consumption' && (
                <Step n={2} title="Drawn into">
                  <ChoiceChips options={DRAWN_INTO} value={formData.wire_type} onChange={v => set({ wire_type: v })} ariaLabel="Drawn into" />
                  <Field label="For which kVA?" optional>
                    <ChoiceChips small allowNone options={KVA_RATINGS.map(k => ({ value: String(k), label: `${k}` }))}
                      value={formData.kva_rating} onChange={v => set({ kva_rating: v })} ariaLabel="kVA" />
                  </Field>
                </Step>
              )}

              <Step n={formData.entry_type === 'consumption' ? 3 : 2} title="Which day?">
                <DateQuick value={formData.date} onChange={v => set({ date: v })} />
              </Step>

              <Step n={formData.entry_type === 'consumption' ? 4 : 3} title="How much?">
                <NumberInput large unit="kg" value={formData.quantity_kg} onChange={v => set({ quantity_kg: v })} aria-label="Weight in kg" />
                {parseFloat(formData.quantity_kg) > 0 && !loading && (() => {
                  const kg = parseFloat(formData.quantity_kg);
                  const after = kpis.stock + (formData.entry_type === 'receipt' ? kg : -kg);
                  return (
                    <FormMessage tone={after < 0 ? 'warn' : 'info'}>
                      Rod stock after this: <strong>{after.toFixed(1)} kg</strong> (now {kpis.stock.toFixed(1)} kg)
                      {after < 0 && <> — that is below zero. Check the weight, or record the rod received first.</>}
                    </FormMessage>
                  );
                })()}
              </Step>

              <MoreDetails filled={formData.notes ? 1 : 0}>
                <Field label="Note" hint="Challan number, supplier, anything useful later" htmlFor="rod-note">
                  <input id="rod-note" type="text" className="input" value={formData.notes} onChange={e => set({ notes: e.target.value })} />
                </Field>
              </MoreDetails>

              <FormActions error={formError} saving={saving} saveLabel="Save" />
            </form>
          </div>
        </div>
      </div>

      {/* Running balance table */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h3 style={{ fontWeight: 600, margin: 0 }}>Running Balance — Aluminium Rod</h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{wireEntries.length} entries</span>
        </div>
        <div style={{ overflowX: 'auto', maxHeight: '380px', overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 3 }}>
              <tr>
                {['Date', 'Type', 'Wire', 'kVA', 'Qty (kg)', 'Running Balance', 'Notes'].map(h => (
                  <th key={h} style={{ padding: '0.65rem 1rem', textAlign: h === 'Qty (kg)' || h === 'Running Balance' ? 'right' : 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {wireEntries.slice().reverse().map((e, i) => {
                const t         = String(e.entry_type || '').toLowerCase();
                const typeColor = t === 'receipt' ? 'var(--color-success)' : t === 'consumption' ? 'var(--color-warning)' : 'var(--color-danger)';
                const typeBg    = t === 'receipt' ? 'rgba(0,212,170,0.1)' : t === 'consumption' ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)';
                return (
                  <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.5rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>{e.date}</td>
                    <td style={{ padding: '0.5rem 1rem' }}>
                      <span style={{ display: 'inline-block', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-md)', background: typeBg, color: typeColor, fontWeight: 600, fontSize: '0.75rem' }}>
                        {titleCase(String(e.entry_type || ''))}
                      </span>
                    </td>
                    <td style={{ padding: '0.5rem 1rem', color: 'var(--color-text-secondary)', fontSize: '0.8rem' }}>
                      {String(e.entry_type || '').toLowerCase() === 'consumption' ? (e.wire_type || '—') : '—'}
                    </td>
                    <td style={{ padding: '0.5rem 1rem', color: 'var(--color-text-muted)' }}>{e.kva_rating || '—'}</td>
                    <td style={{ padding: '0.5rem 1rem', textAlign: 'right', fontWeight: 600 }}>{(e.quantity_kg || 0).toFixed(2)}</td>
                    <td style={{ padding: '0.5rem 1rem', textAlign: 'right' }}>
                      <span style={{ fontWeight: 700, color: (e.runningBalance || 0) < 500 ? 'var(--color-warning)' : 'var(--color-primary)' }}>
                        {(e.runningBalance || 0).toFixed(2)}
                      </span>
                    </td>
                    <td style={{ padding: '0.5rem 1rem', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>{e.notes || '—'}</td>
                  </tr>
                );
              })}
              {wireEntries.length === 0 && (
                <tr><td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                  No entries yet — opening balance: {OPENING_KG} kg
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
