
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL;

const API = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getStoredToken = () =>
  localStorage.getItem('mylog_token') ||
  sessionStorage.getItem('mylog_token');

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

API.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      err.response?.status === 401 &&
      !err.config?.url?.includes('/pin/verify')
    ) {
      const isAuthEndpoint =
        err.config?.url?.includes('/auth/login') ||
        err.config?.url?.includes('/auth/register');

      if (!isAuthEndpoint) {
        window.dispatchEvent(
          new CustomEvent('mylog:unauthorized')
        );
      }
    }

    return Promise.reject(err);
  }
);

export const buildAuthedFileUrl = (path) => {
  const token = getStoredToken();
  const base = API_BASE.endsWith('/')
    ? API_BASE.slice(0, -1)
    : API_BASE;

  const cleanPath = path.startsWith('/')
    ? path
    : `/${path}`;

  return `${base}${cleanPath}${cleanPath.includes('?') ? '&' : '?'}token=${encodeURIComponent(token || '')}`;
};

export const downloadAuthedFile = async (path, fallbackFilename = 'download') => {
  const response = await API.get(path, { responseType: 'blob' });
  const disposition = response.headers?.['content-disposition'] || '';
  let filename = fallbackFilename;
  const match = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
  if (match && match[1]) {
    try {
      filename = decodeURIComponent(match[1]);
    } catch {
      filename = match[1];
    }
  }

  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
};

export default API;
