import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import KpiCard from '../components/KpiCard';

const currency = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const statusStyles = {
  requested: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
  approved: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  rejected: 'bg-rose-500/10 text-rose-600 dark:text-rose-300',
  completed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
};

export default function Returns() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/returns', { params: { page, limit: 8 } });
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Failed to load returns');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function updateStatus(row, status) {
    try {
      await api.put(`/returns/${row.id}`, { status });
      toast.success(`Return marked as ${status}`);
      fetchData();
    } catch (err) {
      toast.error('Update failed');
    }
  }

  const pendingCount = data.filter((r) => r.status === 'requested').length;
  const totalRefunded = data.filter((r) => r.status === 'completed').reduce((s, r) => s + Number(r.refund_amount), 0);

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'order_id', label: 'Order ID' },
    { key: 'product_id', label: 'Product ID' },
    { key: 'reason', label: 'Reason' },
    { key: 'quantity', label: 'Qty' },
    { key: 'refund_amount', label: 'Refund', render: (r) => currency(r.refund_amount) },
    {
      key: 'status', label: 'Status',
      render: (r) => <span className={`badge capitalize ${statusStyles[r.status] || ''}`}>{r.status}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Returns & Refunds</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Review and process return requests</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <KpiCard label="Pending Requests" value={pendingCount} accent="amber" />
        <KpiCard label="Total Refunded" value={currency(totalRefunded)} accent="rose" />
        <KpiCard label="Total Requests" value={pagination?.total ?? data.length} accent="brand" />
      </div>

      <DataTable
        columns={columns} data={data} loading={loading}
        pagination={pagination} onPageChange={setPage}
        actions={(row) => (
          row.status === 'requested' ? (
            <div className="flex justify-end gap-2">
              <button onClick={() => updateStatus(row, 'approved')} className="text-slate-400 hover:text-emerald-500" title="Approve">
                <CheckCircle2 size={16} />
              </button>
              <button onClick={() => updateStatus(row, 'rejected')} className="text-slate-400 hover:text-rose-500" title="Reject">
                <XCircle size={16} />
              </button>
            </div>
          ) : row.status === 'approved' ? (
            <button onClick={() => updateStatus(row, 'completed')} className="btn-secondary !py-1 !px-2 text-xs">Mark completed</button>
          ) : null
        )}
      />
    </div>
  );
}
