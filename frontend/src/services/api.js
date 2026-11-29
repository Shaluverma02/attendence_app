import axios from 'axios';

// In production (Vercel), VITE_API_URL env var points to Render backend.
// In development, falls back to localhost:5000
const baseURL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : 'http://localhost:5000/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
});

export default api;
