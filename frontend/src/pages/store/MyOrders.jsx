import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, PackageOpen, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import storeApi from '../../services/storeApi';

const STATUS_STYLES = {
  pending: 'bg-slate-500/10 text-slate-300 border-slate-500/30',
  processing: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  shipped: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
  delivered: 'bg-teal-500/10 text-teal-300 border-teal-500/30',
  cancelled: 'bg-red-500/10 text-red-300 border-red-500/30',
  returned: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
};

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [detail, setDetail] = useState({});

  useEffect(() => {
    storeApi.get('/storefront/orders')
      .then(({ data }) => setOrders(data.data))
      .catch(() => toast.error('Could not load orders'))
      .finally(() => setLoading(false));
  }, []);

  async function toggleExpand(order) {
    if (expanded === order.id) { setExpanded(null); return; }
    setExpanded(order.id);
    if (!detail[order.id]) {
      const { data } = await storeApi.get(`/storefront/orders/${order.id}`);
      setDetail((d) => ({ ...d, [order.id]: data.data }));
    }
  }

  async function submitReview(productId, rating, comment, resetForm) {
    try {
      await storeApi.post('/storefront/reviews', { product_id: productId, rating, comment });
      toast.success('Review submitted — thanks!');
      resetForm();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 size={20} className="animate-spin mr-2" /> Loading orders…
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500">
        <PackageOpen size={32} className="mb-3" />
        <p className="text-sm">You haven't placed any orders yet.</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-serif text-white mb-6">My orders</h1>
      <div className="space-y-3">
        {orders.map((order) => (
          <div key={order.id} className="rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden">
            <button
              onClick={() => toggleExpand(order)}
              className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-white/[0.02] transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-white">{order.order_number}</p>
                <p className="text-xs text-slate-500">{new Date(order.placed_at).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-[11px] uppercase tracking-wide border rounded-full px-2.5 py-1 ${STATUS_STYLES[order.order_status] || STATUS_STYLES.pending}`}>
                  {order.order_status}
                </span>
                <span className="text-sm font-semibold text-white">${Number(order.total_amount).toFixed(2)}</span>
                {expanded === order.id ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
              </div>
            </button>

            {expanded === order.id && (
              <div className="border-t border-white/10 px-4 py-4 space-y-4">
                {!detail[order.id] ? (
                  <div className="flex items-center text-slate-500 text-sm"><Loader2 size={14} className="animate-spin mr-2" /> Loading details…</div>
                ) : (
                  detail[order.id].items.map((item) => (
                    <ReviewableItem key={item.id} item={item} onSubmit={submitReview} />
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewableItem({ item, onSubmit }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    if (!rating) { toast.error('Pick a star rating first'); return; }
    setSubmitting(true);
    await onSubmit(item.product_id, rating, comment, () => setDone(true));
    setSubmitting(false);
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pb-3 border-b border-white/5 last:border-0 last:pb-0">
      <div className="h-12 w-12 rounded-lg bg-slate-900/60 flex-shrink-0 overflow-hidden">
        {item.image_url && <img src={item.image_url} alt={item.product_name} className="h-full w-full object-cover" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white truncate">{item.product_name}</p>
        <p className="text-xs text-slate-500">{item.quantity} × ${Number(item.unit_price).toFixed(2)}</p>
      </div>

      {done ? (
        <span className="text-xs text-teal-400">Thanks for your review!</span>
      ) : (
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}>
                <Star size={15} className={n <= rating ? 'text-amber-400' : 'text-slate-700'} fill={n <= rating ? 'currentColor' : 'none'} />
              </button>
            ))}
          </div>
          <input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional comment"
            className="w-40 rounded-md bg-slate-900/60 border border-white/10 px-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400/50"
          />
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="text-xs font-medium text-teal-400 hover:text-teal-300 disabled:opacity-50"
          >
            {submitting ? '…' : 'Submit'}
          </button>
        </div>
      )}
    </div>
  );
}
