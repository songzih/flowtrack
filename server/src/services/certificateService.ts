import { v4 as uuid } from 'uuid';
import { getDb, queryOne, queryAll, runSql, runSqlNoSave, saveDb } from '../database/init';
import { CertStatus, NodeType, NodeStatus } from '../types';
import * as flowEngine from './flowEngine';

export async function getCertificateByBatchId(batchId: string): Promise<any> {
  const cert = await queryOne('SELECT * FROM certificates WHERE batchId = ?', [batchId]);
  if (!cert) return null;

  const CERT_STATUS_NAMES: Record<string, string> = {
    apply: '申请', issue: '出证', receive: '收证', mail: '寄出', sign: '签收',
  };

  return {
    ...cert,
    statusName: CERT_STATUS_NAMES[cert.status] || cert.status,
  };
}

// 保留旧接口兼容：通过orderId查询时，返回第一个批次的合格证
export async function getCertificateByOrderId(orderId: string): Promise<any> {
  const cert = await queryOne('SELECT * FROM certificates WHERE orderId = ? LIMIT 1', [orderId]);
  if (!cert) return null;

  const CERT_STATUS_NAMES: Record<string, string> = {
    apply: '申请', issue: '出证', receive: '收证', mail: '寄出', sign: '签收',
  };

  return {
    ...cert,
    statusName: CERT_STATUS_NAMES[cert.status] || cert.status,
  };
}

export async function getAllCertificates(): Promise<any[]> {
  return await queryAll('SELECT * FROM certificates');
}

export async function updateCertificateStatus(
  batchId: string,
  updates: {
    status?: CertStatus;
    certNo?: string;
    manufacturer?: string;
    issueDate?: string;
    receivePerson?: string;
    mailCompany?: string;
    mailTrackingNo?: string;
    signPerson?: string;
  },
  userId: string
): Promise<any> {
  const db = await getDb();
  const cert = await queryOne('SELECT * FROM certificates WHERE batchId = ?', [batchId]);
  if (!cert) throw new Error('合格证记录不存在');

  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.status) {
    fields.push('status = ?');
    values.push(updates.status);

    if (updates.status === CertStatus.ISSUE) {
      fields.push('issueDate = ?');
      values.push(updates.issueDate || now);
      if (updates.certNo) { fields.push('certNo = ?'); values.push(updates.certNo); }
      if (updates.manufacturer) { fields.push('manufacturer = ?'); values.push(updates.manufacturer); }
    }
    if (updates.status === CertStatus.RECEIVE) {
      fields.push('receiveDate = ?');
      values.push(now);
      if (updates.receivePerson) { fields.push('receivePerson = ?'); values.push(updates.receivePerson); }
    }
    if (updates.status === CertStatus.MAIL) {
      fields.push('mailDate = ?');
      values.push(now);
      if (updates.mailCompany) { fields.push('mailCompany = ?'); values.push(updates.mailCompany); }
      if (updates.mailTrackingNo) { fields.push('mailTrackingNo = ?'); values.push(updates.mailTrackingNo); }
    }
    if (updates.status === CertStatus.SIGN) {
      fields.push('signDate = ?');
      values.push(now);
      if (updates.signPerson) { fields.push('signPerson = ?'); values.push(updates.signPerson); }
    }
  }

  if (updates.certNo && !fields.includes('certNo = ?')) { fields.push('certNo = ?'); values.push(updates.certNo); }
  if (updates.manufacturer && !fields.includes('manufacturer = ?')) { fields.push('manufacturer = ?'); values.push(updates.manufacturer); }

  if (fields.length === 0) return cert;

  values.push(batchId);
  db.run(`UPDATE certificates SET ${fields.join(', ')} WHERE batchId = ?`, values);

  // 合格证状态变更与批次级流程节点联动
  if (updates.status) {
    const node = await queryOne('SELECT * FROM flow_nodes WHERE batchId = ? AND nodeType = ?', [batchId, NodeType.CERT_ISSUE]);
    if (updates.status === CertStatus.ISSUE) {
      if (node && node.nodeStatus !== 'completed') {
        await flowEngine.updateNodeStatus(node.id, NodeStatus.COMPLETED, '合格证已出证', userId);
      }
    }

    const mailNode = await queryOne('SELECT * FROM flow_nodes WHERE batchId = ? AND nodeType = ?', [batchId, NodeType.CERT_MAIL]);
    if (updates.status === CertStatus.SIGN) {
      if (mailNode && mailNode.nodeStatus !== 'completed') {
        await flowEngine.updateNodeStatus(mailNode.id, NodeStatus.COMPLETED, '合格证已签收', userId);
      }
    }
  }

  db.run(
    'INSERT INTO audit_logs (id, orderId, nodeId, userId, action, detail) VALUES (?, ?, NULL, ?, ?, ?)',
    [uuid(), cert.orderId, userId, 'cert_status_change', `合格证状态更新为 ${updates.status || cert.status}`]
  );

  saveDb();

  return await queryOne('SELECT * FROM certificates WHERE batchId = ?', [batchId]);
}
