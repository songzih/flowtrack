import { useState } from 'react';
import { orderService } from '../../services/orderService';
import type { AddressChange } from '../../types/order';
import { CheckCircle, XCircle, Clock, MapPin, User, Phone } from 'lucide-react';

interface AddressChangeFormProps {
  orderId: string;
  batchId?: string;
  currentAddress: string;
  currentReceiverName: string;
  currentReceiverPhone: string;
  onSuccess?: () => void;
}

export function AddressChangeForm({ orderId, batchId, currentAddress, currentReceiverName, currentReceiverPhone, onSuccess }: AddressChangeFormProps) {
  const [address, setAddress] = useState(currentAddress);
  const [receiverName, setReceiverName] = useState(currentReceiverName || '');
  const [receiverPhone, setReceiverPhone] = useState(currentReceiverPhone || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return;
    setSubmitting(true);
    try {
      await orderService.createAddressChange(orderId, batchId || '', address, '', receiverName, receiverPhone);
      onSuccess?.();
    } catch {
      alert('提交失败');
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <MapPin className="w-5 h-5 text-primary-600" />
        发运地址与联系信息
      </h3>

      <div className="mb-4">
        <label className="text-sm text-gray-600 block mb-1">
          <MapPin className="w-4 h-4 inline mr-1" />
          收车地址
        </label>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          placeholder="请输入收车地址"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="text-sm text-gray-600 block mb-1">
            <User className="w-4 h-4 inline mr-1" />
            收车人
          </label>
          <input
            type="text"
            value={receiverName}
            onChange={(e) => setReceiverName(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="收车人姓名"
          />
        </div>
        <div>
          <label className="text-sm text-gray-600 block mb-1">
            <Phone className="w-4 h-4 inline mr-1" />
            联系方式
          </label>
          <input
            type="text"
            value={receiverPhone}
            onChange={(e) => setReceiverPhone(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            placeholder="联系电话"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition"
      >
        {submitting ? '提交中...' : '保存并申请发运'}
      </button>
    </form>
  );
}

// 地址变更审批组件（管理员直接审批）
interface AddressChangeApprovalProps {
  changes: AddressChange[];
  onApprove?: () => void;
}

export function AddressChangeApproval({ changes, onApprove }: AddressChangeApprovalProps) {
  const [approving, setApproving] = useState(false);

  const handleApprove = async (id: string, approved: boolean) => {
    setApproving(true);
    try {
      await orderService.approveAddressChange(id, approved);
      onApprove?.();
    } catch {
      alert('审批失败');
    }
    setApproving(false);
  };

  const pendingChanges = changes.filter(c => c.status === 'pending');

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4">地址变更审批</h3>

      {pendingChanges.length === 0 ? (
        <p className="text-gray-400 text-sm text-center">暂无待审批的地址变更</p>
      ) : (
        <div className="space-y-3">
          {pendingChanges.map((change) => (
            <div key={change.id} className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-yellow-600" />
                <span className="text-sm font-medium text-yellow-700">待审批</span>
              </div>
              <div className="text-sm space-y-1">
                <p className="text-gray-900">{change.newAddress}</p>
                <p className="text-gray-700">收车人: {change.newReceiverName || '-'} {change.newReceiverPhone || ''}</p>
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => handleApprove(change.id, true)}
                  disabled={approving}
                  className="flex items-center gap-1 text-sm bg-green-500 text-white px-3 py-1.5 rounded hover:bg-green-600 disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" /> 通过
                </button>
                <button
                  onClick={() => handleApprove(change.id, false)}
                  disabled={approving}
                  className="flex items-center gap-1 text-sm bg-red-500 text-white px-3 py-1.5 rounded hover:bg-red-600 disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" /> 驳回
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 已审批记录 */}
      {changes.filter(c => c.status !== 'pending').length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <h4 className="text-sm font-medium text-gray-600 mb-2">历史记录</h4>
          {changes.filter(c => c.status !== 'pending').map((change) => (
            <div key={change.id} className={`p-3 rounded-lg mb-2 ${change.status === 'approved' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              <div className="flex items-center gap-2">
                {change.status === 'approved' ? <CheckCircle className="w-4 h-4 text-green-600" /> : <XCircle className="w-4 h-4 text-red-600" />}
                <span className={`text-sm font-medium ${change.status === 'approved' ? 'text-green-700' : 'text-red-700'}`}>
                  {change.status === 'approved' ? '已通过' : '已驳回'}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                收车地址: {change.newAddress} · 收车人: {change.newReceiverName || '-'} {change.newReceiverPhone || ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
