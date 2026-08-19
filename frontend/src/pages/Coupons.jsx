import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';

const emptyForm = {
  code: '', discount_type: 'percent', discount_value: 10, min_order_value: 0,
  max_uses: 100, valid_from: '', valid_to: '', is_active: 1,
};

export default function Coupons() {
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
      const { data: res } = await api.get('/coupons', { params: { page, limit: 8, search } });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function openCreate() { setEditing(null); setForm(emptyForm); setModalOpen(true); }
  function openEdit(row) {
    setEditing(row);
    setForm({ ...emptyForm, ...row, valid_from: row.valid_from?.slice(0, 10), valid_to: row.valid_to?.slice(0, 10) });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/coupons/${editing.id}`, form);
        toast.success('Coupon updated');
      } else {
        await api.post('/coupons', form);
        toast.success('Coupon created');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/coupons/${confirmDelete.id}`);
      toast.success('Coupon deleted');
      setConfirmDelete(null);
      fetchData();
    } catch (err) {
      toast.error('Delete failed');
    }
  }

  function copyCode(code) {
    navigator.clipboard.writeText(code);
    toast.success(`Copied "${code}"`);
  }

  const columns = [
    {
      key: 'code', label: 'Code',
      render: (r) => (
        <button onClick={() => copyCode(r.code)} className="flex items-center gap-1 font-mono font-medium text-brand-600 dark:text-brand-300">
          {r.code} <Copy size={12} />
        </button>
      ),
    },
    {
      key: 'discount', label: 'Discount',
      render: (r) => r.discount_type === 'percent' ? `${r.discount_value}%` : `₹${r.discount_value}`,
    },
    { key: 'min_order_value', label: 'Min Order', render: (r) => `₹${r.min_order_value}` },
    { key: 'used_count', label: 'Used', render: (r) => `${r.used_count} / ${r.max_uses}` },
    { key: 'valid_to', label: 'Expires', render: (r) => r.valid_to ? new Date(r.valid_to).toLocaleDateString() : '—' },
    {
      key: 'is_active', label: 'Status',
      render: (r) => (
        <span className={`badge ${r.is_active ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300' : 'bg-slate-500/10 text-slate-500'}`}>
          {r.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Coupons & Discounts</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Promotional codes and usage tracking</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Add Coupon</button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Coupon' : 'Add Coupon'}
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave}>Save</button></>}>
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
          <input required className="input-field col-span-2 font-mono uppercase" placeholder="CODE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
          <select className="input-field" value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
            <option value="percent">Percent off</option>
            <option value="flat">Flat amount off</option>
          </select>
          <input required type="number" className="input-field" placeholder="Discount value" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} />
          <input type="number" className="input-field" placeholder="Min order value" value={form.min_order_value} onChange={(e) => setForm({ ...form, min_order_value: e.target.value })} />
          <input type="number" className="input-field" placeholder="Max uses" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} />
          <input type="date" className="input-field" value={form.valid_from} onChange={(e) => setForm({ ...form, valid_from: e.target.value })} />
          <input type="date" className="input-field" value={form.valid_to} onChange={(e) => setForm({ ...form, valid_to: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 col-span-2">
            <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked ? 1 : 0 })} />
            Active
          </label>
        </form>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Coupon"
        footer={<><button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button><button className="btn-primary !bg-rose-500 hover:!bg-rose-600" onClick={handleDelete}>Delete</button></>}>
        <p className="text-sm text-slate-600 dark:text-slate-300">Delete <strong>{confirmDelete?.code}</strong>? This cannot be undone.</p>
      </Modal>
    </div>
  );
}
