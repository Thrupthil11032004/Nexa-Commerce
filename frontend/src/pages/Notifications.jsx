import { useEffect, useState, useCallback } from 'react';
import { CheckCheck, Info, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const typeConfig = {
  info: { icon: Info, cls: 'text-blue-500 bg-blue-500/10' },
  warning: { icon: AlertTriangle, cls: 'text-amber-500 bg-amber-500/10' },
  success: { icon: CheckCircle2, cls: 'text-emerald-500 bg-emerald-500/10' },
  error: { icon: XCircle, cls: 'text-rose-500 bg-rose-500/10' },
};

export default function Notifications() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/notifications', { params: { limit: 50 } });
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function markRead(row) {
    try {
      await api.put(`/notifications/${row.id}`, { is_read: 1 });
      setData((prev) => prev.map((n) => (n.id === row.id ? { ...n, is_read: 1 } : n)));
    } catch (err) {
      toast.error('Failed to update');
    }
  }

  async function markAllRead() {
    try {
      await Promise.all(data.filter((n) => !n.is_read).map((n) => api.put(`/notifications/${n.id}`, { is_read: 1 })));
      toast.success('All marked as read');
      fetchData();
    } catch (err) {
      toast.error('Failed to update all');
    }
  }

  const filtered = filter === 'unread' ? data.filter((n) => !n.is_read) : data;
  const unreadCount = data.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Notifications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{unreadCount} unread</p>
        </div>
        <button onClick={markAllRead} className="btn-secondary"><CheckCheck size={16} /> Mark all read</button>
      </div>

      <div className="flex gap-2">
        {['all', 'unread'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-colors ${filter === f ? 'bg-brand-500 text-white' : 'btn-secondary'}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="glass-card divide-y divide-slate-100 dark:divide-white/5">
        {loading ? (
          <div className="p-8 text-center text-slate-400 text-sm">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">No notifications</div>
        ) : (
          filtered.map((n) => {
            const cfg = typeConfig[n.type] || typeConfig.info;
            const Icon = cfg.icon;
            return (
              <div key={n.id} className={`p-4 flex items-start gap-3 ${!n.is_read ? 'bg-brand-500/5' : ''}`}>
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.cls}`}>
                  <Icon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800 dark:text-white">{n.title}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">{n.message}</div>
                  <div className="text-xs text-slate-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
                </div>
                {!n.is_read && (
                  <button onClick={() => markRead(n)} className="text-xs text-brand-500 hover:underline shrink-0">Mark read</button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
