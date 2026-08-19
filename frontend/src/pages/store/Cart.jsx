import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, Loader2, ShoppingBag, CheckCircle2, CreditCard, Tag, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import storeApi from '../../services/storeApi';
import { useCart } from '../../context/CartContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';

export default function Cart() {
  const { items, subtotal, updateItem, removeItem, refreshCart } = useCart();
  const { customer } = useCustomerAuth();
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponDiscount, setCouponDiscount] = useState(0);

  const [paymentDetails, setPaymentDetails] = useState({
    cardNumber: '',
    cardExpiry: '',
    cardCvv: '',
    upiId: '',
    paypalEmail: '',
  });

  const [shipping, setShipping] = useState({
    shipping_address: customer?.address || '',
    shipping_city: customer?.city || '',
    shipping_state: customer?.state || '',
    shipping_country: customer?.country || '',
    payment_method: 'card',
  });

  const shippingCharge = subtotal > 0 && subtotal < 50 ? 5 : 0;
  const total = Math.max(0, subtotal + shippingCharge - couponDiscount);

  function update(field, value) {
    setShipping((s) => ({ ...s, [field]: value }));
  }

  function handleApplyCoupon(e) {
    e.preventDefault();
    if (!couponCode.trim()) return;

    // Simulate coupon check / validation or apply preset coupons
    const code = couponCode.trim().toUpperCase();
    if (code === 'WELCOME10' || code === 'SAVE10') {
      const disc = subtotal * 0.10;
      setCouponDiscount(disc);
      setAppliedCoupon({ code, discountPercent: 10 });
      toast.success(`Coupon ${code} applied! (10% off)`);
    } else if (code === 'FLAT50' || code === 'NEXA50') {
      const disc = Math.min(subtotal, 50);
      setCouponDiscount(disc);
      setAppliedCoupon({ code, flatAmount: 50 });
      toast.success(`Coupon ${code} applied! ($50 off)`);
    } else {
      toast.error('Invalid or expired coupon code');
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setCouponCode('');
    toast.success('Coupon removed');
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setPlacing(true);
    try {
      const payload = {
        ...shipping,
        shipping_charge: shippingCharge,
        coupon_code: appliedCoupon ? appliedCoupon.code : undefined,
      };
      const { data } = await storeApi.post('/storefront/orders', payload);
      setConfirmed(data.data);
      await refreshCart();
      toast.success('Order placed successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not place order');
    } finally {
      setPlacing(false);
    }
  }

  function getItemImage(item) {
    if (item.image_url) return item.image_url;
    const name = (item.name || '').toLowerCase();
    if (name.includes('tv')) return 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=600&auto=format&fit=crop&q=80';
    if (name.includes('earbud') || name.includes('headphone')) return 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80';
    if (name.includes('jacket') || name.includes('denim')) return 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=600&auto=format&fit=crop&q=80';
    if (name.includes('shoe') || name.includes('running')) return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80';
    if (name.includes('cookware') || name.includes('pot') || name.includes('kitchen')) return 'https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=600&auto=format&fit=crop&q=80';
    if (name.includes('fryer') || name.includes('air')) return 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=600&auto=format&fit=crop&q=80';
    if (name.includes('yoga') || name.includes('mat')) return 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&auto=format&fit=crop&q=80';
    if (name.includes('dumbbell') || name.includes('gym')) return 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=600&auto=format&fit=crop&q=80';
    if (name.includes('book') || name.includes('handbook')) return 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600&auto=format&fit=crop&q=80';
    return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80';
  }

  if (confirmed) {
    return (
      <div className="max-w-md mx-auto text-center py-16">
        <div className="h-16 w-16 rounded-full bg-teal-400/10 border border-teal-400/30 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-teal-500/20">
          <CheckCircle2 size={32} className="text-teal-400" />
        </div>
        <h1 className="text-2xl font-serif text-white mb-2">Order Confirmed!</h1>
        <p className="text-sm text-slate-300 mb-2">
          Thank you, <span className="text-teal-400 font-medium">{customer?.first_name}</span>.
        </p>
        <p className="text-sm text-slate-400 mb-1">
          Order <span className="text-white font-mono font-medium">{confirmed.order_number}</span> for ${Number(confirmed.totalAmount || total).toFixed(2)} has been placed.
        </p>
        <p className="text-xs text-slate-500 mb-8">Your order has been transmitted to store management and inventory updated live.</p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => navigate('/shop/orders')}
            className="rounded-lg bg-teal-400 text-slate-950 font-semibold text-sm px-5 py-2.5 hover:bg-teal-300 transition-colors shadow-lg shadow-teal-500/20"
          >
            View My Orders
          </button>
          <button
            onClick={() => navigate('/shop')}
            className="rounded-lg border border-white/10 text-slate-300 font-medium text-sm px-5 py-2.5 hover:bg-white/5 transition-colors"
          >
            Keep Shopping
          </button>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500">
        <ShoppingBag size={36} className="mb-3" />
        <p className="text-base text-white font-medium mb-1">Your cart is empty</p>
        <p className="text-xs text-slate-500 mb-6">Looks like you haven't added anything to your cart yet.</p>
        <button onClick={() => navigate('/shop')} className="rounded-lg bg-teal-400 text-slate-950 text-sm font-semibold px-4 py-2.5 hover:bg-teal-300 transition-colors">
          Browse Products →
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-serif text-white mb-6">Shopping Cart &amp; Checkout</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="space-y-3">
            {items.map((item) => {
              const price = Number(item.selling_price) * (1 - Number(item.discount_percent || 0) / 100);
              return (
                <div key={item.id} className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 hover:bg-white/[0.05] transition-colors">
                  <div className="h-16 w-16 rounded-lg bg-slate-950 border border-white/10 flex-shrink-0 overflow-hidden relative">
                    <img src={getItemImage(item)} alt={item.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{item.name}</p>
                    <p className="text-xs text-slate-400">${price.toFixed(2)} each</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateItem(item.id, item.quantity - 1)}
                      className="h-7 w-7 rounded-md border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="text-sm text-white w-6 text-center font-medium">{item.quantity}</span>
                    <button
                      onClick={() => updateItem(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock_quantity}
                      className="h-7 w-7 rounded-md border border-white/10 text-slate-300 hover:text-white disabled:opacity-30 flex items-center justify-center transition-colors"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-white w-20 text-right">${(price * item.quantity).toFixed(2)}</p>
                  <button onClick={() => removeItem(item.id)} className="text-slate-500 hover:text-red-400 transition-colors p-1" aria-label="Remove">
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Coupon Code Section */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-slate-300 uppercase tracking-wider">
              <Tag size={14} className="text-teal-400" /> Have a Promo / Coupon Code?
            </div>
            {appliedCoupon ? (
              <div className="flex items-center justify-between bg-teal-400/10 border border-teal-400/30 rounded-lg px-3 py-2 text-xs text-teal-300">
                <span>Applied Code: <strong>{appliedCoupon.code}</strong> (-${couponDiscount.toFixed(2)})</span>
                <button onClick={handleRemoveCoupon} className="text-slate-400 hover:text-red-400 font-medium ml-2">Remove</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  placeholder="Enter code (e.g. WELCOME10, FLAT50)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="flex-1 rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-xs text-white uppercase placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 rounded-lg bg-slate-800 border border-white/10 hover:border-teal-400/40 text-xs font-medium text-white transition-colors"
                >
                  Apply Code
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Shipping & Payment Form */}
        <form onSubmit={handlePlaceOrder} className="rounded-xl border border-white/10 bg-white/[0.03] p-5 h-fit space-y-4 shadow-xl">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <ShieldCheck size={18} className="text-teal-400" /> Delivery &amp; Payment
          </h2>

          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-medium">Shipping Address</label>
            <input
              required
              placeholder="Street address"
              value={shipping.shipping_address}
              onChange={(e) => update('shipping_address', e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="City"
                value={shipping.shipping_city}
                onChange={(e) => update('shipping_city', e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
              <input
                required
                placeholder="State"
                value={shipping.shipping_state}
                onChange={(e) => update('shipping_state', e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400"
              />
            </div>
            <input
              required
              placeholder="Country"
              value={shipping.shipping_country}
              onChange={(e) => update('shipping_country', e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-medium">Payment Method</label>
            <select
              value={shipping.payment_method}
              onChange={(e) => update('payment_method', e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-teal-400"
            >
              <option value="card">Credit / Debit Card</option>
              <option value="upi">UPI (GPay / PhonePe)</option>
              <option value="paypal">PayPal</option>
              <option value="cod">Cash On Delivery (COD)</option>
            </select>
          </div>

          {/* Dynamic Payment Fields */}
          {shipping.payment_method === 'card' && (
            <div className="p-3 bg-slate-950/80 rounded-lg border border-white/10 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 text-slate-300 font-medium mb-1">
                <CreditCard size={14} className="text-teal-400" /> Enter Card Details
              </div>
              <input
                required
                placeholder="16-digit Card Number"
                maxLength={19}
                value={paymentDetails.cardNumber}
                onChange={(e) => setPaymentDetails({ ...paymentDetails, cardNumber: e.target.value })}
                className="w-full rounded bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="MM / YY"
                  maxLength={5}
                  value={paymentDetails.cardExpiry}
                  onChange={(e) => setPaymentDetails({ ...paymentDetails, cardExpiry: e.target.value })}
                  className="w-full rounded bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  required
                  type="password"
                  placeholder="CVV"
                  maxLength={4}
                  value={paymentDetails.cardCvv}
                  onChange={(e) => setPaymentDetails({ ...paymentDetails, cardCvv: e.target.value })}
                  className="w-full rounded bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          )}

          {shipping.payment_method === 'upi' && (
            <div className="p-3 bg-slate-950/80 rounded-lg border border-white/10 space-y-2 text-xs">
              <label className="text-slate-300 font-medium block">UPI ID (e.g. mobile@upi)</label>
              <input
                required
                placeholder="username@bank"
                value={paymentDetails.upiId}
                onChange={(e) => setPaymentDetails({ ...paymentDetails, upiId: e.target.value })}
                className="w-full rounded bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          )}

          {shipping.payment_method === 'paypal' && (
            <div className="p-3 bg-slate-950/80 rounded-lg border border-white/10 space-y-2 text-xs">
              <label className="text-slate-300 font-medium block">PayPal Email Address</label>
              <input
                required
                type="email"
                placeholder="user@example.com"
                value={paymentDetails.paypalEmail}
                onChange={(e) => setPaymentDetails({ ...paymentDetails, paypalEmail: e.target.value })}
                className="w-full rounded bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          )}

          {shipping.payment_method === 'cod' && (
            <div className="p-3 bg-amber-400/10 rounded-lg border border-amber-400/20 text-xs text-amber-300">
              Pay cash when your order is delivered to your address.
            </div>
          )}

          <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400"><span>Items Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-slate-400"><span>Shipping</span><span>{shippingCharge ? `$${shippingCharge.toFixed(2)}` : 'Free'}</span></div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-teal-400 font-medium"><span>Coupon Discount</span><span>-${couponDiscount.toFixed(2)}</span></div>
            )}
            <div className="flex justify-between text-white font-bold text-base pt-2 border-t border-white/5">
              <span>Total Amount</span>
              <span className="text-teal-400">${total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={placing}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm py-3 transition-colors shadow-lg shadow-teal-500/20 disabled:opacity-60"
          >
            {placing ? <Loader2 size={16} className="animate-spin" /> : 'Pay &amp; Complete Order'}
          </button>
        </form>
      </div>
    </div>
  );
}
