import { create } from 'zustand';
import type { User } from '../types/user';
import { authService } from '../services/authService';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
  initAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,

  login: async (phone, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.login({ phone, password });
      set({ user: res.user, token: res.token, isLoading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error || '登录失败', isLoading: false });
    }
  },

  logout: () => {
    authService.logout();
    set({ user: null, token: null });
  },

  initAuth: () => {
    const token = localStorage.getItem('flowtrack_token');
    const userStr = localStorage.getItem('flowtrack_user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ user, token });
      } catch {
        set({ user: null, token: null });
      }
    }
  },
}));
