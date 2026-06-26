import api from './api';
import type { Order, Batch } from '../types/order';

export const orderService = {
  getList: async (): Promise<Order[]> => {
    const res = await api.get('/orders');
    return res.data;
  },

  getDetail: async (id: string): Promise<Order> => {
    const res = await api.get(`/orders/${id}`);
    return res.data;
  },

  create: async (data: Partial<Order>): Promise<Order> => {
    const res = await api.post('/orders', data);
    return res.data;
  },

  // 删除订单
  deleteOrder: async (orderId: string): Promise<void> => {
    await api.delete(`/orders/${orderId}`);
  },

  updateDeposit: async (id: string, depositStatus: string): Promise<Order> => {
    const res = await api.put(`/orders/${id}/deposit`, { depositStatus });
    return res.data;
  },

  updateNodeStatus: async (nodeId: string, nodeStatus: string, remarks?: string) => {
    const res = await api.put(`/nodes/${nodeId}/status`, { nodeStatus, remarks });
    return res.data;
  },

  getFlowProgress: async (orderId: string) => {
    const res = await api.get(`/nodes/${orderId}/progress`);
    return res.data;
  },

  // 更新车架号(VIN) — textarea方式，换行分隔
  updateVINs: async (orderId: string, vehicleVins: string): Promise<Order> => {
    const res = await api.put(`/orders/${orderId}/vin`, { vehicleVins });
    return res.data;
  },

  // 合格证操作（按batchId）
  updateCertificate: async (batchId: string, data: any) => {
    const res = await api.put(`/certificates/batch/${batchId}`, data);
    return res.data;
  },

  // ===== 批次相关 API =====

  // 创建发运批次
  createBatch: async (orderId: string, vins: string[], batchLabel: string): Promise<Batch> => {
    const res = await api.post(`/orders/${orderId}/batches`, { vins, batchLabel });
    return res.data;
  },

  // 获取订单的所有批次
  getBatches: async (orderId: string): Promise<Batch[]> => {
    const res = await api.get(`/orders/${orderId}/batches`);
    return res.data;
  },

  // 获取批次详情
  getBatchDetail: async (batchId: string): Promise<Batch> => {
    const res = await api.get(`/batches/${batchId}`);
    return res.data;
  },

  // 更新批次开票车架号勾选
  updateBatchInvoiceVins: async (batchId: string, invoiceVins: string): Promise<Batch> => {
    const res = await api.put(`/batches/${batchId}/invoice-vins`, { invoiceVins });
    return res.data;
  },

  // 删除批次
  deleteBatch: async (batchId: string): Promise<void> => {
    await api.delete(`/batches/${batchId}`);
  },

  // 获取未分配的车架号
  getUnallocatedVins: async (orderId: string): Promise<string[]> => {
    const res = await api.get(`/orders/${orderId}/unallocated-vins`);
    return res.data;
  },

  // 地址变更（含batchId）
  createAddressChange: async (orderId: string, batchId: string, newAddress: string, reason: string, newReceiverName?: string, newReceiverPhone?: string) => {
    const res = await api.post('/address-changes', { orderId, batchId, newAddress, reason, newReceiverName, newReceiverPhone });
    return res.data;
  },

  approveAddressChange: async (id: string, approved: boolean) => {
    const res = await api.put(`/address-changes/${id}/approve`, { approved });
    return res.data;
  },

  getAddressChanges: async (orderId: string) => {
    const res = await api.get(`/address-changes/${orderId}`);
    return res.data;
  },

  // ===== 通知相关 =====
  getNotifications: async () => {
    const res = await api.get('/notifications');
    return res.data;
  },

  getUnreadCount: async () => {
    const res = await api.get('/notifications/unread-count');
    return res.data;
  },

  markNotificationRead: async (id: string) => {
    const res = await api.put(`/notifications/${id}/read`);
    return res.data;
  },

  markAllRead: async () => {
    const res = await api.put('/notifications/read-all');
    return res.data;
  },
};
