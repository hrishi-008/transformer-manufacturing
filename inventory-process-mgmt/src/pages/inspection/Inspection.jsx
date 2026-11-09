import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { ClipboardCheck, ShieldCheck, Truck, Plus } from 'lucide-react';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement,
} from 'chart.js';
import { calcPassRate, KVA_RATINGS } from '../../lib/formulaEngine';
import Modal from '../../components/Modal';
import { todayISO, friendlyDate } from '../../lib/dates';
import { recall, remember, rememberInList, suggestionsFor } from '../../lib/formMemory';
import {
  Step, Field, ChoiceCards, ChoiceChips, DateQuick, NumberInput, SuggestInput, MoreDetails, FormMessage, FormActions,
} from '../../components/form/FormKit';
import { useToast, friendlyError } from '../../components/form/Toast';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

const DISCOMS = ['PGVCL', 'MGVCL', 'UGVCL', 'DGVCL', 'BESCOM', 'HESCOM', 'Other'];

const RECORD_TYPES = [
  { value: 'results',    label: 'Inspection result', icon: ClipboardCheck, description: 'How many were offered and how many passed' },
  { value: 'ic',         label: 'IC certificate',    icon: ShieldCheck,    description: 'Inspection certificate received from the DISCOM' },
  { value: 'dispatches', label: 'Sent to vendor',    icon: Truck,          description: 'Sets dispatched to a vendor' },
];
const kvaOptions = KVA_RATINGS.map(k => ({ value: String(k), label: `${k}` }));

