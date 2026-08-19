import { useState } from 'react';
import { FileText, FileSpreadsheet, FileDown, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { exportToPdf, exportToExcel, exportToCsv } from '../utils/reportExport';

const currency = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`;

const reportDefs = [
  {
    key: 'sales',
    title: 'Sales Report',
    description: 'All orders with totals, status, and payment method',
    endpoint: '/orders',
    columns: [
      { key: 'order_number', label: 'Order #' },
      { key: 'customer_name', label: 'Customer' },
      { key: 'placed_at', label: 'Date', render: (r) => new Date(r.placed_at).toLocaleDateString() },
      { key: 'order_status', label: 'Status' },
      { key: 'payment_method', label: 'Payment' },
      { key: 'total_amount', label: 'Total', render: (r) => currency(r.total_amount) },
    ],
  },
  {
    key: 'customers',
    title: 'Customer Report',
    description: 'Customer directory with loyalty and segment info',
    endpoint: '/customers',
    columns: [
      { key: 'name', label: 'Name', render: (r) => `${r.first_name} ${r.last_name}` },
      { key: 'email', label: 'Email' },
      { key: 'city', label: 'City' },
      { key: 'country', label: 'Country' },
      { key: 'loyalty_status', label: 'Loyalty' },
      { key: 'segment', label: 'Segment' },
    ],
  },
  {
    key: 'products',
    title: 'Product Catalog Report',
    description: 'Full product list with pricing and category',
    endpoint: '/products',
    columns: [
      { key: 'name', label: 'Product' },
      { key: 'sku', label: 'SKU' },
      { key: 'category_name', label: 'Category' },
      { key: 'brand_name', label: 'Brand' },
      { key: 'selling_price', label: 'Price', render: (r) => currency(r.selling_price) },
      { key: 'status', label: 'Status' },
    ],
  },
  {
    key: 'inventory',
    title: 'Inventory Valuation Report',
    description: 'Stock levels and inventory value by product',
    endpoint: '/products',
    columns: [
      { key: 'name', label: 'Product' },
      { key: 'sku', label: 'SKU' },
      { key: 'stock_quantity', label: 'Stock' },
      { key: 'reorder_level', label: 'Reorder Level' },
      { key: 'value', label: 'Inventory Value', render: (r) => currency(r.stock_quantity * r.cost_price) },
    ],
  },
  {
    key: 'suppliers',
    title: 'Supplier Report',
    description: 'Vendor directory and ratings',
    endpoint: '/suppliers',
    columns: [
      { key: 'name', label: 'Supplier' },
      { key: 'contact_person', label: 'Contact' },
      { key: 'city', label: 'City' },
      { key: 'country', label: 'Country' },
      { key: 'rating', label: 'Rating' },
      { key: 'status', label: 'Status' },
    ],
  },
  {
    key: 'marketing',
    title: 'Marketing Campaign Report',
    description: 'Campaign performance and ROI',
    endpoint: '/campaigns',
    columns: [
      { key: 'name', label: 'Campaign' },
      { key: 'channel', label: 'Channel' },
      { key: 'budget', label: 'Budget', render: (r) => currency(r.budget) },
      { key: 'conversions', label: 'Conversions' },
      { key: 'revenue_generated', label: 'Revenue', render: (r) => currency(r.revenue_generated) },
    ],
  },
];

export default function Reports() {
  const [busy, setBusy] = useState(null); // `${key}-${format}`

  async function handleExport(def, format) {
    const busyKey = `${def.key}-${format}`;
    setBusy(busyKey);
    try {
      const { data: res } = await api.get(def.endpoint, { params: { limit: 1000, page: 1 } });
      const rows = res.data;
      if (!rows.length) {
        toast.error('No data available to export');
        return;
      }
      const filename = `${def.key}_report_${new Date().toISOString().slice(0, 10)}`;
      if (format === 'pdf') exportToPdf({ title: def.title, columns: def.columns, rows, filename });
      else if (format === 'excel') await exportToExcel({ title: def.title, columns: def.columns, rows, filename });
      else exportToCsv({ columns: def.columns, rows, filename });
      toast.success(`${def.title} exported as ${format.toUpperCase()}`);
    } catch (err) {
      toast.error('Failed to generate report');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Reports</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Download business data as PDF, Excel, or CSV</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {reportDefs.map((def) => (
          <div key={def.key} className="glass-card p-5 flex flex-col gap-3">
            <div>
              <h3 className="font-display font-semibold text-slate-800 dark:text-white">{def.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{def.description}</p>
            </div>
            <div className="flex gap-2 mt-auto pt-2">
              <button
                onClick={() => handleExport(def, 'pdf')}
                disabled={busy === `${def.key}-pdf`}
                className="btn-secondary !py-1.5 !px-2.5 text-xs flex-1 justify-center"
              >
                {busy === `${def.key}-pdf` ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />} PDF
              </button>
              <button
                onClick={() => handleExport(def, 'excel')}
                disabled={busy === `${def.key}-excel`}
                className="btn-secondary !py-1.5 !px-2.5 text-xs flex-1 justify-center"
              >
                {busy === `${def.key}-excel` ? <Loader2 size={13} className="animate-spin" /> : <FileSpreadsheet size={13} />} Excel
              </button>
              <button
                onClick={() => handleExport(def, 'csv')}
                disabled={busy === `${def.key}-csv`}
                className="btn-secondary !py-1.5 !px-2.5 text-xs flex-1 justify-center"
              >
                {busy === `${def.key}-csv` ? <Loader2 size={13} className="animate-spin" /> : <FileDown size={13} />} CSV
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
