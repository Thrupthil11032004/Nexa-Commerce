import { useEffect, useState } from 'react';
import {
  LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { Sparkles, TrendingUp, Users, RefreshCw, CheckCircle2, Cpu } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import KpiCard from '../components/KpiCard';

const COLORS = ['#ef4444', '#f59e0b', '#3d63e0', '#22c55e', '#8b5cf6'];
const currency = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function Insights() {
  const [forecast, setForecast] = useState(null);
  const [segments, setSegments] = useState(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [f, s] = await Promise.all([
        api.get('/ml/forecast/sales?months_ahead=3'),
        api.get('/ml/segments/customers?n_clusters=4'),
      ]);
      setForecast(f.data.data);
      setSegments(s.data.data);
      toast.success('AI Insights loaded');
    } catch (err) {
      toast.error('Could not load AI Insights');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const chartData = forecast
    ? [
        ...(forecast.history || []).map((h) => ({ month: h.month, actual: h.revenue })),
        ...(forecast.forecast || []).map((f) => ({ month: f.month, predicted: f.revenue })),
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Sparkles size={22} className="text-amber-500" /> AI Insights &amp; Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Sales trend forecasting and customer segmentation models</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/10 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Model
        </button>
      </div>

      {/* Model Active Banner */}
      <div className="rounded-xl border border-teal-500/20 bg-teal-500/10 p-4 flex items-center justify-between text-xs text-teal-300">
        <div className="flex items-center gap-2">
          <Cpu size={16} className="text-teal-400" />
          <span><strong>ML Engine Active:</strong> Linear Trend Sales Forecast &amp; RFM Customer Clustering models online.</span>
        </div>
        <span className="text-[11px] bg-teal-400/20 text-teal-300 px-2 py-0.5 rounded border border-teal-400/30">Live SQL / ML Proxy</span>
      </div>

      {/* Sales forecast */}
      <div className="glass-card p-5 rounded-2xl border border-white/10 bg-slate-900/60">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-amber-400" />
            <h3 className="font-display font-semibold text-white">Sales Forecast (Next 3 Months)</h3>
          </div>
          {forecast?.monthlyTrendPercent !== undefined && (
            <div className="text-xs text-slate-400">
              Monthly Trend: <span className={`font-semibold ${forecast.monthlyTrendPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {forecast.monthlyTrendPercent >= 0 ? '+' : ''}{forecast.monthlyTrendPercent}%
              </span>
            </div>
          )}
        </div>
        {forecast?.message && (
          <p className="text-xs text-slate-400 mb-4">{forecast.message}</p>
        )}
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip formatter={(v) => currency(v)} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }} />
            <Legend />
            <Line type="monotone" dataKey="actual" name="Actual Revenue" stroke="#14b8a6" strokeWidth={2.5} dot={{ r: 4 }} />
            <Line type="monotone" dataKey="predicted" name="Forecast" stroke="#f59e0b" strokeDasharray="5 5" strokeWidth={2.5} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Customer segmentation */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="glass-card p-5 rounded-2xl border border-white/10 bg-slate-900/60 xl:col-span-1">
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} className="text-teal-400" />
            <h3 className="font-display font-semibold text-white">Customer Segments</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={segments?.segments || []} dataKey="customers" nameKey="cluster_label" outerRadius={85} label>
                {(segments?.segments || []).map((entry, i) => (
                  <Cell key={entry.cluster_label} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
          {(segments?.segments || []).map((seg, i) => (
            <KpiCard
              key={seg.cluster_label}
              label={seg.cluster_label}
              value={`${seg.customers} Customers`}
              sub={`Avg spend ${currency(seg.avg_spend)} · Avg orders ${Number(seg.avg_orders).toFixed(1)}`}
              accent={['rose', 'amber', 'brand', 'green', 'violet'][i % 5]}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
