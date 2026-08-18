import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
const uuidv4 = () => crypto.randomUUID();
import { logger } from '../logging/logger';

// Augment Express Request to include correlationId
declare global {
  namespace Express {
    interface Request {
      correlationId: string;
      log: typeof logger;
    }
  }
}

export const correlationIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv4();
  req.correlationId = correlationId;
  
  // Create a child logger for this specific request
  req.log = logger.child({ correlationId });

  res.setHeader('X-Correlation-ID', correlationId);
  next();
};
