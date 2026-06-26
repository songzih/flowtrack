import { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { Truck } from 'lucide-react';
import { Navigate } from 'react-router-dom';

export function LoginForm() {
  const { login, isLoading, error, user } = useAuthStore();
  const [phone, setPhone] = useState('13800000001');
  const [password, setPassword] = useState('123456');

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(phone, password);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-100 flex items-center justify-center">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Truck className="w-16 h-16 text-primary-600 mx-auto" />
          <h1 className="text-3xl font-bold text-gray-900 mt-4">FlowTrack</h1>
          <p className="text-gray-500 mt-2">租赁物流车任务进度管理</p>
        </div>

        {/* 登录表单 */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-lg p-8 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6">登录</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="mb-4">
            <label className="text-sm text-gray-600 block mb-1">账号</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="请输入手机号"
              required
            />
          </div>

          <div className="mb-6">
            <label className="text-sm text-gray-600 block mb-1">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="请输入密码"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary-600 text-white py-3 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition font-medium"
          >
            {isLoading ? '登录中...' : '登录'}
          </button>
        </form>
      </div>
    </div>
  );
}
