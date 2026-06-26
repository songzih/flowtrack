import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { LayoutDashboard, ClipboardList, FileText, MapPin, Bell, Settings } from 'lucide-react';

const NAV_ITEMS = [
  { path: '/dashboard', label: '仪表盘', icon: LayoutDashboard },
  { path: '/orders', label: '订单列表', icon: ClipboardList },
  { path: '/certificates', label: '合格证追踪', icon: FileText },
  { path: '/address-changes', label: '地址变更', icon: MapPin },
  { path: '/notifications', label: '通知中心', icon: Bell },
];

export function Sidebar() {
  const location = useLocation();
  const { user } = useAuthStore();

  return (
    <aside className="w-60 bg-gray-50 border-r border-gray-200 h-full flex flex-col">
      {/* 角色信息 */}
      <div className="p-4 border-b border-gray-200">
        <div className="bg-white rounded-lg p-3 shadow-sm">
          <p className="text-sm font-medium text-gray-900">{user?.name}</p>
          <p className="text-xs text-primary-600 mt-1">{user?.role?.name}</p>
        </div>
      </div>

      {/* 导航菜单 */}
      <nav className="flex-1 p-2 space-y-1">
        {NAV_ITEMS.map(({ path, label, icon }) => {
          const isActive = location.pathname === path || location.pathname.startsWith(path + '/');
          const Icon = icon;

          return (
            <Link
              key={path}
              to={path}
              className={`
                flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all
                ${isActive
                  ? 'bg-primary-50 text-primary-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }
              `}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* 底部 */}
      <div className="p-4 border-t border-gray-200">
        <div className="text-xs text-gray-400 text-center">
          FlowTrack v1.0
        </div>
      </div>
    </aside>
  );
}
