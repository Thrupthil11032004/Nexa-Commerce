import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Heart, User, LogOut, TrendingUp, ShieldCheck } from 'lucide-react';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useCart } from '../context/CartContext';

export default function StoreLayout() {
  const { customer, logout } = useCustomerAuth();
  const { count, refreshCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  function handleLogout() {
    logout();
    navigate('/shop/login');
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/90 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/shop" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-teal-400 to-amber-400 flex items-center justify-center shadow-lg shadow-teal-500/20">
              <TrendingUp size={16} className="text-slate-950" strokeWidth={2.5} />
            </div>
            <span className="font-serif text-lg tracking-tight text-white">
              Nexa<span className="text-teal-400">Commerce</span>
            </span>
            <span className="hidden sm:inline text-[10px] uppercase tracking-[0.2em] text-slate-500 border border-white/10 rounded px-1.5 py-0.5 ml-1">Shop</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1">
            <NavLink
              to="/shop"
              end
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? 'text-teal-400 bg-teal-400/10' : 'text-slate-300 hover:text-white'}`
              }
            >
              Browse
            </NavLink>
            <NavLink
              to="/shop/wishlist"
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${isActive ? 'text-teal-400 bg-teal-400/10' : 'text-slate-300 hover:text-white'}`
              }
            >
              <Heart size={14} /> Wishlist
            </NavLink>
            <NavLink
              to="/shop/orders"
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? 'text-teal-400 bg-teal-400/10' : 'text-slate-300 hover:text-white'}`
              }
            >
              My Orders
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <NavLink
              to="/shop/cart"
              className="relative flex items-center justify-center h-9 w-9 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:border-teal-400/40 transition-colors"
              aria-label="Cart"
            >
              <ShoppingCart size={16} />
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                  {count}
                </span>
              )}
            </NavLink>

            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-white/10 ml-1">
              <div className="h-8 w-8 rounded-full bg-teal-400/10 border border-teal-400/30 flex items-center justify-center">
                <User size={14} className="text-teal-300" />
              </div>
              <span className="text-sm text-slate-300 max-w-[120px] truncate">{customer?.first_name}</span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center justify-center h-9 w-9 rounded-lg border border-white/10 text-slate-400 hover:text-red-400 hover:border-red-400/40 transition-colors"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>

        <div className="sm:hidden border-t border-white/10 px-4 py-2 flex gap-4">
          <NavLink to="/shop" end className={({ isActive }) => `text-xs font-medium ${isActive ? 'text-teal-400' : 'text-slate-400'}`}>Browse</NavLink>
          <NavLink to="/shop/wishlist" className={({ isActive }) => `text-xs font-medium ${isActive ? 'text-teal-400' : 'text-slate-400'}`}>Wishlist</NavLink>
          <NavLink to="/shop/orders" className={({ isActive }) => `text-xs font-medium ${isActive ? 'text-teal-400' : 'text-slate-400'}`}>My Orders</NavLink>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-white/10 mt-12">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} NexaCommerce</span>
          <Link to="/login" className="flex items-center gap-1.5 hover:text-slate-300 transition-colors">
            <ShieldCheck size={13} /> Staff / Admin sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
