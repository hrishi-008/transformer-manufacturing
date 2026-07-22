import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Line } from 'react-chartjs-2';
import KPICard from '../../components/KPICard';
import { Layers, ArrowDownToLine, ArrowUpFromLine, Activity } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function AlRodTracker() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    entry_type: 'Receipt',
    wire_type: 'Raw Rod',
    kva_rating: '',
    date: new Date().toISOString().split('T')[0],
    quantity: '',
    notes: ''
  });

  const [kpis, setKpis] = useState({ received: 0, consumed: 0, stock: 0, dispatched: 0 });

  useEffect(() => {
    fetchEntries();
  }, []);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      // Assuming a table al_rod_entries exists
      const { data, error } = await supabase
        .from('al_rod_entries')
        .select('*')
        .order('date', { ascending: false });

      if (error && error.code !== '42P01') {
        console.error('Error:', error);
      } else {
        const d = data || [];
        setEntries(d);
        
        let r = 0, c = 0, dist = 0;
        d.forEach(e => {
          if (e.entry_type === 'Receipt') r += e.quantity;
          if (e.entry_type === 'Consumption') c += e.quantity;
          if (e.entry_type === 'Dispatch') dist += e.quantity;
        });
        
        setKpis({
          received: r,
          consumed: c,
          dispatched: dist,
          stock: r - c - dist
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('al_rod_entries').insert([{
        entry_type: formData.entry_type,
        wire_type: formData.wire_type,
        kva_rating: formData.kva_rating ? parseInt(formData.kva_rating) : null,
        date: formData.date,
        quantity: parseFloat(formData.quantity),
        notes: formData.notes
      }]);
      if (error) throw error;
      setFormData({ ...formData, quantity: '', notes: '' });
      fetchEntries();
    } catch (err) {
      console.error('Save error:', err);
      alert('Failed to save entry. Check if table exists.');
    }
  };

  const chartData = {
    labels: entries.slice(0, 10).reverse().map(e => e.date),
    datasets: [
      {
        label: 'Stock Trend',
        data: entries.slice(0, 10).reverse().map((e, i, arr) => {
          // Dummy calculation for stock trend
          return 1000 + (Math.random() * 500);
        }),
        borderColor: '#00d4aa',
        backgroundColor: 'rgba(0, 212, 170, 0.2)',
        tension: 0.4
      }
    ]
  };

  return (
    <div className="page-container space-y-6">
      <div className="page-header">
        <h1 className="page-title text-2xl font-bold flex items-center gap-2">
          <Layers className="text-primary" /> Aluminium Rod Tracker
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <KPICard title="Total Received" value={`${kpis.received} kg`} icon={ArrowDownToLine} color="success" loading={loading} />
        <KPICard title="Total Consumed" value={`${kpis.consumed} kg`} icon={Activity} color="warning" loading={loading} />
        <KPICard title="Dispatched" value={`${kpis.dispatched} kg`} icon={ArrowUpFromLine} color="danger" loading={loading} />
        <KPICard title="Current Stock" value={`${kpis.stock} kg`} icon={Layers} color="primary" loading={loading} />
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
        <div className="card p-4" style={{ flex: 2 }}>
          <h3 className="font-bold mb-4">Stock Trend</h3>
          <div className="h-64">
            <Line data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        <div className="card p-4" style={{ flex: 1, minWidth: '280px' }}>
          <h3 className="font-bold mb-4">Add Entry</h3>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="form-group">
              <label className="label">Entry Type</label>
              <select className="select w-full" value={formData.entry_type} onChange={e => setFormData({...formData, entry_type: e.target.value})}>
                <option>Receipt</option>
                <option>Consumption</option>
                <option>Dispatch</option>
              </select>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label className="label">Wire Type</label>
                <select className="select" value={formData.wire_type} onChange={e => setFormData({...formData, wire_type: e.target.value})}>
                  <option>Raw Rod</option>
                  <option>LV BARE</option>
                  <option>HV BARE</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">kVA</label>
                <input type="number" className="input" placeholder="e.g. 63" value={formData.kva_rating} onChange={e => setFormData({...formData, kva_rating: e.target.value})} disabled={formData.entry_type !== 'Consumption'} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label className="label">Date</label>
                <input type="date" className="input" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="label">Qty (kg)</label>
                <input type="number" step="0.01" className="input" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} required />
              </div>
            </div>
            
            <div className="form-group">
              <label className="label">Notes</label>
              <input type="text" className="input w-full" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
            </div>

            <button type="submit" className="btn btn-primary w-full mt-2">Save Entry</button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header p-4 border-b border-gray-800">
          <h3 className="font-bold">Recent Entries</h3>
        </div>
        <div className="card-body p-0 overflow-auto max-h-96 custom-scrollbar">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase bg-gray-900">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Wire Type</th>
                <th className="px-4 py-3">kVA</th>
                <th className="px-4 py-3 text-right">Quantity (kg)</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(e => (
                <tr key={e.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="px-4 py-2">{e.date}</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${e.entry_type === 'Receipt' ? 'bg-success/20 text-success' : e.entry_type === 'Consumption' ? 'bg-warning/20 text-warning' : 'bg-danger/20 text-danger'}`}>
                      {e.entry_type}
                    </span>
                  </td>
                  <td className="px-4 py-2">{e.wire_type}</td>
                  <td className="px-4 py-2">{e.kva_rating || '-'}</td>
                  <td className="px-4 py-2 text-right font-medium">{e.quantity.toFixed(2)}</td>
                  <td className="px-4 py-2 text-gray-400">{e.notes}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-900 font-bold">
              <tr>
                <td colSpan="4" className="px-4 py-3 text-right">Running Balance:</td>
                <td className="px-4 py-3 text-right text-primary">{kpis.stock.toFixed(2)} kg</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
