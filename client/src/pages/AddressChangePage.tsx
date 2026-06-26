import { useEffect } from 'react';
import { useOrderStore } from '../stores/orderStore';
import { AddressChangeForm, AddressChangeApproval } from '../components/address-change/AddressChangeForm';

export function AddressChangePage() {
  const { orders, fetchOrders } = useOrderStore();

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // 找出有地址变更的订单
  const ordersWithChanges = orders.filter(o => o.addressChanges && o.addressChanges.length > 0);

  // 找出有进行中节点的订单（可能在发运阶段需要变更地址）
  const shippableOrders = orders.filter(o => {
    const shipNode = o.nodes?.find(n => n.nodeType === 2);
    return shipNode && shipNode.nodeStatus === 'in_progress';
  });

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">地址变更管理</h2>

      {/* 可申请变更的订单 */}
      {shippableOrders.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-700 mb-3">正在发运的订单（可申请变更）</h3>
          <div className="space-y-4">
            {shippableOrders.map((order) => (
              <AddressChangeForm
                key={order.id}
                orderId={order.id}
                currentAddress={order.customerAddress}
                currentReceiverName={order.receiverName}
                currentReceiverPhone={order.receiverPhone}
                onSuccess={() => fetchOrders()}
              />
            ))}
          </div>
        </div>
      )}

      {/* 待审批的变更 */}
      {ordersWithChanges.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-gray-700 mb-3">地址变更审批</h3>
          <div className="space-y-4">
            {ordersWithChanges.map((order) => (
              order.addressChanges && (
                <AddressChangeApproval
                  key={order.id}
                  changes={order.addressChanges}
                  onApprove={() => fetchOrders()}
                />
              )
            ))}
          </div>
        </div>
      )}

      {shippableOrders.length === 0 && ordersWithChanges.length === 0 && (
        <p className="text-gray-400 text-center py-8">暂无地址变更记录</p>
      )}
    </div>
  );
}
