import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  getUserNotifications, getUnreadCount,
  markNotificationRead, markAllNotificationsRead
} from '../services/notificationService';

const router = Router();

router.use(authMiddleware);

// 获取当前用户的通知列表
router.get('/', async (req: Request, res: Response) => {
  const user = (req as any).user;
  const notifications = await getUserNotifications(user.userId);
  return res.json(notifications);
});

// 获取未读通知数量
router.get('/unread-count', async (req: Request, res: Response) => {
  const user = (req as any).user;
  const count = await getUnreadCount(user.userId);
  return res.json({ count });
});

// 标记单条通知已读
router.put('/:id/read', async (req: Request, res: Response) => {
  await markNotificationRead(req.params.id);
  return res.json({ success: true });
});

// 批量标记所有通知已读
router.put('/read-all', async (req: Request, res: Response) => {
  const user = (req as any).user;
  await markAllNotificationsRead(user.userId);
  return res.json({ success: true });
});

export default router;
