import { useState } from 'react';
import type { Certificate } from '../../types/order';
import { CertStatusBadge } from '../common/StatusBadge';
import { CERT_STATUS_NAMES, CertStatus } from '../../types/order';
import { useAuthStore } from '../../stores/authStore';
import { orderService } from '../../services/orderService';
import { useOrderStore } from '../../stores/orderStore';

interface CertificateTrackerProps {
  certificate: Certificate;
  orderId: string;
}

const CERT_STEPS = [
  { key: CertStatus.APPLY, label: '申请', icon: '📝' },
  { key: CertStatus.ISSUE, label: '出证', icon: '📄' },
  { key: CertStatus.RECEIVE, label: '收证', icon: '✋' },
  { key: CertStatus.MAIL, label: '寄出', icon: '📦' },
  { key: CertStatus.SIGN, label: '签收', icon: '✅' },
];

const STATUS_ORDER = [CertStatus.APPLY, CertStatus.ISSUE, CertStatus.RECEIVE, CertStatus.MAIL, CertStatus.SIGN];

export function CertificateTracker({ certificate, orderId }: CertificateTrackerProps) {
  const { user } = useAuthStore();
  const { fetchOrderDetail } = useOrderStore();
  const [updating, setUpdating] = useState(false);

  const currentStepIndex = STATUS_ORDER.indexOf(certificate.status as CertStatus);
  const canUpdate = user?.role?.name === '证照专员' || user?.role?.name === '业务员';

  const handleStatusUpdate = async (newStatus: CertStatus) => {
    setUpdating(true);
    try {
      const updates: any = { status: newStatus };
      if (newStatus === CertStatus.ISSUE) {
        updates.certNo = prompt('请输入合格证编号') || undefined;
      }
      if (newStatus === CertStatus.MAIL) {
        updates.mailCompany = prompt('请输入快递公司') || undefined;
        updates.mailTrackingNo = prompt('请输入快递单号') || undefined;
      }
      await orderService.updateCertificate(orderId, updates);
      await fetchOrderDetail(orderId);
    } catch {
      alert('更新失败');
    }
    setUpdating(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-gray-900">合格证追踪</h3>
        <CertStatusBadge status={certificate.status} />
      </div>

      {/* 5状态进度条 */}
      <div className="relative mb-8">
        <div className="flex items-center justify-between">
          {CERT_STEPS.map((step, idx) => {
            const isCompleted = idx <= currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <div key={step.key} className="flex flex-col items-center relative z-10">
                <div className={`
                  w-12 h-12 rounded-full flex items-center justify-center text-lg
                  border-2 transition-all
                  ${isCompleted ? 'border-green-500 bg-green-500 text-white' : ''}
                  ${isCurrent ? 'border-blue-500 bg-blue-50 ring-4 ring-blue-200' : ''}
                  ${!isCompleted && !isCurrent ? 'border-gray-300 bg-gray-50 text-gray-400' : ''}
                `}>
                  {isCompleted && idx < currentStepIndex ? '✓' : step.icon}
                </div>
                <span className={`mt-2 text-sm font-medium ${isCompleted ? 'text-green-600' : isCurrent ? 'text-blue-600' : 'text-gray-400'}`}>
                  {step.label}
                </span>

                {canUpdate && isCurrent && idx < CERT_STEPS.length - 1 && (
                  <button
                    onClick={() => handleStatusUpdate(STATUS_ORDER[idx + 1])}
                    disabled={updating}
                    className="mt-2 text-xs bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 disabled:opacity-50"
                  >
                    推进到下一步
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* 连接线 */}
        <div className="absolute top-6 left-6 right-6 h-0.5 bg-gray-200 z-0" />
        <div
          className="absolute top-6 left-6 h-0.5 bg-green-500 z-1 transition-all duration-500"
          style={{ width: `${(currentStepIndex / (CERT_STEPS.length - 1)) * (100 - 12)}%` }}
        />
      </div>

      {/* 详细信息 */}
      <div className="grid grid-cols-2 gap-4">
        {certificate.certNo && (
          <InfoItem label="合格证编号" value={certificate.certNo} />
        )}
        {certificate.manufacturer && (
          <InfoItem label="厂家" value={certificate.manufacturer} />
        )}
        {certificate.issueDate && (
          <InfoItem label="出证日期" value={formatDate(certificate.issueDate)} />
        )}
        {certificate.receivePerson && (
          <InfoItem label="收证人" value={certificate.receivePerson} />
        )}
        {certificate.mailCompany && (
          <InfoItem label="快递公司" value={certificate.mailCompany} />
        )}
        {certificate.mailTrackingNo && (
          <InfoItem label="快递单号" value={certificate.mailTrackingNo} />
        )}
        {certificate.signPerson && (
          <InfoItem label="签收人" value={certificate.signPerson} />
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2 bg-gray-50 rounded">
      <span className="text-xs text-gray-500">{label}</span>
      <p className="text-sm font-medium text-gray-900">{value}</p>
    </div>
  );
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('zh-CN');
}
