import api from './api';
import type { LoginRequest, LoginResponse, User } from '../types/user';

export const authService = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const res = await api.post('/auth/login', data);
    if (res.data.token) {
      localStorage.setItem('flowtrack_token', res.data.token);
      localStorage.setItem('flowtrack_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const res = await api.get('/auth/me');
    return res.data;
  },

  getRoles: async () => {
    const res = await api.get('/auth/roles');
    return res.data;
  },

  logout: () => {
    localStorage.removeItem('flowtrack_token');
    localStorage.removeItem('flowtrack_user');
    window.location.href = '/login';
  },
};
