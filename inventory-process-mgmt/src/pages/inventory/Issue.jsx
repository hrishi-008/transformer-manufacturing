import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { ChevronLeft, ChevronRight, Minus, Calendar, Activity } from 'lucide-react';
import DataTable from '../../components/DataTable';
import { calcClosingBalance, calcAvailableJobs, KVA_RATINGS } from '../../lib/formulaEngine';
import SEED_DATA from '../../lib/seedData.js';
import { todayISO, friendlyDate } from '../../lib/dates';
import { recall, remember, rememberInList } from '../../lib/formMemory';
import {
  Step, Field, ChoiceChips, DateQuick, NumberInput, ItemPicker, MoreDetails, FormMessage, FormActions,
} from '../../components/form/FormKit';
import { useToast, friendlyError } from '../../components/form/Toast';

// kVA ratings — the same list the production tracker uses (stored here as strings)
const KVA_STRINGS = KVA_RATINGS.map(String);
const KVA_RATINGS_ALL = ['ALL', ...KVA_STRINGS];

// ─── kVA requirement per job per item (from Stock Production Register — ISSUE sheet) ───
// These numbers come from the item_kva_requirements analysis.
// Format: { itemName: { kva: reqPerJob } }
// We derive these from seed items; a real implementation would fetch from DB.
const DEFAULT_REQ_PER_JOB = {
  'Nos': 1,
  'Kgs': 5,
  'Mtr': 2,
  'Ltrs': 10,
  'Set': 1,
  'Pairs': 2,
};

