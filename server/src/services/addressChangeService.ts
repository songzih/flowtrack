import { v4 as uuid } from 'uuid';
import { getDb, queryOne, queryAll, runSql, runSqlNoSave, saveDb } from '../database/init';
import { AddressChangeStatus, NodeStatus } from '../types';
import { createNotifications, notifyAddressChangeApproved } from './notificationService';
import { updateNodeStatus } from './flowEngine';

// 创建地址变更申请（含批次ID）
export async function createAddressChange(
  orderId: string,
  batchId: string,
  newAddress: string,
  reason: string,
  applicantId: string,
  newReceiverName?: string,
  newReceiverPhone?: string
): Promise<any> {
  const db = await getDb();
  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) throw new Error('订单不存在');

  const id = uuid();
  db.run(
    'INSERT INTO address_changes (id, orderId, batchId, oldAddress, newAddress, oldReceiverName, oldReceiverPhone, newReceiverName, newReceiverPhone, reason, status, applicantId, approverId, approvedAt, logisticConfirmed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, orderId, batchId, order.customerAddress, newAddress, order.receiverName || '', order.receiverPhone || '', newReceiverName || '', newReceiverPhone || '', reason, AddressChangeStatus.PENDING, applicantId, null, null, 0]
  );

  // 将批次节点3状态改为 in_progress（如果还是pending）
  const addressNode = await queryOne('SELECT * FROM flow_nodes WHERE orderId = ? AND batchId = ? AND nodeType = ?', [orderId, batchId, 3]);
  if (addressNode && addressNode.nodeStatus === 'pending') {
    db.run(
      'UPDATE flow_nodes SET nodeStatus = ?, startedAt = datetime(\'now\', \'localtime\') WHERE id = ?',
      ['in_progress', addressNode.id]
    );
  }

  db.run(
    'INSERT INTO audit_logs (id, orderId, nodeId, userId, action, detail) VALUES (?, ?, ?, ?, ?, ?)',
    [uuid(), orderId, addressNode?.id, applicantId, 'address_change_apply', `批次申请地址变更：${newAddress}`]
  );

  saveDb();

  return await queryOne('SELECT * FROM address_changes WHERE id = ?', [id]);
}

// 审批地址变更
export async function approveAddressChange(
  addressChangeId: string,
  approverId: string,
  approved: boolean
): Promise<any> {
  const db = await getDb();
  const change = await queryOne('SELECT * FROM address_changes WHERE id = ?', [addressChangeId]);
  if (!change) throw new Error('地址变更记录不存在');

  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const status = approved ? AddressChangeStatus.APPROVED : AddressChangeStatus.REJECTED;

  db.run(
    'UPDATE address_changes SET status = ?, approverId = ?, approvedAt = ? WHERE id = ?',
    [status, approverId, now, addressChangeId]
  );

  if (approved) {
    // 更新订单地址和收车人信息
    db.run(
      'UPDATE orders SET customerAddress = ?, receiverName = ?, receiverPhone = ?, updatedAt = datetime(\'now\', \'localtime\') WHERE id = ?',
      [change.newAddress, change.newReceiverName, change.newReceiverPhone, change.orderId]
    );
    await notifyAddressChangeApproved(change.orderId, addressChangeId);
  }

  // 更新批次的节点3状态
  if (change.batchId) {
    const addressNode = await queryOne('SELECT * FROM flow_nodes WHERE orderId = ? AND batchId = ? AND nodeType = ?', [change.orderId, change.batchId, 3]);
    if (addressNode) {
      if (approved) {
        await updateNodeStatus(addressNode.id, NodeStatus.COMPLETED, `地址变更已审批通过：${change.newAddress}`, approverId);
      } else {
        db.run(
          'UPDATE flow_nodes SET nodeStatus = ?, remarks = ? WHERE id = ?',
          ['in_progress', '地址变更申请已驳回，可重新申请', addressNode.id]
        );
      }
    }
  }

  db.run(
    'INSERT INTO audit_logs (id, orderId, nodeId, userId, action, detail) VALUES (?, ?, ?, ?, ?, ?)',
    [uuid(), change.orderId, null, approverId, 'address_change_approve', `地址变更审批结果：${approved ? '通过' : '驳回'}`]
  );

  saveDb();

  return await queryOne('SELECT * FROM address_changes WHERE id = ?', [addressChangeId]);
}

// 获取批次的地址变更记录
export async function getAddressChangesByBatchId(orderId: string, batchId: string): Promise<any[]> {
  return await queryAll(`
    SELECT ac.*, u1.name as applicantName, u2.name as approverName
    FROM address_changes ac
    LEFT JOIN users u1 ON ac.applicantId = u1.id
    LEFT JOIN users u2 ON ac.approverId = u2.id
    WHERE ac.orderId = ? AND ac.batchId = ?
    ORDER BY ac.createdAt DESC
  `, [orderId, batchId]);
}

// 获取订单的所有地址变更记录（兼容旧接口）
export async function getAddressChangesByOrderId(orderId: string): Promise<any[]> {
  return await queryAll(`
    SELECT ac.*, u1.name as applicantName, u2.name as approverName
    FROM address_changes ac
    LEFT JOIN users u1 ON ac.applicantId = u1.id
    LEFT JOIN users u2 ON ac.approverId = u2.id
    WHERE ac.orderId = ?
    ORDER BY ac.createdAt DESC
  `, [orderId]);
}

// 物流确认地址变更
export async function confirmLogisticAddress(addressChangeId: string): Promise<any> {
  await runSql('UPDATE address_changes SET logisticConfirmed = 1 WHERE id = ?', [addressChangeId]);
  return await queryOne('SELECT * FROM address_changes WHERE id = ?', [addressChangeId]);
}
