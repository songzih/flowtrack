import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useOrderStore } from '../stores/orderStore';
import { OrderDetail } from '../components/order/OrderList';
import { VehicleDashboard } from '../components/dashboard/VehicleDashboard';
import { CertificateTracker } from '../components/certificate/CertificateTracker';
import { AddressChangeForm, AddressChangeApproval } from '../components/address-change/AddressChangeForm';
import { Timeline } from '../components/common/Timeline';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { currentOrder, fetchOrderDetail, isLoading } = useOrderStore();

  useEffect(() => {
    if (id) fetchOrderDetail(id);
  }, [id, fetchOrderDetail]);

  if (isLoading) return <p className="text-gray-400 text-center py-8">加载中...</p>;
  if (!currentOrder) return <p className="text-gray-400 text-center py-8">订单不存在</p>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">订单详情</h2>

      {/* 订单基本信息 */}
      <OrderDetail order={currentOrder} />

      {/* 7节点进度仪表盘 */}
      {currentOrder.nodes && currentOrder.nodes.length > 0 && (
        <VehicleDashboard order={currentOrder} />
      )}

      {/* 合格证追踪 */}
      {currentOrder.certificate && (
        <CertificateTracker certificate={currentOrder.certificate} orderId={currentOrder.id} />
      )}

      {/* 地址变更 */}
      <AddressChangeForm
        orderId={currentOrder.id}
        currentAddress={currentOrder.customerAddress}
        currentReceiverName={currentOrder.receiverName}
        currentReceiverPhone={currentOrder.receiverPhone}
        onSuccess={() => fetchOrderDetail(currentOrder.id)}
      />

      {currentOrder.addressChanges && currentOrder.addressChanges.length > 0 && (
        <AddressChangeApproval
          changes={currentOrder.addressChanges}
          onApprove={() => fetchOrderDetail(currentOrder.id)}
        />
      )}

      {/* 流程时间线 */}
      {currentOrder.nodes && currentOrder.nodes.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">流程时间线</h3>
          <Timeline nodes={currentOrder.nodes} />
        </div>
      )}
    </div>
  );
}
