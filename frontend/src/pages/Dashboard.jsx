import { useEffect, useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  DollarSign, ShoppingBag, Users, Package, TrendingUp, AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import KpiCard from '../components/KpiCard';

const COLORS = ['#3d63e0', '#5c85f5', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
const currency = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function Dashboard() {
  const [kpis, setKpis] = useState(null);
  const [revenueTrend, setRevenueTrend] = useState([]);
  const [salesByCategory, setSalesByCategory] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [statusBreakdown, setStatusBreakdown] = useState([]);
  const [geography, setGeography] = useState([]);
  const [segments, setSegments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [k, rt, sc, tp, sb, geo, seg] = await Promise.all([
          api.get('/dashboard/kpis'),
          api.get('/dashboard/revenue-trend?months=6'),
          api.get('/dashboard/sales-by-category'),
          api.get('/dashboard/top-products?limit=5'),
          api.get('/dashboard/order-status-breakdown'),
          api.get('/dashboard/sales-by-geography'),
          api.get('/dashboard/customer-segments'),
        ]);
        setKpis(k.data.data);
        setRevenueTrend(rt.data.data);
        setSalesByCategory(sc.data.data);
        setTopProducts(tp.data.data);
        setStatusBreakdown(sb.data.data);
        setGeography(geo.data.data);
        setSegments(seg.data.data);
      } catch (err) {
        toast.error('Failed to load dashboard data. Is the backend running?');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Business Overview</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Real-time snapshot of sales, customers and inventory</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard icon={DollarSign} label="Total Revenue" value={loading ? '—' : currency(kpis?.totalRevenue)} accent="green" />
        <KpiCard icon={TrendingUp} label="Gross Profit" value={loading ? '—' : currency(kpis?.grossProfit)} accent="brand" />
        <KpiCard icon={ShoppingBag} label="Total Orders" value={loading ? '—' : kpis?.totalOrders} accent="violet" />
        <KpiCard icon={Package} label="Avg Order Value" value={loading ? '—' : currency(kpis?.averageOrderValue)} accent="amber" />
        <KpiCard icon={Users} label="Total Customers" value={loading ? '—' : kpis?.totalCustomers} accent="brand" />
        <KpiCard icon={AlertTriangle} label="Low Stock Items" value={loading ? '—' : kpis?.lowStockProducts} accent="rose" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Completed Orders" value={loading ? '—' : kpis?.completedOrders} accent="green" />
        <KpiCard label="Pending Orders" value={loading ? '—' : kpis?.pendingOrders} accent="amber" />
        <KpiCard label="Cancelled Orders" value={loading ? '—' : kpis?.cancelledOrders} accent="rose" />
        <KpiCard label="Repeat Customer Rate" value={loading ? '—' : `${kpis?.repeatCustomerRate}%`} accent="violet" />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="glass-card p-5 xl:col-span-2">
          <h3 className="font-display font-semibold text-slate-800 dark:text-white mb-4">Revenue Trend</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={revenueTrend}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3d63e0" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3d63e0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => currency(v)} />
              <Area type="monotone" dataKey="revenue" stroke="#3d63e0" fill="url(#rev)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="font-display font-semibold text-slate-800 dark:text-white mb-4">Order Status</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={statusBreakdown} dataKey="count" nameKey="status" innerRadius={55} outerRadius={90} paddingAngle={3}>
                {statusBreakdown.map((entry, i) => (
                  <Cell key={entry.status} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="glass-card p-5">
          <h3 className="font-display font-semibold text-slate-800 dark:text-white mb-4">Sales by Category</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={salesByCategory}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="category" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => currency(v)} />
              <Bar dataKey="revenue" fill="#3d63e0" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="font-display font-semibold text-slate-800 dark:text-white mb-4">Top Products</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={topProducts} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v) => currency(v)} />
              <Bar dataKey="revenue" fill="#22c55e" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="font-display font-semibold text-slate-800 dark:text-white mb-4">Customer Segments</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={segments} dataKey="count" nameKey="segment" outerRadius={90} label>
                {segments.map((entry, i) => (
                  <Cell key={entry.segment} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Geography */}
      <div className="glass-card p-5">
        <h3 className="font-display font-semibold text-slate-800 dark:text-white mb-4">Revenue by Country</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={geography}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="country" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => currency(v)} />
            <Line type="monotone" dataKey="revenue" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
