import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import HomePage from './pages/HomePage';
import MyProfilePage from './pages/MyProfilePage';
import LeaveBalancesPage from './pages/LeaveBalancesPage';
import EmployeeRoute from './components/EmployeeRoute';
import EmployeesPage from './pages/EmployeesPage';
import DirectoryPage from './pages/DirectoryPage';
import OnboardingPage from './pages/OnboardingPage';
import ManagerRoute from './components/ManagerRoute';
import AttendancePage from './pages/AttendancePage';
import ManageAttendancePage from './pages/ManageAttendancePage';
import LeavePage from './pages/LeavePage';
import LeaveApprovalsPage from './pages/LeaveApprovalsPage';
import LeaveTypesPage from './pages/LeaveTypesPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="profile" element={<MyProfilePage />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route element={<EmployeeRoute />}>
            <Route path="leave" element={<LeavePage />} />
          </Route>
          <Route element={<ManagerRoute />}>
            <Route path="employees" element={<EmployeesPage />} />
            <Route path="departments" element={<DirectoryPage kind="department" />} />
            <Route path="designations" element={<DirectoryPage kind="designation" />} />
            <Route path="onboarding" element={<OnboardingPage />} />
            <Route path="leave/balances" element={<LeaveBalancesPage />} />
            <Route path="attendance/manage" element={<ManageAttendancePage />} />
            <Route path="leave/approvals" element={<LeaveApprovalsPage />} />
            <Route path="leave/types" element={<LeaveTypesPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
