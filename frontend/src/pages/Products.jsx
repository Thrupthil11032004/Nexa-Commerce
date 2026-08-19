import { useEffect, useState, useCallback, useRef } from 'react';
import { Plus, Pencil, Trash2, AlertTriangle, ImagePlus, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';

const emptyForm = {
  name: '', sku: '', category_id: '', brand_id: '', supplier_id: '', image_url: '',
  selling_price: '', cost_price: '', tax_percent: 0, stock_quantity: 0,
  reorder_level: 10, status: 'active',
};

const currency = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function Products() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/products', { params: { page, limit: 8, search } });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    api.get('/categories', { params: { limit: 100 } }).then((r) => setCategories(r.data.data)).catch(() => {});
    api.get('/brands', { params: { limit: 100 } }).then((r) => setBrands(r.data.data)).catch(() => {});
  }, []);

  function openCreate() { setEditing(null); setForm(emptyForm); setModalOpen(true); }
  function openEdit(row) { setEditing(row); setForm({ ...emptyForm, ...row }); setModalOpen(true); }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data: res } = await api.post('/uploads/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm((f) => ({ ...f, image_url: res.data.url }));
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed — is Cloudinary configured in backend/.env?');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      const payload = { ...form };
      ['category_id', 'brand_id', 'supplier_id', 'warehouse_id'].forEach((k) => {
        if (payload[k] === '') payload[k] = null;
      });
      delete payload.category_name; delete payload.brand_name; delete payload.supplier_name; delete payload.warehouse_name;
      delete payload.created_at; delete payload.updated_at;

      if (editing) {
        await api.put(`/products/${editing.id}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/products', payload);
        toast.success('Product created');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/products/${confirmDelete.id}`);
      toast.success('Product deleted');
      setConfirmDelete(null);
      fetchData();
    } catch (err) {
      toast.error('Delete failed');
    }
  }

  const columns = [
    {
      key: 'image_url', label: '',
      render: (r) => r.image_url
        ? <img src={r.image_url} alt={r.name} className="h-9 w-9 rounded-lg object-cover" />
        : <div className="h-9 w-9 rounded-lg bg-slate-200 dark:bg-white/10" />,
    },
    { key: 'name', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    { key: 'category_name', label: 'Category' },
    { key: 'selling_price', label: 'Price', render: (r) => currency(r.selling_price) },
    {
      key: 'stock_quantity', label: 'Stock',
      render: (r) => (
        <span className={`flex items-center gap-1 ${r.stock_quantity <= r.reorder_level ? 'text-rose-500' : ''}`}>
          {r.stock_quantity <= r.reorder_level && <AlertTriangle size={13} />}
          {r.stock_quantity}
        </span>
      ),
    },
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
          <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Product Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Catalog, pricing, and stock levels</p>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus size={16} /> Add Product</button>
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
        title={editing ? 'Edit Product' : 'Add Product'}
        footer={(
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSave}>Save</button>
          </>
        )}
      >
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
          <div className="col-span-2 flex items-center gap-3">
            {form.image_url
              ? <img src={form.image_url} alt="" className="h-16 w-16 rounded-xl object-cover border border-slate-200 dark:border-white/10" />
              : <div className="h-16 w-16 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400"><ImagePlus size={20} /></div>}
            <div>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" id="product-image-input" />
              <label htmlFor="product-image-input" className="btn-secondary !py-1.5 cursor-pointer">
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                {uploading ? 'Uploading...' : 'Upload image'}
              </label>
              <p className="text-xs text-slate-400 mt-1">JPG/PNG, up to 5MB</p>
            </div>
          </div>
          <input required className="input-field col-span-2" placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input required className="input-field" placeholder="SKU" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          <select className="input-field" value={form.category_id || ''} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
            <option value="">Category...</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input-field" value={form.brand_id || ''} onChange={(e) => setForm({ ...form, brand_id: e.target.value })}>
            <option value="">Brand...</option>
            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="discontinued">Discontinued</option>
          </select>
          <input required type="number" step="0.01" className="input-field" placeholder="Selling price" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: e.target.value })} />
          <input required type="number" step="0.01" className="input-field" placeholder="Cost price" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} />
          <input type="number" step="0.01" className="input-field" placeholder="Tax %" value={form.tax_percent} onChange={(e) => setForm({ ...form, tax_percent: e.target.value })} />
          <input type="number" className="input-field" placeholder="Stock quantity" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} />
          <input type="number" className="input-field" placeholder="Reorder level" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} />
        </form>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Product"
        footer={(
          <>
            <button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn-primary !bg-rose-500 hover:!bg-rose-600" onClick={handleDelete}>Delete</button>
          </>
        )}
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Are you sure you want to delete <strong>{confirmDelete?.name}</strong>? This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
