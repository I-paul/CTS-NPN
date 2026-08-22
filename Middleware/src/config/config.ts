import { env } from './env';

export const config = {
  port: env.PORT || 3000,
  databaseUrl: env.DATABASE_URL || 'postgresql://postgres:postgres@localhost/db',
  documentStoreUrl: env.DOCUMENT_STORE_URL,
  aiService: {
    url: env.AI_SERVICE_URL || 'http://localhost:8000',
    timeoutMs: env.AI_SERVICE_TIMEOUT_MS,
  },
  auth: {
    jwtSecret: env.JWT_SECRET,
  },
  logging: {
    level: env.LOG_LEVEL,
  },
  cors: {
    origin: env.CORS_ORIGIN,
  },
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
  }
};
