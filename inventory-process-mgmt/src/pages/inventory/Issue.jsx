import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import { ChevronLeft, ChevronRight, Minus, Calendar, Activity, Save, Trash2 } from 'lucide-react';
import DataTable from '../../components/DataTable';

const KVA_RATINGS = ['ALL', '10', '16', '25', '63', '100', '200', '315', '500'];

const Issue = () => {
  const { tenant } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeKvaFilter, setActiveKvaFilter] = useState('ALL');
  const [items, setItems] = useState([]);
  const [issueEntries, setIssueEntries] = useState([]);
  const [stockSummary, setStockSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    item_id: '',
    kva_rating: 'ALL',
    date: new Date().toISOString().split('T')[0],
    quantity: '',
    job_reference: '',
    notes: ''
  });

  useEffect(() => {
    if (tenant?.id) {
      fetchData();
    }
  }, [tenant, currentDate]);

  const fetchData = async () => {
    setLoading(true);
    
    // Fetch Items
    const { data: itemsData } = await supabase
      .from('items')
      .select('*')
      .eq('tenant_id', tenant.id)
      .eq('is_active', true)
      .order('name');
    
    if (itemsData) setItems(itemsData);

    // Fetch Issue Entries for current month
    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString();
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59).toISOString();

    const { data: issuesData } = await supabase
      .from('issue_entries')
      .select('*, items(name, unit)')
      .eq('tenant_id', tenant.id)
      .gte('date', startOfMonth)
      .lte('date', endOfMonth);
      
    if (issuesData) setIssueEntries(issuesData);

    // To compute accurate Stock Summary, we need total inwards and total outwards across all time.
    // For large scale, we should aggregate on backend via view/RPC, but doing client-side for now.
    const { data: allInwards } = await supabase.from('inward_entries').select('item_id, quantity').eq('tenant_id', tenant.id);
    const { data: allIssues } = await supabase.from('issue_entries').select('item_id, quantity').eq('tenant_id', tenant.id);
    
    if (itemsData) {
      const summary = itemsData.map(item => {
        const totalIn = allInwards?.filter(i => i.item_id === item.id).reduce((sum, curr) => sum + curr.quantity, 0) || 0;
        const totalOut = allIssues?.filter(i => i.item_id === item.id).reduce((sum, curr) => sum + curr.quantity, 0) || 0;
        const closing = (item.opening_balance || 0) + totalIn - totalOut;
        
        // Mock requirement per job for demo logic
        const reqPerJob = item.unit === 'Nos' ? 1 : 10;
        const availableJobs = reqPerJob > 0 ? Math.floor(closing / reqPerJob) : 0;

        return {
          ...item,
          total_inward: totalIn,
          total_issued: totalOut,
          closing_balance: closing,
          req_per_job: reqPerJob,
          available_jobs: availableJobs
        };
      });
      setStockSummary(summary);
    }
    setLoading(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.item_id || !formData.quantity || !formData.date || !formData.kva_rating) return;

    const payload = {
      tenant_id: tenant.id,
      item_id: formData.item_id,
      kva_rating: formData.kva_rating,
      date: formData.date,
      quantity: parseFloat(formData.quantity),
      job_reference: formData.job_reference,
      notes: formData.notes
    };

    const { error } = await supabase.from('issue_entries').insert([payload]);
    if (!error) {
      setFormData(prev => ({ ...prev, quantity: '', job_reference: '', notes: '' }));
      fetchData(); // Refresh everything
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

  // Process data for the grid based on active kVA filter
  const gridData = useMemo(() => {
    const dataMap = {}; 
    const filteredItems = activeKvaFilter === 'ALL' 
      ? items 
      : items.filter(i => i.applicable_kva === 'ALL' || i.applicable_kva === activeKvaFilter);

    filteredItems.forEach(item => {
      dataMap[item.id] = { item, days: {}, total: 0 };
    });

    const filteredIssues = activeKvaFilter === 'ALL' 
      ? issueEntries 
      : issueEntries.filter(i => i.kva_rating === activeKvaFilter);

    filteredIssues.forEach(entry => {
      const day = new Date(entry.date).getDate();
      if (dataMap[entry.item_id]) {
        dataMap[entry.item_id].days[day] = (dataMap[entry.item_id].days[day] || 0) + entry.quantity;
        dataMap[entry.item_id].total += entry.quantity;
      }
    });

    return Object.values(dataMap).filter(row => row.total > 0 || true);
  }, [items, issueEntries, activeKvaFilter]);

  const summaryColumns = [
    { header: 'SR No', accessor: 'sr_no' },
    { header: 'Item Name', accessor: 'name' },
    { header: 'Unit', accessor: 'unit' },
    { header: 'Opening Bal', accessor: 'opening_balance' },
    { header: 'Total Inward', accessor: 'total_inward' },
    { header: 'Total Issued', accessor: 'total_issued' },
    { header: 'Closing Bal', accessor: (row) => <span className="font-bold text-[var(--color-primary)]">{row.closing_balance}</span> },
    { header: 'Req/Job', accessor: 'req_per_job' },
    { 
      header: 'Available Jobs', 
      accessor: (row) => {
        let badgeClass = 'badge-success';
        if (row.available_jobs < 5) badgeClass = 'badge-danger';
        else if (row.available_jobs < 10) badgeClass = 'badge-warning';
        return <span className={`px-2 py-1 rounded text-xs font-semibold ${badgeClass}`}>{row.available_jobs}</span>;
      }
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header mb-6">
        <h1 className="page-title text-2xl font-bold">Material Consumption (Issue)</h1>
        <p className="text-gray-400 text-sm mt-1">Track material issues to production floors based on kVA ratings.</p>
      </div>

      {/* kVA Filter Bar */}
      <div className="card glass p-2 mb-6 flex overflow-x-auto gap-2 scrollbar-hide">
        {KVA_RATINGS.map(kva => (
          <button 
            key={kva}
            onClick={() => setActiveKvaFilter(kva)}
            className={`px-4 py-2 rounded-md whitespace-nowrap font-medium transition-all ${
              activeKvaFilter === kva 
                ? 'bg-[var(--color-primary)] text-white shadow-lg' 
                : 'bg-[var(--color-surface)] text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            {kva === 'ALL' ? 'All Ratings' : `${kva} kVA`}
          </button>
        ))}
      </div>

      <div className="flex flex-col xl:flex-row gap-6 mb-6">
        {/* Left Section - Grid */}
        <div className="flex-1 xl:w-2/3">
          <div className="card glass h-full">
            <div className="card-header border-b border-gray-800 p-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Activity size={20} className="text-[var(--color-danger)]"/> 
                Monthly Issue Grid {activeKvaFilter !== 'ALL' && `- ${activeKvaFilter} kVA`}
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
                        <th className="p-3 border-b border-gray-800 font-medium text-right font-bold text-[var(--color-danger)]">Total Out</th>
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
                                  <span className="text-[var(--color-danger)] font-medium block bg-[var(--color-danger)] bg-opacity-10 rounded px-1">{qty}</span>
                                ) : (
                                  <span className="text-gray-700">-</span>
                                )}
                              </td>
                            );
                          })}
                          <td className="p-3 text-right font-bold text-[var(--color-danger)]">{row.total > 0 ? row.total : '-'}</td>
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
        <div className="w-full xl:w-1/3">
          <div className="card glass">
            <div className="card-header border-b border-gray-800 p-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Minus size={20} className="text-[var(--color-danger)]"/>
                Issue Material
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
                    <label className="label">kVA Rating *</label>
                    <select className="select w-full" name="kva_rating" value={formData.kva_rating} onChange={handleInputChange} required>
                      {KVA_RATINGS.slice(1).map(k => <option key={k} value={k}>{k} kVA</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label">Date *</label>
                    <input type="date" className="input w-full" name="date" value={formData.date} onChange={handleInputChange} required />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="label">Quantity *</label>
                    <input type="number" step="0.01" className="input w-full" name="quantity" value={formData.quantity} onChange={handleInputChange} required min="0.01" />
                  </div>
                  <div className="form-group">
                    <label className="label">Job Reference</label>
                    <input type="text" className="input w-full" name="job_reference" value={formData.job_reference} onChange={handleInputChange} placeholder="Job Card No." />
                  </div>
                </div>

                {/* Intelligent Hint if item selected */}
                {formData.item_id && (
                  <div className="bg-gray-800/50 rounded-lg p-3 text-sm text-gray-300 flex justify-between items-center border border-gray-700">
                    <span>Available Stock:</span>
                    <span className="font-bold text-[var(--color-primary)]">
                      {stockSummary.find(i => i.id === formData.item_id)?.closing_balance || 0} 
                      {' '}
                      {items.find(i => i.id === formData.item_id)?.unit}
                    </span>
                  </div>
                )}

                <div className="form-group">
                  <label className="label">Notes</label>
                  <textarea className="input w-full h-20 resize-none" name="notes" value={formData.notes} onChange={handleInputChange}></textarea>
                </div>

                <button type="submit" className="btn btn-danger w-full flex justify-center items-center gap-2 hover:opacity-90">
                  <Save size={18} /> Submit Issue
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Stock Summary Table */}
      <div className="card glass">
        <div className="card-header border-b border-gray-800 p-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Activity size={20} className="text-[var(--color-primary)]"/>
            Live Stock Summary
          </h2>
        </div>
        <div className="card-body p-4">
          <DataTable 
            columns={summaryColumns} 
            data={stockSummary} 
            isLoading={loading} 
          />
        </div>
      </div>
    </div>
  );
};

export default Issue;
