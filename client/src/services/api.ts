import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

// 请求拦截器 - 自动添加认证令牌
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('flowtrack_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器 - 处理认证错误
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('flowtrack_token');
      localStorage.removeItem('flowtrack_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
