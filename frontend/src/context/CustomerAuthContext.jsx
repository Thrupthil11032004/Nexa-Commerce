import { createContext, useContext, useState, useCallback } from 'react';
import storeApi from '../services/storeApi';

const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => {
    const stored = localStorage.getItem('customer');
    return stored ? JSON.parse(stored) : null;
  });

  const persist = (customerData, token) => {
    localStorage.setItem('customer_token', token);
    localStorage.setItem('customer', JSON.stringify(customerData));
    setCustomer(customerData);
  };

  const login = useCallback(async (email, password) => {
    const { data } = await storeApi.post('/customer-auth/login', { email, password });
    persist(data.data.customer, data.data.token);
    return data.data.customer;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await storeApi.post('/customer-auth/register', payload);
    persist(data.data.customer, data.data.token);
    return data.data.customer;
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await storeApi.get('/customer-auth/me');
    localStorage.setItem('customer', JSON.stringify(data.data));
    setCustomer(data.data);
    return data.data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer');
    setCustomer(null);
  }, []);

  return (
    <CustomerAuthContext.Provider value={{ customer, login, register, logout, refreshProfile, isAuthenticated: !!customer }}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
  return ctx;
}
