import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { Line } from 'react-chartjs-2';
import KPICard from '../../components/KPICard';
import { Layers, ArrowDownToLine, ArrowUpFromLine, Activity, Save } from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend,
} from 'chart.js';
import { computeAlRodRunningBalance, KVA_RATINGS } from '../../lib/formulaEngine';
import SEED_DATA from '../../lib/seedData.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

// There is ONE stock on this page: aluminium rod, in kg. Drawing rod into LV or HV bare wire
// is a consumption OF ROD -- the sheet's column P is  prev + received - all LV drawn - all HV
// drawn - dispatched. Wire type and rating on a consumption entry record what the rod became;
// they are not separate stocks. (The sheet's per-rating "drawn to date" counters are not
// carried -- the owner confirmed on 2026-09-10 that they are unused.)
const OPENING_KG   = SEED_DATA.al_rod?.opening_stock_kg ?? 2296;
const OPENING_DATE = '2025-03-31';
const SEED_THROUGH = SEED_DATA.al_rod?.last_real_date ?? null;

// The sheet's daily rows, flattened into the same shape as al_rod_entries so everything
// downstream (KPIs, running balance, chart, table) treats sheet and app entries alike.
const SEED_ROWS = (() => {
  const rows = [];
  (SEED_DATA.al_rod?.entries || []).forEach(d => {
    const base = { date: d.date, notes: 'from sheet', _seed: true };
    if (d.receipt_kg)  rows.push({ ...base, entry_type: 'receipt',  wire_type: 'Raw Rod', kva_rating: null, quantity_kg: d.receipt_kg });
    Object.entries(d.lv_drawn_kg || {}).forEach(([k, kg]) =>
      rows.push({ ...base, entry_type: 'consumption', wire_type: 'LV BARE',      kva_rating: +k, quantity_kg: kg }));
    Object.entries(d.hv_drawn_kg || {}).forEach(([k, kg]) =>
      rows.push({ ...base, entry_type: 'consumption', wire_type: 'HV Bare Wire', kva_rating: +k, quantity_kg: kg }));
    if (d.dispatch_kg) rows.push({ ...base, entry_type: 'dispatch', wire_type: 'Raw Rod', kva_rating: null, quantity_kg: d.dispatch_kg });
  });
  return rows;
})();

const WIRE_TYPES  = ['Raw Rod', 'LV BARE', 'HV Bare Wire'];
// Stored lowercase to satisfy the al_rod_entries CHECK constraint; shown capitalised.
const ENTRY_TYPES = ['receipt', 'consumption', 'dispatch'];
const titleCase = s => s.charAt(0).toUpperCase() + s.slice(1);


export default function AlRodTracker() {
  const [entries, setEntries]   = useState([]);   // live rows from al_rod_entries
  const [loading, setLoading]   = useState(true);
  const [formData, setFormData] = useState({
    entry_type: 'receipt',
    wire_type:  'Raw Rod',
    kva_rating: '',
    date:       new Date().toISOString().split('T')[0],
    quantity_kg: '',
    notes:      '',
  });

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
    try {
      const { error } = await supabase.from('al_rod_entries').insert([{
        entry_type:  formData.entry_type,
        wire_type:   formData.wire_type,
        kva_rating:  formData.kva_rating ? parseInt(formData.kva_rating) : null,
        date:        formData.date,
        quantity_kg: parseFloat(formData.quantity_kg),
        notes:       formData.notes,
      }]);
      if (error) throw error;
      setFormData({ ...formData, quantity_kg: '', notes: '' });
      fetchEntries();
    } catch (err) {
      alert('Failed to save: ' + err.message);
    }
  };

  // ── Rod stock:  stock[n] = stock[n-1] + receipt[n] - consumption[n] - dispatch[n] ──
  // Sheet rows first, then anything keyed in the app, in date order. No dedupe: the sheet's
  // Al rod history was never loaded into the database, so a live row is always an addition.
  const wireEntries = useMemo(() => {
    const merged = [...SEED_ROWS, ...entries].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return computeAlRodRunningBalance(merged, OPENING_KG);
  }, [entries]);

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
        {entries.length > 0 && <> · {entries.length} entered here</>}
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
        <div className="card" style={{ flex: 1, minWidth: '280px' }}>
          <div className="card-header"><h3 style={{ fontWeight: 600, margin: 0 }}>Add Entry</h3></div>
          <div className="card-body">
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <div className="form-group">
                <label className="label">Entry Type</label>
                <select className="select" value={formData.entry_type} onChange={e => setFormData({ ...formData, entry_type: e.target.value })}>
                  {ENTRY_TYPES.map(t => <option key={t} value={t}>{titleCase(t)}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="label">Wire Type</label>
                  <select className="select" value={formData.wire_type} onChange={e => setFormData({ ...formData, wire_type: e.target.value })}>
                    {WIRE_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">kVA</label>
                  <select className="select" value={formData.kva_rating} onChange={e => setFormData({ ...formData, kva_rating: e.target.value })}
                    disabled={formData.entry_type !== 'consumption'}>
                    <option value="">—</option>
                    {KVA_RATINGS.map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="label">Date</label>
                  <input type="date" className="input" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="label">Qty (kg)</label>
                  <input type="number" step="0.01" min="0" className="input" value={formData.quantity_kg} onChange={e => setFormData({ ...formData, quantity_kg: e.target.value })} required />
                </div>
              </div>
              <div className="form-group">
                <label className="label">Notes</label>
                <input type="text" className="input" value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}>
                <Save size={16} /> Save Entry
              </button>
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
