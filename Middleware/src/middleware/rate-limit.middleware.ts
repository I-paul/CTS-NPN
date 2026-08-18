import rateLimit from 'express-rate-limit';
import { config } from '../config/config';

// Base limiter configuration
const createLimiter = (max: number, windowMs: number = config.rateLimit.windowMs) => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { message: 'Too many requests, please try again later.' } }
  });
};

export const authLimiter = createLimiter(10, 15 * 60 * 1000); // 10 requests per 15 minutes
export const uploadLimiter = createLimiter(20, 60 * 60 * 1000); // 20 uploads per hour
export const qaLimiter = createLimiter(config.rateLimit.maxRequests); // Q&A per user
export const sseLimiter = createLimiter(50, 60 * 1000); // SSE connections limit

// A custom concurrent limiter would require tracking active requests, 
// for prototype we use express-rate-limit to simulate concurrent restrictions if needed
// or we can just stick to these standard endpoint limiters.
