import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import jwt from 'jsonwebtoken';
import { config } from '../config/config';

// Augment Request for user
declare global {
  namespace Express {
    interface Request {
      user?: { id: string };
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or invalid token'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.auth.jwtSecret) as { id: string };
    req.user = { id: decoded.id };
    next();
  } catch (error) {
    return next(new UnauthorizedError('Invalid token'));
  }
};
