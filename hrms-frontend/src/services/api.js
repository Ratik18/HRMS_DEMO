import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

// A 401 on a normal API call with a token that has really expired -> go back to the login page.
function isTokenExpired(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')));
    return typeof claims.exp === 'number' && claims.exp * 1000 <= Date.now();
  } catch { return false; }
}

api.interceptors.response.use((response) => response, (error) => {
  const url = String(error?.config?.url || '');
  const token = sessionStorage.getItem('hrms_access_token');
  if (error?.response?.status === 401 && !url.includes('/api/auth/') && token && isTokenExpired(token)) {
    sessionStorage.removeItem('hrms_access_token');
    window.location.assign('/login');
  }
  return Promise.reject(error);
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('hrms_access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Backends return either a string or a field -> message map (validation errors)
function flatten(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') return Object.values(value).filter(Boolean).join(' · ');
  return String(value);
}

export function getApiError(error) {
  const status = error?.response?.status;
  const url = String(error?.config?.url || '');
  if (status === 401 && !url.includes('/api/auth/')) {
    return 'The server did not accept your login token (invalid or expired). Sign out and sign in again. If it keeps happening, the backend services are not using the same JWT secret as the auth-service.';
  }
  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (flatten(data?.message)) return flatten(data.message);
  if (flatten(data?.messages)) return flatten(data.messages);
  if (flatten(data?.error)) return flatten(data.error);
  if (error?.code === 'ERR_NETWORK') {
    return 'Cannot reach the API Gateway. Check that the backend services are running and VITE_API_BASE_URL is correct.';
  }
  return error?.message || 'Something went wrong. Please try again.';
}

export default api;
