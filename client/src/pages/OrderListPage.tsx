import { useEffect } from 'react';
import { useOrderStore } from '../stores/orderStore';
import { OrderList, OrderCreate } from '../components/order/OrderList';
import { useAuthStore } from '../stores/authStore';

export function OrderListPage() {
  const { orders, fetchOrders, isLoading } = useOrderStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">订单列表</h2>

      {/* 只有业务员可以创建订单 */}
      {user?.role?.name === '业务员' && <OrderCreate />}

      {isLoading ? (
        <p className="text-gray-400 text-center py-8">加载中...</p>
      ) : (
        <OrderList orders={orders} />
      )}
    </div>
  );
}
