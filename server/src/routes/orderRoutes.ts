import { Router, Request, Response } from 'express';
import { v4 as uuid } from 'uuid';
import { getDb, queryOne, queryAll, runSql, runSqlNoSave, saveDb } from '../database/init';
import { authMiddleware } from '../middleware/authMiddleware';
import { createFlowNodesForOrder, updateDepositStatus } from '../services/flowEngine';
import { getBatchesByOrderId, getUnallocatedVins } from '../services/batchService';

const router = Router();

router.use(authMiddleware);

// 获取订单列表
router.get('/', async (req: Request, res: Response) => {
  const orders = await queryAll(`
    SELECT o.*, u.name as createdByName
    FROM orders o
    LEFT JOIN users u ON o.createdBy = u.id
    ORDER BY o.updatedAt DESC
  `);

  for (const order of orders) {
    // 订单级节点(1-2)
    const orderNodes = await queryAll(`
      SELECT fn.*, u.name as assigneeName
      FROM flow_nodes fn
      LEFT JOIN users u ON fn.assigneeId = u.id
      WHERE fn.orderId = ? AND fn.batchId IS NULL
      ORDER BY fn.nodeType ASC
    `, [order.id]);
    order.orderNodes = orderNodes;

    // 批次信息
    const batches = await queryAll('SELECT * FROM batches WHERE orderId = ? ORDER BY batchNo ASC', [order.id]);
    for (const batch of batches) {
      const batchNodes = await queryAll(`
        SELECT fn.*, u.name as assigneeName
        FROM flow_nodes fn
        LEFT JOIN users u ON fn.assigneeId = u.id
        WHERE fn.orderId = ? AND fn.batchId = ?
        ORDER BY fn.nodeType ASC
      `, [order.id, batch.id]);
      batch.nodes = batchNodes;
    }
    order.batches = batches;

    // VIN进度
    const vins = (order.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0);
    order.vinProgress = `${vins.length}/${order.vehicleQuantity}`;

    // 未分配VIN数
    const unallocated = await getUnallocatedVins(order.id);
    order.unallocatedVinCount = unallocated.length;
  }

  return res.json(orders);
});

// 获取订单详情
router.get('/:id', async (req: Request, res: Response) => {
  const orderId = req.params.id;

  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) return res.status(404).json({ error: '订单不存在' });

  // 订单级节点(1-2)
  const orderNodes = await queryAll(`
    SELECT fn.*, u.name as assigneeName
    FROM flow_nodes fn
    LEFT JOIN users u ON fn.assigneeId = u.id
    WHERE fn.orderId = ? AND fn.batchId IS NULL
    ORDER BY fn.nodeType ASC
  `, [orderId]);

  // 批次（含节点、合格证、地址变更）
  const batches = await queryAll('SELECT * FROM batches WHERE orderId = ? ORDER BY batchNo ASC', [orderId]);
  const batchesWithDetails: any[] = [];
  for (const batch of batches) {
    const batchNodes = await queryAll(`
      SELECT fn.*, u.name as assigneeName
      FROM flow_nodes fn
      LEFT JOIN users u ON fn.assigneeId = u.id
      WHERE fn.orderId = ? AND fn.batchId = ?
      ORDER BY fn.nodeType ASC
    `, [orderId, batch.id]);

    const certificate = await queryOne('SELECT * FROM certificates WHERE batchId = ?', [batch.id]);
    const addressChanges = await queryAll(`
      SELECT ac.*, u1.name as applicantName, u2.name as approverName
      FROM address_changes ac
      LEFT JOIN users u1 ON ac.applicantId = u1.id
      LEFT JOIN users u2 ON ac.approverId = u2.id
      WHERE ac.orderId = ? AND ac.batchId = ?
      ORDER BY ac.createdAt DESC
    `, [orderId, batch.id]);

    const batchVins = (batch.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0);
    const invoicedVins = (batch.invoiceVins || '').split('\n').filter((v: string) => v.trim().length > 0);

    batchesWithDetails.push({
      ...batch,
      nodes: batchNodes,
      certificate,
      addressChanges,
      vinCount: batchVins.length,
      invoicedCount: invoicedVins.length,
    });
  }

  // VIN进度 + 未分配
  const vins = (order.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0);
  const unallocated = await getUnallocatedVins(orderId);

  // 创建者信息
  const creator = await queryOne('SELECT name FROM users WHERE id = ?', [order.createdBy]);

  return res.json({
    ...order,
    createdByName: creator?.name,
    orderNodes,
    batches: batchesWithDetails,
    vinProgress: `${vins.length}/${order.vehicleQuantity}`,
    unallocatedVins: unallocated,
    unallocatedVinCount: unallocated.length,
  });
});

