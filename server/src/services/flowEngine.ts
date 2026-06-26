import { v4 as uuid } from 'uuid';
import { getDb, queryOne, queryAll, runSql, runSqlNoSave, saveDb } from '../database/init';
import { NodeStatus, NodeType, RoleName, NODE_NAMES, NODE_ROLES, NotificationType } from '../types';
import { createNotifications } from './notificationService';

// 节点触发规则：哪个节点完成后触发哪些通知
// 订单级节点(1-2)和批次级节点(3-7)有不同的触发规则
const ORDER_TRIGGER_RULES: Record<number, { title: string; contentTemplate: string }[]> = {
  [NodeType.DEPOSIT]: [
    { title: '保证金已确认，请录入车架号', contentTemplate: '订单 {customerName} 的保证金已确认，请尽快录入车架号并创建发运批次。' },
  ],
  [NodeType.VEHICLE_SHIP]: [
    { title: '车架号已录入，可创建发运批次', contentTemplate: '订单 {customerName} 的车架号已录入，请创建发运批次推进后续流程。' },
  ],
};

const BATCH_TRIGGER_RULES: Record<number, { toNodeTypes: number[]; title: string; contentTemplate: string }[]> = {
  [NodeType.ADDRESS_CHANGE]: [
    { toNodeTypes: [NodeType.CERT_ISSUE], title: '发运地址已确认，请准备合格证', contentTemplate: '批次 {batchNo} 的发运地址已确认，请安排合格证申请。' },
  ],
  [NodeType.CERT_ISSUE]: [
    { toNodeTypes: [NodeType.CERT_MAIL], title: '合格证已出证，请安排邮寄', contentTemplate: '批次 {batchNo} 的合格证已出证，请尽快安排邮寄原件。' },
    { toNodeTypes: [NodeType.INVOICE], title: '合格证已出证，可开始开票', contentTemplate: '批次 {batchNo} 的合格证已出证，请安排开票。' },
  ],
  [NodeType.CERT_MAIL]: [
    { toNodeTypes: [], title: '合格证已寄出', contentTemplate: '批次 {batchNo} 的合格证原件已寄出，请注意查收。' },
  ],
  [NodeType.INVOICE]: [
    { toNodeTypes: [NodeType.TAX_DECLARE], title: '开票完成，请申报购置税', contentTemplate: '批次 {batchNo} 已完成开票，请尽快申报购置税。' },
  ],
  [NodeType.TAX_DECLARE]: [
    { toNodeTypes: [], title: '购置税已申报，批次流程闭环', contentTemplate: '批次 {batchNo} 购置税已申报完成，该批次流程已闭环。' },
  ],
};

// 创建订单时只创建节点1-2（订单级），保证金节点默认已完成
export async function createFlowNodesForOrder(orderId: string, createdBy: string): Promise<void> {
  const db = await getDb();

  // 查找管理员用户作为默认负责人
  const userStmt = db.prepare('SELECT id FROM users LIMIT 1');
  const assigneeId = userStmt.step() ? (userStmt.getAsObject() as any).id : null;
  userStmt.free();

  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

  // 节点1(保证金)默认已完成
  db.run(
    'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)',
    [uuid(), orderId, NodeType.DEPOSIT, NodeStatus.COMPLETED, assigneeId, now, now, 3, '创建订单时保证金已确认']
  );

  // 节点2(提车辆发运)默认进行中
  db.run(
    'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)',
    [uuid(), orderId, NodeType.VEHICLE_SHIP, NodeStatus.IN_PROGRESS, assigneeId, now, null, 3, null]
  );

  saveDb();
}

// 创建批次时，自动创建节点3-7（批次级），节点3自动开始
export async function createFlowNodesForBatch(orderId: string, batchId: string, createdBy: string): Promise<void> {
  const db = await getDb();

  const userStmt = db.prepare('SELECT id FROM users LIMIT 1');
  const assigneeId = userStmt.step() ? (userStmt.getAsObject() as any).id : null;
  userStmt.free();

  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

  for (let i = 3; i <= 7; i++) {
    const status = i === 3 ? 'in_progress' : 'pending';
    const startedAt = i === 3 ? now : null;
    db.run(
      'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [uuid(), orderId, batchId, i, status, assigneeId, startedAt, null, 3, null]
    );
  }

  // 记录操作日志
  db.run(
    'INSERT INTO audit_logs (id, orderId, nodeId, userId, action, detail) VALUES (?, ?, NULL, ?, ?, ?)',
    [uuid(), orderId, createdBy, 'batch_created', `创建发运批次，开始节点3(发运地址修改并申请发运)`]
  );

  saveDb();
}

