import { useEffect } from 'react';
import { useOrderStore } from '../stores/orderStore';
import { CertStatusBadge } from '../components/common/StatusBadge';
import { CERT_STATUS_NAMES } from '../types/order';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';

export function CertificatePage() {
  const { orders, fetchOrders, isLoading } = useOrderStore();

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">合格证追踪</h2>

      {isLoading ? (
        <p className="text-gray-400 text-center py-8">加载中...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => {
            const cert = order.certificate;
            if (!cert) return null;

            return (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="block bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary-600" />
                    <span className="font-bold text-gray-900">{order.vehicleNo}</span>
                  </div>
                  <CertStatusBadge status={cert.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  {cert.manufacturer && <InfoRow label="厂家" value={cert.manufacturer} />}
                  {cert.certNo && <InfoRow label="编号" value={cert.certNo} />}
                  <InfoRow label="申请日期" value={cert.applyDate ? formatDate(cert.applyDate) : '-'} />
                  <InfoRow label="预期出证" value={cert.expectedDate ? formatDate(cert.expectedDate) : '-'} />
                </div>

                {/* 5状态简略进度 */}
                <div className="mt-3 flex items-center gap-1">
                  {['apply', 'issue', 'receive', 'mail', 'sign'].map((status, idx) => {
                    const currentIdx = ['apply', 'issue', 'receive', 'mail', 'sign'].indexOf(cert.status);
                    const isDone = idx <= currentIdx;
                    return (
                      <div key={status} className="flex items-center gap-1">
                        <div className={`w-2 h-2 rounded-full ${isDone ? 'bg-green-500' : 'bg-gray-300'}`} />
                        <span className={`text-xs ${isDone ? 'text-green-600' : 'text-gray-400'}`}>
                          {CERT_STATUS_NAMES[status]}
                        </span>
                        {idx < 4 && <span className="text-gray-300 mx-1">→</span>}
                      </div>
                    );
                  })}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-gray-500 text-xs">{label}</span>
      <p className="text-gray-900 font-medium">{value}</p>
    </div>
  );
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN');
}
