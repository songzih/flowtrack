import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { getCertificateByBatchId, getCertificateByOrderId, updateCertificateStatus, getAllCertificates } from '../services/certificateService';

const router = Router();

router.use(authMiddleware);

// 获取所有合格证列表
router.get('/', async (req: Request, res: Response) => {
  const certs = await getAllCertificates();
  return res.json(certs);
});

// 获取批次的合格证详情
router.get('/batch/:batchId', async (req: Request, res: Response) => {
  const cert = await getCertificateByBatchId(req.params.batchId);
  if (!cert) return res.status(404).json({ error: '合格证记录不存在' });
  return res.json(cert);
});

// 保留旧接口：获取订单的合格证详情（返回第一个批次的）
router.get('/:orderId', async (req: Request, res: Response) => {
  const cert = await getCertificateByOrderId(req.params.orderId);
  if (!cert) return res.status(404).json({ error: '合格证记录不存在' });
  return res.json(cert);
});

// 更新批次合格证状态
router.put('/batch/:batchId', async (req: Request, res: Response) => {
  const user = (req as any).user;
  try {
    const result = await updateCertificateStatus(req.params.batchId, req.body, user.userId);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// 保留旧接口：更新订单合格证状态（通过orderId找到batchId）
router.put('/:orderId', async (req: Request, res: Response) => {
  const user = (req as any).user;
  try {
    // 找到第一个批次的batchId
    const cert = await getCertificateByOrderId(req.params.orderId);
    if (!cert) return res.status(404).json({ error: '合格证记录不存在' });
    const batchId = cert.batchId;
    const result = await updateCertificateStatus(batchId, req.body, user.userId);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
