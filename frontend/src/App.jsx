import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Inventory from './pages/Inventory';
import Suppliers from './pages/Suppliers';
import Categories from './pages/Categories';
import Marketing from './pages/Marketing';
import Returns from './pages/Returns';
import Coupons from './pages/Coupons';
import Notifications from './pages/Notifications';
import Reports from './pages/Reports';
import Insights from './pages/Insights';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

import StoreLogin from './pages/store/StoreLogin';
import StoreRegister from './pages/store/StoreRegister';
import Shop from './pages/store/Shop';
import Cart from './pages/store/Cart';
import Wishlist from './pages/store/Wishlist';
import MyOrders from './pages/store/MyOrders';
import StoreLayout from './layouts/StoreLayout';
import StoreProtectedRoute from './components/StoreProtectedRoute';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/products" element={<Products />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/marketing" element={<Marketing />} />
        <Route path="/returns" element={<Returns />} />
        <Route path="/coupons" element={<Coupons />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/insights" element={<Insights />} />
      </Route>

      {/* Customer-facing storefront — separate auth/session from the admin dashboard above */}
      <Route path="/shop/login" element={<StoreLogin />} />
      <Route path="/shop/register" element={<StoreRegister />} />
      <Route
        element={
          <StoreProtectedRoute>
            <StoreLayout />
          </StoreProtectedRoute>
        }
      >
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/cart" element={<Cart />} />
        <Route path="/shop/wishlist" element={<Wishlist />} />
        <Route path="/shop/orders" element={<MyOrders />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
