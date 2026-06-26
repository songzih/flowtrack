import { create } from 'zustand';
import type { Notification } from '../types/order';
import { orderService } from '../services/orderService';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const notifications = await orderService.getNotifications();
      set({ notifications, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const { count } = await orderService.getUnreadCount();
      set({ unreadCount: count });
    } catch {
      // ignore
    }
  },

  markRead: async (id) => {
    try {
      await orderService.markNotificationRead(id);
      set((state) => ({
        notifications: state.notifications.map(n =>
          n.id === id ? { ...n, readStatus: 1 } : n
        ),
        unreadCount: state.unreadCount - 1,
      }));
    } catch {
      // ignore
    }
  },

  markAllRead: async () => {
    try {
      await orderService.markAllRead();
      set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, readStatus: 1 })),
        unreadCount: 0,
      }));
    } catch {
      // ignore
    }
  },
}));
