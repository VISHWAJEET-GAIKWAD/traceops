import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('traceops_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
