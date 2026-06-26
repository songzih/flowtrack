import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { queryOne, queryAll } from '../database/init';
import { generateToken } from '../middleware/authMiddleware';
import { RoleName } from '../types';

const router = Router();

// 登录
router.post('/login', async (req: Request, res: Response) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ error: '手机号和密码不能为空' });
  }

  const user = await queryOne('SELECT * FROM users WHERE phone = ?', [phone]);
  if (!user) {
    return res.status(401).json({ error: '用户不存在' });
  }

  const valid = bcrypt.compareSync(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: '密码错误' });
  }

  const role = await queryOne('SELECT * FROM roles WHERE id = ?', [user.roleId]);
  const token = generateToken(user.id, user.roleId);

  return res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: { id: role.id, name: role.name, permissions: role.permissions },
    },
  });
});

// 获取当前用户信息
router.get('/me', async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (!user) return res.status(401).json({ error: '未认证' });

  const userRow = await queryOne('SELECT * FROM users WHERE id = ?', [user.userId]);
  if (!userRow) return res.status(404).json({ error: '用户不存在' });

  const role = await queryOne('SELECT * FROM roles WHERE id = ?', [userRow.roleId]);

  return res.json({
    id: userRow.id,
    name: userRow.name,
    phone: userRow.phone,
    role: { id: role.id, name: role.name, permissions: role.permissions },
  });
});

// 获取所有角色列表
router.get('/roles', async (req: Request, res: Response) => {
  const roles = await queryAll('SELECT * FROM roles');
  return res.json(roles);
});

export default router;
