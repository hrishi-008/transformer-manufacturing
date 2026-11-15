import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/AuthContext';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { Plus, Edit2, Trash2, Search, Upload, AlertCircle, Check } from 'lucide-react';
import { KVA_RATINGS as RATINGS } from '../../lib/formulaEngine';
import { Step, Field, ChoiceChips, NumberInput, MoreDetails, FormActions } from '../../components/form/FormKit';
import { useToast, friendlyError } from '../../components/form/Toast';

const CATEGORIES = ['ALL', 'TANK MATERIAL', 'INSULATION', 'CORE', 'WINDING', 'CONSUMABLE', 'ACCESSORIES'];
const UNITS = ['Nos', 'Kgs', 'ltrs', 'Set', 'Meters'];
const KVA_RATINGS = ['ALL', ...RATINGS.map(String)];

const ItemsMaster = () => {
  const { tenant } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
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

  const set = patch => { setFormError(''); setFormData(prev => ({ ...prev, ...patch })); };
  const nextSrNo = () => items.reduce((m, i) => Math.max(m, parseInt(i.sr_no) || 0), 0) + 1;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) { setFormError('Type the item name.'); return; }
    if (!tenant?.id) { setFormError('Your login is not linked to the company yet. Please tell your admin.'); return; }
    const payload = {
      ...formData,
      name: formData.name.trim(),
      tenant_id: tenant.id,
      is_active: true,
      sr_no: parseInt(formData.sr_no) || nextSrNo(),
      opening_balance: parseFloat(formData.opening_balance) || 0,
      reorder_level: parseFloat(formData.reorder_level) || 0,
    };

    setSaving(true);
    const { error } = editingItem
      ? await supabase.from('items').update(payload).eq('id', editingItem.id)
      : await supabase.from('items').insert([payload]);
    setSaving(false);
    if (error) { setFormError(friendlyError(error)); return; }
    toast.success(editingItem ? `Saved changes to ${payload.name}.` : `Added ${payload.name}.`);
    setIsModalOpen(false);
    fetchItems();
  };

  const handleEdit = (item) => {
    setFormError('');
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
        if (error) toast.error('Could not import the file: ' + friendlyError(error));
        else { toast.success(`Imported ${parsedItems.length} items.`); fetchItems(); }
      }
    };
    reader.readAsText(file);
    e.target.value = null; // reset
  };

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const q = searchTerm.toLowerCase();
      const matchesSearch = (item.name || '').toLowerCase().includes(q) ||
                            (item.category || '').toLowerCase().includes(q);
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
              setFormError('');
              setFormData({
                sr_no: String(nextSrNo()), name: '', description: '', unit: 'Nos', category: 'TANK MATERIAL',
                applicable_kva: 'ALL', opening_balance: '', reorder_level: ''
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} closeOnOverlay={false} size="lg"
        title={editingItem ? 'Edit item' : 'Add a new item'} bodyClassName="fk-modal-body">
        <form onSubmit={handleSubmit} className="fk-form" noValidate>
          <Step n={1} title="Item name">
            <input type="text" className="input" style={{ minHeight: 42 }} autoFocus value={formData.name}
              placeholder="e.g. CRGO core lamination" aria-label="Item name"
              onChange={e => set({ name: e.target.value })} />
          </Step>
          <Step n={2} title="Counted in">
            <ChoiceChips options={UNITS} value={formData.unit} onChange={v => set({ unit: v })} ariaLabel="Unit" />
          </Step>
          <Step n={3} title="Type of item">
            <ChoiceChips options={CATEGORIES.slice(1)} value={formData.category} onChange={v => set({ category: v })} ariaLabel="Category" />
          </Step>
          <MoreDetails
            title="Stock levels and other details"
            filled={[formData.description, formData.opening_balance, formData.reorder_level, formData.applicable_kva !== 'ALL' ? 1 : ''].filter(v => v !== '' && v !== 0 && v != null).length}
          >
            <div className="fk-two">
              <Field label="Stock in hand today" hint="Opening balance" htmlFor="it-open">
                <NumberInput id="it-open" unit={formData.unit} value={formData.opening_balance} onChange={v => set({ opening_balance: v })} />
              </Field>
              <Field label="Warn me when stock falls below" hint="Reorder level" htmlFor="it-reorder">
                <NumberInput id="it-reorder" unit={formData.unit} value={formData.reorder_level} onChange={v => set({ reorder_level: v })} />
              </Field>
            </div>
            <Field label="Used in which kVA?">
              <ChoiceChips small options={KVA_RATINGS.map(k => ({ value: k, label: k === 'ALL' ? 'All ratings' : k }))}
                value={formData.applicable_kva} onChange={v => set({ applicable_kva: v })} ariaLabel="Applicable kVA" />
            </Field>
            <Field label="Description" htmlFor="it-desc">
              <input id="it-desc" type="text" className="input" value={formData.description} onChange={e => set({ description: e.target.value })} />
            </Field>
            <Field label="Serial number (SR No)" hint="Filled in for you. Change it only if your register uses a different number." htmlFor="it-sr">
              <input id="it-sr" type="number" className="input" style={{ maxWidth: 160 }} value={formData.sr_no} onChange={e => set({ sr_no: e.target.value })} />
            </Field>
          </MoreDetails>
          <FormActions error={formError} saving={saving} onCancel={() => setIsModalOpen(false)}
            saveLabel={editingItem ? 'Save changes' : 'Add item'} />
        </form>
      </Modal>
    </div>
  );
};

export default ItemsMaster;
