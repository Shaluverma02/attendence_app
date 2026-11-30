import axios from 'axios';

// Production requests use Vercel's same-origin /api rewrite so auth cookies
// are not blocked as third-party cookies. VITE_API_URL can override dev only.
const baseURL = import.meta.env.PROD ? '/api' : import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
});

export default api;
