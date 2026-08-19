import { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, PackagePlus, PackageMinus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';

export default function Inventory() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ quantity: 1, movement_type: 'inbound', notes: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/products', {
        params: { page, limit: 8, search, lowStock: lowStockOnly || undefined },
      });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [page, search, lowStockOnly]);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function handleAdjust(e) {
    e.preventDefault();
    try {
      await api.patch(`/products/${adjustModal.id}/stock`, adjustForm);
      toast.success('Stock updated');
      setAdjustModal(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  }

  const columns = [
    { key: 'name', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    { key: 'warehouse_name', label: 'Warehouse' },
    {
      key: 'stock_quantity', label: 'Stock',
      render: (r) => (
        <span className={`flex items-center gap-1 font-medium ${r.stock_quantity <= r.reorder_level ? 'text-rose-500' : 'text-slate-700 dark:text-slate-200'}`}>
          {r.stock_quantity <= r.reorder_level && <AlertTriangle size={13} />}
          {r.stock_quantity}
        </span>
      ),
    },
    { key: 'reorder_level', label: 'Reorder Level' },
    {
      key: 'inventory_value', label: 'Inventory Value',
      render: (r) => `₹${(r.stock_quantity * r.cost_price).toLocaleString('en-IN')}`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Inventory Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Stock levels, valuation, and reorder alerts</p>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 w-fit">
        <input type="checkbox" checked={lowStockOnly} onChange={(e) => { setLowStockOnly(e.target.checked); setPage(1); }} />
        Show low stock only
      </label>

      <DataTable
        columns={columns} data={data} loading={loading} search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        pagination={pagination} onPageChange={setPage}
        actions={(row) => (
          <div className="flex justify-end gap-2">
            <button
              onClick={() => { setAdjustModal(row); setAdjustForm({ quantity: 1, movement_type: 'inbound', notes: '' }); }}
              className="text-slate-400 hover:text-emerald-500" title="Adjust stock"
            >
              <PackagePlus size={16} />
            </button>
          </div>
        )}
      />

      <Modal
        open={!!adjustModal}
        onClose={() => setAdjustModal(null)}
        title={`Adjust Stock — ${adjustModal?.name || ''}`}
        footer={<><button className="btn-secondary" onClick={() => setAdjustModal(null)}>Cancel</button><button className="btn-primary" onClick={handleAdjust}>Apply</button></>}
      >
        <form onSubmit={handleAdjust} className="space-y-3">
          <select className="input-field" value={adjustForm.movement_type} onChange={(e) => setAdjustForm({ ...adjustForm, movement_type: e.target.value })}>
            <option value="inbound">Inbound (add stock)</option>
            <option value="outbound">Outbound (remove stock)</option>
            <option value="damaged">Damaged</option>
            <option value="returned">Returned</option>
            <option value="adjustment">Manual Adjustment</option>
          </select>
          <input type="number" min="1" required className="input-field" placeholder="Quantity" value={adjustForm.quantity} onChange={(e) => setAdjustForm({ ...adjustForm, quantity: Number(e.target.value) })} />
          <textarea className="input-field" rows={2} placeholder="Notes (optional)" value={adjustForm.notes} onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })} />
        </form>
      </Modal>
    </div>
  );
}
