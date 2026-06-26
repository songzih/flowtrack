import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { Bell, LogOut, Truck } from 'lucide-react';

export function Header() {
  const { user, logout } = useAuthStore();
  const { unreadCount } = useNotificationStore();

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm">
      <div className="flex items-center gap-3">
        <Truck className="w-8 h-8 text-primary-600" />
        <h1 className="text-xl font-bold text-gray-900">FlowTrack</h1>
        <span className="text-sm text-gray-500">租赁物流车任务进度管理</span>
      </div>

      <div className="flex items-center gap-4">
        {user && (
          <>
            <Link to="/notifications" className="relative p-2 hover:bg-gray-100 rounded-lg transition">
              <Bell className="w-5 h-5 text-gray-600" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
            <span className="text-sm text-gray-600">
              {user.name} ({user.role.name})
            </span>
            <button
              onClick={logout}
              className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-600"
              title="退出登录"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
