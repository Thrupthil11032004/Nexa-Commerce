import { createContext, useContext, useState, useCallback } from 'react';
import storeApi from '../services/storeApi';
import { useCustomerAuth } from './CustomerAuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useCustomerAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) { setItems([]); return; }
    setLoading(true);
    try {
      const { data } = await storeApi.get('/storefront/cart');
      setItems(data.data || []);
    } catch (err) {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const addItem = useCallback(async (product_id, quantity = 1) => {
    await storeApi.post('/storefront/cart', { product_id, quantity });
    await refreshCart();
  }, [refreshCart]);

  const updateItem = useCallback(async (id, quantity) => {
    await storeApi.put(`/storefront/cart/${id}`, { quantity });
    await refreshCart();
  }, [refreshCart]);

  const removeItem = useCallback(async (id) => {
    await storeApi.delete(`/storefront/cart/${id}`);
    await refreshCart();
  }, [refreshCart]);

  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + Number(i.selling_price) * i.quantity * (1 - Number(i.discount_percent || 0) / 100), 0);

  return (
    <CartContext.Provider value={{ items, loading, count, subtotal, refreshCart, addItem, updateItem, removeItem }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
