import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// ADMIN / HR only screens. The backend enforces the same rule.
export default function ManagerRoute() {
  const { canManage } = useAuth();
  return canManage ? <Outlet /> : <Navigate to="/" replace />;
}
