import { createContext, useContext, useMemo, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);
const TOKEN_KEY = 'hrms_access_token';
const ROLE_PRIORITY = ['ADMIN', 'HR', 'EMPLOYEE'];

function readClaims(token) {
  try {
    const payloadPart = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payloadPart.padEnd(Math.ceil(payloadPart.length / 4) * 4, '=')));
  } catch {
    return {};
  }
}

const toNumber = (value) => (value === undefined || value === null || value === '' || Number.isNaN(Number(value)) ? null : Number(value));

// The auth-service puts the role in a "roles" list (e.g. ["HR"]). A single "role" string is also accepted.
function readRoles(claims) {
  const raw = claims.roles ?? claims.role ?? [];
  return (Array.isArray(raw) ? raw : [raw])
    .filter(Boolean)
    .map((role) => String(role).replace(/^ROLE_/, '').toUpperCase());
}

function isExpired(claims) {
  return typeof claims.exp === 'number' && claims.exp * 1000 <= Date.now();
}

function buildUser(token) {
  const claims = readClaims(token);
  const roles = readRoles(claims);
  return {
    email: claims.sub || claims.email || 'Signed-in user',
    roles,
    role: ROLE_PRIORITY.find((role) => roles.includes(role)) || null,
    userId: toNumber(claims.userId),
    employeeId: toNumber(claims.employeeId),
  };
}

function loadSavedToken() {
  const saved = sessionStorage.getItem(TOKEN_KEY);
  if (saved && isExpired(readClaims(saved))) {
    sessionStorage.removeItem(TOKEN_KEY);
    return null;
  }
  return saved;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(loadSavedToken);
  const [user, setUser] = useState(() => {
    const saved = loadSavedToken();
    return saved ? buildUser(saved) : null;
  });

  const login = async (credentials) => {
    const response = await authService.login(credentials);
    const accessToken = response?.data?.accessToken;
    if (!accessToken) throw new Error('Login response did not contain accessToken. Check the Auth Service response.');
    sessionStorage.setItem(TOKEN_KEY, accessToken);
    setToken(accessToken);
    setUser(buildUser(accessToken));
    return response.data;
  };

  const register = async (payload) => authService.register(payload);

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  };

  // Role flags come only from the verified token the auth-service issued. They decide what the UI shows;
  // every backend service enforces the same rules again, so hiding a screen is never the only protection.
  const roles = user?.roles || [];
  const canManage = roles.includes('ADMIN') || roles.includes('HR'); // ADMIN / HR screens
  const isEmployee = roles.includes('EMPLOYEE'); // employee-only features (apply for leave...)

  const value = useMemo(
    () => ({ token, user, roles, role: user?.role || null, employeeId: user?.employeeId ?? null, canManage, isEmployee, isAuthenticated: Boolean(token), login, register, logout }),
    [token, user],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
