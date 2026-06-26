import { useEffect, useState } from 'react';
import { useOrderStore } from '../stores/orderStore';
import {
  NODE_NAMES, NODE_ICONS, NODE_STATUS_CONFIG, DEPOSIT_STATUS_NAMES,
  BATCH_NODE_NAMES, NodeType, NodeStatus,
  type FlowNode, type Order, type Batch
} from '../types/order';
import { DepositStatusBadge, StatusBadge } from '../components/common/StatusBadge';
import { CertificateTracker } from '../components/certificate/CertificateTracker';
import { AddressChangeForm, AddressChangeApproval } from '../components/address-change/AddressChangeForm';
import { orderService } from '../services/orderService';
import { ChevronDown, ChevronRight, Plus, X, Car, CheckCircle2, Truck, Trash2, AlertTriangle } from 'lucide-react';

// ===== 主页面 =====
export function DashboardPage() {
  const { orders, fetchOrders, isLoading } = useOrderStore();
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    customerName: '', city: '', vehicleModel: '', depositAmount: 5000,
    customerAddress: '', vehicleQuantity: 1,
    receiverName: '', receiverPhone: '',
  });
  const [submitting, setSubmitting] = useState(false);
  // VIN textarea编辑状态（订单级）
  const [vinEdit, setVinEdit] = useState('');
  const [vinSaving, setVinSaving] = useState(false);
  // 订单级流程折叠/展开（提升到父级，避免refreshDetail重置）
  const [expandedOrderFlow, setExpandedOrderFlow] = useState(true);
  // 批次展开的ID（提升到父级，避免refreshDetail重置）
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleExpandOrder = async (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null); setDetailOrder(null); setVinEdit('');
      setExpandedOrderFlow(true); setExpandedBatchId(null);
      return;
    }
    setExpandedOrderId(orderId);
    setExpandedOrderFlow(true); setExpandedBatchId(null);
    setLoadingDetail(true);
    try {
      const detail = await orderService.getDetail(orderId);
      setDetailOrder(detail);
      setVinEdit((detail.unallocatedVins || []).join('\n'));
    } catch { alert('获取订单详情失败'); }
    setLoadingDetail(false);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await orderService.create(createForm);
      setCreateForm({ customerName: '', city: '', vehicleModel: '', depositAmount: 5000, customerAddress: '', vehicleQuantity: 1, receiverName: '', receiverPhone: '' });
      setShowCreateForm(false);
      await fetchOrders();
    } catch { alert('创建失败'); }
    setSubmitting(false);
  };

  const handleNodeUpdate = async (nodeId: string, newStatus: string) => {
    try {
      await orderService.updateNodeStatus(nodeId, newStatus);
      await refreshDetail();
      await fetchOrders();
    } catch { alert('更新失败'); }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setExpandedOrderId(null);
    setDetailOrder(null);
    setVinEdit('');
    await fetchOrders();
  };

  const refreshDetail = async () => {
    if (!expandedOrderId) return;
    try {
      const detail = await orderService.getDetail(expandedOrderId);
      setDetailOrder(detail);
      setVinEdit((detail.unallocatedVins || []).join('\n'));
      await fetchOrders();
    } catch { alert('刷新失败'); }
  };

  if (isLoading) return <p className="text-gray-400 text-center py-8">加载中...</p>;

  return (
    <div className="max-w-6xl mx-auto">
      {/* 标题栏 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">订单进度</h2>
        <button onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition text-sm font-medium">
          <Plus className="w-4 h-4" /> 新增订单
        </button>
      </div>

      {/* 创建订单弹窗 */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center" onClick={() => setShowCreateForm(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">新增订单</h3>
              <button onClick={() => setShowCreateForm(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="客户名称*" value={createForm.customerName} onChange={v => setCreateForm({...createForm, customerName: v})} required placeholder="客户名称" />
                <Field label="城市*" value={createForm.city} onChange={v => setCreateForm({...createForm, city: v})} required placeholder="如：上海" />
                <Field label="车型*" value={createForm.vehicleModel} onChange={v => setCreateForm({...createForm, vehicleModel: v})} required placeholder="如：比亚迪秦PLUS" />
                <Field label="保证金" value={String(createForm.depositAmount)} onChange={v => setCreateForm({...createForm, depositAmount: Number(v)})} type="number" placeholder="金额" />
                <Field label="车辆数量" value={String(createForm.vehicleQuantity)} onChange={v => setCreateForm({...createForm, vehicleQuantity: Math.max(1, Number(v))})} type="number" placeholder="数量" min={1} />
                <Field label="收车人" value={createForm.receiverName} onChange={v => setCreateForm({...createForm, receiverName: v})} placeholder="收车人姓名" />
                <Field label="联系方式" value={createForm.receiverPhone} onChange={v => setCreateForm({...createForm, receiverPhone: v})} placeholder="联系电话" />
              </div>
              <Field label="车辆接收地址*" value={createForm.customerAddress} onChange={v => setCreateForm({...createForm, customerAddress: v})} fullWidth required placeholder="车辆送达地址" />
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateForm(false)} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">取消</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700 disabled:opacity-50">
                  {submitting ? '创建中...' : '创建订单'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 订单列表 */}
      <div className="space-y-3">
        {orders.length === 0 && <div className="text-center py-12"><p className="text-gray-400 mb-4">暂无订单，点击上方按钮新增</p></div>}
        {orders.map((order) => {
          const orderNodes = order.orderNodes || order.nodes || [];
          const currentNode = orderNodes.find(n => n.nodeStatus !== 'completed');
          const batches = order.batches || [];
          const isExpanded = expandedOrderId === order.id;

          return (
            <div key={order.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              {/* 订单行 */}
              <div className="px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => handleExpandOrder(order.id)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-900 truncate">{order.customerName}</h3>
                        <span className="text-sm text-gray-500">{order.city}</span>
                        <span className="text-sm text-gray-600 font-medium">{order.vehicleModel}</span>
                        {batches.length > 0 && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-medium">{batches.length}个批次</span>}
                      </div>
                      <p className="text-sm text-gray-500 truncate">
                        {order.vehicleQuantity}台车 · {order.customerAddress}
                        {order.receiverName && <span className="ml-1">· 收车人: {order.receiverName} {order.receiverPhone}</span>}
                        {order.vinProgress && order.vinProgress !== '0/0' && <span className="ml-1">· VIN {order.vinProgress}</span>}
                        {currentNode && <span className="ml-2 text-blue-600">→ {NODE_NAMES[currentNode.nodeType]}</span>}
                        {!currentNode && orderNodes.length > 0 && <span className="ml-2 text-green-600">✓ 订单前置完成</span>}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 展开区域 */}
              {isExpanded && (
                <div className="border-t border-gray-200">
                  {loadingDetail ? (
                    <p className="text-gray-400 text-center py-6">加载详情...</p>
                  ) : detailOrder ? (
                    <OrderDetailView
                      order={detailOrder}
                      vinEdit={vinEdit}
                      setVinEdit={setVinEdit}
                      vinSaving={vinSaving}
                      setVinSaving={setVinSaving}
                      handleNodeUpdate={handleNodeUpdate}
                      refreshDetail={refreshDetail}
                      onDeleteOrder={handleDeleteOrder}
                      expandedOrderFlow={expandedOrderFlow}
                      setExpandedOrderFlow={setExpandedOrderFlow}
                      expandedBatchId={expandedBatchId}
                      setExpandedBatchId={setExpandedBatchId}
                    />
                  ) : <p className="text-gray-400 text-center py-6">加载失败</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===== 订单详情视图（节点1-2 + 批次列表） =====
function OrderDetailView({ order, vinEdit, setVinEdit, vinSaving, setVinSaving, handleNodeUpdate, refreshDetail, onDeleteOrder, expandedOrderFlow, setExpandedOrderFlow, expandedBatchId, setExpandedBatchId }: {
  order: Order; vinEdit: string; setVinEdit: (v: string) => void; vinSaving: boolean; setVinSaving: (v: boolean) => void;
  handleNodeUpdate: (nodeId: string, newStatus: string) => void; refreshDetail: () => void;
  onDeleteOrder: (orderId: string) => void;
  expandedOrderFlow: boolean; setExpandedOrderFlow: (v: boolean) => void;
  expandedBatchId: string | null; setExpandedBatchId: (v: string | null) => void;
}) {
  const orderNodes = order.orderNodes || order.nodes || [];
  const currentNode = orderNodes.find(n => n.nodeStatus !== 'completed');
  const batches = order.batches || [];
  const [selectedOrderNode, setSelectedOrderNode] = useState<FlowNode | null>(currentNode || orderNodes[0]);
  const [showCreateBatch, setShowCreateBatch] = useState(false);
  const [selectedVinsForBatch, setSelectedVinsForBatch] = useState<Set<string>>(new Set());
  const [batchLabel, setBatchLabel] = useState('');
  const [creatingBatch, setCreatingBatch] = useState(false);
  // 删除订单确认弹窗
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const updated = orderNodes.find(n => n.id === selectedOrderNode?.id);
    setSelectedOrderNode(updated || currentNode || orderNodes[0]);
  }, [orderNodes, currentNode]);

  // 当批次列表变化时，如果展开的批次不在列表中了，关闭展开
  useEffect(() => {
    if (expandedBatchId && !batches.find(b => b.id === expandedBatchId)) {
      setExpandedBatchId(null);
    }
  }, [batches, expandedBatchId]);

  // 订单级节点全部完成？
  const orderNodesCompleted = !currentNode && orderNodes.length > 0;

  // 未分配的VIN
  const unallocatedVins = order.unallocatedVins || [];

  // ===== 复合操作：创建批次 =====
  // 保存车架号（重建完整VIN = batch VINs + textarea VINs）→ 刷新 → 打开批次创建弹窗
  const handleCreateBatchFromVin = async () => {
    setVinSaving(true);
    try {
      // 重建完整vehicleVins：批次中的VIN + textarea中的VIN（未分配的）
      const batchVinLines = (order.batches || []).flatMap(b =>
        (b.vehicleVins || '').split('\n').filter(v => v.trim()));
      const textareaVinLines = vinEdit.split('\n').filter(v => v.trim());
      const fullVins = [...batchVinLines, ...textareaVinLines].join('\n');
      await orderService.updateVINs(order.id, fullVins);
      await refreshDetail();
      setShowCreateBatch(true);
    } catch { alert('保存车架号失败'); }
    setVinSaving(false);
  };

  // ===== 复合操作：保存车架号并整体发运 =====
  // 重建完整VIN → 保存 → 创建批次(所有未分配VIN) → 完成提车辆发运节点 → 刷新
  const handleSaveAndAdvance = async () => {
    setVinSaving(true);
    try {
      // 1. 重建并保存完整VIN
      const batchVinLines = (order.batches || []).flatMap(b =>
        (b.vehicleVins || '').split('\n').filter(v => v.trim()));
      const textareaVinLines = vinEdit.split('\n').filter(v => v.trim());
      const fullVins = [...batchVinLines, ...textareaVinLines].join('\n');
      await orderService.updateVINs(order.id, fullVins);
      // 2. 刷新获取最新数据（含未分配VIN列表）
      const updated = await orderService.getDetail(order.id);
      // 3. 为所有未分配的VIN创建一个批次
      const remainingVins = (updated.unallocatedVins || []);
      if (remainingVins.length > 0) {
        const existingBatches = updated.batches || [];
        const label = existingBatches.length === 0
          ? '整批发运'
          : `第${existingBatches.length + 1}批（剩余）`;
        await orderService.createBatch(order.id, remainingVins, label);
      }
      // 4. 完成提车辆发运节点
      const shipNode = (updated.orderNodes || updated.nodes || []).find(n => n.nodeType === NodeType.VEHICLE_SHIP);
      if (shipNode && shipNode.nodeStatus !== 'completed') {
        await orderService.updateNodeStatus(shipNode.id, 'completed');
      }
      // 5. 最终刷新
      await refreshDetail();
    } catch (e: any) { alert(e.response?.data?.error || '操作失败'); }
    setVinSaving(false);
  };

  const handleCreateBatch = async () => {
    if (selectedVinsForBatch.size === 0) { alert('请选择至少一个车架号'); return; }
    setCreatingBatch(true);
    try {
      const label = batchLabel.trim() || `第${batches.length + 1}批`;
      await orderService.createBatch(order.id, Array.from(selectedVinsForBatch), label);
      setShowCreateBatch(false);
      setSelectedVinsForBatch(new Set());
      setBatchLabel('');
      await refreshDetail();
    } catch (e: any) { alert(e.response?.data?.error || '创建批次失败'); }
    setCreatingBatch(false);
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm('确定删除此批次？仅可删除未开始流程的批次。')) return;
    try {
      await orderService.deleteBatch(batchId);
      if (expandedBatchId === batchId) setExpandedBatchId(null);
      await refreshDetail();
    } catch (e: any) { alert(e.response?.data?.error || '删除失败'); }
  };

  const handleDeleteOrder = async () => {
    if (deleteConfirmText !== '确认删除') return;
    setDeleting(true);
    try {
      await orderService.deleteOrder(order.id);
      setShowDeleteConfirm(false);
      setDeleteConfirmText('');
      onDeleteOrder(order.id);
    } catch (e: any) { alert(e.response?.data?.error || '删除订单失败'); }
    setDeleting(false);
  };

  if (orderNodes.length === 0) {
    return <div className="p-5"><p className="text-gray-400 text-center py-4">暂无流程数据</p></div>;
  }

  return (
    <div className="p-5 space-y-5">
      {/* === 订单级节点1-2（可折叠展开） === */}
      <div>
        {/* 折叠行（始终显示） */}
        <div
          onClick={() => setExpandedOrderFlow(!expandedOrderFlow)}
          className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition border ${
            expandedOrderFlow
              ? 'bg-blue-50 border-blue-300 shadow-sm'
              : 'bg-white border-gray-200 hover:border-blue-200 hover:bg-blue-50/50'
          }`}
        >
          {/* 展开/收起箭头 */}
          {expandedOrderFlow
            ? <ChevronDown className="w-4 h-4 text-blue-500 flex-shrink-0" />
            : <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
          }
          <h4 className="text-sm font-bold text-gray-700">📋 订单级流程</h4>
          {/* 已完成节点数量 */}
          {(() => {
            const completedCount = orderNodes.filter(n => n.nodeStatus === 'completed').length;
            return <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-medium">{completedCount}/{orderNodes.length} 完成</span>;
          })()}
          {/* 当前状态 */}
          {currentNode && <span className="text-xs text-blue-600">→ {NODE_NAMES[currentNode.nodeType]}</span>}
          {orderNodesCompleted && <span className="text-xs text-green-600">✓ 订单前置完成</span>}
          {/* 删除按钮 */}
          <button onClick={(e) => { e.stopPropagation(); setShowDeleteConfirm(true); }}
            className="ml-auto flex items-center gap-1 text-xs text-red-400 hover:text-red-600 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />删除订单
          </button>
        </div>

        {/* 展开的详情区域 */}
        {expandedOrderFlow && (
          <div className="mt-2 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              {orderNodes.filter(n => n.nodeStatus === 'completed').map(n => (
                <button key={n.id} onClick={() => setSelectedOrderNode(n)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    selectedOrderNode?.id === n.id ? 'bg-green-100 text-green-700 ring-2 ring-green-300' : 'bg-gray-100 text-gray-600 hover:bg-green-50'
                  }`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />{NODE_NAMES[n.nodeType]}
                </button>
              ))}
              {currentNode && (
                <button onClick={() => setSelectedOrderNode(currentNode)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    selectedOrderNode?.id === currentNode.id ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-300' : 'bg-yellow-50 text-yellow-700 hover:bg-blue-50'
                  }`}>
                  <span className="text-xl leading-none">{NODE_ICONS[currentNode.nodeType]}</span>
                  {NODE_NAMES[currentNode.nodeType]}
                  <StatusBadge status={currentNode.nodeStatus} size="xs" />
                </button>
              )}
            </div>
            {selectedOrderNode && (
              <OrderNodeContentPanel
                node={selectedOrderNode} order={order}
                isCurrentNode={selectedOrderNode.id === currentNode?.id}
                vinEdit={vinEdit} setVinEdit={setVinEdit} vinSaving={vinSaving}
                onCreateBatch={handleCreateBatchFromVin}
                onSaveAndAdvance={handleSaveAndAdvance}
                handleNodeUpdate={handleNodeUpdate}
              />
            )}
          </div>
        )}
      </div>

      {/* === 订单级节点完成后，如有未分配VIN，提示在VIN区域创建批次 === */}
      {orderNodesCompleted && unallocatedVins.length > 0 && (
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
          <p className="text-sm text-purple-700 font-medium mb-2">🚛 还有 {unallocatedVins.length} 台车架号未分配到批次</p>
          <p className="text-xs text-purple-500">请在"提车辆发运"节点中点击"创建批次"按钮继续分配，或点击"保存车架号"将剩余车架号整体发运</p>
          <button onClick={() => setShowCreateBatch(true)}
            className="mt-3 flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 font-medium">
            <Truck className="w-4 h-4" /> 创建发运批次
          </button>
        </div>
      )}

      {/* === 创建批次弹窗 === */}
      {showCreateBatch && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center" onClick={() => setShowCreateBatch(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">创建发运批次</h3>
              <button onClick={() => setShowCreateBatch(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <Field label="批次名称" value={batchLabel} onChange={setBatchLabel} placeholder={`第${batches.length + 1}批（默认）`} fullWidth />
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-700 mb-2">选择车架号（未分配的 {unallocatedVins.length} 台）</p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {unallocatedVins.map(vin => (
                  <label key={vin} className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition ${
                    selectedVinsForBatch.has(vin) ? 'bg-purple-100 border border-purple-300' : 'bg-white border border-gray-200 hover:bg-gray-50'
                  }`}>
                    <input type="checkbox" checked={selectedVinsForBatch.has(vin)}
                      onChange={() => {
                        const newSet = new Set(selectedVinsForBatch);
                        newSet.has(vin) ? newSet.delete(vin) : newSet.add(vin);
                        setSelectedVinsForBatch(newSet);
                      }}
                      className="w-4 h-4 text-purple-600 rounded border-gray-300 focus:ring-purple-500" />
                    <span className="text-sm font-mono">{vin}</span>
                    {selectedVinsForBatch.has(vin) && <span className="text-xs text-purple-600 ml-auto">✓ 已选</span>}
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">已选 {selectedVinsForBatch.size} / {unallocatedVins.length} 台</p>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button onClick={() => setShowCreateBatch(false)} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg text-sm">取消</button>
              <button onClick={handleCreateBatch} disabled={creatingBatch || selectedVinsForBatch.size === 0}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 disabled:opacity-50">
                {creatingBatch ? '创建中...' : `创建批次（${selectedVinsForBatch.size}台）`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== 发运批次区域 ===== */}
      {batches.length > 0 && (
        <div className="ml-6 border-l-2 border-purple-200 pl-4">
          <h4 className="text-sm font-bold text-gray-700 mb-3">
            🚛 发运批次
            <span className="ml-2 text-xs font-normal text-gray-400">{batches.length}个批次 · 共{(batches.reduce((sum,b)=>sum+(b.vehicleVins||'').split('\n').filter(v=>v.trim()).length, 0))}台已分配 / {order.vehicleQuantity}台总计</span>
          </h4>

          {/* 批次紧凑列表 — 每个一行，点击展开详情 */}
          <div className="space-y-2">
            {batches.map(batch => {
              const isExpanded = expandedBatchId === batch.id;
              return (
                <div key={batch.id}>
                  {/* 批次行（始终显示） */}
                  <div
                    onClick={() => setExpandedBatchId(isExpanded ? null : batch.id)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition border ${
                      isExpanded
                        ? 'bg-purple-50 border-purple-300 shadow-sm'
                        : 'bg-white border-gray-200 hover:border-purple-200 hover:bg-purple-50/50'
                    }`}
                  >
                    {/* 展开/收起箭头 */}
                    {isExpanded
                      ? <ChevronDown className="w-4 h-4 text-purple-500 flex-shrink-0" />
                      : <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    }

                    {/* 批次信息 */}
                    <Truck className="w-4 h-4 text-purple-500 flex-shrink-0" />
                    <span className="font-semibold text-purple-800 text-sm min-w-[60px]">{batch.batchLabel || `第${batch.batchNo}批`}</span>

                    {/* VIN数量 */}
                    <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full font-medium">
                      {(batch.vehicleVins || '').split('\n').filter(v => v.trim()).length}台
                    </span>

                    {/* 当前状态文字 */}
                    {(() => {
                      const bnodes = batch.nodes || [];
                      const bcurrent = bnodes.find((n: FlowNode) => n.nodeStatus !== 'completed');
                      const ballDone = !bcurrent && bnodes.length > 0;
                      if (ballDone) return <span className="text-xs text-green-600 font-medium">✓ 已全部完成</span>;
                      if (bcurrent) return <span className="text-xs text-blue-600">→ {BATCH_NODE_NAMES[bcurrent.nodeType]}</span>;
                      return <span className="text-xs text-gray-400">未开始</span>;
                    })()}

                    {/* 删除按钮（仅未开始的批次可删） */}
                    {(() => {
                      const canDelete = (batch.nodes || []).every((n: FlowNode) => n.nodeStatus === 'pending');
                      if (!canDelete) return null;
                      return (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteBatch(batch.id); }}
                          className="ml-auto text-xs text-red-400 hover:text-red-600 flex items-center gap-0.5"
                        >
                          <Trash2 className="w-3 h-3" />删除
                        </button>
                      );
                    })()}
                  </div>

                  {/* 展开的批次详情（点击后显示完整节点3-7操作界面） */}
                  {isExpanded && (
                    <BatchDetailView
                      batch={batch}
                      order={order}
                      handleNodeUpdate={handleNodeUpdate}
                      refreshDetail={refreshDetail}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {orderNodesCompleted && unallocatedVins.length === 0 && batches.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-4">所有车架号已分配到批次</p>
      )}

      {/* === 删除订单确认弹窗 === */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(''); }}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-red-500" />
              <h3 className="text-lg font-bold text-red-700">删除订单</h3>
            </div>
            <p className="text-sm text-gray-700 mb-2">
              您正在删除订单 <span className="font-bold text-gray-900">{order.customerName}</span>（{order.city} · {order.vehicleModel} · {order.vehicleQuantity}台），此操作不可撤销。
            </p>
            <p className="text-sm text-gray-600 mb-4">订单关联的所有批次、流程节点、合格证、地址变更等数据将一并删除。</p>
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 block mb-1">请输入 <span className="text-red-600 font-bold">确认删除</span> 以确认操作：</label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 text-sm font-mono focus:ring-2 ${
                  deleteConfirmText === '确认删除' ? 'border-green-300 focus:ring-green-500 bg-green-50' : 'border-red-300 focus:ring-red-500'
                }`}
                placeholder={'请输入\u201c确认删除\u201d'}
              />
              {deleteConfirmText && deleteConfirmText !== '确认删除' && (
                <p className="text-xs text-red-500 mt-1">输入内容不匹配，请精确输入"确认删除"</p>
              )}
              {deleteConfirmText === '确认删除' && (
                <p className="text-xs text-green-600 mt-1">✓ 输入匹配，可以点击删除按钮</p>
              )}
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(''); }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">取消</button>
              <button onClick={handleDeleteOrder} disabled={deleteConfirmText !== '确认删除' || deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium">
                {deleting ? '删除中...' : '永久删除订单'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== 订单级节点内容面板（仅节点1-2） =====
function OrderNodeContentPanel({ node, order, isCurrentNode, vinEdit, setVinEdit, vinSaving, onCreateBatch, onSaveAndAdvance, handleNodeUpdate }: {
  node: FlowNode; order: Order; isCurrentNode: boolean;
  vinEdit: string; setVinEdit: (v: string) => void; vinSaving: boolean;
  onCreateBatch: () => void; onSaveAndAdvance: () => void;
  handleNodeUpdate: (nodeId: string, newStatus: string) => void;
}) {
  const nodeType = node.nodeType;
  const nodeConfig = NODE_STATUS_CONFIG[node.nodeStatus];
  const isCompleted = node.nodeStatus === 'completed';

  return (
    <div className={`rounded-lg p-4 border mt-2 ${isCompleted ? 'bg-green-50 border-green-200' : `${nodeConfig.bg} ${node.nodeStatus === 'in_progress' ? 'ring-2 ring-blue-300 border-blue-200' : 'border-gray-200'}`}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{NODE_ICONS[nodeType]}</span>
          <h4 className="font-bold text-gray-900">{NODE_NAMES[nodeType]}</h4>
          <StatusBadge status={node.nodeStatus} />
        </div>
        {/* 保证金节点已完成，无需操作按钮 */}
        {/* 提车辆发运节点：完成按钮由VinNodeContent的"保存车架号"接管 */}
        {isCurrentNode && nodeType === NodeType.VEHICLE_SHIP && node.nodeStatus === 'in_progress' && (
          <span className="text-xs text-gray-500 italic">通过下方按钮操作</span>
        )}
      </div>
      {(isCompleted || node.nodeStatus === 'in_progress') && (
        <div className="space-y-3 mt-3">
          {nodeType === NodeType.DEPOSIT && <DepositNodeContent />}
          {nodeType === NodeType.VEHICLE_SHIP && <VinNodeContent order={order} vinEdit={vinEdit} setVinEdit={setVinEdit} vinSaving={vinSaving} onCreateBatch={onCreateBatch} onSaveAndAdvance={onSaveAndAdvance} />}
        </div>
      )}
    </div>
  );
}

// ===== 批次详情视图（点击批次后展开，显示节点3-7完整操作界面） =====
function BatchDetailView({ batch, order, handleNodeUpdate, refreshDetail }: {
  batch: Batch; order: Order;
  handleNodeUpdate: (nodeId: string, newStatus: string) => void;
  refreshDetail: () => void;
}) {
  const nodes = batch.nodes || [];
  const currentNode = nodes.find(n => n.nodeStatus !== 'completed');
  const [selectedBatchNode, setSelectedBatchNode] = useState<FlowNode | null>(currentNode || nodes[0]);

  useEffect(() => {
    const updated = nodes.find(n => n.id === selectedBatchNode?.id);
    setSelectedBatchNode(updated || currentNode || nodes[0]);
  }, [nodes, currentNode]);

  const batchVins = (batch.vehicleVins || '').split('\n').filter(v => v.trim()).map(v => v.trim());
  const allCompleted = !currentNode && nodes.length > 0;

  return (
    <div className="ml-8 border-l-2 border-purple-200 pl-4 py-3 space-y-3">
      {/* 批次头部信息 */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="font-bold text-purple-800">{batch.batchLabel || `第${batch.batchNo}批`}</span>
        <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full font-medium">
          {batchVins.length}台
        </span>
        {allCompleted && <span className="text-xs text-green-600">✓ 全部完成</span>}
      </div>

      {/* 本批次车架号 */}
      <div className="bg-gray-50 rounded-lg p-3">
        <p className="text-xs text-gray-500 mb-1">
          <Car className="w-3 h-3 inline mr-1" />本批次车架号:
        </p>
        <div className="flex flex-wrap gap-2">
          {batchVins.map(vin => (
            <span key={vin} className="inline-block bg-white border border-gray-200 rounded px-2 py-1 text-xs font-mono text-gray-700">
              {vin}
            </span>
          ))}
        </div>
      </div>

      {/* 节点3-7进度条 */}
      {nodes.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-3">
          <HorizontalNodeBar nodes={nodes} names={BATCH_NODE_NAMES} />
        </div>
      )}

      {/* 节点切换tab */}
      {nodes.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {nodes.filter(n => n.nodeStatus === 'completed').map(n => (
            <button key={n.id} onClick={() => setSelectedBatchNode(n)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                selectedBatchNode?.id === n.id ? 'bg-green-100 text-green-700 ring-2 ring-green-300' : 'bg-gray-100 text-gray-600 hover:bg-green-50'
              }`}>
              <CheckCircle2 className="w-3.5 h-3.5" />{BATCH_NODE_NAMES[n.nodeType]}
            </button>
          ))}
          {currentNode && (
            <button onClick={() => setSelectedBatchNode(currentNode)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                selectedBatchNode?.id === currentNode.id ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-300' : 'bg-yellow-50 text-yellow-700 hover:bg-blue-50'
              }`}>
              <span className="text-xl leading-none">{NODE_ICONS[currentNode.nodeType]}</span>
              {BATCH_NODE_NAMES[currentNode.nodeType]}
              <StatusBadge status={currentNode.nodeStatus} size="xs" />
            </button>
          )}
        </div>
      )}

      {/* 节点内容面板 */}
      {selectedBatchNode && (
        <BatchNodeContentPanel
          node={selectedBatchNode}
          batch={batch}
          order={order}
          isCurrentNode={selectedBatchNode.id === currentNode?.id}
          handleNodeUpdate={handleNodeUpdate}
          refreshDetail={refreshDetail}
        />
      )}
    </div>
  );
}

// ===== 批次级节点内容面板（节点3-7） =====
function BatchNodeContentPanel({ node, batch, order, isCurrentNode, handleNodeUpdate, refreshDetail }: {
  node: FlowNode; batch: Batch; order: Order; isCurrentNode: boolean;
  handleNodeUpdate: (nodeId: string, newStatus: string) => void; refreshDetail: () => void;
}) {
  const nodeType = node.nodeType;
  const nodeConfig = NODE_STATUS_CONFIG[node.nodeStatus];
  const isCompleted = node.nodeStatus === 'completed';

  return (
    <div className={`rounded-lg p-4 border ${isCompleted ? 'bg-green-50 border-green-200' : `${nodeConfig.bg} ${node.nodeStatus === 'in_progress' ? 'ring-2 ring-blue-300 border-blue-200' : 'border-gray-200'}`}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{NODE_ICONS[nodeType]}</span>
          <h4 className="font-bold text-gray-900">{BATCH_NODE_NAMES[nodeType]}</h4>
          <StatusBadge status={node.nodeStatus} />
          {isCompleted && !isCurrentNode && <span className="text-xs text-green-600 bg-green-100 px-2 py-0.5 rounded">查看模式</span>}
        </div>
        {isCurrentNode && node.nodeStatus === 'pending' && (
          <button onClick={() => handleNodeUpdate(node.id, 'in_progress')} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 font-medium">开始此步骤</button>
        )}
        {isCurrentNode && node.nodeStatus === 'in_progress' && (
          <button onClick={() => handleNodeUpdate(node.id, 'completed')} className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600 font-medium">完成此步骤</button>
        )}
      </div>
      {(isCompleted || node.nodeStatus === 'in_progress') && (
        <div className="space-y-3 mt-3">
          {nodeType === NodeType.ADDRESS_CHANGE && <BatchAddressNodeContent batch={batch} order={order} refreshDetail={refreshDetail} />}
          {(nodeType === NodeType.CERT_ISSUE || nodeType === NodeType.CERT_MAIL) && <BatchCertificateNodeContent batch={batch} />}
          {nodeType === NodeType.INVOICE && <BatchInvoiceNodeContent batch={batch} refreshDetail={refreshDetail} />}
          {nodeType === NodeType.TAX_DECLARE && <TaxNodeContent />}
        </div>
      )}
      {isCurrentNode && node.nodeStatus === 'pending' && <p className="text-sm text-gray-500 mt-2">点击"开始此步骤"开始处理此节点</p>}
    </div>
  );
}

// ===== 各节点内容组件 =====

/** 保证金节点内容（订单级） — 默认已完成，无需显示信息 */
function DepositNodeContent() {
  return (
    <div className="bg-green-50 rounded-lg p-4 border border-green-100 text-center">
      <p className="text-sm text-green-700 font-medium">✓ 保证金已确认到账，创建订单时默认已完成</p>
    </div>
  );
}

/** VIN录入节点内容（订单级） — 含创建批次和保存车架号两个按钮 */
function VinNodeContent({ order, vinEdit, setVinEdit, vinSaving, onCreateBatch, onSaveAndAdvance }: {
  order: Order; vinEdit: string; setVinEdit: (v: string) => void; vinSaving: boolean;
  onCreateBatch: () => void; onSaveAndAdvance: () => void;
}) {
  const vinLines = vinEdit.split('\n').filter(v => v.trim().length > 0);
  const vinCount = vinLines.length;

  // 计算已分配到批次的VIN数量
  const batches = order.batches || [];
  const allocatedCount = batches.reduce((sum, b) =>
    sum + (b.vehicleVins || '').split('\n').filter(v => v.trim()).length, 0);
  const remainingQty = order.vehicleQuantity - allocatedCount;

  const isOverLimit = vinCount > remainingQty;
  const isUnderLimit = vinCount < remainingQty;
  const trimmedVins = vinLines.map(v => v.trim());
  const duplicates = trimmedVins.filter((v, i) => trimmedVins.indexOf(v) !== i);
  const hasDuplicates = duplicates.length > 0;

  // 跨批次重复检测：textarea中的VIN是否已在某个批次中
  const batchVinSet = new Set(batches.flatMap(b =>
    (b.vehicleVins || '').split('\n').filter(v => v.trim()).map(v => v.trim())));
  const batchDuplicates = trimmedVins.filter(v => batchVinSet.has(v));
  const hasBatchDuplicates = batchDuplicates.length > 0;

  // 创建批次：VIN>0 且无超量无重复（含批次内重复）
  const canCreateBatch = !vinSaving && vinCount > 0 && !isOverLimit && !hasDuplicates && !hasBatchDuplicates;
  // 保存车架号(整体发运)：VIN数量必须等于剩余数量 且无超量无重复
  const canSaveAndAdvance = !vinSaving && vinCount === remainingQty && !isOverLimit && !hasDuplicates && !hasBatchDuplicates;

  // 所有VIN已分配到批次，无需再录入
  if (remainingQty === 0) {
    return (
      <div className="bg-green-50 rounded-lg p-4 border border-green-100 text-center">
        <p className="text-sm text-green-700 font-medium">✓ 所有 {order.vehicleQuantity} 台车架号已分配到批次，无需再录入</p>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
      <div className="flex items-center justify-between mb-3">
        <h5 className="text-sm font-medium text-blue-700">
          <Car className="w-4 h-4 inline mr-1" />车架号(VIN)录入 — 待录入 {remainingQty} 台
          {allocatedCount > 0 && <span className="text-purple-600 ml-1">（{allocatedCount}台已分配到批次）</span>}
        </h5>
      </div>
      <p className="text-xs text-blue-500 mb-3">每行输入一个车架号，还需录入 {remainingQty} 台（不可超出，不可重复）</p>
      <textarea
        value={vinEdit} onChange={(e) => setVinEdit(e.target.value)}
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:border-blue-500 bg-white font-mono ${
          isOverLimit || hasDuplicates || hasBatchDuplicates ? 'border-red-300 focus:ring-red-500' : 'border-blue-200 focus:ring-blue-500'
        }`}
        rows={Math.max(3, remainingQty)}
        placeholder={`一行一个车架号，还需 ${remainingQty} 台`}
      />
      {vinEdit.trim() && (
        <div className="mt-2 flex items-center gap-2">
          {isOverLimit ? (
            <span className="text-xs text-red-600 font-medium">⚠ 已输入 {vinCount} 个车架号，超出剩余可录入数量（{remainingQty}），请删除多余行</span>
          ) : hasBatchDuplicates ? (
            <span className="text-xs text-red-600 font-medium">⚠ 车架号已在批次中: {batchDuplicates.join(', ')}，不可重复录入</span>
          ) : hasDuplicates ? (
            <span className="text-xs text-red-600 font-medium">⚠ 车架号重复: {duplicates.join(', ')}，请删除重复项</span>
          ) : isUnderLimit ? (
            <span className="text-xs text-orange-600 font-medium">已输入 {vinCount} / {remainingQty} 个车架号（数量不足，只能创建批次，不可整体发运）</span>
          ) : (
            <span className="text-xs text-blue-600">已输入 {vinCount} / {remainingQty} 个车架号 ✓</span>
          )}
        </div>
      )}
      {/* 两个并排按钮：左-创建批次，右-保存车架号 */}
      <div className="mt-3 flex items-center gap-3">
        <button onClick={onCreateBatch} disabled={!canCreateBatch}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium">
          <Truck className="w-4 h-4" /> 创建批次
        </button>
        <button onClick={onSaveAndAdvance} disabled={!canSaveAndAdvance}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium">
          <CheckCircle2 className="w-4 h-4" /> 保存车架号
        </button>
      </div>
      {!canSaveAndAdvance && vinEdit.trim() && !isOverLimit && !hasDuplicates && !hasBatchDuplicates && isUnderLimit && (
        <p className="mt-1 text-xs text-orange-600">
          💡 车架号数量不足（{vinCount}/{remainingQty}），"保存车架号"需要录入全部 {remainingQty} 个车架号才能整体发运。如需分批发运，请点击"创建批次"
        </p>
      )}
      <p className="mt-2 text-xs text-gray-500">
        💡 创建批次 = 分批发运（选择部分车架号进入批次） · 保存车架号 = 整体发运（所有车架号作为一个批次直接进入下一步）
        {allocatedCount > 0 && <span className="text-purple-500"> · 已有 {allocatedCount} 台在批次中，还需录入 {remainingQty} 台</span>}
      </p>
    </div>
  );
}

/** 批次级-发运地址修改节点内容 */
function BatchAddressNodeContent({ batch, order, refreshDetail }: { batch: Batch; order: Order; refreshDetail: () => void }) {
  const batchVins = (batch.vehicleVins || '').split('\n').filter(v => v.trim()).map(v => v.trim());
  return (
    <div className="space-y-4">
      {/* 本批次车架号 */}
      <div className="bg-gray-50 rounded-lg p-3">
        <p className="text-xs text-gray-500 mb-1">
          <Car className="w-3 h-3 inline mr-1" />本批次车架号: {batchVins.join(', ')}
        </p>
      </div>
      <AddressChangeForm
        orderId={order.id}
        batchId={batch.id}
        currentAddress={order.customerAddress}
        currentReceiverName={order.receiverName}
        currentReceiverPhone={order.receiverPhone}
        onSuccess={refreshDetail}
      />
      {batch.addressChanges && batch.addressChanges.length > 0 && (
        <AddressChangeApproval changes={batch.addressChanges} onApprove={refreshDetail} />
      )}
    </div>
  );
}

/** 批次级-合格证节点内容 */
function BatchCertificateNodeContent({ batch }: { batch: Batch }) {
  return (
    <div className="space-y-4">
      {batch.certificate ? (
        <CertificateTracker certificate={batch.certificate} orderId={batch.orderId} />
      ) : (
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
          <p className="text-sm text-purple-600">合格证信息尚未创建，完成此步骤后将自动生成</p>
        </div>
      )}
    </div>
  );
}

/** 批次级-开票节点内容 — 勾选本批次车架号 */
function BatchInvoiceNodeContent({ batch, refreshDetail }: { batch: Batch; refreshDetail: () => void }) {
  const allVins = (batch.vehicleVins || '').split('\n').filter(v => v.trim()).map(v => v.trim());
  const invoicedVins = (batch.invoiceVins || '').split('\n').filter(v => v.trim()).map(v => v.trim());
  const [checkedVins, setCheckedVins] = useState<Set<string>>(() => new Set(invoicedVins));
  const [saving, setSaving] = useState(false);
  const [filterText, setFilterText] = useState('');

  useEffect(() => { setCheckedVins(new Set(invoicedVins)); }, [batch.invoiceVins]);

  const handleCheck = (vin: string) => {
    const newSet = new Set(checkedVins);
    newSet.has(vin) ? newSet.delete(vin) : newSet.add(vin);
    setCheckedVins(newSet);
  };

  const handleBatchCheck = (check: boolean) => {
    const newSet = new Set(checkedVins);
    filteredVins.forEach(vin => { check ? newSet.add(vin) : newSet.delete(vin); });
    setCheckedVins(newSet);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await orderService.updateBatchInvoiceVins(batch.id, Array.from(checkedVins).join('\n'));
      await refreshDetail();
    } catch { alert('保存开票状态失败'); }
    setSaving(false);
  };

  const filterKeywords = filterText.split('\n').filter(k => k.trim()).map(k => k.trim().toLowerCase());
  const filteredVins = filterKeywords.length > 0
    ? allVins.filter(vin => filterKeywords.some(k => vin.toLowerCase().includes(k)))
    : allVins;
  const filteredCheckedCount = filteredVins.filter(v => checkedVins.has(v)).length;

  if (allVins.length === 0) {
    return <div className="bg-green-50 rounded-lg p-4 border border-green-100"><p className="text-sm text-gray-500">本批次无车架号</p></div>;
  }

  return (
    <div className="bg-green-50 rounded-lg p-4 border border-green-100">
      <div className="flex items-center justify-between mb-3">
        <h5 className="text-sm font-medium text-green-700">🧾 开票车架号勾选 — {invoicedVins.length}/{allVins.length} 已开票</h5>
        <button onClick={handleSave} disabled={saving} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50 font-medium">
          {saving ? '保存中...' : '保存开票状态'}
        </button>
      </div>
      <div className="mb-3">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-green-500 rounded-full h-2 transition-all" style={{ width: `${(invoicedVins.length / allVins.length) * 100}%` }} />
        </div>
        <p className="text-xs text-gray-500 mt-1">{invoicedVins.length === allVins.length ? '✓ 所有车架号已开票' : `还有 ${allVins.length - invoicedVins.length} 台未开票`}</p>
      </div>
      {/* 筛选区域 */}
      <div className="mb-3 bg-white border border-green-200 rounded-lg p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-green-700">🔍 筛选车架号</span>
          {filterKeywords.length > 0 && <span className="text-xs text-gray-500">匹配 {filteredVins.length}/{allVins.length} 台，其中 {filteredCheckedCount} 台已勾选</span>}
        </div>
        <textarea value={filterText} onChange={(e) => setFilterText(e.target.value)}
          className="w-full border border-gray-200 rounded px-2 py-1.5 text-sm font-mono focus:ring-2 focus:ring-green-500 focus:border-green-500"
          rows={2} placeholder="输入关键词筛选，一行一个关键词" />
        {filterKeywords.length > 0 && (
          <div className="flex items-center gap-2 mt-2">
            <button onClick={() => handleBatchCheck(true)} className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700">全选筛选结果</button>
            <button onClick={() => handleBatchCheck(false)} className="text-xs bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600">取消筛选结果</button>
          </div>
        )}
      </div>
      <div className="space-y-2">
        {filteredVins.map(vin => (
          <label key={vin} className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition ${
            checkedVins.has(vin) ? 'bg-green-100 border border-green-300' : 'bg-white border border-gray-200 hover:bg-gray-50'
          }`}>
            <input type="checkbox" checked={checkedVins.has(vin)} onChange={() => handleCheck(vin)}
              className="w-4 h-4 text-green-600 rounded border-gray-300 focus:ring-green-500" />
            <span className={`text-sm font-mono ${checkedVins.has(vin) ? 'text-green-700 font-medium' : 'text-gray-700'}`}>{vin}</span>
            {checkedVins.has(vin) && <span className="text-xs text-green-600 ml-auto">✓ 已开票</span>}
          </label>
        ))}
        {filterKeywords.length > 0 && filteredVins.length === 0 && <p className="text-sm text-gray-400 text-center py-3">没有匹配的车架号</p>}
      </div>
    </div>
  );
}

/** 购置税节点内容 */
function TaxNodeContent() {
  return (
    <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-100">
      <h5 className="text-sm font-medium text-indigo-700 mb-2">购置税申报</h5>
      <p className="text-sm text-gray-600">完成购置税申报后点击上方"完成此步骤"按钮推进流程</p>
    </div>
  );
}

// ===== 横向节点进度条 =====
function HorizontalNodeBar({ nodes, names }: { nodes: FlowNode[]; names: Record<number, string> }) {
  return (
    <div className="flex items-center w-full">
      {nodes.map((node, idx) => {
        const colorMap: Record<string, string> = { completed: 'bg-green-500', in_progress: 'bg-blue-500', pending: 'bg-gray-300', timeout: 'bg-red-500' };
        const textColor: Record<string, string> = { completed: 'text-green-600', in_progress: 'text-blue-600', pending: 'text-gray-400', timeout: 'text-red-600' };
        const dotColor = colorMap[node.nodeStatus] || colorMap.pending;
        const labelColor = textColor[node.nodeStatus] || textColor.pending;
        return (
          <div key={node.id} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center min-w-0 w-full">
              <div className={`w-3.5 h-3.5 rounded-full ${dotColor} ${node.nodeStatus === 'in_progress' ? 'animate-pulse' : ''}`} />
              <span className={`text-xs mt-0.5 truncate ${labelColor}`}>{names[node.nodeType]}</span>
            </div>
            {idx < nodes.length - 1 && <div className={`h-0.5 flex-1 min-w-[8px] ${node.nodeStatus === 'completed' ? 'bg-green-400' : 'bg-gray-200'}`} />}
          </div>
        );
      })}
    </div>
  );
}

// ===== 通用表单字段 =====
function Field({ label, value, onChange, required, type = 'text', fullWidth, placeholder, min }: {
  label: string; value: string; onChange: (v: string) => void; required?: boolean; type?: string; fullWidth?: boolean; placeholder?: string; min?: number;
}) {
  return (
    <div className={fullWidth ? 'col-span-2' : ''}>
      <label className="text-sm text-gray-600 block mb-1">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        required={required} placeholder={placeholder} min={min} />
    </div>
  );
}
