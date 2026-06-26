import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { createBatch, getBatchesByOrderId, getBatchDetail, updateBatchInvoiceVins, deleteBatch, getUnallocatedVins } from '../services/batchService';

const router = Router();

router.use(authMiddleware);

// 创建发运批次
router.post('/orders/:orderId/batches', async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { vins, batchLabel } = req.body;

  if (!vins || !Array.isArray(vins) || vins.length === 0) {
    return res.status(400).json({ error: '请选择至少一个车架号' });
  }

  try {
    const batch = await createBatch(req.params.orderId, vins, batchLabel || '', user.userId);
    return res.json(batch);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// 获取订单的所有批次
router.get('/orders/:orderId/batches', async (req: Request, res: Response) => {
  try {
    const batches = await getBatchesByOrderId(req.params.orderId);
    return res.json(batches);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// 获取批次详情
router.get('/batches/:batchId', async (req: Request, res: Response) => {
  try {
    const detail = await getBatchDetail(req.params.batchId);
    return res.json(detail);
  } catch (err: any) {
    return res.status(404).json({ error: err.message });
  }
});

// 更新批次开票车架号勾选
router.put('/batches/:batchId/invoice-vins', async (req: Request, res: Response) => {
  const { invoiceVins } = req.body;
  try {
    const result = await updateBatchInvoiceVins(req.params.batchId, invoiceVins || '');
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// 删除批次
router.delete('/batches/:batchId', async (req: Request, res: Response) => {
  const user = (req as any).user;
  try {
    await deleteBatch(req.params.batchId, user.userId);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// 获取未分配的车架号
router.get('/orders/:orderId/unallocated-vins', async (req: Request, res: Response) => {
  try {
    const vins = await getUnallocatedVins(req.params.orderId);
    return res.json(vins);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
