import { useState, useEffect, useCallback } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Package, ShoppingCart, Boxes, Truck,
  Tags, BadgePercent, Bell, Settings, LogOut, Menu, Moon, Sun, ChevronDown,
  Undo2, Ticket, FileBarChart, Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/categories', label: 'Categories & Brands', icon: Tags },
  { to: '/marketing', label: 'Marketing', icon: BadgePercent },
  { to: '/returns', label: 'Returns & Refunds', icon: Undo2 },
  { to: '/coupons', label: 'Coupons', icon: Ticket },
  { to: '/insights', label: 'AI Insights', icon: Sparkles },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
];

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const fetchUnread = useCallback(async () => {
    try {
      const { data: res } = await api.get('/notifications', { params: { limit: 50 } });
      setUnreadCount(res.data.filter((n) => !n.is_read).length);
    } catch (err) {
      // silently ignore — notification bell is non-critical
    }
  }, []);

  useEffect(() => {
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [fetchUnread]);

  function toggleDark() {
    setDark((d) => {
      document.documentElement.classList.toggle('dark', !d);
      return !d;
    });
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex bg-surface-light dark:bg-surface-dark transition-colors">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-20' : 'w-64'} transition-all duration-200 shrink-0 border-r border-slate-200/60 dark:border-white/10 bg-white/70 dark:bg-[#0e1526]/80 backdrop-blur-lg flex flex-col`}>
        <div className="h-16 flex items-center gap-2 px-4 border-b border-slate-200/60 dark:border-white/10">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-display font-bold text-sm">N</div>
          {!collapsed && <span className="font-display font-bold text-slate-800 dark:text-white tracking-tight">NexaCommerce</span>}
        </div>
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-500/10 text-brand-600 dark:text-brand-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`
              }
            >
              <item.icon size={18} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-200/60 dark:border-white/10">
          <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-500/10 transition-colors">
            <LogOut size={18} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 flex items-center justify-between px-6 border-b border-slate-200/60 dark:border-white/10 bg-white/60 dark:bg-[#0e1526]/60 backdrop-blur-lg sticky top-0 z-30">
          <button onClick={() => setCollapsed((c) => !c)} className="text-slate-500 hover:text-slate-800 dark:hover:text-white">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-4">
            <button onClick={toggleDark} className="text-slate-500 hover:text-slate-800 dark:hover:text-white">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={() => navigate('/notifications')} className="relative text-slate-500 hover:text-slate-800 dark:hover:text-white">
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-0.5 rounded-full bg-rose-500 text-white text-[10px] leading-4 text-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            <div className="flex items-center gap-2 pl-4 border-l border-slate-200 dark:border-white/10">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-xs font-semibold">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="hidden sm:block text-sm">
                <div className="font-medium text-slate-800 dark:text-white leading-none">{user?.name}</div>
                <div className="text-xs text-slate-400 capitalize">{user?.role}</div>
              </div>
              <ChevronDown size={14} className="text-slate-400" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
