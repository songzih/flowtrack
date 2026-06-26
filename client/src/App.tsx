import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { MainLayout } from './components/layout/MainLayout';
import { useAuthStore } from './stores/authStore';
import { useNotificationStore } from './stores/notificationStore';
import { DashboardPage } from './pages/DashboardPage';
import { OrderListPage } from './pages/OrderListPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { CertificatePage } from './pages/CertificatePage';
import { AddressChangePage } from './pages/AddressChangePage';
import { NotificationPage } from './pages/NotificationPage';
import { LoginPage } from './pages/LoginPage';

function App() {
  const { initAuth, user } = useAuthStore();
  const { fetchUnreadCount } = useNotificationStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // 已登录时定期刷新未读通知数
  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 30000); // 每30秒刷新
      return () => clearInterval(interval);
    }
  }, [user, fetchUnreadCount]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/orders" element={<OrderListPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/certificates" element={<CertificatePage />} />
          <Route path="/address-changes" element={<AddressChangePage />} />
          <Route path="/notifications" element={<NotificationPage />} />
        </Route>
        <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
