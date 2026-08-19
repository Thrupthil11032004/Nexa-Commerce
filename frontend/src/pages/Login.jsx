import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Loader2, TrendingUp, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('admin@nexacommerce.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-slate-950 p-4 overflow-hidden">
      {/* Ambient sparkline signature — a trend line drifting through the scene */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.18]"
        viewBox="0 0 1200 800"
        preserveAspectRatio="none"
      >
        <path
          d="M -50,600 C 100,550 200,650 300,500 S 500,300 600,350 S 800,150 900,220 S 1100,80 1250,140"
          fill="none"
          stroke="url(#sparkline-gradient)"
          strokeWidth="3"
          className="animate-[dash_6s_ease-in-out_infinite]"
          strokeDasharray="12 8"
        />
        <path
          d="M -50,700 C 150,680 250,720 350,650 S 550,500 650,540 S 850,400 950,440 S 1150,320 1250,360"
          fill="none"
          stroke="#14b8a6"
          strokeWidth="1.5"
          opacity="0.5"
        />
        <defs>
          <linearGradient id="sparkline-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
        </defs>
      </svg>

      <div className="absolute -top-40 -left-20 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-teal-500/10 blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* Brand mark */}
        <div className="flex items-center gap-3 justify-center mb-8">
          <div className="h-11 w-11 rounded-lg bg-gradient-to-br from-amber-400 to-teal-400 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <TrendingUp size={20} className="text-slate-950" strokeWidth={2.5} />
          </div>
          <span className="font-serif text-2xl tracking-tight text-white">
            Nexa<span className="text-amber-400">Commerce</span>
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-8 shadow-2xl shadow-black/40">
          <div className="mb-7">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-amber-400/80 mb-2">
              Workspace access
            </p>
            <h1 className="text-2xl font-serif text-white mb-1.5">Sign in to continue</h1>
            <p className="text-sm text-slate-400">Business analytics &amp; sales intelligence</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-400 mb-1.5 block">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg bg-slate-900/60 border border-white/10 pl-10 pr-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/50 transition-colors"
                  placeholder="you@company.com"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400 mb-1.5 block">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg bg-slate-900/60 border border-white/10 pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/50 transition-colors"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs text-slate-400 hover:text-amber-400 transition-colors">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm py-2.5 transition-all shadow-lg shadow-amber-500/20"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Sign in
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
            <Link
              to="/shop/login"
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-teal-400/10 border border-teal-400/30 hover:bg-teal-400/20 text-teal-300 text-xs font-semibold py-2.5 transition-colors"
            >
              Shopping as Customer? Go to Storefront Login →
            </Link>
            <p className="text-[11px] text-slate-500 text-center leading-relaxed">
              Staff Demo: <span className="text-slate-400">admin@nexacommerce.com / Admin@123</span>
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes dash {
          0%, 100% { stroke-dashoffset: 0; }
          50% { stroke-dashoffset: 40; }
        }
      `}</style>
    </div>
  );
}