import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  createAddressChange, approveAddressChange,
  getAddressChangesByOrderId, confirmLogisticAddress
} from '../services/addressChangeService';

const router = Router();

router.use(authMiddleware);

// 获取订单的地址变更记录
router.get('/:orderId', async (req: Request, res: Response) => {
  const changes = await getAddressChangesByOrderId(req.params.orderId);
  return res.json(changes);
});

// 创建地址变更申请（含收车人/联系方式）
router.post('/', async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { orderId, batchId, newAddress, newReceiverName, newReceiverPhone } = req.body;

  if (!orderId || !batchId || !newAddress) {
    return res.status(400).json({ error: '缺少必填字段（orderId, batchId, newAddress）' });
  }

  try {
    const result = await createAddressChange(orderId, batchId, newAddress, '', user.userId, newReceiverName, newReceiverPhone);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// 审批地址变更
router.put('/:id/approve', async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { approved } = req.body;

  try {
    const result = await approveAddressChange(req.params.id, user.userId, approved);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// 物流确认地址变更
router.put('/:id/confirm-logistic', async (req: Request, res: Response) => {
  try {
    const result = await confirmLogisticAddress(req.params.id);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