const Issue = () => {
  const { tenant } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [currentDate, setCurrentDate]       = useState(new Date());
  const [activeKvaFilter, setActiveKvaFilter] = useState('ALL');
  const [items, setItems]                   = useState([]);
  const [issueEntries, setIssueEntries]     = useState([]);
  const [stockSummary, setStockSummary]     = useState([]);
  const [loading, setLoading]               = useState(true);
  const [formData, setFormData]             = useState({
    item_id:       '',
    kva_rating:    recall('issue.kva', '10'),
    date:          todayISO(),
    quantity:      '',
    job_reference: '',
    notes:         '',
  });

  useEffect(() => {
    if (tenant?.id) fetchData();
  }, [tenant, currentDate]);

  const fetchData = async () => {
    setLoading(true);

    // ── Items: Try DB first, fall back to seed data ──────────────────────────
    let itemsData = [];
    const { data: dbItems } = await supabase
      .from('items')
      .select('*')
      .eq('tenant_id', tenant.id)
      .eq('is_active', true)
      .order('name');

    if (dbItems?.length) {
      itemsData = dbItems;
    } else {
      // Fallback: use seed data items
      itemsData = SEED_DATA.items.map((item, idx) => ({
        id:              `seed-${idx}`,
        tenant_id:       tenant.id,
        name:            item.name,
        description:     item.description,
        unit:            item.unit,
        opening_balance: item.opening_balance,
        category:        item.category,
        sr_no:           item.sr_no,
        is_active:       true,
      }));
    }
    setItems(itemsData);

    // ── Issue entries for current month ──────────────────────────────────────
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString();
    const endOfMonth   = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59).toISOString();
    const { data: issuesData } = await supabase
      .from('issue_entries')
      .select('*, items(name, unit)')
      .eq('tenant_id', tenant.id)
      .gte('date', startOfMonth)
      .lte('date', endOfMonth);
    if (issuesData) setIssueEntries(issuesData);

    // ── Stock summary: closing = opening + inward - issued ───────────────────
    // Formula: calcClosingBalance(opening, totalInward, totalIssued)
    const { data: allInwards } = await supabase.from('inward_entries').select('item_id, quantity').eq('tenant_id', tenant.id);
    const { data: allIssues  } = await supabase.from('issue_entries').select('item_id, quantity').eq('tenant_id', tenant.id);

    const summary = itemsData.map(item => {
      const totalIn  = (allInwards || []).filter(i => i.item_id === item.id).reduce((s, c) => s + (c.quantity || 0), 0);
      const totalOut = (allIssues  || []).filter(i => i.item_id === item.id).reduce((s, c) => s + (c.quantity || 0), 0);

      // Excel formula: closing = opening + inward - issued
      const closing = calcClosingBalance(item.opening_balance, totalIn, totalOut);

      // Excel formula: availableJobs = floor(closing / reqPerJob)
      const reqPerJob = DEFAULT_REQ_PER_JOB[item.unit] || 1;
      const available = calcAvailableJobs(closing, reqPerJob);

      return {
        ...item,
        total_inward:     totalIn,
        total_issued:     totalOut,
        closing_balance:  closing,
        req_per_job:      reqPerJob,
        available_jobs:   available,
      };
    });
    setStockSummary(summary);
    setLoading(false);
  };

  const set = patch => { setFormError(''); setFormData(p => ({ ...p, ...patch })); };
  const selectedItem = items.find(i => String(i.id) === String(formData.item_id));
  const available = stockSummary.find(i => i.id === formData.item_id)?.closing_balance;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.item_id) return setFormError('Choose the item that was issued.');
    if (!formData.date) return setFormError('Choose the date.');
    if (!(parseFloat(formData.quantity) > 0)) return setFormError('Type how much was issued (more than zero).');
    if (String(formData.item_id).startsWith('seed-')) {
      return setFormError('This item list is a preview from the Excel sheet. Add the item in Items Master first, then issue it.');
    }
    setSaving(true);
    const { error } = await supabase.from('issue_entries').insert([{
      tenant_id:     tenant.id,
      item_id:       formData.item_id,
      kva_rating:    formData.kva_rating,
      date:          formData.date,
      quantity:      parseFloat(formData.quantity),
      job_reference: formData.job_reference,
      notes:         formData.notes,
    }]);
    setSaving(false);
    if (error) { setFormError(friendlyError(error)); return; }
    rememberInList('issue.items', formData.item_id);
    remember('issue.kva', formData.kva_rating);
    toast.success(`Saved: ${formData.quantity} ${selectedItem?.unit || ''} of ${selectedItem?.name || 'item'} issued for ${formData.kva_rating} kVA on ${friendlyDate(formData.date)}.`);
    setFormData(p => ({ ...p, item_id: '', quantity: '', job_reference: '', notes: '' }));
    fetchData();
  };

  const changeMonth = (offset) => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  };

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const daysArray   = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const today       = new Date();
  const isCurrentMonth = today.getMonth() === currentDate.getMonth() && today.getFullYear() === currentDate.getFullYear();
  const todayDate   = today.getDate();

  // Grid data filtered by kVA
  const gridData = useMemo(() => {
    const filteredItems = activeKvaFilter === 'ALL' ? items : items.filter(i => !i.applicable_kva || i.applicable_kva === 'ALL' || i.applicable_kva === activeKvaFilter);
    const dataMap = {};
    filteredItems.forEach(item => { dataMap[item.id] = { item, days: {}, total: 0 }; });

    const filteredIssues = activeKvaFilter === 'ALL' ? issueEntries : issueEntries.filter(i => i.kva_rating === activeKvaFilter);
    filteredIssues.forEach(entry => {
      const day = new Date(entry.date).getDate();
      if (dataMap[entry.item_id]) {
        dataMap[entry.item_id].days[day] = (dataMap[entry.item_id].days[day] || 0) + entry.quantity;
        dataMap[entry.item_id].total += entry.quantity;
      }
    });
    return Object.values(dataMap).filter(row => row.total > 0 || items.length < 30);
  }, [items, issueEntries, activeKvaFilter]);

  const summaryColumns = [
    { header: 'SR', accessor: 'sr_no' },
    { header: 'Item Name', accessor: 'name' },
    { header: 'Unit', accessor: 'unit' },
    { header: 'Opening', accessor: row => (row.opening_balance || 0).toFixed(row.unit === 'Nos' ? 0 : 2) },
    { header: 'Inward', accessor: row => row.total_inward.toFixed(row.unit === 'Nos' ? 0 : 2) },
    { header: 'Issued', accessor: row => row.total_issued.toFixed(row.unit === 'Nos' ? 0 : 2) },
    {
      header: 'Closing Balance',
      accessor: row => (
        <span style={{ fontWeight: 700, color: row.closing_balance < 0 ? 'var(--color-danger)' : 'var(--color-primary)' }}>
          {row.closing_balance.toFixed(row.unit === 'Nos' ? 0 : 2)}
        </span>
      )
    },
    { header: 'Req/Job', accessor: 'req_per_job' },
    {
      header: 'Avail. Jobs',
      accessor: row => {
        const v = row.available_jobs;
        const color = v < 5 ? 'var(--color-danger)' : v < 10 ? 'var(--color-warning)' : 'var(--color-success)';
        const bg    = v < 5 ? 'rgba(239,68,68,0.12)' : v < 10 ? 'rgba(245,158,11,0.12)' : 'rgba(0,212,170,0.12)';
        return <span style={{ display: 'inline-block', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-md)', background: bg, color, fontWeight: 700, fontSize: '0.78rem' }}>{v}</span>;
      }
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title" style={{ fontSize: '1.5rem', fontWeight: 700 }}>Material Consumption (Issue)</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Formula: Closing Balance = Opening + Inward − Issued &nbsp;·&nbsp; Available Jobs = ⌊Closing ÷ Req/Job⌋
          </p>
        </div>
      </div>

      {/* kVA filter tabs */}
      <div className="card" style={{ padding: '0.5rem 0.75rem', marginBottom: '1.25rem', display: 'flex', gap: '0.5rem', overflowX: 'auto' }}>
        {KVA_RATINGS_ALL.map(kva => (
          <button
            key={kva}
            onClick={() => setActiveKvaFilter(kva)}
            style={{
              padding: '0.35rem 0.875rem', borderRadius: 'var(--radius-md)', fontWeight: 500,
              fontSize: '0.8rem', cursor: 'pointer', border: 'none', fontFamily: 'inherit', transition: 'all 0.15s', whiteSpace: 'nowrap',
              backgroundColor: activeKvaFilter === kva ? 'var(--color-primary)' : 'var(--color-elevated)',
              color: activeKvaFilter === kva ? '#fff' : 'var(--color-text-secondary)',
            }}
          >
            {kva === 'ALL' ? 'All Ratings' : `${kva} kVA`}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.5rem', alignItems: 'flex-start' }}>

        {/* Monthly grid */}
        <div className="card" style={{ flex: 1, overflow: 'hidden' }}>
          <div className="card-header">
            <h2 style={{ fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={18} color="var(--color-danger)" />
              Monthly Issue Grid {activeKvaFilter !== 'ALL' && `— ${activeKvaFilter} kVA`}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => changeMonth(-1)}><ChevronLeft size={16} /></button>
              <span style={{ fontWeight: 600, minWidth: '120px', textAlign: 'center', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Calendar size={14} color="var(--color-primary)" />
                {currentDate.toLocaleDateString('default', { month: 'short', year: 'numeric' })}
              </span>
              <button className="btn btn-secondary btn-sm" onClick={() => changeMonth(1)}><ChevronRight size={16} /></button>
            </div>
          </div>
          <div style={{ overflowX: 'auto', maxHeight: '50vh', overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading grid…</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', minWidth: 'max-content' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 4 }}>
                  <tr>
                    <th style={{ padding: '0.65rem 1rem', textAlign: 'left', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', position: 'sticky', left: 0, zIndex: 5, minWidth: '180px' }}>Item</th>
                    <th style={{ padding: '0.65rem 0.75rem', textAlign: 'center', background: 'var(--color-elevated)', color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Unit</th>
                    {daysArray.map(day => (
                      <th key={day} style={{ padding: '0.55rem 0.4rem', textAlign: 'center', background: isCurrentMonth && day === todayDate ? 'rgba(108,99,255,0.2)' : 'var(--color-elevated)', color: isCurrentMonth && day === todayDate ? 'var(--color-primary)' : 'var(--color-text-muted)', fontSize: '0.7rem', minWidth: '32px' }}>{day}</th>
                    ))}
                    <th style={{ padding: '0.65rem 0.75rem', textAlign: 'right', background: 'var(--color-elevated)', color: 'var(--color-danger)', fontSize: '0.7rem', textTransform: 'uppercase' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {gridData.map(row => (
                    <tr key={row.item.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '0.5rem 1rem', position: 'sticky', left: 0, background: 'var(--color-bg)', fontWeight: 500, maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={row.item.name}>{row.item.name}</td>
                      <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>{row.item.unit}</td>
                      {daysArray.map(day => {
                        const qty = row.days[day];
                        return (
                          <td key={day} style={{ padding: '0.4rem 0.25rem', textAlign: 'center', background: isCurrentMonth && day === todayDate ? 'rgba(108,99,255,0.04)' : 'transparent' }}>
                            {qty ? <span style={{ color: 'var(--color-danger)', fontWeight: 600, fontSize: '0.78rem' }}>{qty}</span> : <span style={{ color: 'rgba(255,255,255,0.1)' }}>·</span>}
                          </td>
                        );
                      })}
                      <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', fontWeight: 700, color: row.total > 0 ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>{row.total || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Issue form */}
        <div className="card" style={{ width: '380px', flexShrink: 0 }}>
          <div className="card-header">
            <h2 style={{ fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.05rem' }}>
              <Minus size={18} color="var(--color-danger)" /> Material issued
            </h2>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit} className="fk-form" noValidate>
              <Step n={1} title="Which item?">
                <ItemPicker items={items} value={formData.item_id} onChange={v => set({ item_id: v })}
                  recentIds={recall('issue.items', [])}
                  extra={it => {
                    const bal = stockSummary.find(x => x.id === it.id)?.closing_balance;
                    return bal === undefined ? '' : `In stock: ${(+bal).toFixed(it.unit === 'Nos' ? 0 : 2)}`;
                  }} />
              </Step>
              <Step n={2} title="For which kVA?">
                <ChoiceChips options={KVA_STRINGS.map(k => ({ value: k, label: `${k}` }))} value={formData.kva_rating}
                  onChange={v => set({ kva_rating: v })} ariaLabel="kVA" />
              </Step>
              <Step n={3} title="Which day?">
                <DateQuick value={formData.date} onChange={v => set({ date: v })} />
              </Step>
              <Step n={4} title="How much was issued?">
                <NumberInput large unit={selectedItem?.unit} value={formData.quantity}
                  onChange={v => set({ quantity: v })} aria-label="Quantity issued" />
                {selectedItem && available !== undefined && parseFloat(formData.quantity) > 0 && (
                  parseFloat(formData.quantity) > available
                    ? <FormMessage tone="warn">Only <strong>{(+available).toFixed(2)} {selectedItem.unit}</strong> in stock. Check the number, or record the receipt in Inward first.</FormMessage>
                    : <FormMessage tone="info">Stock after this: <strong>{(available - parseFloat(formData.quantity)).toFixed(2)} {selectedItem.unit}</strong></FormMessage>
                )}
              </Step>
              <MoreDetails filled={[formData.job_reference, formData.notes].filter(Boolean).length}>
                <Field label="Job card number" htmlFor="iss-job">
                  <input id="iss-job" type="text" className="input" value={formData.job_reference} onChange={e => set({ job_reference: e.target.value })} />
                </Field>
                <Field label="Note" htmlFor="iss-notes">
                  <input id="iss-notes" type="text" className="input" value={formData.notes} onChange={e => set({ notes: e.target.value })} />
                </Field>
              </MoreDetails>
              <FormActions error={formError} saving={saving} saveLabel="Save issue" />
            </form>
          </div>
        </div>
      </div>

      {/* Stock Summary Table */}
      <div className="card">
        <div className="card-header">
          <h2 style={{ fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={18} color="var(--color-primary)" /> Live Stock Summary
          </h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Formula: Closing = Opening + Inward − Issued
          </span>
        </div>
        <div className="card-body" style={{ padding: '1rem' }}>
          <DataTable columns={summaryColumns} data={stockSummary} isLoading={loading} />
        </div>
      </div>
    </div>
  );
};

export default Issue;
