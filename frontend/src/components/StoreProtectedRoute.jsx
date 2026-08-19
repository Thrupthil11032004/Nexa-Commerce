import { Navigate } from 'react-router-dom';
import { useCustomerAuth } from '../context/CustomerAuthContext';

export default function StoreProtectedRoute({ children }) {
  const { isAuthenticated } = useCustomerAuth();
  if (!isAuthenticated) return <Navigate to="/shop/login" replace />;
  return children;
}
