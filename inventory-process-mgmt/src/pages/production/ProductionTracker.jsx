import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import {
  ChevronLeft, ChevronRight, Plus, Save, X, Calendar, Factory,
  TrendingUp, AlertTriangle, CheckCircle, Layers
} from 'lucide-react';
import {
  KVA_RATINGS,
  CHINTAMANI_WIP_STAGES,
  SUMESH_WIP_STAGES,
  CONVERSION_FACTORS,
  computeRunningWIP,
  weightToJobs,
} from '../../lib/formulaEngine';
import SEED_DATA from '../../lib/seedData.js';

// ─── Stage definitions per production line ────────────────────────────────────

const CHINTAMANI_INPUT_STAGES = [
  { key: 'CORE',               label: 'CORE' },
  { key: 'LV_BARE',            label: 'LV BARE' },
  { key: 'LV_DPC',             label: 'LV DPC' },
  { key: 'LV_WINDING',         label: 'LV WINDING' },
  { key: 'HV_WIRE_SEM',        label: 'HV WIRE SEM' },
  { key: 'HV_WINDING',         label: 'HV WINDING' },
  { key: 'CORE_COIL_ASSEMBLY', label: 'CORE COIL ASSEMBLY' },
  { key: 'TANKING',            label: 'TANKING' },
  { key: 'DISPATCH',           label: 'DISPATCH' },
  { key: 'CORE_SUMESH',        label: 'CORE → Sumesh' },
  { key: 'LV_DPC_SUMESH',      label: 'LV DPC → Sumesh' },
  { key: 'LV_WDG_SUMESH',      label: 'LV WDG → Sumesh' },
  { key: 'HV_SEM_SUMESH',      label: 'HV SEM → Sumesh' },
  { key: 'HV_WDG_SUMESH',      label: 'HV WDG → Sumesh' },
];

const SUMESH_INPUT_STAGES = [
  { key: 'CORE',       label: 'CORE' },
  { key: 'LV_WINDING', label: 'LV WINDING' },
  { key: 'HV_WINDING', label: 'HV WINDING' },
  { key: 'ASSEMBLY',   label: 'ASSEMBLY' },
  { key: 'TANK',       label: 'TANK' },
  { key: 'TANKING',    label: 'TANKING' },
  { key: 'DISPATCH',   label: 'DISPATCH' },
];

