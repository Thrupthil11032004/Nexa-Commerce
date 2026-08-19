import { useEffect, useState, useCallback } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import KpiCard from '../components/KpiCard';

const emptyForm = { name: '', channel: '', start_date: '', end_date: '', budget: 0 };
const currency = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function Marketing() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/campaigns', { params: { limit: 50 } });
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function handleSave(e) {
    e.preventDefault();
    try {
      await api.post('/campaigns', form);
      toast.success('Campaign created');
      setModalOpen(false);
      setForm(emptyForm);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  }

  const totalBudget = data.reduce((s, c) => s + Number(c.budget), 0);
  const totalRevenue = data.reduce((s, c) => s + Number(c.revenue_generated), 0);
  const totalConversions = data.reduce((s, c) => s + Number(c.conversions), 0);
  const avgRoi = totalBudget ? (((totalRevenue - totalBudget) / totalBudget) * 100).toFixed(1) : 0;

  const columns = [
    { key: 'name', label: 'Campaign' },
    { key: 'channel', label: 'Channel' },
    { key: 'budget', label: 'Budget', render: (r) => currency(r.budget) },
    { key: 'clicks', label: 'Clicks' },
    { key: 'conversions', label: 'Conversions' },
    {
      key: 'roi', label: 'ROI',
      render: (r) => {
        const roi = r.budget > 0 ? (((r.revenue_generated - r.budget) / r.budget) * 100).toFixed(1) : 0;
        return <span className={roi >= 0 ? 'text-emerald-500' : 'text-rose-500'}>{roi}%</span>;
      },
    },
    {
      key: 'status', label: 'Status',
      render: (r) => <span className="badge bg-brand-500/10 text-brand-600 dark:text-brand-300 capitalize">{r.status}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Marketing Campaigns</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Acquisition performance and ROI</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary"><Plus size={16} /> New Campaign</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Total Budget" value={currency(totalBudget)} accent="amber" />
        <KpiCard label="Revenue Generated" value={currency(totalRevenue)} accent="green" />
        <KpiCard label="Total Conversions" value={totalConversions} accent="brand" />
        <KpiCard label="Average ROI" value={`${avgRoi}%`} accent="violet" />
      </div>

      <DataTable columns={columns} data={data} loading={loading} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Campaign"
        footer={<><button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn-primary" onClick={handleSave}>Create</button></>}>
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
          <input required className="input-field col-span-2" placeholder="Campaign name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input-field" placeholder="Channel (e.g. Google Ads)" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} />
          <input type="number" className="input-field" placeholder="Budget" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
          <input type="date" className="input-field" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          <input type="date" className="input-field" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
        </form>
      </Modal>
    </div>
  );
}
