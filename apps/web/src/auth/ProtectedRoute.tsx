import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

/**
 * Gate for authenticated routes. Optionally requires the SELLER role.
 * - Not logged in -> redirect to /login, remembering where they were headed.
 * - Logged in but lacking the role -> redirect home.
 */
export function ProtectedRoute({ requireSeller = false }: { requireSeller?: boolean }) {
  const { isAuthenticated, isSeller } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (requireSeller && !isSeller) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
