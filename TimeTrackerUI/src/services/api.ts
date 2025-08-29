import axios from 'axios';

const BASE_URL = 'http://localhost:5111'; // Match your backend URL

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  // Add withCredentials if you're using cookies
  withCredentials: false,
});

// Add request interceptor to attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized error (e.g., redirect to login)
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const login = async (email: string, password: string) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

// Time tracking API
export const clockIn = async () => {
  const response = await api.post('/timelog/clockin');
  return response.data;
};

export const clockOut = async () => {
  const response = await api.post('/timelog/clockout');
  return response.data;
};

export const getMyTimeLogs = async () => {
  const response = await api.get('/timelog/me');
  return response.data;
};

export const getAllTimeLogs = async () => {
  const response = await api.get('/admin/timelog/all');
  return response.data;
};

export default api;