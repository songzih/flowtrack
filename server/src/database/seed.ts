import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { getDb, initDb, queryOne, saveDb } from './init';

export async function seedData(): Promise<void> {
  await initDb();
  const db = await getDb();

  // 检查是否已有种子数据
  const existingUsers = db.exec('SELECT COUNT(*) as count FROM users');
  let count = 0;
  if (existingUsers.length > 0 && existingUsers[0].values && existingUsers[0].values!.length > 0) {
    count = existingUsers[0].values![0][0] as number;
  }
  if (count > 0) {
    console.log('种子数据已存在，跳过');
    return;
  }

  const SALT_ROUNDS = 10;
  const DEFAULT_PASSWORD = '123456';

  // 创建管理员角色和用户
  const adminRoleId = uuid();
  db.run('INSERT INTO roles (id, name, permissions) VALUES (?, ?, ?)',
    [adminRoleId, '管理员', 'order:create,order:view,order:edit,node:view,node:update,cert:view,cert:update,address:create,address:approve,deposit:update,invoice:create,tax:declare']);

  const passwordHash = bcrypt.hashSync(DEFAULT_PASSWORD, SALT_ROUNDS);
  const userId = uuid();
  db.run('INSERT INTO users (id, name, phone, roleId, passwordHash) VALUES (?, ?, ?, ?, ?)',
    [userId, '管理员', '13800000001', adminRoleId, passwordHash]);

  // 创建2个示例订单
  const order1Id = uuid();
  const order2Id = uuid();

  // 订单1：3台车，VIN已录入，保证金默认已完成
  db.run(
    'INSERT INTO orders (id, vehicleNo, vehicleModel, customerName, customerPhone, city, customerAddress, receiverName, receiverPhone, vehicleQuantity, vehicleVins, depositStatus, depositAmount, depositDate, createdBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [order1Id, '', '比亚迪秦PLUS', '张总', '', '上海', '上海市浦东新区张江路100号', '李收车', '13811112222', 3, 'LGXC16DF5N0012345\nLGXC16DF5N0012346\nLGXC16DF5N0012347', 'confirmed', 5000, '2026-06-20 10:00:00', userId]
  );

  // 订单2：2台车，VIN未录入，保证金默认已完成
  db.run(
    'INSERT INTO orders (id, vehicleNo, vehicleModel, customerName, customerPhone, city, customerAddress, receiverName, receiverPhone, vehicleQuantity, vehicleVins, depositStatus, depositAmount, depositDate, createdBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [order2Id, '', '特斯拉Model Y', '刘总', '', '北京', '北京市朝阳区望京路200号', '王接收', '13922223333', 2, '', 'confirmed', 8000, '2026-06-22 09:00:00', userId]
  );

  // 订单1：节点1(保证金)已完成，节点2(提车辆发运)进行中
  db.run(
    'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)',
    [uuid(), order1Id, 1, 'completed', userId, '2026-06-20 10:00:00', '2026-06-20 10:00:00', 3, '保证金5000元已确认到账']
  );
  db.run(
    'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)',
    [uuid(), order1Id, 2, 'in_progress', userId, '2026-06-20 15:00:00', null, 3, '正在安排车辆发运']
  );

  // 订单1：已有1个发运批次（第1批，含2台车）
  const batch1Id = uuid();
  db.run(
    'INSERT INTO batches (id, orderId, batchNo, batchLabel, vehicleVins, invoiceVins) VALUES (?, ?, ?, ?, ?, ?)',
    [batch1Id, order1Id, 1, '第一批', 'LGXC16DF5N0012345\nLGXC16DF5N0012346', '']
  );

  // 批次1的节点3-7
  db.run(
    'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuid(), order1Id, batch1Id, 3, 'in_progress', userId, '2026-06-21 10:00:00', null, 3, null]
  );
  for (let i = 4; i <= 7; i++) {
    db.run(
      'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [uuid(), order1Id, batch1Id, i, 'pending', userId, null, null, 3, null]
    );
  }

  // 批次1的合格证
  db.run(
    'INSERT INTO certificates (id, orderId, batchId, status, manufacturer, applyDate, expectedDate) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [uuid(), order1Id, batch1Id, 'apply', '', '2026-06-21 10:00:00', null]
  );

  // 订单2：节点1(保证金)已完成，节点2(提车辆发运)进行中
  db.run(
    'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)',
    [uuid(), order2Id, 1, 'completed', userId, '2026-06-22 09:00:00', '2026-06-22 09:00:00', 3, '保证金8000元已确认']
  );
  db.run(
    'INSERT INTO flow_nodes (id, orderId, batchId, nodeType, nodeStatus, assigneeId, startedAt, completedAt, estimatedDays, remarks) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)',
    [uuid(), order2Id, 2, 'in_progress', userId, '2026-06-22 10:00:00', null, 3, null]
  );

  // 订单2的合格证（没有批次，所以没有）

  saveDb();

  console.log('种子数据创建完成');
  console.log(`管理员账号: 手机号 13800000001, 密码 ${DEFAULT_PASSWORD}`);
  console.log('示例订单:');
  console.log('  张总(上海) - 3台车, VIN已录入3台, 第1批含2台车已发运, 还剩1台未分配');
  console.log('  刘总(北京) - 2台车, VIN未录入');
}

// 如果直接运行此脚本
const isDirectRun = require.main === module || require.main?.filename?.includes('seed');
if (isDirectRun) {
  seedData().catch(err => {
    console.error('种子数据创建失败:', err);
    process.exit(1);
  });
}
