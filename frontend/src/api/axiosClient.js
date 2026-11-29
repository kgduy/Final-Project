import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

const axiosClient = axios.create({
  baseURL
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('oc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      localStorage.removeItem('oc_token');
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
