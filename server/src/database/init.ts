import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(__dirname, '../../flowtrack.db');

let db: SqlJsDatabase | null = null;

export async function getDb(): Promise<SqlJsDatabase> {
  if (!db) {
    const SQL = await initSqlJs({
      locateFile: (file: string) => path.join(__dirname, '../../node_modules/sql.js/dist', file)
    });
    if (fs.existsSync(DB_PATH)) {
      const buffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(buffer);
    } else {
      db = new SQL.Database();
    }
    db.run('PRAGMA foreign_keys = ON');
  }
  return db;
}

export function saveDb(): void {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

export function closeDb(): void {
  if (db) {
    saveDb();
    db.close();
    db = null;
  }
}

export async function initDb(): Promise<void> {
  const database = await getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      permissions TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      roleId TEXT NOT NULL,
      passwordHash TEXT NOT NULL,
      FOREIGN KEY (roleId) REFERENCES roles(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      vehicleNo TEXT NOT NULL DEFAULT '',
      vehicleModel TEXT NOT NULL DEFAULT '',
      customerName TEXT NOT NULL,
      customerPhone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      customerAddress TEXT NOT NULL,
      receiverName TEXT NOT NULL DEFAULT '',
      receiverPhone TEXT NOT NULL DEFAULT '',
      vehicleQuantity INTEGER NOT NULL DEFAULT 1,
      vehicleVins TEXT NOT NULL DEFAULT '',
      depositStatus TEXT NOT NULL DEFAULT 'unpaid',
      depositAmount REAL NOT NULL DEFAULT 0,
      depositDate TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      createdBy TEXT NOT NULL,
      FOREIGN KEY (createdBy) REFERENCES users(id)
    );

    -- 发运批次：每批次有自己的VIN集合和节点3-7流程
    CREATE TABLE IF NOT EXISTS batches (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      batchNo INTEGER NOT NULL,
      batchLabel TEXT NOT NULL DEFAULT '',
      vehicleVins TEXT NOT NULL DEFAULT '',
      invoiceVins TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (orderId) REFERENCES orders(id)
    );

    -- 流程节点：batchId=NULL为订单级节点(1-2)，有batchId为批次级节点(3-7)
    CREATE TABLE IF NOT EXISTS flow_nodes (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      batchId TEXT,
      nodeType INTEGER NOT NULL,
      nodeStatus TEXT NOT NULL DEFAULT 'pending',
      assigneeId TEXT,
      startedAt TEXT,
      completedAt TEXT,
      estimatedDays INTEGER NOT NULL DEFAULT 3,
      remarks TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (orderId) REFERENCES orders(id),
      FOREIGN KEY (batchId) REFERENCES batches(id),
      FOREIGN KEY (assigneeId) REFERENCES users(id)
    );

    -- 合格证：每个批次一条记录
    CREATE TABLE IF NOT EXISTS certificates (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      batchId TEXT,
      status TEXT NOT NULL DEFAULT 'apply',
      certNo TEXT,
      manufacturer TEXT,
      applyDate TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      expectedDate TEXT,
      issueDate TEXT,
      receiveDate TEXT,
      receivePerson TEXT,
      mailDate TEXT,
      mailCompany TEXT,
      mailTrackingNo TEXT,
      signDate TEXT,
      signPerson TEXT,
      FOREIGN KEY (orderId) REFERENCES orders(id),
      FOREIGN KEY (batchId) REFERENCES batches(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      fromNodeId TEXT,
      toNodeId TEXT,
      toUserId TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      readStatus INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (orderId) REFERENCES orders(id),
      FOREIGN KEY (toUserId) REFERENCES users(id)
    );

    -- 地址变更：每个批次可以有独立的地址变更
    CREATE TABLE IF NOT EXISTS address_changes (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      batchId TEXT,
      oldAddress TEXT NOT NULL,
      newAddress TEXT NOT NULL,
      oldReceiverName TEXT NOT NULL DEFAULT '',
      oldReceiverPhone TEXT NOT NULL DEFAULT '',
      newReceiverName TEXT NOT NULL DEFAULT '',
      newReceiverPhone TEXT NOT NULL DEFAULT '',
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      applicantId TEXT NOT NULL,
      approverId TEXT,
      approvedAt TEXT,
      logisticConfirmed INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (orderId) REFERENCES orders(id),
      FOREIGN KEY (batchId) REFERENCES batches(id),
      FOREIGN KEY (applicantId) REFERENCES users(id),
      FOREIGN KEY (approverId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      nodeId TEXT,
      userId TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (orderId) REFERENCES orders(id),
      FOREIGN KEY (userId) REFERENCES users(id)
    );
  `);

  saveDb();
  console.log('数据库初始化完成');
}

// sql.js 便捷查询封装
export async function queryOne(sql: string, params: any[] = []): Promise<any | null> {
  const database = await getDb();
  const stmt = database.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export async function queryAll(sql: string, params: any[] = []): Promise<any[]> {
  const database = await getDb();
  const stmt = database.prepare(sql);
  stmt.bind(params);
  const rows: any[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

export async function runSql(sql: string, params: any[] = []): Promise<void> {
  const database = await getDb();
  database.run(sql, params);
  saveDb();
}

export async function runSqlNoSave(sql: string, params: any[] = []): Promise<void> {
  const database = await getDb();
  database.run(sql, params);
}
