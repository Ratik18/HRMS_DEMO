import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Screens that only the EMPLOYEE role can use (e.g. applying for leave).
export default function EmployeeRoute() {
  const { isEmployee } = useAuth();
  return isEmployee ? <Outlet /> : <Navigate to="/" replace />;
}
