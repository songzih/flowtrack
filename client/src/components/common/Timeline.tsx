import type { FlowNode } from '../../types/order';
import { NODE_NAMES, NODE_STATUS_CONFIG } from '../../types/order';

interface TimelineProps {
  nodes: FlowNode[];
}

export function Timeline({ nodes }: TimelineProps) {
  return (
    <div className="relative">
      {/* 时间线 */}
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />

      <div className="space-y-4">
        {nodes.map((node) => {
          const config = NODE_STATUS_CONFIG[node.nodeStatus] || NODE_STATUS_CONFIG.pending;
          const isCompleted = node.nodeStatus === 'completed';

          return (
            <div key={node.id} className="relative pl-10">
              {/* 时间线上的圆点 */}
              <div className={`absolute left-2.5 w-3 h-3 rounded-full border-2
                ${isCompleted ? 'bg-green-500 border-green-500' : ''}
                ${node.nodeStatus === 'in_progress' ? 'bg-blue-500 border-blue-500 animate-pulse' : ''}
                ${node.nodeStatus === 'pending' ? 'bg-white border-gray-300' : ''}
                ${node.nodeStatus === 'timeout' ? 'bg-red-500 border-red-500' : ''}
              `} />

              <div className={`p-3 rounded-lg ${config.bg}`}>
                <div className="flex items-center justify-between">
                  <span className={`font-medium ${config.color}`}>
                    {NODE_NAMES[node.nodeType]}
                  </span>
                  <span className={`text-xs ${config.color}`}>
                    {config.label}
                  </span>
                </div>

                {node.assigneeName && (
                  <p className="text-sm text-gray-500 mt-1">负责人: {node.assigneeName}</p>
                )}

                {node.startedAt && (
                  <p className="text-xs text-gray-400 mt-1">
                    开始: {new Date(node.startedAt).toLocaleString('zh-CN')}
                  </p>
                )}

                {node.completedAt && (
                  <p className="text-xs text-gray-400">
                    完成: {new Date(node.completedAt).toLocaleString('zh-CN')}
                  </p>
                )}

                {node.remarks && (
                  <p className="text-xs text-gray-500 mt-1 italic">{node.remarks}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
