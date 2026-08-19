import axios from 'axios';

const storeApi = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach the customer JWT (separate from the admin 'token' key) to every request.
storeApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('customer_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, clear the customer session and bounce to the storefront login —
// never touches the admin session, which lives under different keys.
storeApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('customer_token');
      localStorage.removeItem('customer');
      if (!window.location.pathname.includes('/shop/login')) {
        window.location.href = '/shop/login';
      }
    }
    return Promise.reject(err);
  }
);

export default storeApi;
