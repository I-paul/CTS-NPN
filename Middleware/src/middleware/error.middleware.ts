import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import { ZodError } from 'zod';

export const errorMiddleware = (err: Error, req: Request, res: Response, next: NextFunction) => {
  const log = req.log || console;

  // Do not leak Python stack traces, provider errors, or DB details to frontend
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      log.error({ err, correlationId: req.correlationId }, 'Operational Server Error');
    } else {
      log.warn({ err, correlationId: req.correlationId }, 'Operational Client Error');
    }
    
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        code: err.code,
        correlationId: req.correlationId
      }
    });
  }

  // Handle Zod Validation Errors mapping to 400
  if (err instanceof ZodError) {
    log.warn({ err, correlationId: req.correlationId }, 'Validation Error');
    return res.status(400).json({
      error: {
        message: 'Validation Error',
        details: err.issues,
        correlationId: req.correlationId
      }
    });
  }

  // Unhandled errors fallback to 500
  log.error({ err, correlationId: req.correlationId }, 'Unhandled Internal Server Error');
  return res.status(500).json({
    error: {
      message: 'Internal Server Error',
      correlationId: req.correlationId
    }
  });
};
