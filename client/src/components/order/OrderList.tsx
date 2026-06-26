import { Link } from 'react-router-dom';
import type { Order } from '../../types/order';
import { DepositStatusBadge, StatusBadge } from '../common/StatusBadge';
import { NODE_NAMES } from '../../types/order';
import { Truck, Eye } from 'lucide-react';

interface OrderListProps {
  orders: Order[];
}

export function OrderList({ orders }: OrderListProps) {
  return (
    <div className="space-y-3">
      {orders.map((order) => {
        const completedNodes = order.nodes?.filter(n => n.nodeStatus === 'completed').length || 0;
        const totalNodes = 7;
        const progress = Math.round((completedNodes / totalNodes) * 100);
        const currentNode = order.nodes?.find(n => n.nodeStatus === 'in_progress');

        return (
          <Link
            key={order.id}
            to={`/orders/${order.id}`}
            className="block bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md hover:border-primary-200 transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Truck className="w-5 h-5 text-primary-600" />
                <div>
                  <h4 className="font-bold text-gray-900">{order.vehicleNo}</h4>
                  <p className="text-sm text-gray-500">{order.vehicleModel} | {order.customerName}</p>
                </div>
              </div>
              <div className="text-right">
                <DepositStatusBadge status={order.depositStatus} />
                <p className="text-sm text-primary-600 mt-1 font-medium">{progress}% 完成</p>
              </div>
            </div>

            {/* 当前进行中的节点 */}
            {currentNode && (
              <div className="mt-2 flex items-center gap-2">
                <StatusBadge status="in_progress" size="sm" />
                <span className="text-sm text-gray-600">当前: {NODE_NAMES[currentNode.nodeType]}</span>
              </div>
            )}

            {/* 进度条 */}
            <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5">
              <div className="bg-primary-500 h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </Link>
        );
      })}

      {orders.length === 0 && (
        <p className="text-gray-400 text-center py-8">暂无订单</p>
      )}
    </div>
  );
}

// 订单详情组件
interface OrderDetailProps {
  order: Order;
}

export function OrderDetail({ order }: OrderDetailProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-gray-900">{order.vehicleNo}</h3>
        <DepositStatusBadge status={order.depositStatus} />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <DetailItem label="车辆型号" value={order.vehicleModel} />
        <DetailItem label="客户姓名" value={order.customerName} />
        <DetailItem label="客户电话" value={order.customerPhone} />
        <DetailItem label="客户地址" value={order.customerAddress} />
        <DetailItem label="保证金金额" value={`${order.depositAmount}元`} />
        <DetailItem label="创建人" value={order.createdByName || order.createdBy} />
      </div>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 bg-gray-50 rounded-lg">
      <span className="text-xs text-gray-500">{label}</span>
      <p className="text-sm font-medium text-gray-900 mt-1">{value || '-'}</p>
    </div>
  );
}

// 创建订单组件
import { useState } from 'react';
import { useOrderStore } from '../../stores/orderStore';
import { useAuthStore } from '../../stores/authStore';
import { Plus } from 'lucide-react';

export function OrderCreate() {
  const { createOrder } = useOrderStore();
  const { user } = useAuthStore();
  const [form, setForm] = useState({
    vehicleNo: '',
    vehicleModel: '',
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    depositAmount: 5000,
  });
  const [submitting, setSubmitting] = useState(false);

  if (user?.role?.name !== '业务员') {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createOrder(form);
      setForm({ vehicleNo: '', vehicleModel: '', customerName: '', customerPhone: '', customerAddress: '', depositAmount: 5000 });
    } catch {
      alert('创建失败');
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-4">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Plus className="w-5 h-5 text-primary-600" />
        创建新订单
      </h3>

      <div className="grid grid-cols-3 gap-4">
        <FormField label="车牌号/车辆编号" value={form.vehicleNo} onChange={(v) => setForm({ ...form, vehicleNo: v })} required />
        <FormField label="车辆型号" value={form.vehicleModel} onChange={(v) => setForm({ ...form, vehicleModel: v })} required />
        <FormField label="客户姓名" value={form.customerName} onChange={(v) => setForm({ ...form, customerName: v })} required />
        <FormField label="客户电话" value={form.customerPhone} onChange={(v) => setForm({ ...form, customerPhone: v })} required />
        <FormField label="客户地址" value={form.customerAddress} onChange={(v) => setForm({ ...form, customerAddress: v })} />
        <FormField label="保证金金额" value={String(form.depositAmount)} onChange={(v) => setForm({ ...form, depositAmount: Number(v) })} type="number" />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition"
      >
        {submitting ? '创建中...' : '创建订单'}
      </button>
    </form>
  );
}

function FormField({ label, value, onChange, required, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void; required?: boolean; type?: string;
}) {
  return (
    <div>
      <label className="text-sm text-gray-600 block mb-1">{label}{required && '*'}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        required={required}
      />
    </div>
  );
}
