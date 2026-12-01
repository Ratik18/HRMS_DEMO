import { createContext, useContext, useMemo, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

function readClaims(token) {
  try {
    const payloadPart = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payloadPart.padEnd(Math.ceil(payloadPart.length / 4) * 4, '=')));
  } catch {
    return {};
  }
}

function readEmailFromToken(token) {
  const payload = readClaims(token);
  return payload.sub || payload.email || 'Signed-in user';
}

// Accepts a "roles" list or a "role" string claim and returns e.g. ['HR', 'EMPLOYEE'].
function readRolesFromToken(token) {
  const payload = readClaims(token);
  const raw = payload.roles ?? payload.role ?? [];
  return (Array.isArray(raw) ? raw : [raw])
    .filter(Boolean)
    .map((role) => String(role).replace(/^ROLE_/, '').toUpperCase());
}

function buildUser(token) {
  return { email: readEmailFromToken(token), roles: readRolesFromToken(token) };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('hrms_access_token'));
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem('hrms_access_token');
    return saved ? buildUser(saved) : null;
  });

  const login = async (credentials) => {
    const response = await authService.login(credentials);
    const accessToken = response?.data?.accessToken;
    if (!accessToken) throw new Error('Login response did not contain accessToken. Check the Auth Service response.');
    sessionStorage.setItem('hrms_access_token', accessToken);
    setToken(accessToken);
    setUser(buildUser(accessToken));
    return response.data;
  };

  const register = async (payload) => authService.register(payload);

  const logout = () => {
    sessionStorage.removeItem('hrms_access_token');
    setToken(null);
    setUser(null);
  };

  // HR/Admin screens (attendance admin, leave approvals, leave types) are shown when the token says the
  // user is HR/ADMIN/MANAGER. Tokens issued today carry no role claim at all; in that case the screens
  // stay visible and the backend decides what is allowed.
  const roles = user?.roles || [];
  const canManage = roles.length === 0 || roles.some((role) => ['HR', 'ADMIN', 'MANAGER'].includes(role));

  const value = useMemo(
    () => ({ token, user, roles, canManage, isAuthenticated: Boolean(token), login, register, logout }),
    [token, user],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
