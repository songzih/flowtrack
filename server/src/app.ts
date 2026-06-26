import express from 'express';
import cors from 'cors';
import { initDb } from './database/init';
import authRoutes from './routes/authRoutes';
import orderRoutes from './routes/orderRoutes';
import nodeRoutes from './routes/nodeRoutes';
import certificateRoutes from './routes/certificateRoutes';
import notificationRoutes from './routes/notificationRoutes';
import addressChangeRoutes from './routes/addressChangeRoutes';
import batchRoutes from './routes/batchRoutes';

// 创建 app 但不在此初始化数据库（异步初始化在 server.ts 中完成）
const app = express();

// 中间件
app.use(cors());
app.use(express.json());

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/nodes', nodeRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/address-changes', addressChangeRoutes);
app.use('/api', batchRoutes);

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 错误处理
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

export default app;
export { initDb };
