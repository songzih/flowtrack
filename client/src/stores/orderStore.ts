import { create } from 'zustand';
import type { Order } from '../types/order';
import { orderService } from '../services/orderService';

interface OrderState {
  orders: Order[];
  currentOrder: Order | null;
  isLoading: boolean;
  error: string | null;
  fetchOrders: () => Promise<void>;
  fetchOrderDetail: (id: string) => Promise<void>;
  createOrder: (data: Partial<Order>) => Promise<void>;
  updateDeposit: (id: string, status: string) => Promise<void>;
  updateNodeStatus: (nodeId: string, status: string, remarks?: string) => Promise<void>;
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  currentOrder: null,
  isLoading: false,
  error: null,

  fetchOrders: async () => {
    set({ isLoading: true });
    try {
      const orders = await orderService.getList();
      set({ orders, isLoading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error || '获取订单列表失败', isLoading: false });
    }
  },

  fetchOrderDetail: async (id) => {
    set({ isLoading: true });
    try {
      const order = await orderService.getDetail(id);
      set({ currentOrder: order, isLoading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error || '获取订单详情失败', isLoading: false });
    }
  },

  createOrder: async (data) => {
    set({ isLoading: true });
    try {
      await orderService.create(data);
      await get().fetchOrders();
      set({ isLoading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.error || '创建订单失败', isLoading: false });
    }
  },

  updateDeposit: async (id, status) => {
    try {
      await orderService.updateDeposit(id, status);
      await get().fetchOrderDetail(id);
    } catch (err: any) {
      set({ error: err.response?.data?.error || '更新保证金状态失败' });
    }
  },

  updateNodeStatus: async (nodeId, status, remarks) => {
    try {
      await orderService.updateNodeStatus(nodeId, status, remarks);
      // 重新获取当前订单详情以更新节点状态
      const currentOrder = get().currentOrder;
      if (currentOrder) {
        await get().fetchOrderDetail(currentOrder.id);
      }
    } catch (err: any) {
      set({ error: err.response?.data?.error || '更新节点状态失败' });
    }
  },
}));
