import { NODE_STATUS_CONFIG } from '../../types/order';

interface StatusBadgeProps {
  status: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = NODE_STATUS_CONFIG[status] || { label: status, color: 'text-gray-500', bg: 'bg-gray-100' };
  const sizeClasses = {
    xs: 'text-xs px-1.5 py-0.5',
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  return (
    <span className={`inline-flex items-center rounded-full font-medium ${config.color} ${config.bg} ${sizeClasses[size]}`}>
      {config.label}
    </span>
  );
}

// 保证金状态徽标
const DEPOSIT_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  unpaid: { label: '未支付', color: 'text-red-600', bg: 'bg-red-50' },
  paid: { label: '已支付', color: 'text-yellow-600', bg: 'bg-yellow-50' },
  confirmed: { label: '已确认', color: 'text-green-600', bg: 'bg-green-50' },
};

export function DepositStatusBadge({ status }: { status: string }) {
  const config = DEPOSIT_CONFIG[status] || { label: status, color: 'text-gray-500', bg: 'bg-gray-100' };
  return (
    <span className={`inline-flex items-center rounded-full text-sm font-medium px-2.5 py-1 ${config.color} ${config.bg}`}>
      {config.label}
    </span>
  );
}

// 合格证状态徽标
const CERT_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  apply: { label: '申请', color: 'text-gray-600', bg: 'bg-gray-100' },
  issue: { label: '出证', color: 'text-blue-600', bg: 'bg-blue-50' },
  receive: { label: '收证', color: 'text-purple-600', bg: 'bg-purple-50' },
  mail: { label: '寄出', color: 'text-orange-600', bg: 'bg-orange-50' },
  sign: { label: '签收', color: 'text-green-600', bg: 'bg-green-50' },
};

export function CertStatusBadge({ status }: { status: string }) {
  const config = CERT_CONFIG[status] || { label: status, color: 'text-gray-500', bg: 'bg-gray-100' };
  return (
    <span className={`inline-flex items-center rounded-full text-sm font-medium px-2.5 py-1 ${config.color} ${config.bg}`}>
      {config.label}
    </span>
  );
}
