import React, { useState } from 'react';
import { BarChart2, Download, Printer, Filter } from 'lucide-react';
import { Bar, Line } from 'react-chartjs-2';

export default function Reports() {
  const [activeTab, setActiveTab] = useState('stock');

  const tabs = [
    { id: 'stock', name: 'Monthly Stock Register' },
    { id: 'production', name: 'Production Summary' },
    { id: 'inspection', name: 'Inspection Summary' },
    { id: 'pipeline', name: 'Tender Pipeline' }
  ];

  return (
    <div className="page-container">
      <div className="page-header flex justify-between items-center mb-6">
        <h1 className="page-title text-2xl font-bold flex items-center gap-2">
          <BarChart2 className="text-primary" /> Reports & Analytics
        </h1>
        <div className="flex gap-2">
          <button className="btn btn-secondary flex items-center gap-2"><Printer size={16} /> Print</button>
          <button className="btn btn-primary flex items-center gap-2"><Download size={16} /> Export CSV</button>
        </div>
      </div>

      <div className="flex gap-2 mb-6 border-b border-gray-800 pb-2 overflow-x-auto">
        {tabs.map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id)} 
            className={`pb-2 px-4 font-medium transition-colors whitespace-nowrap ${activeTab === tab.id ? 'text-primary border-b-2 border-primary' : 'text-gray-400 hover:text-white'}`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      <div className="card min-h-[500px]">
        <div className="card-header p-4 border-b border-gray-800 bg-gray-800/30 flex gap-4 items-end">
          <div className="form-group flex-1 max-w-xs">
            <label className="label">Month/Year</label>
            <input type="month" className="input w-full" defaultValue="2023-10" />
          </div>
          <button className="btn btn-secondary flex items-center gap-2 mb-[2px]">
            <Filter size={16} /> Apply Filters
          </button>
        </div>
        
        <div className="card-body p-6 flex items-center justify-center text-gray-500">
          <div className="text-center">
            <BarChart2 size={48} className="mx-auto mb-4 opacity-20" />
            <p className="text-lg">Report data for {tabs.find(t => t.id === activeTab)?.name} will appear here.</p>
            <p className="text-sm mt-2">Connect to Supabase to fetch live aggregation data.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
