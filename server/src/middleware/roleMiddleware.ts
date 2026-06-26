import { Request, Response, NextFunction } from 'express';

// 简化版角色中间件 - 直接在路由中使用
export { authMiddleware, roleMiddleware } from './authMiddleware';
