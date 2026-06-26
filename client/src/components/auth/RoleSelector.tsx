import { useAuthStore } from '../../stores/authStore';

// 角色选择器（可选组件）
export function RoleSelector() {
  const { user } = useAuthStore();
  if (!user) return null;

  return (
    <div className="bg-primary-50 rounded-lg p-3 inline-flex items-center gap-2">
      <span className="text-sm font-medium text-primary-700">{user.role.name}</span>
    </div>
  );
}
