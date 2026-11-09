import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { ChevronLeft, ChevronRight, Plus, Calendar, Package, Trash2 } from 'lucide-react';
import DataTable from '../../components/DataTable';
import { todayISO, friendlyDate } from '../../lib/dates';
import { recall, rememberInList, suggestionsFor } from '../../lib/formMemory';
import {
  Step, Field, DateQuick, NumberInput, SuggestInput, ItemPicker, MoreDetails, FormActions,
} from '../../components/form/FormKit';
import { useToast, friendlyError } from '../../components/form/Toast';

const Inward = () => {
  const { tenant } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [items, setItems] = useState([]);
  const [inwardEntries, setInwardEntries] = useState([]);
  const [recentEntries, setRecentEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    item_id: '',
    date: todayISO(),
    quantity: '',
    supplier: '',
    invoice_no: '',
    notes: ''
  });

  useEffect(() => {
    if (tenant?.id) {
      fetchItems();
      fetchInwardEntries();
      fetchRecentEntries();
    }
  }, [tenant, currentDate]);

  const fetchItems = async () => {
    const { data } = await supabase
      .from('items')
      .select('id, name, unit')
      .eq('tenant_id', tenant.id)
      .eq('is_active', true)
      .order('name');
    if (data) setItems(data);
  };

  const fetchInwardEntries = async () => {
    setLoading(true);
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString();
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59).toISOString();

    const { data } = await supabase
      .from('inward_entries')
      .select('*, items(name, unit)')
      .eq('tenant_id', tenant.id)
      .gte('date', startOfMonth)
      .lte('date', endOfMonth);
      
    if (data) setInwardEntries(data);
    setLoading(false);
  };

  const fetchRecentEntries = async () => {
    const { data } = await supabase
      .from('inward_entries')
      .select('*, items(name, unit)')
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setRecentEntries(data);
  };

  const set = patch => { setFormError(''); setFormData(prev => ({ ...prev, ...patch })); };
  const selectedItem = items.find(i => String(i.id) === String(formData.item_id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.item_id) return setFormError('Choose the item that came in.');
    if (!formData.date) return setFormError('Choose the date.');
    if (!(parseFloat(formData.quantity) > 0)) return setFormError('Type how much came in (more than zero).');
    if (!tenant?.id) return setFormError('Your login is not linked to the company yet. Please tell your admin.');

    const payload = {
      tenant_id: tenant.id,
      item_id: formData.item_id,
      date: formData.date,
      quantity: parseFloat(formData.quantity),
      supplier: formData.supplier,
      invoice_no: formData.invoice_no,
      notes: formData.notes
    };

    setSaving(true);
    const { error } = await supabase.from('inward_entries').insert([payload]);
    setSaving(false);
    if (error) { setFormError(friendlyError(error)); return; }
    rememberInList('inward.items', formData.item_id);
    rememberInList('suppliers', formData.supplier);
    toast.success(`Saved: ${payload.quantity} ${selectedItem?.unit || ''} of ${selectedItem?.name || 'item'} on ${friendlyDate(payload.date)}.`);
    // Keep the date and supplier — the next line of the same delivery usually shares them.
    setFormData(prev => ({ ...prev, item_id: '', quantity: '', invoice_no: prev.invoice_no, notes: '' }));
    fetchInwardEntries();
    fetchRecentEntries();
  };

  const handleDeleteEntry = async (id) => {
    if (window.confirm('Delete this receipt?')) {
      const { error } = await supabase.from('inward_entries').delete().eq('id', id);
      if (!error) {
        fetchInwardEntries();
        fetchRecentEntries();
      }
    }
  };

  const changeMonth = (offset) => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  };

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const today = new Date();
  const isCurrentMonth = today.getMonth() === currentDate.getMonth() && today.getFullYear() === currentDate.getFullYear();
  const todayDate = today.getDate();

  // Process data for the grid
  const gridData = useMemo(() => {
    const dataMap = {}; // item_id -> { item, days: { 1: qty, ... }, total: qty }
    
    items.forEach(item => {
      dataMap[item.id] = { item, days: {}, total: 0 };
    });

    inwardEntries.forEach(entry => {
      const day = new Date(entry.date).getDate();
      if (dataMap[entry.item_id]) {
        dataMap[entry.item_id].days[day] = (dataMap[entry.item_id].days[day] || 0) + entry.quantity;
        dataMap[entry.item_id].total += entry.quantity;
      }
    });

    return Object.values(dataMap).filter(row => row.total > 0 || true); // Show all or filter empty
  }, [items, inwardEntries]);

  const recentColumns = [
    { header: 'Date', accessor: (row) => new Date(row.date).toLocaleDateString() },
    { header: 'Item', accessor: (row) => row.items?.name },
    { header: 'Qty', accessor: (row) => `${row.quantity} ${row.items?.unit}` },
    { header: 'Supplier', accessor: 'supplier' },
    { header: 'Invoice No', accessor: 'invoice_no' },
    { 
      header: 'Actions', 
      accessor: (row) => (
        <button onClick={() => handleDeleteEntry(row.id)} title="Delete this receipt" style={{ color: 'var(--color-danger)' }}>
          <Trash2 size={16} />
        </button>
      )
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title">Material Receipts (Inward)</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Record material that came into the store. The grid shows what came in on each day of the month.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Left Section - Grid */}
        <div style={{ flex: '1 1 400px', minWidth: 0 }}>
          <div className="card glass">
            <div className="card-header border-b border-gray-800 p-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Calendar size={20} className="text-[var(--color-primary)]"/> 
                Monthly Inward Grid
              </h2>
              <div className="flex items-center gap-3">
                <button onClick={() => changeMonth(-1)} className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition-colors"><ChevronLeft size={20}/></button>
                <span className="font-medium min-w-[120px] text-center">
                  {currentDate.toLocaleDateString('default', { month: 'long', year: 'numeric' })}
                </span>
                <button onClick={() => changeMonth(1)} className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition-colors"><ChevronRight size={20}/></button>
              </div>
            </div>
            <div className="card-body p-0 overflow-x-auto">
              {loading ? (
                <div className="p-8 text-center text-gray-400">Loading grid...</div>
              ) : (
                <div className="min-w-max">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-[var(--color-surface)] text-gray-400 sticky top-0">
                      <tr>
                        <th className="p-3 border-b border-r border-gray-800 font-medium sticky left-0 bg-[var(--color-surface)] z-10">Item Name</th>
                        <th className="p-3 border-b border-r border-gray-800 font-medium text-center">Unit</th>
                        {daysArray.map(day => (
                          <th key={day} className={`p-2 border-b border-r border-gray-800 font-medium text-center min-w-[40px] ${(isCurrentMonth && day === todayDate) ? 'bg-[var(--color-primary)] text-white bg-opacity-20' : ''}`}>
                            {day}
                          </th>
                        ))}
                        <th className="p-3 border-b border-gray-800 font-medium text-right font-bold text-[var(--color-success)]">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gridData.map(row => (
                        <tr key={row.item.id} className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
                          <td className="p-3 border-r border-gray-800 sticky left-0 bg-[var(--color-bg)] font-medium max-w-[200px] truncate" title={row.item.name}>{row.item.name}</td>
                          <td className="p-3 border-r border-gray-800 text-center text-gray-400">{row.item.unit}</td>
                          {daysArray.map(day => {
                            const qty = row.days[day];
                            return (
                              <td key={day} className={`p-2 border-r border-gray-800 text-center ${(isCurrentMonth && day === todayDate) ? 'bg-gray-800/30' : ''}`}>
                                {qty ? (
                                  <span className="text-[var(--color-primary)] font-medium block bg-[var(--color-primary)] bg-opacity-10 rounded px-1">{qty}</span>
                                ) : (
                                  <span className="text-gray-700">-</span>
                                )}
                              </td>
                            );
                          })}
                          <td className="p-3 text-right font-bold text-[var(--color-success)]">{row.total > 0 ? row.total : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Section - Entry Form */}
        <div className="card" style={{ flex: '0 1 380px', minWidth: '320px' }}>
          <div className="card-header">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
              <Plus size={20} color="var(--color-success)" /> Material received
            </h2>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit} className="fk-form" noValidate>
              <Step n={1} title="Which item?">
                <ItemPicker items={items} value={formData.item_id} onChange={v => set({ item_id: v })}
                  recentIds={recall('inward.items', [])} />
              </Step>
              <Step n={2} title="Which day?">
                <DateQuick value={formData.date} onChange={v => set({ date: v })} />
              </Step>
              <Step n={3} title="How much came in?">
                <NumberInput large unit={selectedItem?.unit} value={formData.quantity}
                  onChange={v => set({ quantity: v })} aria-label="Quantity received" />
              </Step>
              <Field label="From which supplier?" optional htmlFor="in-supplier">
                <SuggestInput id="in-supplier" value={formData.supplier} onChange={v => set({ supplier: v })}
                  placeholder="Supplier name"
                  suggestions={suggestionsFor('suppliers', recentEntries.map(r => r.supplier))} />
              </Field>
              <MoreDetails filled={[formData.invoice_no, formData.notes].filter(Boolean).length}>
                <Field label="Invoice / challan number" htmlFor="in-invoice">
                  <input id="in-invoice" type="text" className="input" value={formData.invoice_no} onChange={e => set({ invoice_no: e.target.value })} />
                </Field>
                <Field label="Note" htmlFor="in-notes">
                  <input id="in-notes" type="text" className="input" value={formData.notes} onChange={e => set({ notes: e.target.value })} />
                </Field>
              </MoreDetails>
              <FormActions error={formError} saving={saving} saveLabel="Save receipt" />
            </form>
          </div>
        </div>
      </div>

      {/* Recent Entries */}
      <div className="mt-6 card glass">
        <div className="card-header border-b border-gray-800 p-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Package size={20} className="text-[var(--color-warning)]"/>
            Recent Receipts
          </h2>
        </div>
        <div className="card-body p-4">
          <DataTable columns={recentColumns} data={recentEntries} isLoading={loading} />
        </div>
      </div>
    </div>
  );
};

export default Inward;
