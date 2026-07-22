import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { ChevronLeft, ChevronRight, Plus, Save, X, Calendar, Factory } from 'lucide-react';

const STAGES = [
  'CORE', 'LV BARE', 'LV DPC', 'LV WINDING', 'HV WIRE SEM',
  'HV WINDING', 'CORE COIL ASSEMBLY', 'MS PLATE (BEND)',
  'MS TANK', 'TANKING', 'DISPATCH'
];

const KVA_RATINGS = [10, 16, 25, 63, 100];

const stageTabStyle = (isActive) => ({
  padding: '0.4rem 0.875rem',
  borderRadius: 'var(--radius-md)',
  fontSize: '0.75rem',
  fontWeight: 500,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  border: 'none',
  fontFamily: 'inherit',
  transition: 'all 0.2s',
  backgroundColor: isActive ? 'var(--color-primary)' : 'var(--color-elevated)',
  color: isActive ? '#fff' : 'var(--color-text-secondary)',
});

export default function ProductionTracker() {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedStage, setSelectedStage] = useState(STAGES[0]);
  const [selectedLine, setSelectedLine] = useState('');
  const [lines, setLines] = useState([]);
  const [entries, setEntries] = useState([]);
  const [wipBalance, setWipBalance] = useState([]);
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    stage: STAGES[0],
    quantities: KVA_RATINGS.reduce((acc, kva) => ({ ...acc, [kva]: '' }), {})
  });

  useEffect(() => { fetchLines(); }, []);

  useEffect(() => {
    if (selectedLine) { fetchEntries(); calculateWIP(); }
  }, [currentDate, selectedLine, selectedStage]);

  const fetchLines = async () => {
    try {
      const { data } = await supabase.from('production_lines').select('*').order('name');
      setLines(data || [{ id: 'chintamani', name: 'Chintamani' }, { id: 'sumesh', name: 'Sumesh Engineers' }]);
      if (data && data.length > 0) setSelectedLine(data[0].id);
    } catch (err) {
      setLines([{ id: 'chintamani', name: 'Chintamani' }, { id: 'sumesh', name: 'Sumesh Engineers' }]);
    }
  };

  const fetchEntries = async () => {
    setLoading(true);
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const start = new Date(year, month, 1).toISOString().split('T')[0];
    const end = new Date(year, month + 1, 0).toISOString().split('T')[0];
    try {
      const { data } = await supabase
        .from('production_entries')
        .select('*')
        .eq('production_line_id', selectedLine)
        .gte('entry_date', start)
        .lte('entry_date', end);
      setEntries(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateWIP = async () => {
    try {
      const { data } = await supabase
        .from('production_entries')
        .select('process_stage_id, kva_rating_id, quantity')
        .eq('production_line_id', selectedLine);
      const wip = STAGES.map(stage => {
        const row = { stage };
        KVA_RATINGS.forEach(kva => {
          const total = (data || [])
            .filter(d => d.stage === stage && d.kva_rating === kva)
            .reduce((s, d) => s + (d.quantity || 0), 0);
          row[kva] = total;
        });
        return row;
      });
      setWipBalance(wip);
    } catch (err) { console.error(err); }
  };

  const handleMonthChange = (delta) => {
    const d = new Date(currentDate);
    d.setMonth(d.getMonth() + delta);
    setCurrentDate(d);
  };

  const handleSaveEntry = async () => {
    setSaving(true);
    try {
      const inserts = Object.entries(formData.quantities)
        .filter(([, qty]) => Number(qty) > 0)
        .map(([kva, qty]) => ({
          production_line_id: selectedLine,
          entry_date: formData.date,
          stage: formData.stage,
          kva_rating: parseInt(kva),
          quantity: parseInt(qty),
          created_by: user?.id
        }));
      if (inserts.length > 0) {
        const { error } = await supabase.from('production_entries').insert(inserts);
        if (error) throw error;
      }
      setShowEntryForm(false);
      setFormData({ ...formData, quantities: KVA_RATINGS.reduce((a, k) => ({ ...a, [k]: '' }), {}) });
      fetchEntries(); calculateWIP();
    } catch (err) {
      alert('Failed to save: ' + err.message);
    } finally { setSaving(false); }
  };

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const today = new Date();

  const getQty = (day, kva) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const entry = entries.find(e => e.entry_date === dateStr && e.kva_rating === kva && e.stage === selectedStage);
    return entry ? entry.quantity : 0;
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Factory size={24} color="var(--color-primary)" /> Production Tracker
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Daily entry and WIP monitoring
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <select className="select" style={{ width: '200px' }} value={selectedLine} onChange={e => setSelectedLine(e.target.value)}>
            {lines.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => setShowEntryForm(true)}>
            <Plus size={18} /> Add Entry
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
        {/* Main Grid */}
        <div className="card" style={{ flex: 1, overflow: 'hidden' }}>
          <div className="card-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '1rem' }}>
            {/* Stage tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {STAGES.map(stage => (
                <button key={stage} style={stageTabStyle(selectedStage === stage)} onClick={() => setSelectedStage(stage)}>
                  {stage}
                </button>
              ))}
            </div>
            {/* Month nav */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => handleMonthChange(-1)}>
                <ChevronLeft size={16} />
              </button>
              <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '140px', justifyContent: 'center' }}>
                <Calendar size={16} color="var(--color-primary)" /> {monthName}
              </span>
              <button className="btn btn-secondary btn-sm" onClick={() => handleMonthChange(1)}>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: '60vh', overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading...</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
                  <tr>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: '60px' }}>Day</th>
                    {KVA_RATINGS.map(kva => (
                      <th key={kva} style={{ padding: '0.75rem 1rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{kva} kVA</th>
                    ))}
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-primary)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {daysArray.map(day => {
                    const isToday = today.getDate() === day && today.getMonth() === currentDate.getMonth() && today.getFullYear() === currentDate.getFullYear();
                    const rowTotal = KVA_RATINGS.reduce((s, kva) => s + getQty(day, kva), 0);
                    return (
                      <tr key={day} style={{ borderBottom: '1px solid var(--color-border)', background: isToday ? 'rgba(108, 99, 255, 0.05)' : 'transparent' }}>
                        <td style={{ padding: '0.6rem 1rem', fontWeight: isToday ? 700 : 400, color: isToday ? 'var(--color-primary)' : 'var(--color-text)' }}>{day}</td>
                        {KVA_RATINGS.map(kva => {
                          const qty = getQty(day, kva);
                          return (
                            <td key={kva} style={{ padding: '0.6rem 1rem', textAlign: 'center' }}>
                              {qty > 0 ? (
                                <span style={{ display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: 'var(--radius-md)', background: 'rgba(108, 99, 255, 0.2)', color: 'var(--color-primary)', fontWeight: 700, minWidth: '36px' }}>
                                  {qty}
                                </span>
                              ) : <span style={{ color: 'var(--color-text-muted)' }}>—</span>}
                            </td>
                          );
                        })}
                        <td style={{ padding: '0.6rem 1rem', textAlign: 'center', fontWeight: 700, color: rowTotal > 0 ? 'var(--color-primary)' : 'var(--color-text-muted)' }}>
                          {rowTotal || '—'}
                        </td>
                      </tr>
                    );
                  })}
                  {/* Column totals */}
                  <tr style={{ borderTop: '2px solid var(--color-border)', background: 'var(--color-elevated)' }}>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-secondary)' }}>Total</td>
                    {KVA_RATINGS.map(kva => {
                      const colTotal = daysArray.reduce((s, day) => s + getQty(day, kva), 0);
                      return (
                        <td key={kva} style={{ padding: '0.75rem 1rem', textAlign: 'center', fontWeight: 700, color: 'var(--color-success)' }}>
                          {colTotal}
                        </td>
                      );
                    })}
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center', fontWeight: 700, color: 'var(--color-success)' }}>
                      {daysArray.reduce((s, d) => s + KVA_RATINGS.reduce((ss, k) => ss + getQty(d, k), 0), 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Entry Form */}
        {showEntryForm && (
          <div className="card" style={{ width: '300px', flexShrink: 0, position: 'sticky', top: '1.5rem' }}>
            <div className="card-header">
              <h3 style={{ fontWeight: 600, margin: 0 }}>Add Entry</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowEntryForm(false)}><X size={18} /></button>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="label">Date</label>
                <input type="date" className="input" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="label">Stage</label>
                <select className="select" value={formData.stage} onChange={e => setFormData({ ...formData, stage: e.target.value })}>
                  {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Quantities by kVA</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                  {KVA_RATINGS.map(kva => (
                    <div key={kva} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ width: '56px', fontSize: '0.75rem', color: 'var(--color-text-secondary)', flexShrink: 0 }}>{kva} kVA</span>
                      <input
                        type="number" min="0" className="input" style={{ flex: 1 }}
                        value={formData.quantities[kva]}
                        onChange={e => setFormData({ ...formData, quantities: { ...formData.quantities, [kva]: e.target.value } })}
                        placeholder="0"
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowEntryForm(false)}>Cancel</button>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSaveEntry} disabled={saving}>
                  <Save size={16} /> {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* WIP Balance */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h3 style={{ fontWeight: 600, margin: 0 }}>WIP Balance (Running Total)</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Stage</th>
                {KVA_RATINGS.map(kva => (
                  <th key={kva} style={{ padding: '0.75rem 1rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>{kva} kVA Stock</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {wipBalance.map((row, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>{row.stage}</td>
                  {KVA_RATINGS.map(kva => {
                    const val = row[kva] || 0;
                    const color = val < 5 ? 'var(--color-warning)' : val < 10 ? 'var(--color-info)' : 'var(--color-success)';
                    const bg = val < 5 ? 'rgba(245,158,11,0.1)' : val < 10 ? 'rgba(59,130,246,0.1)' : 'rgba(0,212,170,0.1)';
                    return (
                      <td key={kva} style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: 'var(--radius-md)', background: bg, color, fontWeight: 700, fontSize: '0.75rem', minWidth: '40px' }}>
                          {val}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
              {wipBalance.length === 0 && (
                <tr><td colSpan={KVA_RATINGS.length + 1} style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No data yet — add production entries to see WIP balance</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
