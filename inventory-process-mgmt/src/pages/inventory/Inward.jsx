import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { ChevronLeft, ChevronRight, Plus, Calendar, Package, Save, Trash2 } from 'lucide-react';
import DataTable from '../../components/DataTable';

const Inward = () => {
  const { tenant } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [items, setItems] = useState([]);
  const [inwardEntries, setInwardEntries] = useState([]);
  const [recentEntries, setRecentEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    item_id: '',
    date: new Date().toISOString().split('T')[0],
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

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.item_id || !formData.quantity || !formData.date) return;

    const payload = {
      tenant_id: tenant.id,
      item_id: formData.item_id,
      date: formData.date,
      quantity: parseFloat(formData.quantity),
      supplier: formData.supplier,
      invoice_no: formData.invoice_no,
      notes: formData.notes
    };

    const { error } = await supabase.from('inward_entries').insert([payload]);
    if (!error) {
      setFormData(prev => ({ ...prev, quantity: '', supplier: '', invoice_no: '', notes: '' }));
      fetchInwardEntries();
      fetchRecentEntries();
    }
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
        <button onClick={() => handleDeleteEntry(row.id)} className="text-[var(--color-danger)] hover:opacity-80">
          <Trash2 size={16} />
        </button>
      )
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header mb-6">
        <h1 className="page-title text-2xl font-bold">Material Receipts (Inward)</h1>
        <p className="text-gray-400 text-sm mt-1">Record and view monthly material inwards.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Section - Grid */}
        <div className="flex-1 lg:w-3/5">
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
        <div className="w-full lg:w-2/5 xl:w-1/3 space-y-6">
          <div className="card glass">
            <div className="card-header border-b border-gray-800 p-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Plus size={20} className="text-[var(--color-success)]"/>
                Add Receipt
              </h2>
            </div>
            <div className="card-body p-4">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="form-group">
                  <label className="label">Select Item *</label>
                  <select className="select w-full" name="item_id" value={formData.item_id} onChange={handleInputChange} required>
                    <option value="">-- Choose Item --</option>
                    {items.map(item => <option key={item.id} value={item.id}>{item.name} ({item.unit})</option>)}
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="label">Date *</label>
                    <input type="date" className="input w-full" name="date" value={formData.date} onChange={handleInputChange} required />
                  </div>
                  <div className="form-group">
                    <label className="label">Quantity *</label>
                    <input type="number" step="0.01" className="input w-full" name="quantity" value={formData.quantity} onChange={handleInputChange} required min="0.01" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="label">Supplier</label>
                    <input type="text" className="input w-full" name="supplier" value={formData.supplier} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="label">Invoice No</label>
                    <input type="text" className="input w-full" name="invoice_no" value={formData.invoice_no} onChange={handleInputChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="label">Notes</label>
                  <textarea className="input w-full h-20 resize-none" name="notes" value={formData.notes} onChange={handleInputChange}></textarea>
                </div>

                <button type="submit" className="btn btn-primary w-full flex justify-center items-center gap-2">
                  <Save size={18} /> Save Receipt
                </button>
              </form>
            </div>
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
