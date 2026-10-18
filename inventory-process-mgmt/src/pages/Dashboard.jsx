import React, { useState, useEffect, useMemo } from 'react';
import { Package, AlertTriangle, Factory, FileText, CheckCircle } from 'lucide-react';
import KPICard from '../components/KPICard';
import DataTable from '../components/DataTable';
import Badge from '../components/Badge';
import { supabase } from '../lib/supabase';
import { formatNumber, formatDate } from '../lib/dataHelpers';
import SEED_DATA from '../lib/seedData';
import { computeLineWIP, calcPassRate, CHINTAMANI_WIP_STAGES, KVA_RATINGS } from '../lib/formulaEngine';

import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend, ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement
);

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [recentEntries, setRecentEntries] = useState([]);
  const [live, setLive] = useState({ entries: [], receipts: [], adjustments: [] });
  const [inspections, setInspections] = useState([]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const { data: dbItems } = await supabase.from('items').select('*').limit(50);
        if (dbItems?.length) {
          setItems(dbItems);
        } else {
          setItems(SEED_DATA.items || []);
        }

        // Every Chintamani row keyed in the app, so the dashboard's balances match the tracker's
        const all = async (table, dateField) => {
          const { data, error } = await supabase.from(table).select('*')
            .eq('production_line_name', 'Chintamani').order(dateField, { ascending: true });
          return error ? [] : (data || []);
        };
        const [entries, receipts, adjustments] = await Promise.all([
          all('production_entries', 'entry_date'),
          all('vendor_receipts', 'receipt_date'),
          all('stock_adjustments', 'adjustment_date'),
        ]);
        setLive({ entries, receipts, adjustments });
        setRecentEntries(entries.slice(-20).reverse());

        const { data: insp } = await supabase.from('inspections').select('qty_offered, qty_good');
        setInspections(insp || []);
      } catch (err) {
        setItems(SEED_DATA.items || []);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // WIP running balances: sheet history + app rows, the same merge the tracker uses
  const wipResults = useMemo(
    () => computeLineWIP(SEED_DATA.chintamani, CHINTAMANI_WIP_STAGES, live),
    [live]);

  // Until anything is keyed in the app, show the sheet's last days as the recent activity
  const sheetRecent = useMemo(() => {
    const rows = [];
    (SEED_DATA.chintamani?.entries || []).slice(-3).reverse().forEach(e =>
      Object.entries(e.stages || {}).forEach(([stage, vals]) =>
        Object.entries(vals).forEach(([kva, q]) =>
          rows.push({ stage_key: stage, entry_date: `${e.date} (sheet)`, kva_rating: kva, quantity: +(+q).toFixed(2) }))));
    return rows.slice(0, 20);
  }, []);

  const inspectionPass = useMemo(() => {
    const offered = inspections.reduce((s, i) => s + (i.qty_offered || 0), 0);
    const good    = inspections.reduce((s, i) => s + (i.qty_good || 0), 0);
    return offered ? calcPassRate(good, offered) : null;
  }, [inspections]);

  const latestWip = useMemo(() => {
    if (!wipResults.length) return {};
    return wipResults[wipResults.length - 1].wip || {};
  }, [wipResults]);

  const jobsBalance = useMemo(() => {
    const jobs = latestWip.WIP_JOBS || {};
    return Object.values(jobs).reduce((s, v) => s + (v || 0), 0);
  }, [latestWip]);

  const lowStockItems = useMemo(() => {
    return items.filter(i => (i.opening_balance || 0) < 50).slice(0, 5).map(i => ({
      item_code: `SR-${i.sr_no || 0}`,
      name: i.name,
      balance: i.opening_balance || 0,
      reorder: 50,
      uom: i.unit || 'Nos'
    }));
  }, [items]);

  const barChartData = {
    labels: KVA_RATINGS.map(k => `${k} kVA`),
    datasets: [
      {
        label: 'Finished jobs (Chintamani)',
        data: KVA_RATINGS.map(k => latestWip.WIP_JOBS?.[k] || 0),
        backgroundColor: 'rgba(108, 99, 255, 0.8)',
        borderColor: '#6c63ff',
        borderWidth: 1,
        borderRadius: 4,
      }
    ]
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { color: '#e2e8f0' } } },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
      x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
    }
  };

  const doughnutData = {
    labels: ['Pass', 'NG (Fail)'],
    datasets: [
      {
        data: inspectionPass === null ? [0, 0] : [inspectionPass, 100 - inspectionPass],
        backgroundColor: ['rgba(0, 212, 170, 0.8)', 'rgba(255, 107, 107, 0.8)'],
        borderWidth: 0,
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'right', labels: { color: '#e2e8f0' } } },
    cutout: '75%'
  };

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Dashboard Overview</h2>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <KPICard 
          title="Total Stock Items" 
          value={formatNumber(items.length || 102, 0)} 
          icon={Package} 
          color="primary" 
          loading={loading} 
        />
        <KPICard 
          title="Low Stock Items (<50)" 
          value={lowStockItems.length} 
          icon={AlertTriangle} 
          color="danger" 
          loading={loading} 
        />
        <KPICard 
          title="Finished Jobs in Stock" 
          value={Math.round(jobsBalance)} 
          unit="units" 
          icon={CheckCircle} 
          color="success" 
          loading={loading} 
        />
        <KPICard 
          title={`Days on record (to ${wipResults[wipResults.length - 1]?.date ?? '—'})`}
          value={wipResults.length} 
          icon={Factory} 
          color="warning" 
          loading={loading} 
        />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Finished Goods Stock (JOBS) by kVA</h3>
          </div>
          <div className="card-body" style={{ height: '300px' }}>
            {loading ? (
              <div style={{ width: '100%', height: '100%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '8px', animation: 'pulse 1.5s infinite' }}></div>
            ) : (
              <Bar data={barChartData} options={barChartOptions} />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Inspection Pass Rate</h3>
          </div>
          <div className="card-body" style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {loading ? (
              <div style={{ width: '200px', height: '200px', borderRadius: '50%', border: '20px solid rgba(255,255,255,0.05)', animation: 'pulse 1.5s infinite' }}></div>
            ) : (
              <div style={{ width: '100%', height: '100%' }}>
                {inspectionPass === null
                  ? <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)' }}>No inspections recorded yet</div>
                  : <Doughnut data={doughnutData} options={doughnutOptions} />}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tables Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        <div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem', color: '#fff' }}>Low Stock Items</h3>
          <DataTable 
            loading={loading}
            data={lowStockItems}
            columns={[
              { key: 'item_code', label: 'Code', width: '100px' },
              { key: 'name', label: 'Item Name' },
              { key: 'balance', label: 'Stock', render: (val, row) => (
                <span style={{ color: 'var(--color-danger)', fontWeight: 600 }}>{val} {row.uom}</span>
              )},
              { key: 'reorder', label: 'Reorder Lvl' }
            ]}
          />
        </div>

        <div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem', color: '#fff' }}>Recent Activity</h3>
          <DataTable 
            loading={loading}
            data={recentEntries.length ? recentEntries : sheetRecent}
            columns={[
              { key: 'stage_key', label: 'Stage', render: (val) => (
                <Badge label={val || 'Entry'} variant="primary" size="sm" />
              )},
              { key: 'kva_rating', label: 'kVA', render: (val) => `${val} kVA` },
              { key: 'quantity', label: 'Qty', render: (val) => <span style={{ fontWeight: 500 }}>{val}</span> },
              { key: 'entry_date', label: 'Date', render: (val) => (
                <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                  {val}
                </span>
              )}
            ]}
          />
        </div>
      </div>
    </div>
  );
}
