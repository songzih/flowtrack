import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { updateNodeStatus, getOrderNodes, getOrderFlowProgress } from '../services/flowEngine';
import { NodeStatus } from '../types';

const router = Router();

router.use(authMiddleware);

// 获取订单流程进度概览
router.get('/:orderId/progress', async (req: Request, res: Response) => {
  try {
    const progress = await getOrderFlowProgress(req.params.orderId);
    return res.json(progress);
  } catch (err: any) {
    return res.status(404).json({ error: err.message });
  }
});

// 获取订单的所有节点
router.get('/:orderId', async (req: Request, res: Response) => {
  try {
    const nodes = await getOrderNodes(req.params.orderId);
    return res.json(nodes);
  } catch (err: any) {
    return res.status(404).json({ error: err.message });
  }
});

// 更新节点状态
router.put('/:nodeId/status', async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { nodeStatus, remarks } = req.body;

  if (!nodeStatus) {
    return res.status(400).json({ error: '缺少 nodeStatus' });
  }

  try {
    const result = await updateNodeStatus(req.params.nodeId, nodeStatus as NodeStatus, remarks, user.userId);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

export default router;
