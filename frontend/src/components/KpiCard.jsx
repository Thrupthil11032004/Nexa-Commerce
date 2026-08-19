export default function KpiCard({ icon: Icon, label, value, sub, accent = 'brand', trend }) {
  const accentMap = {
    brand: 'from-brand-500/20 to-brand-500/5 text-brand-600 dark:text-brand-300',
    green: 'from-emerald-500/20 to-emerald-500/5 text-emerald-600 dark:text-emerald-300',
    amber: 'from-amber-500/20 to-amber-500/5 text-amber-600 dark:text-amber-300',
    rose: 'from-rose-500/20 to-rose-500/5 text-rose-600 dark:text-rose-300',
    violet: 'from-violet-500/20 to-violet-500/5 text-violet-600 dark:text-violet-300',
  };

  return (
    <div className="kpi-card">
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
        {Icon && (
          <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${accentMap[accent]} flex items-center justify-center`}>
            <Icon size={18} />
          </div>
        )}
      </div>
      <div className="text-2xl font-display font-bold text-slate-800 dark:text-white mt-1">{value}</div>
      {sub && <div className="text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
      {trend !== undefined && (
        <div className={`text-xs font-medium mt-1 ${trend >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% vs last period
        </div>
      )}
    </div>
  );
}
