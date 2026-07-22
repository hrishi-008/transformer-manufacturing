import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { Plus, Edit2, Trash2, Search, Upload, AlertCircle, Check } from 'lucide-react';

const CATEGORIES = ['ALL', 'TANK MATERIAL', 'INSULATION', 'CORE', 'WINDING', 'CONSUMABLE', 'ACCESSORIES'];
const UNITS = ['Nos', 'Kgs', 'ltrs', 'Set', 'Meters'];
const KVA_RATINGS = ['ALL', '10', '16', '25', '63', '100', '200', '315', '500'];

const ItemsMaster = () => {
  const { tenant } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    sr_no: '',
    name: '',
    description: '',
    unit: 'Nos',
    category: 'TANK MATERIAL',
    applicable_kva: 'ALL',
    opening_balance: 0,
    reorder_level: 0
  });
  const [selectedItems, setSelectedItems] = useState([]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (tenant?.id) {
      fetchItems();
    }
  }, [tenant]);

  const fetchItems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('tenant_id', tenant.id)
      .eq('is_active', true)
      .order('sr_no', { ascending: true });
      
    if (error) {
      console.error('Error fetching items:', error);
    } else {
      setItems(data || []);
    }
    setLoading(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      tenant_id: tenant.id,
      is_active: true,
      sr_no: parseInt(formData.sr_no) || 0,
      opening_balance: parseFloat(formData.opening_balance) || 0,
      reorder_level: parseFloat(formData.reorder_level) || 0,
    };

    if (editingItem) {
      const { error } = await supabase
        .from('items')
        .update(payload)
        .eq('id', editingItem.id);
      if (!error) {
        setIsModalOpen(false);
        fetchItems();
      }
    } else {
      const { error } = await supabase
        .from('items')
        .insert([payload]);
      if (!error) {
        setIsModalOpen(false);
        fetchItems();
      }
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      sr_no: item.sr_no || '',
      name: item.name || '',
      description: item.description || '',
      unit: item.unit || 'Nos',
      category: item.category || 'TANK MATERIAL',
      applicable_kva: item.applicable_kva || 'ALL',
      opening_balance: item.opening_balance || 0,
      reorder_level: item.reorder_level || 0
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      const { error } = await supabase
        .from('items')
        .update({ is_active: false })
        .eq('id', id);
      if (!error) fetchItems();
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) return;
    if (window.confirm(`Are you sure you want to delete ${selectedItems.length} items?`)) {
      const { error } = await supabase
        .from('items')
        .update({ is_active: false })
        .in('id', selectedItems);
      if (!error) {
        setSelectedItems([]);
        fetchItems();
      }
    }
  };

  const handleCSVImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const csvData = event.target.result;
      const rows = csvData.split('\n').filter(row => row.trim());
      const headers = rows[0].split(',').map(h => h.trim().toLowerCase());
      
      const parsedItems = rows.slice(1).map(row => {
        const values = row.split(',');
        const item = { tenant_id: tenant.id, is_active: true };
        headers.forEach((header, index) => {
          if (header === 'sr_no' || header === 'opening_balance' || header === 'reorder_level') {
            item[header] = parseFloat(values[index]) || 0;
          } else {
            item[header] = values[index]?.trim();
          }
        });
        return item;
      });

      if (parsedItems.length > 0) {
        const { error } = await supabase.from('items').insert(parsedItems);
        if (!error) fetchItems();
      }
    };
    reader.readAsText(file);
    e.target.value = null; // reset
  };

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            item.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, searchTerm, categoryFilter]);

  const columns = [
    { header: 'SR No', accessor: 'sr_no' },
    { header: 'Item Name', accessor: 'name' },
    { header: 'Description', accessor: 'description' },
    { header: 'Unit', accessor: 'unit' },
    { header: 'Category', accessor: 'category' },
    { header: 'Applicable kVA', accessor: 'applicable_kva' },
    { header: 'Opening Bal', accessor: 'opening_balance' },
    { header: 'Reorder Level', accessor: 'reorder_level' },
    { 
      header: 'Status', 
      accessor: (row) => {
        // Mock closing balance for now - usually calculated from inward/outward
        const closing_balance = row.opening_balance; 
        if (closing_balance < row.reorder_level) {
          return <span className="badge-danger text-xs px-2 py-1 rounded flex items-center gap-1 w-max"><AlertCircle size={12}/> Low Stock</span>;
        }
        return <span className="badge-success text-xs px-2 py-1 rounded flex items-center gap-1 w-max"><Check size={12}/> OK</span>;
      }
    },
    {
      header: 'Actions',
      accessor: (row) => (
        <div className="flex gap-2">
          <button onClick={() => handleEdit(row)} className="text-[var(--color-primary)] hover:opacity-80 transition-opacity">
            <Edit2 size={18} />
          </button>
          <button onClick={() => handleDelete(row.id)} className="text-[var(--color-danger)] hover:opacity-80 transition-opacity">
            <Trash2 size={18} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title text-2xl font-bold">Items Master</h1>
          <p className="text-gray-400 text-sm mt-1">Manage inventory items, categories, and reorder levels.</p>
        </div>
        <div className="flex items-center gap-3">
          <input 
            type="file" 
            accept=".csv" 
            ref={fileInputRef} 
            onChange={handleCSVImport} 
            className="hidden" 
          />
          <button className="btn btn-secondary flex items-center gap-2" onClick={() => fileInputRef.current?.click()}>
            <Upload size={18} /> Import CSV
          </button>
          {selectedItems.length > 0 && (
            <button className="btn btn-danger flex items-center gap-2" onClick={handleBulkDelete}>
              <Trash2 size={18} /> Delete Selected ({selectedItems.length})
            </button>
          )}
          <button 
            className="btn btn-primary flex items-center gap-2"
            onClick={() => {
              setEditingItem(null);
              setFormData({
                sr_no: '', name: '', description: '', unit: 'Nos', category: 'TANK MATERIAL',
                applicable_kva: 'ALL', opening_balance: 0, reorder_level: 0
              });
              setIsModalOpen(true);
            }}
          >
            <Plus size={18} /> Add Item
          </button>
        </div>
      </div>

      <div className="card glass mb-6">
        <div className="card-body">
          <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                className="input w-full pl-10" 
                placeholder="Search by name or category..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2 mb-6">
            {CATEGORIES.map(cat => (
              <button 
                key={cat}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${categoryFilter === cat ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-gray-300 hover:bg-gray-700'}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="table-wrap">
            <DataTable 
              columns={columns} 
              data={filteredItems} 
              isLoading={loading}
              selectable={true}
              selectedRows={selectedItems}
              onSelectionChange={setSelectedItems}
            />
          </div>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem ? "Edit Item" : "Add New Item"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="label">SR No</label>
              <input type="number" className="input w-full" name="sr_no" value={formData.sr_no} onChange={handleInputChange} required />
            </div>
            <div className="form-group">
              <label className="label">Item Name</label>
              <input type="text" className="input w-full" name="name" value={formData.name} onChange={handleInputChange} required />
            </div>
            <div className="form-group md:col-span-2">
              <label className="label">Description</label>
              <textarea className="input w-full resize-none h-20" name="description" value={formData.description} onChange={handleInputChange}></textarea>
            </div>
            <div className="form-group">
              <label className="label">Unit</label>
              <select className="select w-full" name="unit" value={formData.unit} onChange={handleInputChange}>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Category</label>
              <select className="select w-full" name="category" value={formData.category} onChange={handleInputChange}>
                {CATEGORIES.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Applicable kVA</label>
              <select className="select w-full" name="applicable_kva" value={formData.applicable_kva} onChange={handleInputChange}>
                {KVA_RATINGS.map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Opening Balance</label>
              <input type="number" step="0.01" className="input w-full" name="opening_balance" value={formData.opening_balance} onChange={handleInputChange} />
            </div>
            <div className="form-group">
              <label className="label">Reorder Level</label>
              <input type="number" step="0.01" className="input w-full" name="reorder_level" value={formData.reorder_level} onChange={handleInputChange} />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">{editingItem ? 'Save Changes' : 'Add Item'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ItemsMaster;
