import axios from 'axios';

// ---------------------------------------------------------------------------
// API base URL
//
// Local development keeps talking to the Django dev server on 127.0.0.1:8000
// (unchanged). Production is configured with VITE_API_URL at build time; when
// it is not set we fall back to a same-origin `/api`, which is correct for the
// single Vercel deployment where the frontend and Django API share one domain
// (see vercel.json rewrites).
export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://127.0.0.1:8000/api');

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('refresh_token');
      if (!refresh) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        return Promise.reject(error);
      }

      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${API_BASE}/auth/refresh/`, { refresh })
          .then(({ data }) => {
            localStorage.setItem('access_token', data.access);
            return data.access;
          })
          .catch(() => {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            throw error;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      try {
        const accessToken = await refreshPromise;
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch {
        return Promise.reject(error);
      }
    }
    if (error.response?.status === 403 && ['post', 'put', 'patch', 'delete'].includes(original?.method)) {
      alert("You're in view-only mode and can't make changes here.");
    }
    return Promise.reject(error);
  },
);

export default api;
