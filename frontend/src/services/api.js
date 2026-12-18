import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getStoredToken = () =>
  localStorage.getItem('mylog_token') || sessionStorage.getItem('mylog_token');

export const setStoredToken = (token, rememberMe = true) => {
  if (rememberMe) {
    localStorage.setItem('mylog_token', token);
    sessionStorage.removeItem('mylog_token');
  } else {
    sessionStorage.setItem('mylog_token', token);
    localStorage.removeItem('mylog_token');
  }
};

export const clearStoredToken = () => {
  localStorage.removeItem('mylog_token');
  sessionStorage.removeItem('mylog_token');
};

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/pin/verify')) {
      const isAuthEndpoint =
        err.config?.url?.includes('/auth/login') || err.config?.url?.includes('/auth/register');
      if (!isAuthEndpoint) {
        // Let AuthContext handle invalid token if /auth/me fails
        window.dispatchEvent(new CustomEvent('mylog:unauthorized'));
      }
    }
    return Promise.reject(err);
  }
);

export const buildAuthedFileUrl = (path) => {
  const token = getStoredToken();
  const base = API_BASE.endsWith('/') ? API_BASE.slice(0, -1) : API_BASE;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}${cleanPath.includes('?') ? '&' : '?'}token=${encodeURIComponent(token || '')}`;
};

export default api;
