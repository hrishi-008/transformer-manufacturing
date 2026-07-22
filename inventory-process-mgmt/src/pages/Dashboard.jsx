import React, { useState, useEffect } from 'react';
import { Package, AlertTriangle, Factory, FileText } from 'lucide-react';
import KPICard from '../components/KPICard';
import DataTable from '../components/DataTable';
import Badge from '../components/Badge';
import { supabase } from '../lib/supabase';
import { formatNumber, formatDate } from '../lib/dataHelpers';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({
    totalItems: 0,
    lowStock: 0,
    todayProduction: 0,
    activeTenders: 0
  });
  
  const [lowStockItems, setLowStockItems] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    // In a real app, you'd fetch real data from Supabase.
    // Simulating loading for demonstration of production-quality UI.
    const loadDashboardData = async () => {
      setLoading(true);
      try {
        // Mock data fetch simulating Supabase calls
        await new Promise(resolve => setTimeout(resolve, 800));
        
        setKpis({
          totalItems: 1248,
          lowStock: 15,
          todayProduction: 42,
          activeTenders: 7
        });

        setLowStockItems([
          { id: 1, item_code: 'RM-001', name: 'Copper Wire 14 SWG', balance: 120, reorder: 500, uom: 'kg' },
          { id: 2, item_code: 'RM-045', name: 'CRGO Lamination Core', balance: 45, reorder: 100, uom: 'sets' },
          { id: 3, item_code: 'RM-089', name: 'Transformer Oil', balance: 800, reorder: 2000, uom: 'Ltr' },
          { id: 4, item_code: 'CO-012', name: 'HT Bushing 11kV', balance: 12, reorder: 50, uom: 'nos' },
          { id: 5, item_code: 'CO-034', name: 'Silica Gel Breather', balance: 5, reorder: 30, uom: 'nos' },
        ]);

        setRecentActivity([
          { id: 101, type: 'Inward', date: new Date().toISOString(), item: 'Copper Wire 14 SWG', qty: 500, ref: 'PO-2023-089' },
          { id: 102, type: 'Issue', date: new Date(Date.now() - 3600000).toISOString(), item: 'CRGO Lamination Core', qty: 10, ref: 'JOB-442' },
          { id: 103, type: 'Issue', date: new Date(Date.now() - 7200000).toISOString(), item: 'Transformer Oil', qty: 250, ref: 'JOB-441' },
          { id: 104, type: 'Inward', date: new Date(Date.now() - 86400000).toISOString(), item: 'HT Bushing 11kV', qty: 100, ref: 'PO-2023-085' },
        ]);

      } catch (error) {
        console.error('Error loading dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const barChartData = {
    labels: ['10 kVA', '16 kVA', '25 kVA', '63 kVA', '100 kVA'],
    datasets: [
      {
        label: 'Units Produced (Last 30 Days)',
        data: [120, 85, 210, 45, 12],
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
    plugins: {
      legend: { position: 'top', labels: { color: '#e2e8f0' } },
    },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
      x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
    }
  };

  const doughnutData = {
    labels: ['Pass', 'Minor Rework', 'Rejected'],
    datasets: [
      {
        data: [88, 9, 3],
        backgroundColor: [
          'rgba(0, 212, 170, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(255, 107, 107, 0.8)'
        ],
        borderWidth: 0,
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'right', labels: { color: '#e2e8f0' } }
    },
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
          title="Total Items in Stock" 
          value={formatNumber(kpis.totalItems, 0)} 
          icon={Package} 
          color="primary" 
          loading={loading} 
        />
        <KPICard 
          title="Low Stock Alerts" 
          value={kpis.lowStock} 
          icon={AlertTriangle} 
          color="danger" 
          trend={12} 
          loading={loading} 
        />
        <KPICard 
          title="Today's Production" 
          value={kpis.todayProduction} 
          unit="units" 
          icon={Factory} 
          color="success" 
          trend={5} 
          loading={loading} 
        />
        <KPICard 
          title="Active Tenders" 
          value={kpis.activeTenders} 
          icon={FileText} 
          color="warning" 
          loading={loading} 
        />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Production by kVA</h3>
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
                <Doughnut data={doughnutData} options={doughnutOptions} />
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
            data={recentActivity}
            columns={[
              { key: 'type', label: 'Type', render: (val) => (
                <Badge label={val} variant={val === 'Inward' ? 'success' : 'warning'} size="sm" />
              )},
              { key: 'item', label: 'Item' },
              { key: 'qty', label: 'Qty', render: (val) => <span style={{ fontWeight: 500 }}>{val}</span> },
              { key: 'date', label: 'Time', render: (val) => (
                <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                  {formatDate(val)}
                </span>
              )}
            ]}
          />
        </div>
      </div>
    </div>
  );
}
