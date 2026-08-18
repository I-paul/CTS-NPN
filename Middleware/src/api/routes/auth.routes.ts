import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../../config/config';
import { authLimiter } from '../../middleware/rate-limit.middleware';
import prisma from '../../integrations/postgres/prisma';

const router = Router();

// Mock login for prototype
router.post('/login', authLimiter, async (req: Request, res: Response) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'Username required' });

  // Create or find user (deterministic: always get the first created user)
  let user = await prisma.user.findFirst({
    orderBy: { createdAt: 'asc' }
  });
  if (!user) {
    user = await prisma.user.create({ data: {} });
  }

  const token = jwt.sign({ id: user.id }, config.auth.jwtSecret, { expiresIn: '1d' });
  res.json({ token, user });
});

router.post('/logout', (req: Request, res: Response) => {
  res.status(200).json({ message: 'Logged out' });
});

export default router;