// 更新节点状态并触发下游通知
export async function updateNodeStatus(
  nodeId: string,
  newStatus: NodeStatus,
  remarks: string | null,
  userId: string
): Promise<{ node: any; notifications: any[] }> {
  const db = await getDb();

  const nodeStmt = db.prepare('SELECT * FROM flow_nodes WHERE id = ?');
  nodeStmt.bind([nodeId]);
  const node = nodeStmt.step() ? nodeStmt.getAsObject() : null;
  nodeStmt.free();
  if (!node) throw new Error('节点不存在');

  const orderStmt = db.prepare('SELECT * FROM orders WHERE id = ?');
  orderStmt.bind([(node as any).orderId]);
  const order = orderStmt.step() ? orderStmt.getAsObject() : null;
  orderStmt.free();
  if (!order) throw new Error('订单不存在');

  const batchId = (node as any).batchId;
  const isBatchNode = batchId !== null && batchId !== undefined;

  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

  const updates: string[] = [];
  const values: any[] = [];

  updates.push('nodeStatus = ?');
  values.push(newStatus);

  if (newStatus === NodeStatus.IN_PROGRESS && !(node as any).startedAt) {
    updates.push('startedAt = ?');
    values.push(now);
  }

  if (newStatus === NodeStatus.COMPLETED) {
    updates.push('completedAt = ?');
    values.push(now);
  }

  if (remarks) {
    updates.push('remarks = ?');
    values.push(remarks);
  }

  values.push(nodeId);

  db.run(
    `UPDATE flow_nodes SET ${updates.join(', ')}, updatedAt = datetime('now', 'localtime') WHERE id = ?`,
    values
  );

  // 记录操作日志
  db.run(
    'INSERT INTO audit_logs (id, orderId, nodeId, userId, action, detail) VALUES (?, ?, ?, ?, ?, ?)',
    [uuid(), (node as any).orderId, nodeId, userId, 'node_status_change', `${NODE_NAMES[(node as any).nodeType]} 状态变更为 ${newStatus}`]
  );

  // 如果节点完成，触发下游通知
  let notifications: any[] = [];
  if (newStatus === NodeStatus.COMPLETED) {
    if (isBatchNode) {
      // 批次级节点触发：只在本批次内推进
      const batchStmt = db.prepare('SELECT * FROM batches WHERE id = ?');
      batchStmt.bind([batchId]);
      const batch = batchStmt.step() ? batchStmt.getAsObject() : null;
      batchStmt.free();

      const rules = BATCH_TRIGGER_RULES[(node as any).nodeType] || [];
      for (const rule of rules) {
        const content = rule.contentTemplate
          .replace('{batchNo}', batch ? `第${(batch as any).batchNo}批` : '')
          .replace('{customerName}', (order as any).customerName);
        const notifs = await createNotifications({
          orderId: (node as any).orderId,
          fromNodeId: nodeId,
          toNodeTypes: rule.toNodeTypes,
          toRoleNames: [RoleName.LOGISTICS],
          type: NotificationType.NODE_COMPLETE,
          title: rule.title,
          content,
        });
        notifications = notifications.concat(notifs);

        // 将同批次的下游节点状态改为 in_progress
        for (const toNodeType of rule.toNodeTypes) {
          db.run(
            `UPDATE flow_nodes SET nodeStatus = ?, startedAt = datetime('now', 'localtime') WHERE orderId = ? AND batchId = ? AND nodeType = ? AND nodeStatus = 'pending'`,
            [NodeStatus.IN_PROGRESS, (node as any).orderId, batchId, toNodeType]
          );
        }
      }
    } else {
      // 订单级节点触发（节点1-2）
      const rules = ORDER_TRIGGER_RULES[(node as any).nodeType] || [];
      for (const rule of rules) {
        const content = rule.contentTemplate.replace('{customerName}', (order as any).customerName);
        const notifs = await createNotifications({
          orderId: (node as any).orderId,
          fromNodeId: nodeId,
          toNodeTypes: [],
          toRoleNames: [RoleName.LOGISTICS],
          type: NotificationType.NODE_COMPLETE,
          title: rule.title,
          content,
        });
        notifications = notifications.concat(notifs);
      }
    }
  }

  // 更新订单的 updatedAt
  db.run('UPDATE orders SET updatedAt = datetime(\'now\', \'localtime\') WHERE id = ?', [(node as any).orderId]);

  saveDb();

  const updatedNode = await queryOne('SELECT * FROM flow_nodes WHERE id = ?', [nodeId]);
  return { node: updatedNode, notifications };
}

