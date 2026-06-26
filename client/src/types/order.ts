// FlowTrack 前端类型定义

export enum NodeStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  TIMEOUT = 'timeout',
}

export enum NodeType {
  DEPOSIT = 1,
  VEHICLE_SHIP = 2,
  ADDRESS_CHANGE = 3,
  CERT_ISSUE = 4,
  CERT_MAIL = 5,
  INVOICE = 6,
  TAX_DECLARE = 7,
}

export enum DepositStatus {
  UNPAID = 'unpaid',
  PAID = 'paid',
  CONFIRMED = 'confirmed',
}

export enum CertStatus {
  APPLY = 'apply',
  ISSUE = 'issue',
  RECEIVE = 'receive',
  MAIL = 'mail',
  SIGN = 'sign',
}

export enum AddressChangeStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export const NODE_NAMES: Record<number, string> = {
  1: '客户打保证金',
  2: '提车辆发运',
  3: '发运地址修改并申请发运',
  4: '出车辆合格证',
  5: '邮寄合格证原件',
  6: '出证后开票',
  7: '申报购置税',
};

// 批次级节点名称（3-7）
export const BATCH_NODE_NAMES: Record<number, string> = {
  3: '发运地址修改并申请发运',
  4: '出车辆合格证',
  5: '邮寄合格证原件',
  6: '出证后开票',
  7: '申报购置税',
};

export const NODE_ICONS: Record<number, string> = {
  1: '💰',
  2: '🚛',
  3: '📍',
  4: '📄',
  5: '📦',
  6: '🧾',
  7: '🏛️',
};

export const DEPOSIT_STATUS_NAMES: Record<string, string> = {
  unpaid: '未支付',
  paid: '已支付',
  confirmed: '已确认',
};

export const CERT_STATUS_NAMES: Record<string, string> = {
  apply: '申请',
  issue: '出证',
  receive: '收证',
  mail: '寄出',
  sign: '签收',
};

export const NODE_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: '等待中', color: 'text-gray-500', bg: 'bg-gray-100' },
  in_progress: { label: '进行中', color: 'text-blue-600', bg: 'bg-blue-50' },
  completed: { label: '已完成', color: 'text-green-600', bg: 'bg-green-50' },
  timeout: { label: '超时', color: 'text-red-600', bg: 'bg-red-50' },
};

export interface Order {
  id: string;
  vehicleNo: string;
  vehicleModel: string;
  customerName: string;
  customerPhone: string;
  city: string;
  customerAddress: string;
  receiverName: string;
  receiverPhone: string;
  vehicleQuantity: number;
  vehicleVins: string;
  depositStatus: string;
  depositAmount: number;
  depositDate: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
  orderNodes?: FlowNode[];     // 订单级节点(1-2)
  nodes?: FlowNode[];          // 兼容旧接口
  batches?: Batch[];           // 发运批次列表
  certificate?: Certificate;   // 兼容旧接口
  addressChanges?: AddressChange[]; // 兼容旧接口
  vinProgress?: string;
  unallocatedVins?: string[];
  unallocatedVinCount?: number;
}

export interface Batch {
  id: string;
  orderId: string;
  batchNo: number;
  batchLabel: string;
  vehicleVins: string;
  invoiceVins: string;
  createdAt: string;
  updatedAt: string;
  nodes?: FlowNode[];
  certificate?: Certificate;
  addressChanges?: AddressChange[];
  vinCount?: number;
  invoicedCount?: number;
}

export interface FlowNode {
  id: string;
  orderId: string;
  batchId: string | null;
  nodeType: number;
  nodeStatus: string;
  assigneeId: string | null;
  assigneeName?: string;
  startedAt: string | null;
  completedAt: string | null;
  estimatedDays: number;
  remarks: string | null;
}

export interface Certificate {
  id: string;
  orderId: string;
  batchId: string | null;
  status: string;
  certNo: string | null;
  manufacturer: string | null;
  applyDate: string | null;
  expectedDate: string | null;
  issueDate: string | null;
  receiveDate: string | null;
  receivePerson: string | null;
  mailDate: string | null;
  mailCompany: string | null;
  mailTrackingNo: string | null;
  signDate: string | null;
  signPerson: string | null;
  statusName?: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  role: Role;
}

export interface Role {
  id: string;
  name: string;
  permissions: string;
}

export interface Notification {
  id: string;
  orderId: string;
  fromNodeId: string | null;
  toNodeId: string | null;
  toUserId: string;
  type: string;
  title: string;
  content: string;
  readStatus: number;
  createdAt: string;
  vehicleNo?: string;
}

export interface AddressChange {
  id: string;
  orderId: string;
  batchId: string | null;
  oldAddress: string;
  newAddress: string;
  oldReceiverName: string;
  oldReceiverPhone: string;
  newReceiverName: string;
  newReceiverPhone: string;
  reason: string;
  status: string;
  applicantId: string;
  applicantName?: string;
  approverId: string | null;
  approverName?: string | null;
  approvedAt: string | null;
  logisticConfirmed: number;
  createdAt?: string;
}
