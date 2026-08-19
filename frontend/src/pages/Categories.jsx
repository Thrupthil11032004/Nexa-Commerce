import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';

export default function Categories() {
  const [tab, setTab] = useState('categories');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get(`/${tab}`, { params: { limit: 50 } });
      setData(res.data);
    } catch (err) {
      toast.error(`Failed to load ${tab}`);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function openCreate() { setEditing(null); setForm({ name: '', description: '' }); setModalOpen(true); }
  function openEdit(row) { setEditing(row); setForm({ name: row.name, description: row.description || '' }); setModalOpen(true); }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/${tab}/${editing.id}`, form);
        toast.success('Updated successfully');
      } else {
        await api.post(`/${tab}`, form);
        toast.success('Created successfully');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/${tab}/${confirmDelete.id}`);
      toast.success('Deleted successfully');
      setConfirmDelete(null);
      fetchData();
    } catch (err) {
      toast.error('Delete failed');
    }
  }

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'description', label: 'Description' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Categories & Brands</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Organize your product catalog</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Add {tab === 'categories' ? 'Category' : 'Brand'}</button>
      </div>

      <div className="flex gap-2">
        {['categories', 'brands'].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-brand-500 text-white' : 'btn-secondary'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns} data={data} loading={loading}
        actions={(row) => (
          <div className="flex justify-end gap-2">
            <button onClick={() => openEdit(row)} className="text-slate-400 hover:text-brand-500"><Pencil size={16} /></button>
            <button onClick={() => setConfirmDelete(row)} className="text-slate-400 hover:text-rose-500"><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit' : 'Add'}
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave}>Save</button></>}>
        <form onSubmit={handleSave} className="space-y-3">
          <input required className="input-field" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <textarea className="input-field" rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </form>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Confirm Delete"
        footer={<><button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button><button className="btn-primary !bg-rose-500 hover:!bg-rose-600" onClick={handleDelete}>Delete</button></>}>
        <p className="text-sm text-slate-600 dark:text-slate-300">Delete <strong>{confirmDelete?.name}</strong>? This cannot be undone.</p>
      </Modal>
    </div>
  );
}