export default function Inspection() {
  const { tenant } = useAuth();
  const toast = useToast();
  const [recordType, setRecordType] = useState('results');
  const [saving, setSaving]         = useState(false);
  const [formError, setFormError]   = useState('');
  const [activeTab, setActiveTab]     = useState('results');
  const [inspections, setInspections] = useState([]);
  const [icRecords, setIcRecords]     = useState([]);
  const [dispatches, setDispatches]   = useState([]);
  const [loading, setLoading]         = useState(false);
  const [showForm, setShowForm]       = useState(false);

  const [inspForm, setInspForm] = useState({
    date: todayISO(),
    discom: recall('insp.discom', 'PGVCL'),
    kva: recall('insp.kva', '63'),
    qty_offered: '',
    qty_good: '',
    qty_ng: '',
    notes: '',
  });

  const [icForm, setIcForm] = useState({
    date: todayISO(),
    discom: recall('insp.discom', 'PGVCL'),
    kva: recall('insp.kva', '63'),
    ic_number: '',
    qty_ok: '',
    qty_out: '',
    notes: '',
  });

  const [dispForm, setDispForm] = useState({
    date: todayISO(),
    vendor: '',
    kva: recall('insp.kva', '63'),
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

  const openForm = () => { setRecordType(activeTab); setFormError(''); setShowForm(true); };
  const setInsp = patch => { setFormError(''); setInspForm(p => ({ ...p, ...patch })); };
  const setIc   = patch => { setFormError(''); setIcForm(p => ({ ...p, ...patch })); };
  const setDisp = patch => { setFormError(''); setDispForm(p => ({ ...p, ...patch })); };

  // Shared save: check, insert, say what happened, show the tab where the new row lands.
  const save = async (table, row, problem, message, after) => {
    if (problem) { setFormError(problem); return; }
    if (!tenant?.id) { setFormError('Your login is not linked to the company yet. Please tell your admin.'); return; }
    setSaving(true);
    const { error } = await supabase.from(table).insert([{ tenant_id: tenant.id, ...row }]);
    setSaving(false);
    if (error) { setFormError(friendlyError(error)); return; }
    after?.();
    toast.success(message);
    setShowForm(false);
    setActiveTab(recordType);
    fetchAll();
  };

  const offered = parseInt(inspForm.qty_offered);
  const good    = parseInt(inspForm.qty_good);
  const failed  = !isNaN(offered) && !isNaN(good) ? offered - good : null;

  const handleSaveInsp = (e) => {
    e.preventDefault();
    const problem = !inspForm.date ? 'Choose the date.'
      : !(offered > 0) ? 'Type how many were offered for inspection.'
      : isNaN(good) || good < 0 ? 'Type how many passed (0 if none).'
      : good > offered ? 'Passed cannot be more than offered. Please check the numbers.'
      : '';
    save('inspections', {
      date:        inspForm.date,
      discom:      inspForm.discom,
      kva:         parseInt(inspForm.kva),
      qty_offered: offered,
      qty_good:    good,
      qty_ng:      failed ?? parseInt(inspForm.qty_ng || 0),
      pass_rate:   calcPassRate(good, offered),
      notes:       inspForm.notes,
    }, problem, `Saved: ${good} of ${offered} passed (${inspForm.kva} kVA, ${inspForm.discom}) on ${friendlyDate(inspForm.date)}.`, () => {
      remember('insp.discom', inspForm.discom);
      remember('insp.kva', inspForm.kva);
      setInspForm(p => ({ ...p, qty_offered: '', qty_good: '', qty_ng: '', notes: '' }));
    });
  };

  const handleSaveIC = (e) => {
    e.preventDefault();
    const problem = !icForm.date ? 'Choose the date.'
      : !icForm.ic_number.trim() ? 'Type the IC (certificate) number.'
      : !(parseInt(icForm.qty_ok) >= 0) ? 'Type the quantity cleared (Qty OK).'
      : '';
    save('ic_certificates', {
      date:       icForm.date,
      discom:     icForm.discom,
      kva:        parseInt(icForm.kva),
      ic_number:  icForm.ic_number.trim(),
      qty_ok:     parseInt(icForm.qty_ok),
      qty_out:    parseInt(icForm.qty_out || 0),
      notes:      icForm.notes,
    }, problem, `Saved IC ${icForm.ic_number.trim()} for ${icForm.kva} kVA.`, () => {
      remember('insp.discom', icForm.discom);
      remember('insp.kva', icForm.kva);
      setIcForm(p => ({ ...p, ic_number: '', qty_ok: '', qty_out: '', notes: '' }));
    });
  };

  const handleSaveDisp = (e) => {
    e.preventDefault();
    const problem = !dispForm.date ? 'Choose the date.'
      : !dispForm.vendor.trim() ? 'Write which vendor the sets went to.'
      : !(parseInt(dispForm.sets_dispatched) > 0) ? 'Type how many sets were sent.'
      : '';
    save('dispatches', {
      date:            dispForm.date,
      vendor:          dispForm.vendor.trim(),
      kva:             parseInt(dispForm.kva),
      sets_dispatched: parseInt(dispForm.sets_dispatched),
      notes:           dispForm.notes,
    }, problem, `Saved: ${dispForm.sets_dispatched} sets of ${dispForm.kva} kVA sent to ${dispForm.vendor.trim()}.`, () => {
      rememberInList('dispatch.vendors', dispForm.vendor);
      remember('insp.kva', dispForm.kva);
      setDispForm(p => ({ ...p, sets_dispatched: '', notes: '' }));
    });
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
        <button className="btn btn-primary" onClick={openForm}>
          <Plus size={18} /> Add record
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
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        closeOnOverlay={false}
        size="lg"
        title="Add a record"
        bodyClassName="fk-modal-body"
      >
        <div className="fk-form">
          <Step n={1} title="What do you want to record?">
            <ChoiceCards options={RECORD_TYPES} value={recordType} onChange={v => { setRecordType(v); setFormError(''); }} ariaLabel="Record type" />
          </Step>

          {recordType === 'results' && (
            <form onSubmit={handleSaveInsp} className="fk-form" noValidate>
              <Step n={2} title="Which day?"><DateQuick value={inspForm.date} onChange={v => setInsp({ date: v })} /></Step>
              <Step n={3} title="Which DISCOM and kVA?">
                <ChoiceChips options={DISCOMS} value={inspForm.discom} onChange={v => setInsp({ discom: v })} ariaLabel="DISCOM" />
                <ChoiceChips options={kvaOptions} value={inspForm.kva} onChange={v => setInsp({ kva: v })} ariaLabel="kVA" />
              </Step>
              <Step n={4} title="How many?">
                <div className="fk-two">
                  <Field label="Offered for inspection" required htmlFor="ins-off">
                    <NumberInput id="ins-off" large unit="nos" value={inspForm.qty_offered} onChange={v => setInsp({ qty_offered: v })} />
                  </Field>
                  <Field label="Passed" required htmlFor="ins-good">
                    <NumberInput id="ins-good" large unit="nos" value={inspForm.qty_good} onChange={v => setInsp({ qty_good: v })} />
                  </Field>
                </div>
                {failed !== null && offered > 0 && (
                  failed < 0
                    ? <FormMessage tone="warn">Passed is more than offered — please check.</FormMessage>
                    : <FormMessage tone={failed === 0 ? 'success' : 'info'}>
                        Failed: <strong>{failed}</strong> · Pass rate: <strong>{calcPassRate(good, offered).toFixed(1)}%</strong>
                      </FormMessage>
                )}
              </Step>
              <MoreDetails filled={inspForm.notes ? 1 : 0}>
                <Field label="Note" htmlFor="ins-note"><input id="ins-note" type="text" className="input" value={inspForm.notes} onChange={e => setInsp({ notes: e.target.value })} /></Field>
              </MoreDetails>
              <FormActions error={formError} saving={saving} onCancel={() => setShowForm(false)} />
            </form>
          )}

          {recordType === 'ic' && (
            <form onSubmit={handleSaveIC} className="fk-form" noValidate>
              <Step n={2} title="Which day?"><DateQuick value={icForm.date} onChange={v => setIc({ date: v })} /></Step>
              <Step n={3} title="Certificate details">
                <Field label="IC number" required htmlFor="ic-no">
                  <input id="ic-no" type="text" className="input" value={icForm.ic_number} onChange={e => setIc({ ic_number: e.target.value })} placeholder="As printed on the certificate" />
                </Field>
                <ChoiceChips options={DISCOMS} value={icForm.discom} onChange={v => setIc({ discom: v })} ariaLabel="DISCOM" />
                <ChoiceChips options={kvaOptions} value={icForm.kva} onChange={v => setIc({ kva: v })} ariaLabel="kVA" />
              </Step>
              <Step n={4} title="How many?">
                <div className="fk-two">
                  <Field label="Qty OK" required htmlFor="ic-ok">
                    <NumberInput id="ic-ok" large unit="nos" value={icForm.qty_ok} onChange={v => setIc({ qty_ok: v })} />
                  </Field>
                  <Field label="Qty out" optional htmlFor="ic-out">
                    <NumberInput id="ic-out" large unit="nos" value={icForm.qty_out} onChange={v => setIc({ qty_out: v })} placeholder="0" />
                  </Field>
                </div>
              </Step>
              <MoreDetails filled={icForm.notes ? 1 : 0}>
                <Field label="Note" htmlFor="ic-note"><input id="ic-note" type="text" className="input" value={icForm.notes} onChange={e => setIc({ notes: e.target.value })} /></Field>
              </MoreDetails>
              <FormActions error={formError} saving={saving} onCancel={() => setShowForm(false)} />
            </form>
          )}

          {recordType === 'dispatches' && (
            <form onSubmit={handleSaveDisp} className="fk-form" noValidate>
              <Step n={2} title="Which day?"><DateQuick value={dispForm.date} onChange={v => setDisp({ date: v })} /></Step>
              <Step n={3} title="Sent to whom?">
                <SuggestInput value={dispForm.vendor} onChange={v => setDisp({ vendor: v })} placeholder="Vendor name"
                  suggestions={suggestionsFor('dispatch.vendors', dispatches.map(d => d.vendor))} />
              </Step>
              <Step n={4} title="Which kVA, and how many sets?">
                <ChoiceChips options={kvaOptions} value={dispForm.kva} onChange={v => setDisp({ kva: v })} ariaLabel="kVA" />
                <NumberInput large unit="sets" value={dispForm.sets_dispatched} onChange={v => setDisp({ sets_dispatched: v })} aria-label="Sets dispatched" />
              </Step>
              <MoreDetails filled={dispForm.notes ? 1 : 0}>
                <Field label="Note" htmlFor="dp-note"><input id="dp-note" type="text" className="input" value={dispForm.notes} onChange={e => setDisp({ notes: e.target.value })} /></Field>
              </MoreDetails>
              <FormActions error={formError} saving={saving} onCancel={() => setShowForm(false)} />
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
}
