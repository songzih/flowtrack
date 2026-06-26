import app, { initDb } from './app';
import { seedData } from './database/seed';

const PORT = 3000;

async function startServer() {
  // 初始化数据库
  await initDb();

  // 首次启动时运行种子数据（seed内部会检查是否已有数据，避免重复）
  await seedData();

  app.listen(PORT, () => {
    console.log(`FlowTrack 后端服务已启动: http://localhost:${PORT}`);
    console.log(`健康检查: http://localhost:${PORT}/api/health`);
  });
}

startServer().catch(err => {
  console.error('服务器启动失败:', err);
  process.exit(1);
});