// 创建订单
router.post('/', async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { customerName, city, vehicleModel, depositAmount, customerAddress, vehicleQuantity, receiverName, receiverPhone } = req.body;

  if (!customerName || !city || !vehicleModel || !customerAddress) {
    return res.status(400).json({ error: '缺少必填字段（客户名称、城市、车型、车辆接收地址）' });
  }

  const quantity = Math.max(1, vehicleQuantity || 1);
  const db = await getDb();
  const id = uuid();

  db.run(
    'INSERT INTO orders (id, vehicleNo, vehicleModel, customerName, customerPhone, city, customerAddress, receiverName, receiverPhone, vehicleQuantity, vehicleVins, depositStatus, depositAmount, createdBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, '', vehicleModel, customerName, '', city, customerAddress, receiverName || '', receiverPhone || '', quantity, '', 'confirmed', depositAmount || 0, user.userId]
  );

  // 只创建节点1-2（订单级）
  await createFlowNodesForOrder(id, user.userId);

  saveDb();

  const result = await queryOne('SELECT * FROM orders WHERE id = ?', [id]);
  const vins = (result?.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0);
  return res.json({ ...result, vinProgress: `${vins.length}/${quantity}` });
});

// 更新车架号(VIN)
router.put('/:id/vin', async (req: Request, res: Response) => {
  const orderId = req.params.id;
  const { vehicleVins } = req.body;

  if (!vehicleVins) {
    return res.status(400).json({ error: '缺少车架号信息' });
  }

  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) return res.status(404).json({ error: '订单不存在' });

  // 校验：VIN行数不能超过车辆数量
  const vinLines = (vehicleVins as string).split('\n').filter((v: string) => v.trim().length > 0);
  if (vinLines.length > order.vehicleQuantity) {
    return res.status(400).json({ error: `车架号数量(${vinLines.length})超过了车辆数量(${order.vehicleQuantity})` });
  }

  // 校验：VIN不能重复
  const trimmedVins = vinLines.map((v: string) => v.trim());
  const uniqueVins = new Set(trimmedVins);
  if (uniqueVins.size !== trimmedVins.length) {
    const duplicates = trimmedVins.filter((v: string, i: number) => trimmedVins.indexOf(v) !== i);
    return res.status(400).json({ error: `车架号重复: ${duplicates.join(', ')}` });
  }

  await runSql(
    'UPDATE orders SET vehicleVins = ?, updatedAt = datetime(\'now\', \'localtime\') WHERE id = ?',
    [vehicleVins, orderId]
  );

  const result = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  const vins = (result?.vehicleVins || '').split('\n').filter((v: string) => v.trim().length > 0);
  return res.json({ ...result, vinProgress: `${vins.length}/${result?.vehicleQuantity}` });
});

// 删除订单（含关联数据）
router.delete('/:id', async (req: Request, res: Response) => {
  const orderId = req.params.id;

  const order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) return res.status(404).json({ error: '订单不存在' });

  const db = await getDb();

  // 1. 获取所有批次ID
  const batches = await queryAll('SELECT id FROM batches WHERE orderId = ?', [orderId]);
  const batchIds = batches.map((b: any) => b.id);

  // 2. 删除批次级关联数据
  for (const batchId of batchIds) {
    db.run('DELETE FROM flow_nodes WHERE orderId = ? AND batchId = ?', [orderId, batchId]);
    db.run('DELETE FROM certificates WHERE orderId = ? AND batchId = ?', [orderId, batchId]);
    db.run('DELETE FROM address_changes WHERE orderId = ? AND batchId = ?', [orderId, batchId]);
  }
  // 3. 删除批次
  db.run('DELETE FROM batches WHERE orderId = ?', [orderId]);
  // 4. 删除订单级节点
  db.run('DELETE FROM flow_nodes WHERE orderId = ? AND batchId IS NULL', [orderId]);
  // 5. 删除订单级地址变更（如果有的话）
  db.run('DELETE FROM address_changes WHERE orderId = ?', [orderId]);
  // 6. 删除订单本身
  db.run('DELETE FROM orders WHERE id = ?', [orderId]);

  saveDb();

  return res.json({ success: true, message: '订单已删除' });
});

// 更新保证金状态
router.put('/:id/deposit', async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { depositStatus } = req.body;

  try {
    const result = await updateDepositStatus(req.params.id, depositStatus, user.userId);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