// 更新保证金状态（节点1的辅助操作）
export async function updateDepositStatus(
  orderId: string,
  depositStatus: string,
  userId: string
): Promise<any> {
  const db = await getDb();
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) throw new Error('订单不存在');

  db.run(
    'UPDATE orders SET depositStatus = ?, depositDate = ?, updatedAt = datetime(\'now\', \'localtime\') WHERE id = ?',
    [depositStatus, now, orderId]
  );

  if (depositStatus === 'confirmed') {
    const depositNode = await queryOne('SELECT * FROM flow_nodes WHERE orderId = ? AND nodeType = ? AND batchId IS NULL', [orderId, NodeType.DEPOSIT]);
    if (depositNode && depositNode.nodeStatus !== NodeStatus.COMPLETED) {
      await updateNodeStatus(depositNode.id, NodeStatus.COMPLETED, '保证金已确认', userId);
    }
  }

  db.run(
    'INSERT INTO audit_logs (id, orderId, nodeId, userId, action, detail) VALUES (?, ?, NULL, ?, ?, ?)',
    [uuid(), orderId, null, userId, 'deposit_status_change', `保证金状态变更为 ${depositStatus}`]
  );

  saveDb();

  return await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
}

// 获取订单的订单级节点(1-2)
export async function getOrderNodes(orderId: string): Promise<any[]> {
  return await queryAll('SELECT * FROM flow_nodes WHERE orderId = ? AND batchId IS NULL ORDER BY nodeType ASC', [orderId]);
}

// 获取批次的节点(3-7)
export async function getBatchNodes(orderId: string, batchId: string): Promise<any[]> {
  return await queryAll('SELECT * FROM flow_nodes WHERE orderId = ? AND batchId = ? ORDER BY nodeType ASC', [orderId, batchId]);
}

// 获取订单流程进度概览（包含批次信息）
export async function getOrderFlowProgress(orderId: string): Promise<any> {
  const orderNodes = await queryAll('SELECT * FROM flow_nodes WHERE orderId = ? AND batchId IS NULL ORDER BY nodeType ASC', [orderId]);
  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);

  const batches = await queryAll('SELECT * FROM batches WHERE orderId = ? ORDER BY batchNo ASC', [orderId]);
  const batchesWithNodes: any[] = [];
  for (const batch of batches) {
    const batchNodes = await queryAll('SELECT * FROM flow_nodes WHERE orderId = ? AND batchId = ? ORDER BY nodeType ASC', [orderId, batch.id]);
    const batchCompleted = batchNodes.filter(n => n.nodeStatus === NodeStatus.COMPLETED).length;
    batchesWithNodes.push({
      ...batch,
      nodes: batchNodes,
      progress: {
        completed: batchCompleted,
        total: 5,
        percentage: Math.round((batchCompleted / 5) * 100),
      },
    });
  }

  const orderCompleted = orderNodes.filter(n => n.nodeStatus === NodeStatus.COMPLETED).length;

  return {
    order,
    orderNodes,
    batches: batchesWithNodes,
    progress: {
      orderCompleted,
      orderTotal: 2,
      percentage: Math.round((orderCompleted / 2) * 100),
    },
  };
}
