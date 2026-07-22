import React, { useState } from 'react';
import { FileText, Plus, Search } from 'lucide-react';
import Modal from '../../components/Modal';

export default function Tenders() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tenders, setTenders] = useState([
    { id: 1, tnNo: 'TN-001-2023', bidDate: '2023-09-15', status: 'WON', totalAllotted: 5000, value: 250000000 },
    { id: 2, tnNo: 'TN-045-2023', bidDate: '2023-10-02', status: 'OPEN', totalAllotted: 0, value: 120000000 },
  ]);

  return (
    <div className="page-container">
      <div className="page-header flex justify-between items-center mb-6">
        <h1 className="page-title text-2xl font-bold flex items-center gap-2">
          <FileText className="text-primary" /> Tenders & Orders
        </h1>
        <button className="btn btn-primary flex items-center gap-2" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Create Tender
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="card p-4 bg-gradient-to-br from-gray-900 to-gray-800 border-l-4 border-primary">
          <div className="text-sm text-gray-400 mb-1">Total Pipeline Value</div>
          <div className="text-2xl font-bold text-white">₹37.0 Cr</div>
        </div>
        <div className="card p-4 bg-gradient-to-br from-gray-900 to-gray-800 border-l-4 border-success">
          <div className="text-sm text-gray-400 mb-1">Won Value</div>
          <div className="text-2xl font-bold text-white">₹25.0 Cr</div>
        </div>
        <div className="card p-4 bg-gradient-to-br from-gray-900 to-gray-800 border-l-4 border-warning">
          <div className="text-sm text-gray-400 mb-1">Conversion Rate</div>
          <div className="text-2xl font-bold text-white">67%</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header p-4 border-b border-gray-800 flex justify-between items-center">
          <h3 className="font-bold">Active Tenders</h3>
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 text-gray-500 w-4 h-4" />
            <input type="text" className="input w-full pl-9 py-2 text-sm" placeholder="Search TN No..." />
          </div>
        </div>
        <div className="card-body p-0">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase bg-gray-900">
              <tr>
                <th className="px-6 py-4">TN No</th>
                <th className="px-6 py-4">Bid Date</th>
                <th className="px-6 py-4 text-right">Total Allotted</th>
                <th className="px-6 py-4 text-right">Total Value (₹)</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tenders.map(t => (
                <tr key={t.id} className="border-b border-gray-800 hover:bg-gray-800/50 cursor-pointer">
                  <td className="px-6 py-4 font-bold text-primary">{t.tnNo}</td>
                  <td className="px-6 py-4 text-gray-300">{t.bidDate}</td>
                  <td className="px-6 py-4 text-right">{t.totalAllotted.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right font-medium">₹{(t.value / 10000000).toFixed(2)} Cr</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${t.status === 'WON' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button className="text-gray-400 hover:text-white">View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Tender">
        <div className="space-y-4 p-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">TN No</label>
              <input type="text" className="input w-full" placeholder="e.g. TN-123" />
            </div>
            <div className="form-group">
              <label className="label">Bid Date</label>
              <input type="date" className="input w-full" />
            </div>
          </div>
          <div className="form-group">
            <label className="label">Status</label>
            <select className="select w-full">
              <option>OPEN</option>
              <option>WON</option>
              <option>LOST</option>
              <option>PARTIAL</option>
            </select>
          </div>
          <div className="pt-4 border-t border-gray-700 flex justify-end gap-2">
            <button className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary">Save Tender</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
