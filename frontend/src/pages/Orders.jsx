import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';

const currency = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const statusStyles = {
  pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
  processing: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  shipped: 'bg-violet-500/10 text-violet-600 dark:text-violet-300',
  delivered: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  cancelled: 'bg-rose-500/10 text-rose-600 dark:text-rose-300',
  returned: 'bg-slate-500/10 text-slate-500',
};

const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];

export default function Orders() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/orders', {
        params: { page, limit: 8, search, status: statusFilter || undefined },
      });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function handleStatusChange(order, newStatus) {
    try {
      await api.patch(`/orders/${order.id}/status`, { order_status: newStatus });
      toast.success(`Order ${order.order_number} marked as ${newStatus}`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  }

  const columns = [
    { key: 'order_number', label: 'Order #' },
    { key: 'customer_name', label: 'Customer' },
    { key: 'placed_at', label: 'Date', render: (r) => new Date(r.placed_at).toLocaleDateString() },
    { key: 'total_amount', label: 'Total', render: (r) => currency(r.total_amount) },
    { key: 'payment_method', label: 'Payment' },
    {
      key: 'order_status', label: 'Status',
      render: (r) => (
        <select
          value={r.order_status}
          onChange={(e) => handleStatusChange(r, e.target.value)}
          className={`badge capitalize border-0 cursor-pointer ${statusStyles[r.order_status] || ''}`}
        >
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Orders</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Track and manage all customer orders</p>
      </div>

      <div className="flex gap-3">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="input-field w-48"
        >
          <option value="">All statuses</option>
          {statuses.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={data}
        loading={loading}
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        pagination={pagination}
        onPageChange={setPage}
      />
    </div>
  );
}
