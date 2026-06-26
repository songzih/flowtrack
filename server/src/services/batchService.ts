import { v4 as uuid } from 'uuid';
import { getDb, queryOne, queryAll, runSql, runSqlNoSave, saveDb } from '../database/init';
import { createFlowNodesForBatch } from './flowEngine';

// 创建发运批次
export async function createBatch(
  orderId: string,
  selectedVins: string[],
  batchLabel: string,
  userId: string
): Promise<any> {
  const db = await getDb();
  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) throw new Error('订单不存在');

  // 解析订单中所有车架号
  const allVins = (order.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0).map((v: string) => v.trim());
  if (allVins.length === 0) throw new Error('订单尚未录入车架号，请先在"提车辆发运"步骤录入');

  // 校验：选中的VIN必须存在于订单中
  const invalidVins = selectedVins.filter(v => !allVins.includes(v));
  if (invalidVins.length > 0) throw new Error(`以下车架号不在订单中: ${invalidVins.join(', ')}`);

  // 校验：选中的VIN不能已被分配到其他批次
  const existingBatches = await queryAll('SELECT * FROM batches WHERE orderId = ?', [orderId]);
  const allocatedVins = new Set<string>();
  for (const batch of existingBatches) {
    const batchVins = (batch.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0).map((v: string) => v.trim());
    batchVins.forEach((v: string) => allocatedVins.add(v));
  }
  const alreadyAllocated = selectedVins.filter(v => allocatedVins.has(v));
  if (alreadyAllocated.length > 0) throw new Error(`以下车架号已分配到其他批次: ${alreadyAllocated.join(', ')}`);

  // 计算批次编号
  const batchNo = existingBatches.length + 1;
  const batchId = uuid();
  const vinsStr = selectedVins.join('\n');

  db.run(
    'INSERT INTO batches (id, orderId, batchNo, batchLabel, vehicleVins, invoiceVins) VALUES (?, ?, ?, ?, ?, ?)',
    [batchId, orderId, batchNo, batchLabel || `第${batchNo}批`, vinsStr, '']
  );

  // 创建批次级节点3-7
  await createFlowNodesForBatch(orderId, batchId, userId);

  // 创建批次级合格证记录
  db.run(
    'INSERT INTO certificates (id, orderId, batchId, status, manufacturer, applyDate, expectedDate) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [uuid(), orderId, batchId, 'apply', '', new Date().toISOString().replace('T', ' ').substring(0, 19), null]
  );

  // 更新订单 updatedAt
  db.run('UPDATE orders SET updatedAt = datetime(\'now\', \'localtime\') WHERE id = ?', [orderId]);

  saveDb();

  return await queryOne('SELECT * FROM batches WHERE id = ?', [batchId]);
}

// 获取订单的所有批次
export async function getBatchesByOrderId(orderId: string): Promise<any[]> {
  return await queryAll('SELECT * FROM batches WHERE orderId = ? ORDER BY batchNo ASC', [orderId]);
}

// 获取批次详情（含节点、合格证、地址变更）
export async function getBatchDetail(batchId: string): Promise<any> {
  const batch = await queryOne('SELECT * FROM batches WHERE id = ?', [batchId]);
  if (!batch) throw new Error('批次不存在');

  const nodes = await queryAll('SELECT * FROM flow_nodes WHERE orderId = ? AND batchId = ? ORDER BY nodeType ASC', [batch.orderId, batchId]);
  const certificate = await queryOne('SELECT * FROM certificates WHERE batchId = ?', [batchId]);
  const addressChanges = await queryAll(`
    SELECT ac.*, u1.name as applicantName, u2.name as approverName
    FROM address_changes ac
    LEFT JOIN users u1 ON ac.applicantId = u1.id
    LEFT JOIN users u2 ON ac.approverId = u2.id
    WHERE ac.orderId = ? AND ac.batchId = ?
    ORDER BY ac.createdAt DESC
  `, [batch.orderId, batchId]);

  return {
    ...batch,
    nodes,
    certificate,
    addressChanges,
  };
}

// 更新批次开票车架号勾选状态
export async function updateBatchInvoiceVins(batchId: string, invoiceVins: string): Promise<any> {
  const batch = await queryOne('SELECT * FROM batches WHERE id = ?', [batchId]);
  if (!batch) throw new Error('批次不存在');

  // 验证：只接受在batch.vehicleVins里存在的VIN
  const allVins = (batch.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0);
  const invoicedVins = (invoiceVins || '').split('\n').filter((v: string) => v.trim().length > 0);
  const invalidVins = invoicedVins.filter((v: string) => !allVins.includes(v.trim()));
  if (invalidVins.length > 0) throw new Error(`以下车架号不在本批次中: ${invalidVins.join(', ')}`);

  await runSql(
    'UPDATE batches SET invoiceVins = ?, updatedAt = datetime(\'now\', \'localtime\') WHERE id = ?',
    [invoiceVins, batchId]
  );

  return await queryOne('SELECT * FROM batches WHERE id = ?', [batchId]);
}

// 删除批次（仅允许删除所有节点都pending的批次）
export async function deleteBatch(batchId: string, userId: string): Promise<void> {
  const db = await getDb();
  const batch = await queryOne('SELECT * FROM batches WHERE id = ?', [batchId]);
  if (!batch) throw new Error('批次不存在');

  // 检查是否有非pending的节点
  const nodes = await queryAll('SELECT * FROM flow_nodes WHERE batchId = ?', [batchId]);
  const hasProgress = nodes.some(n => n.nodeStatus !== 'pending');
  if (hasProgress) throw new Error('批次已有进行中或已完成的节点，不可删除');

  // 删除批次相关的所有数据
  db.run('DELETE FROM flow_nodes WHERE batchId = ?', [batchId]);
  db.run('DELETE FROM certificates WHERE batchId = ?', [batchId]);
  db.run('DELETE FROM address_changes WHERE batchId = ?', [batchId]);
  db.run('DELETE FROM batches WHERE id = ?', [batchId]);

  // 记录操作日志
  db.run(
    'INSERT INTO audit_logs (id, orderId, nodeId, userId, action, detail) VALUES (?, ?, NULL, ?, ?, ?)',
    [uuid(), batch.orderId, userId, 'batch_deleted', `删除发运批次第${batch.batchNo}批`]
  );

  saveDb();
}

// 获取未分配的车架号（在订单的vehicleVins中但不在任何批次中）
export async function getUnallocatedVins(orderId: string): Promise<string[]> {
  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) return [];

  const allVins = (order.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0).map((v: string) => v.trim());

  const batches = await queryAll('SELECT * FROM batches WHERE orderId = ?', [orderId]);
  const allocatedVins = new Set<string>();
  for (const batch of batches) {
    const batchVins = (batch.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0).map((v: string) => v.trim());
    batchVins.forEach((v: string) => allocatedVins.add(v));
  }

  return allVins.filter((v: string) => !allocatedVins.has(v));
}
