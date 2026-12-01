import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Keeps HR/Admin-only screens away from plain employees. The backend remains the source of truth.
export default function ManagerRoute() {
  const { canManage } = useAuth();
  return canManage ? <Outlet /> : <Navigate to="/" replace />;
}
