import React, { useState } from 'react';
import { Settings as SettingsIcon, Building, Factory, Users, List, Truck, Shield } from 'lucide-react';

export default function Settings() {
  const [activeSection, setActiveSection] = useState('company');

  const sections = [
    { id: 'company', name: 'Company Profile', icon: Building },
    { id: 'lines', name: 'Production Lines', icon: Factory },
    { id: 'stages', name: 'Process Stages', icon: List },
    { id: 'discoms', name: 'DISCOMs', icon: Shield },
    { id: 'vendors', name: 'Vendors', icon: Truck },
    { id: 'team', name: 'Team Members', icon: Users },
  ];

  return (
    <div className="page-container flex h-[calc(100vh-80px)]">
      <div className="w-64 border-r border-gray-800 pr-6 mr-6">
        <h1 className="page-title text-2xl font-bold flex items-center gap-2 mb-8">
          <SettingsIcon className="text-primary" /> Settings
        </h1>
        <div className="flex flex-col gap-2">
          {sections.map(sec => {
            const Icon = sec.icon;
            return (
              <button
                key={sec.id}
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${activeSection === sec.id ? 'bg-primary/10 text-primary font-bold' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
              >
                <Icon size={18} /> {sec.name}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-10">
        {activeSection === 'company' && (
          <div className="max-w-2xl space-y-6">
            <h2 className="text-xl font-bold">Company Profile</h2>
            <div className="card p-6 space-y-4">
              <div className="form-group">
                <label className="label">Company Name</label>
                <input type="text" className="input w-full" defaultValue="ACME Transformers" />
              </div>
              <div className="form-group">
                <label className="label">Tenant Slug</label>
                <input type="text" className="input w-full" defaultValue="acme-trans" disabled />
                <p className="text-xs text-gray-500 mt-1">Used for unique URLs and data isolation.</p>
              </div>
              <button className="btn btn-primary mt-4">Save Changes</button>
            </div>
          </div>
        )}

        {activeSection !== 'company' && (
          <div className="max-w-4xl space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">{sections.find(s => s.id === activeSection)?.name}</h2>
              <button className="btn btn-primary text-sm">Add New</button>
            </div>
            <div className="card p-10 text-center text-gray-500">
              <p>CRUD management for {sections.find(s => s.id === activeSection)?.name} will be rendered here.</p>
              <p className="text-sm mt-2">Connects directly to the respective Supabase configuration tables.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
