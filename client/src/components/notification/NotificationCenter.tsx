import { useState } from 'react';
import { useNotificationStore } from '../../stores/notificationStore';
import type { Notification } from '../../types/order';
import { Bell, Check, CheckCheck, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotificationCenter() {
  const { notifications, unreadCount, markRead, markAllRead, isLoading } = useNotificationStore();
  const [selectedNotif, setSelectedNotif] = useState<Notification | null>(null);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-bold text-gray-900">通知中心</h3>
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{unreadCount}</span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
          >
            <CheckCheck className="w-4 h-4" />
            全部标记已读
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="text-gray-400 text-center py-8">加载中...</p>
      ) : notifications.length === 0 ? (
        <p className="text-gray-400 text-center py-8">暂无通知</p>
      ) : (
        <div className="space-y-2 max-h-[600px] overflow-y-auto">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`
                p-3 rounded-lg border cursor-pointer hover:bg-gray-50 transition
                ${notif.readStatus === 0 ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-100'}
              `}
              onClick={() => {
                if (notif.readStatus === 0) markRead(notif.id);
                setSelectedNotif(notif);
              }}
            >
              <div className="flex items-center justify-between">
                <span className={`text-sm font-medium ${notif.readStatus === 0 ? 'text-gray-900' : 'text-gray-600'}`}>
                  {notif.title}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(notif.createdAt).toLocaleString('zh-CN')}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">{notif.content}</p>
              {notif.vehicleNo && (
                <p className="text-xs text-primary-600 mt-0.5">车辆: {notif.vehicleNo}</p>
              )}
              {notif.readStatus === 0 && (
                <span className="inline-block mt-1 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">未读</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 通知徽标（嵌入Header使用）
export function NotificationBadge() {
  const { unreadCount } = useNotificationStore();
  if (unreadCount === 0) return null;
  return (
    <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center absolute -top-1 -right-1">
      {unreadCount > 99 ? '99+' : unreadCount}
    </span>
  );
}
