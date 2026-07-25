import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { ClipboardCheck, ShieldCheck, Truck, Plus, Save, X } from 'lucide-react';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement,
} from 'chart.js';
import { calcPassRate } from '../../lib/formulaEngine';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

const DISCOMS = ['PGVCL', 'MGVCL', 'UGVCL', 'DGVCL', 'BESCOM', 'HESCOM', 'Other'];
const KVA_RATINGS = [10, 16, 25, 63, 100];

export default function Inspection() {
  const { tenant } = useAuth();
  const [activeTab, setActiveTab]     = useState('results');
  const [inspections, setInspections] = useState([]);
  const [icRecords, setIcRecords]     = useState([]);
  const [dispatches, setDispatches]   = useState([]);
  const [loading, setLoading]         = useState(false);
  const [showForm, setShowForm]       = useState(false);

  const [inspForm, setInspForm] = useState({
    date: new Date().toISOString().split('T')[0],
    discom: 'PGVCL',
    kva: '63',
    qty_offered: '',
    qty_good: '',
    qty_ng: '',
    notes: '',
  });

  const [icForm, setIcForm] = useState({
    date: new Date().toISOString().split('T')[0],
    discom: 'PGVCL',
    kva: '63',
    ic_number: '',
    qty_ok: '',
    qty_out: '',
    notes: '',
  });

  const [dispForm, setDispForm] = useState({
    date: new Date().toISOString().split('T')[0],
    vendor: '',
    kva: '63',
    sets_dispatched: '',
    notes: '',
  });

  useEffect(() => {
    if (tenant?.id) fetchAll();
  }, [tenant]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [{ data: insp }, { data: ic }, { data: disp }] = await Promise.all([
        supabase.from('inspections').select('*').eq('tenant_id', tenant.id).order('date', { ascending: false }),
        supabase.from('ic_certificates').select('*').eq('tenant_id', tenant.id).order('date', { ascending: false }),
        supabase.from('dispatches').select('*').eq('tenant_id', tenant.id).order('date', { ascending: false }),
      ]);
      setInspections(insp || []);
      setIcRecords(ic || []);
      setDispatches(disp || []);
    } catch {
      // Tables may not exist yet — graceful degradation
      setInspections([]);
      setIcRecords([]);
      setDispatches([]);
    }
    setLoading(false);
  };

  // ── Formula: pass rate = (good / offered) * 100 ─────────────────────────────
  const passStats = useMemo(() => {
    const totalOffered = inspections.reduce((s, i) => s + (i.qty_offered || 0), 0);
    const totalGood    = inspections.reduce((s, i) => s + (i.qty_good || 0), 0);
    const totalNG      = inspections.reduce((s, i) => s + (i.qty_ng || 0), 0);
    const passRate     = calcPassRate(totalGood, totalOffered);
    return { totalOffered, totalGood, totalNG, passRate };
  }, [inspections]);

  // ── kVA-wise pass rate for bar chart ──────────────────────────────────────
  const kvaPassData = useMemo(() => {
    return KVA_RATINGS.map(kva => {
      const rows    = inspections.filter(i => parseInt(i.kva) === kva);
      const offered = rows.reduce((s, i) => s + (i.qty_offered || 0), 0);
      const good    = rows.reduce((s, i) => s + (i.qty_good || 0), 0);
      return { kva, passRate: calcPassRate(good, offered), total: offered };
    });
  }, [inspections]);

  const donutData = {
    labels: ['Good (Pass)', 'NG (Fail)'],
    datasets: [{ data: [passStats.totalGood, passStats.totalNG], backgroundColor: ['#00d4aa', '#ef4444'], borderWidth: 0 }],
  };

  const barData = {
    labels: kvaPassData.map(d => `${d.kva} kVA`),
    datasets: [{
      label: 'Pass Rate %',
      data: kvaPassData.map(d => +d.passRate.toFixed(1)),
      backgroundColor: kvaPassData.map(d => d.passRate >= 95 ? 'rgba(0,212,170,0.6)' : d.passRate >= 80 ? 'rgba(245,158,11,0.6)' : 'rgba(239,68,68,0.6)'),
      borderRadius: 4,
    }],
  };

  const barOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#888', callback: v => v + '%' } },
      x: { grid: { display: false }, ticks: { color: '#888' } },
    },
  };

  const handleSaveInsp = async (e) => {
    e.preventDefault();
    const ng = parseInt(inspForm.qty_offered) - parseInt(inspForm.qty_good);
    const { error } = await supabase.from('inspections').insert([{
      tenant_id:   tenant.id,
      date:        inspForm.date,
      discom:      inspForm.discom,
      kva:         parseInt(inspForm.kva),
      qty_offered: parseInt(inspForm.qty_offered),
      qty_good:    parseInt(inspForm.qty_good),
      qty_ng:      isNaN(ng) ? parseInt(inspForm.qty_ng || 0) : ng,
      pass_rate:   calcPassRate(parseInt(inspForm.qty_good), parseInt(inspForm.qty_offered)),
      notes:       inspForm.notes,
    }]);
    if (!error) { setShowForm(false); fetchAll(); }
    else alert('Save error: ' + error.message);
  };

  const handleSaveIC = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('ic_certificates').insert([{
      tenant_id:  tenant.id,
      date:       icForm.date,
      discom:     icForm.discom,
      kva:        parseInt(icForm.kva),
      ic_number:  icForm.ic_number,
      qty_ok:     parseInt(icForm.qty_ok),
      qty_out:    parseInt(icForm.qty_out || 0),
      notes:      icForm.notes,
    }]);
    if (!error) { setShowForm(false); fetchAll(); }
    else alert('Save error: ' + error.message);
  };

  const handleSaveDisp = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('dispatches').insert([{
      tenant_id:       tenant.id,
      date:            dispForm.date,
      vendor:          dispForm.vendor,
      kva:             parseInt(dispForm.kva),
      sets_dispatched: parseInt(dispForm.sets_dispatched),
      notes:           dispForm.notes,
    }]);
    if (!error) { setShowForm(false); fetchAll(); }
    else alert('Save error: ' + error.message);
  };

  const tabStyle = (t) => ({
    paddingBottom: '0.6rem', paddingInline: '1rem', cursor: 'pointer',
    fontWeight: 500, border: 'none', background: 'transparent', fontFamily: 'inherit',
    borderBottom: activeTab === t ? '2px solid var(--color-primary)' : '2px solid transparent',
    color: activeTab === t ? 'var(--color-primary)' : 'var(--color-text-muted)',
    transition: 'all 0.15s',
  });

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={24} color="var(--color-primary)" /> Inspection & Dispatch
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Formula: Pass Rate = Good ÷ Offered × 100
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Add Record
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--color-border)', marginBottom: '1.5rem' }}>
        <button style={tabStyle('results')} onClick={() => setActiveTab('results')}><ClipboardCheck size={15} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />Inspection Results</button>
        <button style={tabStyle('ic')} onClick={() => setActiveTab('ic')}><ShieldCheck size={15} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />IC Certificates</button>
        <button style={tabStyle('dispatches')} onClick={() => setActiveTab('dispatches')}><Truck size={15} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />Vendor Dispatches</button>
      </div>

      {/* ── Inspection Results ── */}
      {activeTab === 'results' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem' }}>
          <div className="card">
            <div className="card-header"><h3 style={{ fontWeight: 600, margin: 0 }}>Inspection Records</h3></div>
            <div style={{ overflowX: 'auto', maxHeight: '55vh', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead style={{ position: 'sticky', top: 0 }}>
                  <tr>
                    {['Date', 'DISCOM', 'kVA', 'Offered', 'Good', 'NG', 'Pass Rate', 'Notes'].map(h => (
                      <th key={h} style={{ padding: '0.65rem 1rem', textAlign: h === 'Date' || h === 'DISCOM' || h === 'Notes' ? 'left' : 'right', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {inspections.map((i, idx) => {
                    const pr = calcPassRate(i.qty_good, i.qty_offered);
                    const prColor = pr >= 95 ? 'var(--color-success)' : pr >= 80 ? 'var(--color-warning)' : 'var(--color-danger)';
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td style={{ padding: '0.55rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>{i.date}</td>
                        <td style={{ padding: '0.55rem 1rem', fontWeight: 600 }}>{i.discom}</td>
                        <td style={{ padding: '0.55rem 1rem', textAlign: 'right' }}>{i.kva}</td>
                        <td style={{ padding: '0.55rem 1rem', textAlign: 'right' }}>{i.qty_offered}</td>
                        <td style={{ padding: '0.55rem 1rem', textAlign: 'right', color: 'var(--color-success)', fontWeight: 700 }}>{i.qty_good}</td>
                        <td style={{ padding: '0.55rem 1rem', textAlign: 'right', color: 'var(--color-danger)', fontWeight: 700 }}>{i.qty_ng}</td>
                        <td style={{ padding: '0.55rem 1rem', textAlign: 'right' }}>
                          <span style={{ fontWeight: 700, color: prColor }}>{pr.toFixed(1)}%</span>
                        </td>
                        <td style={{ padding: '0.55rem 1rem', color: 'var(--color-text-muted)', fontSize: '0.78rem', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{i.notes || '—'}</td>
                      </tr>
                    );
                  })}
                  {inspections.length === 0 && (
                    <tr><td colSpan={8} style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No inspection records yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: charts */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card" style={{ padding: '1rem' }}>
              <h3 style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.75rem' }}>Pass Rate Summary</h3>
              <div style={{ width: '160px', height: '160px', margin: '0 auto' }}>
                <Doughnut data={donutData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--color-text-muted)' }}>Total Offered:</span><span style={{ fontWeight: 700 }}>{passStats.totalOffered}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--color-text-muted)' }}>Passed:</span><span style={{ fontWeight: 700, color: 'var(--color-success)' }}>{passStats.totalGood} ({passStats.passRate.toFixed(1)}%)</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--color-text-muted)' }}>Failed:</span><span style={{ fontWeight: 700, color: 'var(--color-danger)' }}>{passStats.totalNG} ({(100 - passStats.passRate).toFixed(1)}%)</span></div>
              </div>
            </div>
            <div className="card" style={{ padding: '1rem' }}>
              <h3 style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '0.75rem' }}>Pass Rate by kVA</h3>
              <div style={{ height: '140px' }}>
                <Bar data={barData} options={barOptions} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── IC Certificates ── */}
      {activeTab === 'ic' && (
        <div className="card">
          <div className="card-header"><h3 style={{ fontWeight: 600, margin: 0 }}>Inspection Certificates</h3></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  {['Date', 'IC Number', 'DISCOM', 'kVA', 'Qty OK', 'Qty Out', 'Notes'].map(h => (
                    <th key={h} style={{ padding: '0.65rem 1rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {icRecords.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.55rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>{r.date}</td>
                    <td style={{ padding: '0.55rem 1rem', fontWeight: 600, color: 'var(--color-primary)' }}>{r.ic_number}</td>
                    <td style={{ padding: '0.55rem 1rem' }}>{r.discom}</td>
                    <td style={{ padding: '0.55rem 1rem' }}>{r.kva}</td>
                    <td style={{ padding: '0.55rem 1rem', color: 'var(--color-success)', fontWeight: 600 }}>{r.qty_ok}</td>
                    <td style={{ padding: '0.55rem 1rem', color: 'var(--color-danger)' }}>{r.qty_out || 0}</td>
                    <td style={{ padding: '0.55rem 1rem', color: 'var(--color-text-muted)', fontSize: '0.78rem' }}>{r.notes || '—'}</td>
                  </tr>
                ))}
                {icRecords.length === 0 && (
                  <tr><td colSpan={7} style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No IC records yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Vendor Dispatches ── */}
      {activeTab === 'dispatches' && (
        <div className="card">
          <div className="card-header"><h3 style={{ fontWeight: 600, margin: 0 }}>Vendor Dispatches</h3></div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  {['Date', 'Vendor', 'kVA', 'Sets Dispatched', 'Notes'].map(h => (
                    <th key={h} style={{ padding: '0.65rem 1rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dispatches.map((d, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '0.55rem 1rem', fontFamily: 'monospace', fontSize: '0.8rem' }}>{d.date}</td>
                    <td style={{ padding: '0.55rem 1rem', fontWeight: 600 }}>{d.vendor}</td>
                    <td style={{ padding: '0.55rem 1rem' }}>{d.kva}</td>
                    <td style={{ padding: '0.55rem 1rem', color: 'var(--color-primary)', fontWeight: 700 }}>{d.sets_dispatched}</td>
                    <td style={{ padding: '0.55rem 1rem', color: 'var(--color-text-muted)', fontSize: '0.78rem' }}>{d.notes || '—'}</td>
                  </tr>
                ))}
                {dispatches.length === 0 && (
                  <tr><td colSpan={5} style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No dispatch records yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Add Record Modal ── */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div className="card" style={{ width: '480px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="card-header">
              <h3 style={{ fontWeight: 600, margin: 0 }}>
                {activeTab === 'results' ? 'Add Inspection Result' : activeTab === 'ic' ? 'Add IC Certificate' : 'Add Vendor Dispatch'}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}><X size={18} /></button>
            </div>
            <div className="card-body">
              {activeTab === 'results' && (
                <form onSubmit={handleSaveInsp} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group"><label className="label">Date</label><input type="date" className="input" value={inspForm.date} onChange={e => setInspForm(p => ({...p, date: e.target.value}))} required /></div>
                    <div className="form-group"><label className="label">DISCOM</label><select className="select" value={inspForm.discom} onChange={e => setInspForm(p => ({...p, discom: e.target.value}))}>{DISCOMS.map(d => <option key={d}>{d}</option>)}</select></div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group"><label className="label">kVA</label><select className="select" value={inspForm.kva} onChange={e => setInspForm(p => ({...p, kva: e.target.value}))}>{KVA_RATINGS.map(k => <option key={k} value={k}>{k}</option>)}</select></div>
                    <div className="form-group"><label className="label">Offered</label><input type="number" min="0" className="input" value={inspForm.qty_offered} onChange={e => setInspForm(p => ({...p, qty_offered: e.target.value}))} required /></div>
                    <div className="form-group"><label className="label">Good</label><input type="number" min="0" className="input" value={inspForm.qty_good} onChange={e => setInspForm(p => ({...p, qty_good: e.target.value}))} required /></div>
                  </div>
                  {inspForm.qty_offered && inspForm.qty_good && (
                    <div style={{ background: 'rgba(0,212,170,0.08)', border: '1px solid rgba(0,212,170,0.2)', borderRadius: 'var(--radius-md)', padding: '0.65rem', fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Pass Rate:</span>
                      <strong style={{ color: 'var(--color-success)' }}>{calcPassRate(parseInt(inspForm.qty_good), parseInt(inspForm.qty_offered)).toFixed(1)}%</strong>
                    </div>
                  )}
                  <div className="form-group"><label className="label">Notes</label><input type="text" className="input" value={inspForm.notes} onChange={e => setInspForm(p => ({...p, notes: e.target.value}))} /></div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}><Save size={16} /> Save</button>
                  </div>
                </form>
              )}
              {activeTab === 'ic' && (
                <form onSubmit={handleSaveIC} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group"><label className="label">Date</label><input type="date" className="input" value={icForm.date} onChange={e => setIcForm(p => ({...p, date: e.target.value}))} required /></div>
                    <div className="form-group"><label className="label">IC Number</label><input type="text" className="input" value={icForm.ic_number} onChange={e => setIcForm(p => ({...p, ic_number: e.target.value}))} required /></div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group"><label className="label">DISCOM</label><select className="select" value={icForm.discom} onChange={e => setIcForm(p => ({...p, discom: e.target.value}))}>{DISCOMS.map(d => <option key={d}>{d}</option>)}</select></div>
                    <div className="form-group"><label className="label">kVA</label><select className="select" value={icForm.kva} onChange={e => setIcForm(p => ({...p, kva: e.target.value}))}>{KVA_RATINGS.map(k => <option key={k} value={k}>{k}</option>)}</select></div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group"><label className="label">Qty OK</label><input type="number" min="0" className="input" value={icForm.qty_ok} onChange={e => setIcForm(p => ({...p, qty_ok: e.target.value}))} required /></div>
                    <div className="form-group"><label className="label">Qty Out</label><input type="number" min="0" className="input" value={icForm.qty_out} onChange={e => setIcForm(p => ({...p, qty_out: e.target.value}))} /></div>
                  </div>
                  <div className="form-group"><label className="label">Notes</label><input type="text" className="input" value={icForm.notes} onChange={e => setIcForm(p => ({...p, notes: e.target.value}))} /></div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}><Save size={16} /> Save</button>
                  </div>
                </form>
              )}
              {activeTab === 'dispatches' && (
                <form onSubmit={handleSaveDisp} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group"><label className="label">Date</label><input type="date" className="input" value={dispForm.date} onChange={e => setDispForm(p => ({...p, date: e.target.value}))} required /></div>
                    <div className="form-group"><label className="label">Vendor</label><input type="text" className="input" value={dispForm.vendor} onChange={e => setDispForm(p => ({...p, vendor: e.target.value}))} required /></div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group"><label className="label">kVA</label><select className="select" value={dispForm.kva} onChange={e => setDispForm(p => ({...p, kva: e.target.value}))}>{KVA_RATINGS.map(k => <option key={k} value={k}>{k}</option>)}</select></div>
                    <div className="form-group"><label className="label">Sets Dispatched</label><input type="number" min="1" className="input" value={dispForm.sets_dispatched} onChange={e => setDispForm(p => ({...p, sets_dispatched: e.target.value}))} required /></div>
                  </div>
                  <div className="form-group"><label className="label">Notes</label><input type="text" className="input" value={dispForm.notes} onChange={e => setDispForm(p => ({...p, notes: e.target.value}))} /></div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowForm(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}><Save size={16} /> Save</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
