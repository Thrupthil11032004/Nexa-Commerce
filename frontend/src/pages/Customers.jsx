import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';

const emptyForm = {
  first_name: '', last_name: '', email: '', phone: '', city: '', state: '', country: '',
  loyalty_status: 'bronze', segment: 'new',
};

export default function Customers() {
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
      const { data: res } = await api.get('/customers', { params: { page, limit: 8, search } });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(row) {
    setEditing(row);
    setForm({ ...emptyForm, ...row });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/customers/${editing.id}`, form);
        toast.success('Customer updated');
      } else {
        await api.post('/customers', form);
        toast.success('Customer created');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/customers/${confirmDelete.id}`);
      toast.success('Customer deleted');
      setConfirmDelete(null);
      fetchData();
    } catch (err) {
      toast.error('Delete failed');
    }
  }

  const columns = [
    { key: 'name', label: 'Name', render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'email', label: 'Email' },
    { key: 'city', label: 'City' },
    { key: 'country', label: 'Country' },
    {
      key: 'loyalty_status', label: 'Loyalty',
      render: (r) => <span className="badge bg-brand-500/10 text-brand-600 dark:text-brand-300 capitalize">{r.loyalty_status}</span>,
    },
    {
      key: 'segment', label: 'Segment',
      render: (r) => <span className="badge bg-violet-500/10 text-violet-600 dark:text-violet-300 capitalize">{r.segment}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Customer Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Demographics, loyalty, and purchase behavior</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Add Customer</button>
      </div>

      <DataTable
        columns={columns}
        data={data}
        loading={loading}
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        pagination={pagination}
        onPageChange={setPage}
        actions={(row) => (
          <div className="flex justify-end gap-2">
            <button onClick={() => openEdit(row)} className="text-slate-400 hover:text-brand-500"><Pencil size={16} /></button>
            <button onClick={() => setConfirmDelete(row)} className="text-slate-400 hover:text-rose-500"><Trash2 size={16} /></button>
          </div>
        )}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Customer' : 'Add Customer'}
        footer={(
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave}>Save</button>
          </>
        )}
      >
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
          <input required className="input-field" placeholder="First name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
          <input required className="input-field" placeholder="Last name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
          <input required type="email" className="input-field col-span-2" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input-field" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="input-field" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input className="input-field" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          <input className="input-field" placeholder="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
          <select className="input-field" value={form.loyalty_status} onChange={(e) => setForm({ ...form, loyalty_status: e.target.value })}>
            <option value="bronze">Bronze</option>
            <option value="silver">Silver</option>
            <option value="gold">Gold</option>
            <option value="platinum">Platinum</option>
          </select>
          <select className="input-field" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })}>
            <option value="new">New</option>
            <option value="regular">Regular</option>
            <option value="loyal">Loyal</option>
            <option value="churn_risk">Churn Risk</option>
          </select>
        </form>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Customer"
        footer={(
          <>
            <button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn-primary !bg-rose-500 hover:!bg-rose-600" onClick={handleDelete}>Delete</button>
          </>
        )}
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Are you sure you want to delete <strong>{confirmDelete?.first_name} {confirmDelete?.last_name}</strong>? This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
