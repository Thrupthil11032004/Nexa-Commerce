import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, Loader2, Star, PackageSearch } from 'lucide-react';
import toast from 'react-hot-toast';
import storeApi from '../../services/storeApi';
import { useCart } from '../../context/CartContext';

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();
  const navigate = useNavigate();

  const fetchWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await storeApi.get('/storefront/wishlist');
      setItems(data.data || []);
    } catch (err) {
      toast.error('Could not load wishlist');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  async function handleRemove(productId) {
    try {
      await storeApi.post('/storefront/wishlist', { product_id: productId });
      setItems((prev) => prev.filter((p) => p.id !== productId));
      toast.success('Removed from wishlist');
    } catch (err) {
      toast.error('Could not remove item');
    }
  }

  async function handleAddToCart(product) {
    try {
      await addItem(product.id, 1);
      toast.success(`Added ${product.name} to cart`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add to cart');
    }
  }

  function getProductImage(p) {
    if (p.image_url) return p.image_url;
    const name = (p.name || '').toLowerCase();
    const cat = (p.category_name || '').toLowerCase();

    if (name.includes('tv')) return 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=600&auto=format&fit=crop&q=80';
    if (name.includes('earbud') || name.includes('headphone')) return 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80';
    if (name.includes('jacket') || name.includes('denim')) return 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=600&auto=format&fit=crop&q=80';
    if (name.includes('shoe') || name.includes('running')) return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80';
    if (name.includes('cookware') || name.includes('pot') || name.includes('kitchen')) return 'https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=600&auto=format&fit=crop&q=80';
    if (name.includes('fryer') || name.includes('air')) return 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=600&auto=format&fit=crop&q=80';
    if (name.includes('yoga') || name.includes('mat')) return 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&auto=format&fit=crop&q=80';
    if (name.includes('dumbbell') || name.includes('gym')) return 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=600&auto=format&fit=crop&q=80';
    if (name.includes('book') || name.includes('handbook') || cat.includes('book')) return 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600&auto=format&fit=crop&q=80';
    if (cat.includes('electronics')) return 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80';
    if (cat.includes('fashion')) return 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=600&auto=format&fit=crop&q=80';

    return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80';
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 size={20} className="animate-spin mr-2" /> Loading your wishlist…
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500">
        <div className="h-16 w-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
          <Heart size={28} className="text-red-400" />
        </div>
        <h2 className="text-lg font-serif text-white mb-1">Your wishlist is empty</h2>
        <p className="text-sm mb-6">Save items you like to keep track of them here.</p>
        <button
          onClick={() => navigate('/shop')}
          className="rounded-lg bg-teal-400 text-slate-950 font-semibold text-sm px-4 py-2.5 hover:bg-teal-300 transition-colors"
        >
          Explore products →
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif text-white mb-1">My Wishlist</h1>
          <p className="text-sm text-slate-400">{items.length} saved {items.length === 1 ? 'item' : 'items'}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {items.map((product) => {
          const discounted = Number(product.selling_price) * (1 - Number(product.discount_percent || 0) / 100);
          const outOfStock = product.stock_quantity <= 0;
          return (
            <div
              key={product.id}
              className="group rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.05] transition-colors overflow-hidden flex flex-col"
            >
              <div className="aspect-square bg-slate-900/60 relative overflow-hidden">
                <img src={getProductImage(product)} alt={product.name} className="h-full w-full object-cover" />
                <button
                  onClick={() => handleRemove(product.id)}
                  className="absolute top-2 right-2 h-8 w-8 rounded-full bg-slate-950/80 border border-white/10 text-slate-400 hover:text-red-400 flex items-center justify-center backdrop-blur-md transition-colors"
                  aria-label="Remove from wishlist"
                  title="Remove from wishlist"
                >
                  <Trash2 size={14} />
                </button>
                {outOfStock && (
                  <span className="absolute bottom-2 left-2 text-[10px] uppercase tracking-wide bg-slate-950/80 border border-white/10 text-slate-300 px-2 py-1 rounded">
                    Out of stock
                  </span>
                )}
              </div>

              <div className="p-3 flex flex-col gap-1.5 flex-1">
                <p className="text-[11px] text-slate-500 uppercase tracking-wide truncate">{product.category_name || '—'}</p>
                <h3 className="text-sm font-medium text-white leading-snug line-clamp-2">{product.name}</h3>
                <div className="flex items-center gap-1 text-amber-400 text-xs">
                  <Star size={11} fill="currentColor" />
                  {Number(product.rating || 0).toFixed(1)}
                </div>

                <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-white/5">
                  <div>
                    <p className="text-sm font-semibold text-white">${discounted.toFixed(2)}</p>
                    {Number(product.discount_percent) > 0 && (
                      <p className="text-[11px] text-slate-500 line-through">${Number(product.selling_price).toFixed(2)}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleAddToCart(product)}
                    disabled={outOfStock}
                    className="flex-1 h-9 rounded-lg bg-teal-400 text-slate-950 font-medium text-xs hover:bg-teal-300 disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <ShoppingCart size={13} />
                    Add
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
