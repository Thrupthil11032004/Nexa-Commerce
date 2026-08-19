import { useEffect, useState, useCallback } from 'react';
import { Search, ShoppingCart, Heart, Star, Loader2, PackageSearch, X, Eye, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import storeApi from '../../services/storeApi';
import { useCart } from '../../context/CartContext';

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const { addItem } = useCart();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await storeApi.get('/storefront/products', {
        params: { search: search || undefined, category_id: categoryId || undefined, limit: 24 },
      });
      setProducts(data.data);
    } catch (err) {
      toast.error('Could not load products');
    } finally {
      setLoading(false);
    }
  }, [search, categoryId]);

  const fetchWishlist = useCallback(async () => {
    try {
      const { data } = await storeApi.get('/storefront/wishlist');
      setWishlistIds(new Set(data.data.map((p) => p.id)));
    } catch (err) {
      // ignore
    }
  }, []);

  useEffect(() => {
    storeApi.get('/storefront/categories').then(({ data }) => setCategories(data.data)).catch(() => {});
    fetchWishlist();
  }, [fetchWishlist]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 250);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  async function openProductDetail(product) {
    setModalLoading(true);
    try {
      const { data } = await storeApi.get(`/storefront/products/${product.id}`);
      setSelectedProduct(data.data);
    } catch (err) {
      setSelectedProduct(product);
    } finally {
      setModalLoading(false);
    }
  }

  async function handleAddToCart(product, e) {
    if (e) e.stopPropagation();
    try {
      await addItem(product.id, 1);
      toast.success(`Added ${product.name} to cart`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add to cart');
    }
  }

  async function handleToggleWishlist(product, e) {
    if (e) e.stopPropagation();
    try {
      const { data } = await storeApi.post('/storefront/wishlist', { product_id: product.id });
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (data.data.wishlisted) next.add(product.id); else next.delete(product.id);
        return next;
      });
      toast.success(wishlistIds.has(product.id) ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (err) {
      toast.error('Could not update wishlist');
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

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-serif text-white mb-1">Browse products</h1>
        <p className="text-sm text-slate-400">Everything here is live from the same catalog your store team manages.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products…"
            className="w-full rounded-lg bg-slate-900/60 border border-white/10 pl-10 pr-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/50 focus:border-teal-400/50 transition-colors"
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-lg bg-slate-900/60 border border-white/10 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-400/50 sm:w-56"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 size={20} className="animate-spin mr-2" /> Loading products…
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-500">
          <PackageSearch size={32} className="mb-3" />
          <p className="text-sm">No products match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => {
            const discounted = Number(product.selling_price) * (1 - Number(product.discount_percent || 0) / 100);
            const wishlisted = wishlistIds.has(product.id);
            const outOfStock = product.stock_quantity <= 0;
            const imgSrc = getProductImage(product);
            return (
              <div
                key={product.id}
                onClick={() => openProductDetail(product)}
                className="group cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-teal-400/30 transition-all overflow-hidden flex flex-col"
              >
                <div className="aspect-square bg-slate-900/60 relative overflow-hidden">
                  <img src={imgSrc} alt={product.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <button
                    onClick={(e) => handleToggleWishlist(product, e)}
                    className={`absolute top-2 right-2 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors z-10 ${
                      wishlisted ? 'bg-red-400/20 border-red-400/40 text-red-400' : 'bg-slate-950/60 border-white/10 text-slate-300 hover:text-red-400'
                    }`}
                    aria-label="Toggle wishlist"
                  >
                    <Heart size={14} fill={wishlisted ? 'currentColor' : 'none'} />
                  </button>
                  {outOfStock && (
                    <span className="absolute bottom-2 left-2 text-[10px] uppercase tracking-wide bg-slate-950/80 border border-white/10 text-slate-300 px-2 py-1 rounded">
                      Out of stock
                    </span>
                  )}
                </div>

                <div className="p-3 flex flex-col gap-1.5 flex-1">
                  <p className="text-[11px] text-slate-500 uppercase tracking-wide truncate">{product.category_name || product.brand_name || '—'}</p>
                  <h3 className="text-sm font-medium text-white leading-snug line-clamp-2">{product.name}</h3>
                  <div className="flex items-center gap-1 text-amber-400 text-xs">
                    <Star size={11} fill="currentColor" />
                    {Number(product.rating || 0).toFixed(1)}
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div>
                      <p className="text-sm font-semibold text-white">${discounted.toFixed(2)}</p>
                      {Number(product.discount_percent) > 0 && (
                        <p className="text-[11px] text-slate-500 line-through">${Number(product.selling_price).toFixed(2)}</p>
                      )}
                    </div>
                    <button
                      onClick={(e) => handleAddToCart(product, e)}
                      disabled={outOfStock}
                      className="h-8 w-8 rounded-lg bg-teal-400/10 border border-teal-400/30 text-teal-300 hover:bg-teal-400 hover:text-slate-950 disabled:opacity-40 disabled:hover:bg-teal-400/10 disabled:hover:text-teal-300 transition-colors flex items-center justify-center"
                      aria-label="Add to cart"
                    >
                      <ShoppingCart size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Product Quick View Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/10 rounded-2xl max-w-2xl w-full p-6 relative shadow-2xl overflow-hidden my-8">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 h-8 w-8 rounded-lg border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X size={18} />
            </button>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="aspect-square bg-slate-950 border border-white/10 rounded-xl overflow-hidden relative">
                <img src={getProductImage(selectedProduct)} alt={selectedProduct.name} className="h-full w-full object-cover" />
              </div>

              <div className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 bg-teal-400/10 px-2 py-0.5 rounded border border-teal-400/20">
                      {selectedProduct.category_name || 'Product'}
                    </span>
                    {selectedProduct.brand_name && (
                      <span className="text-xs text-slate-400 border border-white/10 px-2 py-0.5 rounded">
                        {selectedProduct.brand_name}
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl font-serif text-white mb-2">{selectedProduct.name}</h2>
                  <p className="text-xs text-slate-500 mb-3">SKU: {selectedProduct.sku}</p>

                  <div className="flex items-center gap-3 mb-4">
                    <div>
                      <span className="text-2xl font-bold text-white">
                        ${(Number(selectedProduct.selling_price) * (1 - Number(selectedProduct.discount_percent || 0) / 100)).toFixed(2)}
                      </span>
                      {Number(selectedProduct.discount_percent) > 0 && (
                        <span className="text-sm text-slate-500 line-through ml-2">
                          ${Number(selectedProduct.selling_price).toFixed(2)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-amber-400 text-sm font-medium bg-amber-400/10 px-2 py-1 rounded">
                      <Star size={14} fill="currentColor" />
                      {Number(selectedProduct.rating || 0).toFixed(1)}
                    </div>
                  </div>

                  <p className="text-sm text-slate-300 mb-4 leading-relaxed line-clamp-4">
                    {selectedProduct.description || 'High quality product available at NexaCommerce.'}
                  </p>

                  <div className="space-y-1.5 text-xs text-slate-400 mb-6">
                    <div className="flex items-center gap-2">
                      <CheckCircle size={14} className="text-teal-400" />
                      <span>Stock Status: {selectedProduct.stock_quantity > 0 ? `${selectedProduct.stock_quantity} available in stock` : 'Out of stock'}</span>
                    </div>
                    {selectedProduct.warranty_months > 0 && (
                      <div className="flex items-center gap-2">
                        <CheckCircle size={14} className="text-teal-400" />
                        <span>Warranty: {selectedProduct.warranty_months} Months official warranty</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-white/10">
                  <button
                    onClick={() => handleAddToCart(selectedProduct)}
                    disabled={selectedProduct.stock_quantity <= 0}
                    className="flex-1 flex items-center justify-center gap-2 h-11 rounded-xl bg-teal-400 text-slate-950 font-semibold text-sm hover:bg-teal-300 disabled:opacity-40 transition-colors shadow-lg shadow-teal-500/20"
                  >
                    <ShoppingCart size={16} /> Add to Cart
                  </button>
                  <button
                    onClick={() => handleToggleWishlist(selectedProduct)}
                    className={`h-11 w-11 rounded-xl border flex items-center justify-center transition-colors ${
                      wishlistIds.has(selectedProduct.id)
                        ? 'bg-red-400/20 border-red-400/40 text-red-400'
                        : 'border-white/10 text-slate-300 hover:text-red-400 hover:border-red-400/40'
                    }`}
                  >
                    <Heart size={18} fill={wishlistIds.has(selectedProduct.id) ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>
            </div>

            {/* Customer Reviews Section */}
            {selectedProduct.reviews && selectedProduct.reviews.length > 0 && (
              <div className="mt-6 pt-6 border-t border-white/10">
                <h3 className="text-sm font-semibold text-white mb-3">Customer Reviews</h3>
                <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {selectedProduct.reviews.map((rev) => (
                    <div key={rev.id} className="bg-slate-950/60 p-2.5 rounded-lg border border-white/5 text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium text-slate-300">{rev.customer_name}</span>
                        <div className="flex items-center gap-1 text-amber-400">
                          <Star size={10} fill="currentColor" /> {rev.rating}
                        </div>
                      </div>
                      {rev.comment && <p className="text-slate-400">{rev.comment}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
