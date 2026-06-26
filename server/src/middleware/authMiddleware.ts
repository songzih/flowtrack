import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { queryOne } from '../database/init';

const JWT_SECRET = 'flowtrack-secret-key-2026';

export function generateToken(userId: string, roleId: string): string {
  return jwt.sign({ userId, roleId }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string; roleId: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string; roleId: string };
  } catch {
    return null;
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '未提供认证令牌' });
    return;
  }

  const token = authHeader.substring(7);
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: '令牌无效或已过期' });
    return;
  }

  (req as any).user = payload;
  next();
}

export function roleMiddleware(allowedRoles: string[]): (req: Request, res: Response, next: NextFunction) => void {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    try {
      const role = await queryOne('SELECT * FROM roles WHERE id = ?', [user.roleId]);
      if (!role || !allowedRoles.includes(role.name)) {
        res.status(403).json({ error: '权限不足' });
        return;
      }

      next();
    } catch (err) {
      res.status(500).json({ error: '服务器内部错误' });
    }
  };
}
