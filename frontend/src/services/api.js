import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cia_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Request failed. Please check that the backend server is running.';
    const code = error.response?.data?.code || 'REQUEST_ERROR';
    const enhanced = new Error(message);
    enhanced.code = code;
    enhanced.status = error.response?.status;
    enhanced.response = error.response;
    return Promise.reject(enhanced);
  }
);

export default api;
