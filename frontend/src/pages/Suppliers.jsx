import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';

const emptyForm = { name: '', contact_person: '', email: '', phone: '', city: '', country: '', status: 'active' };

export default function Suppliers() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/suppliers', { params: { page, limit: 8, search } });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function openCreate() { setEditing(null); setForm(emptyForm); setModalOpen(true); }
  function openEdit(row) { setEditing(row); setForm({ ...emptyForm, ...row }); setModalOpen(true); }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/suppliers/${editing.id}`, form);
        toast.success('Supplier updated');
      } else {
        await api.post('/suppliers', form);
        toast.success('Supplier created');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/suppliers/${confirmDelete.id}`);
      toast.success('Supplier deleted');
      setConfirmDelete(null);
      fetchData();
    } catch (err) {
      toast.error('Delete failed');
    }
  }

  const columns = [
    { key: 'name', label: 'Supplier' },
    { key: 'contact_person', label: 'Contact' },
    { key: 'email', label: 'Email' },
    { key: 'city', label: 'City' },
    { key: 'rating', label: 'Rating' },
    {
      key: 'status', label: 'Status',
      render: (r) => (
        <span className={`badge capitalize ${r.status === 'active' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300' : 'bg-slate-500/10 text-slate-500'}`}>
          {r.status}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Suppliers</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Vendor directory and performance</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Add Supplier</button>
      </div>

      <DataTable
        columns={columns} data={data} loading={loading} search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        pagination={pagination} onPageChange={setPage}
        actions={(row) => (
          <div className="flex justify-end gap-2">
            <button onClick={() => openEdit(row)} className="text-slate-400 hover:text-brand-500"><Pencil size={16} /></button>
            <button onClick={() => setConfirmDelete(row)} className="text-slate-400 hover:text-rose-500"><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Supplier' : 'Add Supplier'}
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave}>Save</button></>}>
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
          <input required className="input-field col-span-2" placeholder="Supplier name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input-field" placeholder="Contact person" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
          <input type="email" className="input-field" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input-field" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="input-field" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input className="input-field" placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
          <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </form>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Supplier"
        footer={<><button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button><button className="btn-primary !bg-rose-500 hover:!bg-rose-600" onClick={handleDelete}>Delete</button></>}>
        <p className="text-sm text-slate-600 dark:text-slate-300">Delete <strong>{confirmDelete?.name}</strong>? This cannot be undone.</p>
      </Modal>
    </div>
  );
}
