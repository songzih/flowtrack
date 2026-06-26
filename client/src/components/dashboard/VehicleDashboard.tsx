import { useOrderStore } from '../../stores/orderStore';
import { useAuthStore } from '../../stores/authStore';
import { NODE_NAMES, NODE_STATUS_CONFIG, NODE_ICONS, type FlowNode, type Order } from '../../types/order';
import { StatusBadge, DepositStatusBadge } from '../common/StatusBadge';
import { ProgressFlow } from '../common/ProgressFlow';
import { useState } from 'react';
import { orderService } from '../../services/orderService';

interface VehicleDashboardProps {
  order: Order;
}

export function VehicleDashboard({ order }: VehicleDashboardProps) {
  const { user } = useAuthStore();
  const { fetchOrderDetail } = useOrderStore();
  const [selectedNode, setSelectedNode] = useState<FlowNode | null>(null);
  const [updating, setUpdating] = useState(false);

  const nodes = order.nodes || [];
  const completedCount = nodes.filter(n => n.nodeStatus === 'completed').length;
  const progressPercent = Math.round((completedCount / 7) * 100);

  const handleNodeStatusUpdate = async (nodeId: string, newStatus: string) => {
    setUpdating(true);
    try {
      await orderService.updateNodeStatus(nodeId, newStatus);
      await fetchOrderDetail(order.id);
      setSelectedNode(null);
    } catch {
      alert('更新失败');
    }
    setUpdating(false);
  };

  const handleDepositUpdate = async (status: string) => {
    setUpdating(true);
    try {
      await orderService.updateDeposit(order.id, status);
      await fetchOrderDetail(order.id);
    } catch {
      alert('更新失败');
    }
    setUpdating(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* 顶部概览 */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{order.vehicleNo}</h3>
            <p className="text-sm text-gray-500 mt-1">{order.vehicleModel} | {order.customerName}</p>
          </div>
          <div className="flex items-center gap-4">
            <DepositStatusBadge status={order.depositStatus} />
            <div className="text-right">
              <p className="text-2xl font-bold text-primary-600">{progressPercent}%</p>
              <p className="text-xs text-gray-400">{completedCount}/7 已完成</p>
            </div>
          </div>
        </div>

        {/* 进度条 */}
        <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-500 h-2 rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* 7节点进度流程图 */}
      <div className="p-6">
        <h4 className="text-sm font-medium text-gray-600 mb-4">7节点进度一览</h4>
        <ProgressFlow nodes={nodes} onNodeClick={setSelectedNode} />
      </div>

      {/* 节点详情列表 */}
      <div className="p-6 border-t border-gray-100">
        <h4 className="text-sm font-medium text-gray-600 mb-3">节点详情</h4>
        <div className="space-y-2">
          {nodes.map((node) => {
            const config = NODE_STATUS_CONFIG[node.nodeStatus];
            const canUpdate = user?.role?.name === '业务员' ||
              node.assigneeId === user?.id;

            return (
              <div
                key={node.id}
                className={`p-3 rounded-lg border cursor-pointer hover:shadow-sm transition ${config.bg} ${
                  selectedNode?.id === node.id ? 'ring-2 ring-primary-300' : ''
                }`}
                onClick={() => setSelectedNode(node)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{NODE_ICONS[node.nodeType]}</span>
                    <span className={`font-medium ${config.color}`}>
                      {NODE_NAMES[node.nodeType]}
                    </span>
                    <StatusBadge status={node.nodeStatus} size="sm" />
                  </div>
                  <div className="text-right">
                    {node.assigneeName && (
                      <span className="text-sm text-gray-500">{node.assigneeName}</span>
                    )}
                    {canUpdate && node.nodeStatus !== 'completed' && (
                      <div className="flex gap-2 mt-1">
                        {node.nodeStatus === 'pending' && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleNodeStatusUpdate(node.id, 'in_progress'); }}
                            disabled={updating}
                            className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 disabled:opacity-50"
                          >
                            开始
                          </button>
                        )}
                        {node.nodeStatus === 'in_progress' && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleNodeStatusUpdate(node.id, 'completed'); }}
                            disabled={updating}
                            className="text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600 disabled:opacity-50"
                          >
                            完成
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {node.startedAt && (
                  <p className="text-xs text-gray-400 mt-1">
                    开始: {new Date(node.startedAt).toLocaleString('zh-CN')}
                    {node.completedAt && ` | 完成: ${new Date(node.completedAt).toLocaleString('zh-CN')}`}
                  </p>
                )}
                {node.remarks && (
                  <p className="text-xs text-gray-500 mt-0.5">{node.remarks}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 保证金操作区 */}
      {user?.role?.name === '业务员' && order.depositStatus !== 'confirmed' && (
        <div className="p-4 border-t border-gray-100 bg-yellow-50">
          <p className="text-sm text-yellow-700 mb-2">保证金操作</p>
          <div className="flex gap-2">
            {order.depositStatus === 'unpaid' && (
              <button
                onClick={() => handleDepositUpdate('paid')}
                disabled={updating}
                className="text-sm bg-yellow-500 text-white px-3 py-1.5 rounded hover:bg-yellow-600 disabled:opacity-50"
              >
                标记已支付
              </button>
            )}
            {order.depositStatus === 'paid' && (
              <button
                onClick={() => handleDepositUpdate('confirmed')}
                disabled={updating}
                className="text-sm bg-green-500 text-white px-3 py-1.5 rounded hover:bg-green-600 disabled:opacity-50"
              >
                确认保证金
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
