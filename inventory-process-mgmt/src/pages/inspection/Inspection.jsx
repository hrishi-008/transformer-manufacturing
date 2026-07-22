import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { ClipboardCheck, ShieldCheck, Truck } from 'lucide-react';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

export default function Inspection() {
  const [activeTab, setActiveTab] = useState('results');
  const [inspections, setInspections] = useState([]);
  
  useEffect(() => {
    // Mock data for UI demonstration
    setInspections([
      { id: 1, date: '2023-10-01', discom: 'BESCOM', kva: 63, offered: 100, good: 95, ng: 5 },
      { id: 2, date: '2023-10-05', discom: 'HESCOM', kva: 25, offered: 50, good: 50, ng: 0 },
    ]);
  }, []);

  const donutData = {
    labels: ['Good (Pass)', 'NG (Fail)'],
    datasets: [{
      data: [95, 5],
      backgroundColor: ['#00d4aa', '#ff6b6b'],
      borderWidth: 0,
    }]
  };

  return (
    <div className="page-container">
      <div className="page-header mb-6">
        <h1 className="page-title text-2xl font-bold flex items-center gap-2">
          <ShieldCheck className="text-primary" /> Inspection & Dispatch
        </h1>
      </div>

      <div className="flex gap-4 mb-6 border-b border-gray-800 pb-2">
        <button onClick={() => setActiveTab('results')} className={`pb-2 px-4 font-medium transition-colors ${activeTab === 'results' ? 'text-primary border-b-2 border-primary' : 'text-gray-400 hover:text-white'}`}>
          <ClipboardCheck className="inline w-4 h-4 mr-2" /> Inspection Results
        </button>
        <button onClick={() => setActiveTab('ic')} className={`pb-2 px-4 font-medium transition-colors ${activeTab === 'ic' ? 'text-primary border-b-2 border-primary' : 'text-gray-400 hover:text-white'}`}>
          <ShieldCheck className="inline w-4 h-4 mr-2" /> IC Certificates
        </button>
        <button onClick={() => setActiveTab('dispatches')} className={`pb-2 px-4 font-medium transition-colors ${activeTab === 'dispatches' ? 'text-primary border-b-2 border-primary' : 'text-gray-400 hover:text-white'}`}>
          <Truck className="inline w-4 h-4 mr-2" /> Vendor Dispatches
        </button>
      </div>

      {activeTab === 'results' && (
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 card">
            <div className="card-header p-4 border-b border-gray-800 flex justify-between">
              <h3 className="font-bold">Inspection Records</h3>
              <button className="btn btn-primary py-1 px-3 text-sm">Add Result</button>
            </div>
            <div className="card-body p-0">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-400 uppercase bg-gray-900">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">DISCOM</th>
                    <th className="px-4 py-3">kVA</th>
                    <th className="px-4 py-3 text-right">Offered</th>
                    <th className="px-4 py-3 text-right text-success">Good</th>
                    <th className="px-4 py-3 text-right text-danger">NG</th>
                  </tr>
                </thead>
                <tbody>
                  {inspections.map(i => (
                    <tr key={i.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                      <td className="px-4 py-3">{i.date}</td>
                      <td className="px-4 py-3 font-medium">{i.discom}</td>
                      <td className="px-4 py-3">{i.kva}</td>
                      <td className="px-4 py-3 text-right">{i.offered}</td>
                      <td className="px-4 py-3 text-right text-success font-bold">{i.good}</td>
                      <td className="px-4 py-3 text-right text-danger font-bold">{i.ng}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card p-4">
            <h3 className="font-bold mb-4">Pass Rate Summary</h3>
            <div className="w-48 h-48 mx-auto">
              <Doughnut data={donutData} options={{ cutout: '70%' }} />
            </div>
            <div className="mt-6 space-y-2 text-sm">
              <div className="flex justify-between items-center"><span className="text-gray-400">Total Offered:</span><span className="font-bold">150</span></div>
              <div className="flex justify-between items-center"><span className="text-gray-400">Total Passed:</span><span className="font-bold text-success">145 (96.6%)</span></div>
              <div className="flex justify-between items-center"><span className="text-gray-400">Total Failed:</span><span className="font-bold text-danger">5 (3.4%)</span></div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ic' && (
        <div className="card">
          <div className="card-header p-4 border-b border-gray-800 flex justify-between">
            <h3 className="font-bold">Inspection Certificates</h3>
            <button className="btn btn-primary py-1 px-3 text-sm">Issue IC</button>
          </div>
          <div className="card-body p-6 text-center text-gray-500">
            IC Tracking module loaded. Display list of ICs here.
          </div>
        </div>
      )}

      {activeTab === 'dispatches' && (
        <div className="card">
          <div className="card-header p-4 border-b border-gray-800 flex justify-between">
            <h3 className="font-bold">Vendor Dispatches</h3>
            <button className="btn btn-primary py-1 px-3 text-sm">New Dispatch</button>
          </div>
          <div className="card-body p-6 text-center text-gray-500">
            Vendor Dispatch tracking module loaded. Display dispatch logs here.
          </div>
        </div>
      )}
    </div>
  );
}
