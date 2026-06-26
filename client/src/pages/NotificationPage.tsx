import { useEffect } from 'react';
import { useNotificationStore } from '../stores/notificationStore';
import { NotificationCenter } from '../components/notification/NotificationCenter';

export function NotificationPage() {
  const { fetchNotifications, fetchUnreadCount } = useNotificationStore();

  useEffect(() => {
    fetchNotifications();
    fetchUnreadCount();
  }, [fetchNotifications, fetchUnreadCount]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">通知中心</h2>
      <NotificationCenter />
    </div>
  );
}
