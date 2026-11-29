import axios from 'axios';

// VITE_API_URL should be the full base URL including /api
// e.g. https://attendence-app-fgck.onrender.com/api
// In development, falls back to localhost:5000/api
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
});

export default api;
