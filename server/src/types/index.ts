// FlowTrack 后端类型定义

export enum NodeStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  TIMEOUT = 'timeout',
}

export enum NodeType {
  DEPOSIT = 1,           // 客户打保证金
  VEHICLE_SHIP = 2,      // 提车辆发运
  ADDRESS_CHANGE = 3,    // 发运地址修改并申请发运
  CERT_ISSUE = 4,        // 出车辆合格证
  CERT_MAIL = 5,         // 邮寄合格证原件
  INVOICE = 6,           // 出证后开票
  TAX_DECLARE = 7,       // 开票同时申报购置税
}

export enum DepositStatus {
  UNPAID = 'unpaid',
  PAID = 'paid',
  CONFIRMED = 'confirmed',
}

export enum CertStatus {
  APPLY = 'apply',       // 申请
  ISSUE = 'issue',       // 出证
  RECEIVE = 'receive',   // 收证
  MAIL = 'mail',         // 寄出
  SIGN = 'sign',         // 签收
}

export enum AddressChangeStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum NotificationType {
  NODE_COMPLETE = 'node_complete',
  TIMEOUT_WARNING = 'timeout_warning',
  ADDRESS_CHANGE = 'address_change',
  CERT_REMINDER = 'cert_reminder',
  INVOICE_REMINDER = 'invoice_reminder',
  TAX_REMINDER = 'tax_reminder',
}

export enum RoleName {
  CUSTOMER = '客户',
  SALES = '业务员',
  LOGISTICS = '物流调度',
  CERT_SPECIALIST = '证照专员',
  FINANCE = '财务开票',
  TAX = '税务专员',
}

// 数据库行类型
export interface OrderRow {
  id: string;
  vehicleNo: string;
  vehicleModel: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  depositStatus: string;
  depositAmount: number;
  depositDate: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface FlowNodeRow {
  id: string;
  orderId: string;
  nodeType: number;
  nodeStatus: string;
  assigneeId: string | null;
  startedAt: string | null;
  completedAt: string | null;
  estimatedDays: number;
  remarks: string | null;
}

export interface CertificateRow {
  id: string;
  orderId: string;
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
}

export interface UserRow {
  id: string;
  name: string;
  phone: string;
  roleId: string;
  passwordHash: string;
}

export interface RoleRow {
  id: string;
  name: string;
  permissions: string;
}

export interface NotificationRow {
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
}

export interface AddressChangeRow {
  id: string;
  orderId: string;
  oldAddress: string;
  newAddress: string;
  reason: string;
  status: string;
  applicantId: string;
  approverId: string | null;
  approvedAt: string | null;
  logisticConfirmed: number;
}

export interface AuditLogRow {
  id: string;
  orderId: string;
  nodeId: string | null;
  userId: string;
  action: string;
  detail: string;
  createdAt: string;
}

// API请求/响应类型
export interface LoginRequest {
  phone: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    name: string;
    phone: string;
    role: RoleRow;
  };
}

export interface CreateOrderRequest {
  vehicleNo: string;
  vehicleModel: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  depositAmount: number;
}

export interface UpdateNodeRequest {
  nodeStatus: NodeStatus;
  remarks?: string;
}

export interface UpdateDepositRequest {
  depositStatus: DepositStatus;
}

export interface UpdateCertRequest {
  status: CertStatus;
  certNo?: string;
  manufacturer?: string;
  issueDate?: string;
  receivePerson?: string;
  mailCompany?: string;
  mailTrackingNo?: string;
  signPerson?: string;
}

export interface CreateAddressChangeRequest {
  newAddress: string;
  reason: string;
}

export interface ApproveAddressChangeRequest {
  approved: boolean;
}

// 节点名称映射
export const NODE_NAMES: Record<number, string> = {
  1: '客户打保证金',
  2: '提车辆发运',
  3: '发运地址修改并申请发运',
  4: '出车辆合格证',
  5: '邮寄合格证原件',
  6: '出证后开票',
  7: '申报购置税',
};

// 节点角色映射：哪个角色负责哪个节点
export const NODE_ROLES: Record<number, RoleName> = {
  1: RoleName.CUSTOMER,
  2: RoleName.LOGISTICS,
  3: RoleName.LOGISTICS,
  4: RoleName.CERT_SPECIALIST,
  5: RoleName.CERT_SPECIALIST,
  6: RoleName.FINANCE,
  7: RoleName.TAX,
};

// 合格证状态名称映射
export const CERT_STATUS_NAMES: Record<string, string> = {
  apply: '申请',
  issue: '出证',
  receive: '收证',
  mail: '寄出',
  sign: '签收',
};