const LINE_CONFIG = {
  Chintamani:        { stages: CHINTAMANI_INPUT_STAGES, wipDefs: CHINTAMANI_WIP_STAGES },
  'Sumesh Engineers': { stages: SUMESH_INPUT_STAGES,    wipDefs: SUMESH_WIP_STAGES },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Display precision is one decimal, so judge sign and zero at that precision too.
// Otherwise a floating-point crumb like -0.004 (from =853.6/10.5-style arithmetic in
// the sheet) renders as "-0.0" in red and reads as a deficit that isn't there.
function displayWIP(val) {
  const r = Math.round((+val || 0) * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
}

function colorForWIP(val) {
  val = displayWIP(val);
  if (val < 0)  return { bg: 'rgba(239,68,68,0.15)',  color: '#ef4444' };
  if (val < 5)  return { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b' };
  if (val < 20) return { bg: 'rgba(59,130,246,0.15)', color: '#3b82f6' };
  return { bg: 'rgba(0,212,170,0.12)', color: '#00d4aa' };
}

const tabStyle = (active) => ({
  padding: '0.35rem 0.75rem',
  borderRadius: 'var(--radius-md)',
  fontSize: '0.72rem',
  fontWeight: 500,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  border: 'none',
  fontFamily: 'inherit',
  transition: 'all 0.15s',
  backgroundColor: active ? 'var(--color-primary)' : 'var(--color-elevated)',
  color: active ? '#fff' : 'var(--color-text-secondary)',
});

// ─── Component ────────────────────────────────────────────────────────────────

export default function ProductionTracker() {
  const { user, tenant } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedStage, setSelectedStage] = useState('CORE');
  const [selectedLineName, setSelectedLineName] = useState('Chintamani');
  const [lines, setLines] = useState([]);
  const [entries, setEntries] = useState([]);        // DB entries for current month
  const [showForm, setShowForm] = useState(false);
  const [activeView, setActiveView] = useState('daily'); // 'daily' | 'wip'
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [receipts, setReceipts] = useState([]);      // vendor purchases for current month
  const [entryMode, setEntryMode] = useState('production'); // 'production' | 'receipt'
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    stage: 'CORE',
    wipKey: 'WIP_JOBS',      // receipt mode: which stock the purchase lands in
    vendor: '',
    notes: '',
    useWeight: false,        // production mode: key kg, let the app derive jobs
    quantities: KVA_RATINGS.reduce((a, k) => ({ ...a, [k]: '' }), {}),
  });

  // Jobs derived from whatever is currently typed, honouring the kg toggle.
  const derivedQty = (kva) => {
    const raw = parseFloat(formData.quantities[kva]);
    if (!raw || raw <= 0) return 0;
    if (entryMode === 'production' && formData.useWeight) {
      const jobs = weightToJobs(formData.stage, Number(kva), raw);
      return jobs === null ? 0 : jobs;
    }
    return raw;
  };
  const factorFor = (kva) => CONVERSION_FACTORS[formData.stage]?.[Number(kva)] ?? null;
  const stageTakesWeight = !!CONVERSION_FACTORS[formData.stage];

  useEffect(() => { fetchLines(); }, []);
  useEffect(() => { if (selectedLineName) fetchEntries(); }, [currentDate, selectedLineName]);

  const fetchLines = async () => {
    try {
      const { data } = await supabase.from('production_lines').select('*').order('name');
      if (data?.length) {
        setLines(data);
        setSelectedLineName(data[0].name);
      } else {
        setLines([{ id: 'ch', name: 'Chintamani' }, { id: 'su', name: 'Sumesh Engineers' }]);
      }
    } catch {
      setLines([{ id: 'ch', name: 'Chintamani' }, { id: 'su', name: 'Sumesh Engineers' }]);
    }
  };

  const fetchEntries = async () => {
    setLoading(true);
    const year  = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const start = fmtDate(year, month, 1);
    const end   = fmtDate(year, month + 1, 0);
    try {
      const { data } = await supabase
        .from('production_entries')
        .select('*')
        .eq('production_line_name', selectedLineName)
        .gte('entry_date', start)
        .lte('entry_date', end);
      setEntries(data || []);
    } catch {
      setEntries([]);
    }
    try {
      const { data } = await supabase
        .from('vendor_receipts')
        .select('*')
        .eq('production_line_name', selectedLineName)
        .gte('receipt_date', start)
        .lte('receipt_date', end);
      setReceipts(data || []);
    } catch {
      setReceipts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const rows = Object.keys(formData.quantities)
        .map(kva => ({ kva, qty: derivedQty(kva) }))
        .filter(r => r.qty > 0);

      if (rows.length === 0) throw new Error('Enter a quantity against at least one rating.');

      // RLS on both tables is WITH CHECK (tenant_id = current_tenant_id()); a row without
      // tenant_id is rejected with an opaque policy error, so fail clearly here instead.
      if (!tenant?.id) throw new Error('Your profile has no workspace (tenant) yet — sign out and back in, or ask an admin.');

      if (entryMode === 'receipt') {
        if (!formData.vendor.trim()) throw new Error('Name the vendor this was bought from.');
        const { error } = await supabase.from('vendor_receipts').insert(
          rows.map(({ kva, qty }) => ({
            tenant_id:    tenant.id,
            production_line_name: selectedLineName,
            receipt_date: formData.date,
            wip_key:      formData.wipKey,
            kva_rating:   parseInt(kva),
            quantity:     qty,
            vendor:       formData.vendor.trim(),
            notes:        formData.notes.trim() || null,
            created_by:   user?.id,
          })));
        if (error) throw error;
      } else {
        const { error } = await supabase.from('production_entries').insert(
          rows.map(({ kva, qty }) => ({
            tenant_id:   tenant.id,
            production_line_name: selectedLineName,
            entry_date:  formData.date,
            stage_key:   formData.stage,
            kva_rating:  parseInt(kva),
            quantity:    qty,
            created_by:  user?.id,
          })));
        if (error) throw error;
      }

      setShowForm(false);
      setFormData({ ...formData, vendor: '', notes: '',
        quantities: KVA_RATINGS.reduce((a, k) => ({ ...a, [k]: '' }), {}) });
      fetchEntries();
    } catch (err) {
      alert('Save failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // ─── Compute WIP from SEED + DB entries ────────────────────────────────────

  const wipData = useMemo(() => {
    const config   = LINE_CONFIG[selectedLineName];
    if (!config) return [];
    const seedLine = selectedLineName === 'Chintamani' ? SEED_DATA.chintamani : SEED_DATA.sumesh;
    const wipDefs  = config.wipDefs;

    // Merge seed entries with live DB entries
    // Group DB entries into same structure as seed: { date, stages: { STAGE_KEY: { kva: qty } } }
    const dbGrouped = {};
    entries.forEach(e => {
      const d = e.entry_date;
      if (!dbGrouped[d]) dbGrouped[d] = { date: d, production_line: selectedLineName, stages: {} };
      if (!dbGrouped[d].stages[e.stage_key]) dbGrouped[d].stages[e.stage_key] = {};
      dbGrouped[d].stages[e.stage_key][String(e.kva_rating)] =
        (dbGrouped[d].stages[e.stage_key][String(e.kva_rating)] || 0) + e.quantity;
    });

    // Combine: seed entries come first (historical), then DB entries that are NOT in seed
    const seedDates = new Set(seedLine.entries.map(e => e.date));
    const liveEntries = Object.values(dbGrouped).filter(e => !seedDates.has(e.date));
    const allEntries  = [...seedLine.entries, ...liveEntries].sort((a, b) => a.date.localeCompare(b.date));

    // Vendor purchases: the ones already in the sheet, plus any keyed in the app.
    const allReceipts = JSON.parse(JSON.stringify(seedLine.vendor_receipts || {}));
    receipts.forEach(r => {
      const d = r.receipt_date;
      if (!allReceipts[d]) allReceipts[d] = {};
      if (!allReceipts[d][r.wip_key]) allReceipts[d][r.wip_key] = {};
      allReceipts[d][r.wip_key][String(r.kva_rating)] =
        (allReceipts[d][r.wip_key][String(r.kva_rating)] || 0) + r.quantity;
    });

    return computeRunningWIP(allEntries, seedLine.opening_balances, wipDefs, allReceipts);
  }, [selectedLineName, entries, receipts]);

  // Latest WIP state (last row)
  const latestWIP = useMemo(() => {
    if (!wipData.length) return null;
    return wipData[wipData.length - 1].wip;
  }, [wipData]);

  // Daily grid helpers
  const year  = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysArray   = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const today       = new Date();
  const monthName   = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const inputStages = LINE_CONFIG[selectedLineName]?.stages ?? CHINTAMANI_INPUT_STAGES;
  const wipDefs     = LINE_CONFIG[selectedLineName]?.wipDefs ?? CHINTAMANI_WIP_STAGES;

  const getQty = (day, kva) => {
    const dateStr = fmtDate(year, month, day);
    const match = entries.find(e => e.entry_date === dateStr && e.stage_key === selectedStage && e.kva_rating === kva);
    return match ? match.quantity : 0;
  };

  const totalJobs = useMemo(() => {
    if (!latestWIP) return KVA_RATINGS.reduce((a, k) => ({ ...a, [k]: 0 }), {});
    const jobsKey = wipDefs.find(w => w.wipKey === 'WIP_JOBS');
    return jobsKey ? latestWIP['WIP_JOBS'] || {} : {};
  }, [latestWIP, wipDefs]);

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Factory size={24} color="var(--color-primary)" /> Production Tracker
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Daily entry · WIP running balance · Prefilled from PRO-DX sheet
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <select
            className="select"
            style={{ width: '200px' }}
            value={selectedLineName}
            onChange={e => { setSelectedLineName(e.target.value); setSelectedStage('CORE'); }}
          >
            {lines.map(l => <option key={l.id || l.name} value={l.name}>{l.name}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={18} /> Add Entry
          </button>
        </div>
      </div>

      {/* JOBS summary KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.75rem', marginBottom: '1.5rem' }}>
        {KVA_RATINGS.map(kva => {
          const jobs = Math.round(totalJobs[kva] || 0);
          const { bg, color } = colorForWIP(jobs);
          const icon = jobs < 5 ? <AlertTriangle size={16} /> : <CheckCircle size={16} />;
          return (
            <div key={kva} className="card" style={{ padding: '0.875rem 1rem', borderLeft: `3px solid ${color}` }}>
              <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{kva} kVA Jobs</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.4rem' }}>
                <span style={{ color }}>{icon}</span>
                <span style={{ fontSize: '1.5rem', fontWeight: 700, color }}>{jobs}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* View toggle */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        {['daily', 'wip'].map(v => (
          <button key={v} style={tabStyle(activeView === v)} onClick={() => setActiveView(v)}>
            {v === 'daily' ? '📅 Daily Input Grid' : '📊 WIP Running Balance'}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>

        {/* Main content */}
        <div className="card" style={{ flex: 1, overflow: 'hidden' }}>

          {/* Stage tabs + month nav */}
          <div className="card-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.75rem' }}>
            {activeView === 'daily' && (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {inputStages.map(s => (
                  <button key={s.key} style={tabStyle(selectedStage === s.key)} onClick={() => setSelectedStage(s.key)}>
                    {s.label}
                  </button>
                ))}
              </div>
            )}
            {activeView === 'wip' && (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {wipDefs.map(w => (
                  <button key={w.wipKey} style={tabStyle(selectedStage === w.wipKey)} onClick={() => setSelectedStage(w.wipKey)}>
                    {w.label}
                  </button>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => { const d = new Date(currentDate); d.setMonth(d.getMonth() - 1); setCurrentDate(d); }}>
                <ChevronLeft size={16} />
              </button>
              <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '140px', justifyContent: 'center' }}>
                <Calendar size={16} color="var(--color-primary)" /> {monthName}
              </span>
              <button className="btn btn-secondary btn-sm" onClick={() => { const d = new Date(currentDate); d.setMonth(d.getMonth() + 1); setCurrentDate(d); }}>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto', maxHeight: '55vh', overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading…</div>
            ) : activeView === 'daily' ? (

              /* ── Daily Grid ── */
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
                  <tr>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', minWidth: '50px' }}>Day</th>
                    {KVA_RATINGS.map(kva => (
                      <th key={kva} style={{ padding: '0.6rem 1rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>{kva} kVA</th>
                    ))}
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-primary)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {daysArray.map(day => {
                    const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                    const rowTotal = KVA_RATINGS.reduce((s, kva) => s + getQty(day, kva), 0);
                    return (
                      <tr key={day} style={{ borderBottom: '1px solid var(--color-border)', background: isToday ? 'rgba(108,99,255,0.06)' : 'transparent' }}>
                        <td style={{ padding: '0.5rem 1rem', fontWeight: isToday ? 700 : 400, color: isToday ? 'var(--color-primary)' : 'var(--color-text)' }}>{day}</td>
                        {KVA_RATINGS.map(kva => {
                          const qty = getQty(day, kva);
                          return (
                            <td key={kva} style={{ padding: '0.5rem 1rem', textAlign: 'center' }}>
                              {qty > 0 ? (
                                <span style={{ display: 'inline-block', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-md)', background: 'rgba(108,99,255,0.18)', color: 'var(--color-primary)', fontWeight: 700, minWidth: '32px' }}>
                                  {Number.isInteger(qty) ? qty : qty.toFixed(2)}
                                </span>
                              ) : <span style={{ color: 'var(--color-text-muted)' }}>—</span>}
                            </td>
                          );
                        })}
                        <td style={{ padding: '0.5rem 1rem', textAlign: 'center', fontWeight: 700, color: rowTotal > 0 ? 'var(--color-primary)' : 'var(--color-text-muted)' }}>
                          {rowTotal > 0 ? (Number.isInteger(rowTotal) ? rowTotal : rowTotal.toFixed(2)) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                  {/* Column totals */}
                  <tr style={{ borderTop: '2px solid var(--color-border)', background: 'var(--color-elevated)' }}>
                    <td style={{ padding: '0.65rem 1rem', fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--color-text-secondary)' }}>Total</td>
                    {KVA_RATINGS.map(kva => {
                      const col = daysArray.reduce((s, d) => s + getQty(d, kva), 0);
                      return <td key={kva} style={{ padding: '0.65rem 1rem', textAlign: 'center', fontWeight: 700, color: 'var(--color-success)' }}>{col > 0 ? (Number.isInteger(col) ? col : col.toFixed(2)) : '—'}</td>;
                    })}
                    <td style={{ padding: '0.65rem 1rem', textAlign: 'center', fontWeight: 700, color: 'var(--color-success)' }}>
                      {(() => { const t = daysArray.reduce((s, d) => s + KVA_RATINGS.reduce((ss, k) => ss + getQty(d, k), 0), 0); return Number.isInteger(t) ? t : t.toFixed(2); })()}
                    </td>
                  </tr>
                </tbody>
              </table>

            ) : (

              /* ── WIP Running Balance table ── */
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
                  <tr>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', minWidth: '90px' }}>Date</th>
                    {KVA_RATINGS.map(kva => (
                      <th key={kva} style={{ padding: '0.6rem 1rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>{kva} kVA</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {wipData.slice(-60).map((row, i) => {
                    const wipRow = row.wip?.[selectedStage.startsWith('WIP_') ? selectedStage : `WIP_${selectedStage}`] || {};
                    const hasData = KVA_RATINGS.some(k => wipRow[k] !== 0);
                    return (
                      <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td style={{ padding: '0.45rem 1rem', color: 'var(--color-text-secondary)', fontFamily: 'monospace', fontSize: '0.78rem' }}>{row.date}</td>
                        {KVA_RATINGS.map(kva => {
                          const val = +(wipRow[kva] || 0);
                          const { bg, color } = colorForWIP(val);
                          return (
                            <td key={kva} style={{ padding: '0.45rem 1rem', textAlign: 'center' }}>
                              {val !== 0 ? (
                                <span style={{ display: 'inline-block', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-md)', background: bg, color, fontWeight: 600, minWidth: '48px', fontSize: '0.8rem' }}>
                                  {Number.isInteger(val) ? val : val.toFixed(1)}
                                </span>
                              ) : <span style={{ color: 'var(--color-text-muted)' }}>—</span>}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Entry Form */}
        {showForm && (
          <div className="card" style={{ width: '300px', flexShrink: 0, position: 'sticky', top: '1.5rem' }}>
            <div className="card-header">
              <h3 style={{ fontWeight: 600, margin: 0 }}>
                {entryMode === 'receipt' ? 'Bought from vendor' : 'Add Entry'}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}><X size={18} /></button>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

              {/* Made here, or bought in? These land in the same stock by different routes. */}
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                {[['production', 'Made here'], ['receipt', 'Bought in']].map(([mode, label]) => (
                  <button
                    key={mode}
                    className={entryMode === mode ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                    style={{ flex: 1 }}
                    onClick={() => setEntryMode(mode)}
                  >{label}</button>
                ))}
              </div>

              <div className="form-group">
                <label className="label">Date</label>
                <input type="date" className="input" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
              </div>

              {entryMode === 'production' ? (
                <div className="form-group">
                  <label className="label">Stage</label>
                  <select className="select" value={formData.stage} onChange={e => setFormData({ ...formData, stage: e.target.value, useWeight: false })}>
                    {inputStages.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label className="label">Goes into stock as</label>
                    <select className="select" value={formData.wipKey} onChange={e => setFormData({ ...formData, wipKey: e.target.value })}>
                      {wipDefs.map(w => <option key={w.wipKey} value={w.wipKey}>{w.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label">Vendor</label>
                    <input type="text" className="input" placeholder="Who it was bought from"
                      value={formData.vendor}
                      onChange={e => setFormData({ ...formData, vendor: e.target.value })} />
                  </div>
                </>
              )}

              {entryMode === 'production' && stageTakesWeight && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem' }}>
                  <input type="checkbox" id="useWeight" checked={formData.useWeight}
                    onChange={e => setFormData({ ...formData, useWeight: e.target.checked })} />
                  <label htmlFor="useWeight" style={{ color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
                    Enter kilograms — work out the jobs for me
                  </label>
                </div>
              )}

              <div>
                <label className="label">
                  {entryMode === 'production' && formData.useWeight ? 'Kilograms by kVA' : 'Quantities by kVA'}
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                  {KVA_RATINGS.map(kva => {
                    const showConv = entryMode === 'production' && formData.useWeight;
                    const factor   = factorFor(kva);
                    const jobs     = derivedQty(kva);
                    return (
                      <div key={kva}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span style={{ width: '56px', fontSize: '0.75rem', color: 'var(--color-text-secondary)', flexShrink: 0 }}>{kva} kVA</span>
                          <input
                            type="number" min="0" step="0.01" className="input" style={{ flex: 1 }}
                            value={formData.quantities[kva]}
                            onChange={e => setFormData({ ...formData, quantities: { ...formData.quantities, [kva]: e.target.value } })}
                            placeholder={showConv ? 'kg' : '0'}
                            disabled={showConv && factor === null}
                          />
                        </div>
                        {showConv && (
                          <div style={{ fontSize: '0.68rem', marginLeft: '68px', marginTop: '0.15rem',
                                        color: factor === null ? 'var(--color-warning)' : 'var(--color-text-muted)' }}>
                            {factor === null
                              ? `no kg-per-job figure known for ${kva} kVA — enter jobs instead`
                              : `÷ ${factor} kg per job = ${jobs ? jobs.toFixed(2) : '0'} jobs`}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {entryMode === 'receipt' && (
                <div className="form-group">
                  <label className="label">Note (optional)</label>
                  <input type="text" className="input" placeholder="Invoice no., lot, anything useful"
                    value={formData.notes}
                    onChange={e => setFormData({ ...formData, notes: e.target.value })} />
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSave} disabled={saving}>
                  <Save size={16} /> {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Current WIP snapshot */}
      {latestWIP && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <h3 style={{ fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={18} color="var(--color-primary)" /> Current WIP Snapshot
              <span style={{ fontSize: '0.7rem', fontWeight: 400, color: 'var(--color-text-muted)', marginLeft: '0.5rem' }}>
                (as of {wipData[wipData.length - 1]?.date})
              </span>
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th style={{ padding: '0.65rem 1rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Stage</th>
                  {KVA_RATINGS.map(kva => (
                    <th key={kva} style={{ padding: '0.65rem 1rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>{kva} kVA</th>
                  ))}
                  <th style={{ padding: '0.65rem 1rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-primary)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {wipDefs.map((w, i) => {
                  const row = latestWIP[w.wipKey] || {};
                  const rowTotal = KVA_RATINGS.reduce((s, k) => s + (row[k] || 0), 0);
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid var(--color-border)', background: w.wipKey === 'WIP_JOBS' ? 'rgba(108,99,255,0.04)' : 'transparent' }}>
                      <td style={{ padding: '0.6rem 1rem', fontWeight: w.wipKey === 'WIP_JOBS' ? 700 : 500, color: w.wipKey === 'WIP_JOBS' ? 'var(--color-primary)' : 'var(--color-text)' }}>
                        {w.label}
                      </td>
                      {KVA_RATINGS.map(kva => {
                        const val = displayWIP(row[kva]);
                        const { bg, color } = colorForWIP(val);
                        return (
                          <td key={kva} style={{ padding: '0.6rem 1rem', textAlign: 'center' }}>
                            <span style={{ display: 'inline-block', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-md)', background: bg, color, fontWeight: 700, fontSize: '0.8rem', minWidth: '44px' }}>
                              {Number.isInteger(val) ? val : val.toFixed(1)}
                            </span>
                          </td>
                        );
                      })}
                      <td style={{ padding: '0.6rem 1rem', textAlign: 'center', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                        {Number.isInteger(rowTotal) ? rowTotal : rowTotal.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
