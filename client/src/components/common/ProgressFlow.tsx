import { NODE_NAMES, NODE_ICONS, NODE_STATUS_CONFIG, type FlowNode } from '../../types/order';

interface ProgressFlowProps {
  nodes: FlowNode[];
  onNodeClick?: (node: FlowNode) => void;
}

export function ProgressFlow({ nodes, onNodeClick }: ProgressFlowProps) {
  return (
    <div className="flex items-center justify-between w-full gap-1">
      {nodes.filter(n => n.nodeType !== 3 || n.nodeStatus !== 'pending').length === 0
        ? nodes // 如果节点3不是pending，也显示
        : nodes
      .map((node, idx) => {
        const config = NODE_STATUS_CONFIG[node.nodeStatus] || NODE_STATUS_CONFIG.pending;
        const isActive = node.nodeStatus === 'in_progress';
        const isCompleted = node.nodeStatus === 'completed';

        return (
          <div key={node.id} className="flex flex-col items-center relative group">
            {/* 连接线 */}
            {idx > 0 && (
              <div className="absolute top-4 -left-1/2 w-full h-0.5">
                <div className={`h-full ${isCompleted ? 'bg-green-400' : idx > 0 && nodes[idx-1].nodeStatus === 'completed' ? 'bg-blue-300' : 'bg-gray-200'}`} />
              </div>
            )}

            {/* 节点圆圈 */}
            <button
              onClick={() => onNodeClick?.(node)}
              className={`
                w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold
                border-2 transition-all duration-200 group-hover:scale-110
                ${isCompleted ? 'border-green-500 bg-green-500 text-white' : ''}
                ${isActive ? 'border-blue-500 bg-blue-50 text-blue-500 ring-2 ring-blue-200' : ''}
                ${node.nodeStatus === 'pending' ? 'border-gray-300 bg-gray-50 text-gray-400' : ''}
                ${node.nodeStatus === 'timeout' ? 'border-red-500 bg-red-50 text-red-500' : ''}
              `}
            >
              {isCompleted ? '✓' : NODE_ICONS[node.nodeType]}
            </button>

            {/* 节点名称 */}
            <span className={`mt-1 text-xs font-medium text-center max-w-[80px] ${config.color}`}>
              {NODE_NAMES[node.nodeType]}
            </span>

            {/* 负责人 */}
            {node.assigneeName && (
              <span className="text-xs text-gray-400 mt-0.5">{node.assigneeName}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
