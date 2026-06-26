import { v4 as uuid } from 'uuid';
import { getDb, queryOne, queryAll, runSql, runSqlNoSave, saveDb } from '../database/init';
import { RoleName, NotificationType } from '../types';

interface CreateNotificationParams {
  orderId: string;
  fromNodeId: string | null;
  toNodeTypes: number[];
  toRoleNames: RoleName[];
  type: NotificationType;
  title: string;
  content: string;
}

// 批量创建通知（按角色发送给对应用户）
export async function createNotifications(params: CreateNotificationParams): Promise<any[]> {
  const db = await getDb();
  const notifications: any[] = [];

  for (const roleName of params.toRoleNames) {
    // 查找该角色的所有用户
    const role = await queryOne('SELECT * FROM roles WHERE name = ?', [roleName]);
    if (!role) continue;

    const users = await queryAll('SELECT * FROM users WHERE roleId = ?', [role.id]);
    for (const user of users) {
      // 如果是订单创建者（业务员）且角色也是业务员，只通知创建该订单的业务员
      if (roleName === RoleName.SALES) {
        const order = await queryOne('SELECT * FROM orders WHERE id = ?', [params.orderId]);
        if (order && user.id !== order.createdBy) continue;
      }

      // 找到对应的下游节点ID
      let toNodeId: string | null = null;
      if (params.toNodeTypes.length > 0) {
        const toNode = await queryOne(
          'SELECT id FROM flow_nodes WHERE orderId = ? AND nodeType = ?',
          [params.orderId, params.toNodeTypes[0]]
        );
        toNodeId = toNode?.id || null;
      }

      const notifId = uuid();
      db.run(
        'INSERT INTO notifications (id, orderId, fromNodeId, toNodeId, toUserId, type, title, content, readStatus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [notifId, params.orderId, params.fromNodeId, toNodeId, user.id, params.type, params.title, params.content, 0]
      );

      notifications.push({
        id: notifId,
        orderId: params.orderId,
        fromNodeId: params.fromNodeId,
        toNodeId,
        toUserId: user.id,
        type: params.type,
        title: params.title,
        content: params.content,
      });
    }
  }

  saveDb();
  return notifications;
}

// 创建超时预警通知
export async function createTimeoutNotification(orderId: string, nodeId: string): Promise<any> {
  const db = await getDb();
  const node = await queryOne('SELECT * FROM flow_nodes WHERE id = ?', [nodeId]);
  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);

  if (!node || !order) return null;

  const NODE_NAMES: Record<number, string> = {
    1: '客户打保证金',
    2: '提车辆发运',
    3: '发运地址修改并申请发运',
    4: '出车辆合格证',
    5: '邮寄合格证原件',
    6: '出证后开票',
    7: '申报购置税',
  };

  if (node.assigneeId) {
    db.run(
      'INSERT INTO notifications (id, orderId, fromNodeId, toNodeId, toUserId, type, title, content, readStatus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [uuid(), orderId, nodeId, nodeId, node.assigneeId, NotificationType.TIMEOUT_WARNING,
        `${NODE_NAMES[node.nodeType]}超时预警`,
        `订单 ${order.vehicleNo} 的 ${NODE_NAMES[node.nodeType]} 已超过预估时间，请尽快处理。`,
        0]
    );
  }

  // 也通知业务员
  const orderData = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (orderData?.createdBy) {
    db.run(
      'INSERT INTO notifications (id, orderId, fromNodeId, toNodeId, toUserId, type, title, content, readStatus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [uuid(), orderId, nodeId, nodeId, orderData.createdBy, NotificationType.TIMEOUT_WARNING,
        `${NODE_NAMES[node.nodeType]}超时预警`,
        `订单 ${order.vehicleNo} 的 ${NODE_NAMES[node.nodeType]} 已超过预估时间。`,
        0]
    );
  }

  saveDb();
  return [];
}

// 地址变更审批通过后的通知
export async function notifyAddressChangeApproved(orderId: string, addressChangeId: string): Promise<any[]> {
  return await createNotifications({
    orderId,
    fromNodeId: null,
    toNodeTypes: [],
    toRoleNames: [RoleName.LOGISTICS],
    type: NotificationType.ADDRESS_CHANGE,
    title: '地址变更已审批通过',
    content: `订单地址变更已通过审批，请更新物流路线。`,
  });
}

// 获取用户的通知列表
export async function getUserNotifications(userId: string): Promise<any[]> {
  return await queryAll(`
    SELECT n.*, o.vehicleNo
    FROM notifications n
    LEFT JOIN orders o ON n.orderId = o.id
    WHERE n.toUserId = ?
    ORDER BY n.createdAt DESC
  `, [userId]);
}

// 获取用户未读通知数量
export async function getUnreadCount(userId: string): Promise<number> {
  const result = await queryOne('SELECT COUNT(*) as count FROM notifications WHERE toUserId = ? AND readStatus = 0', [userId]);
  return result?.count || 0;
}

// 标记通知已读
export async function markNotificationRead(notificationId: string): Promise<void> {
  await runSql('UPDATE notifications SET readStatus = 1 WHERE id = ?', [notificationId]);
}

// 批量标记已读
export async function markAllNotificationsRead(userId: string): Promise<void> {
  await runSql('UPDATE notifications SET readStatus = 1 WHERE toUserId = ? AND readStatus = 0', [userId]);
}
