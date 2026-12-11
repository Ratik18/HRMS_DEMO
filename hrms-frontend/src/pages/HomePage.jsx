import { useAuth } from '../context/AuthContext';
import DashboardPage from './DashboardPage';
import EmployeeHomePage from './EmployeeHomePage';

export default function HomePage() {
  const { canManage } = useAuth();
  return canManage ? <DashboardPage /> : <EmployeeHomePage />;
}
