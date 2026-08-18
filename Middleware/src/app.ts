import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { config } from './config/config';
import { logger } from './logging/logger';
import { correlationIdMiddleware } from './middleware/correlation.middleware';
import { errorMiddleware } from './middleware/error.middleware';
import { authLimiter } from './middleware/rate-limit.middleware';

const app = express();

// Trust proxy for rate limiting if behind a load balancer
app.set('trust proxy', 1);

// Middleware
app.use(cors({ origin: config.cors.origin }));
app.use(express.json());
app.use(correlationIdMiddleware);
app.use(pinoHttp({ logger, autoLogging: false })); // Basic HTTP logging setup

// Health Check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

import authRoutes from './api/routes/auth.routes';
import documentRoutes from './api/routes/document.routes';
import conversationRoutes from './api/routes/conversation.routes';

// Routes
app.use('/auth', authLimiter, authRoutes);
app.use('/documents', documentRoutes);
app.use('/conversations', conversationRoutes);

// Error Handling (Must be last)
app.use(errorMiddleware);

import url from 'url';

// Start server
if (import.meta.url === url.pathToFileURL(process.argv[1]).href) {
  app.listen(config.port, () => {
    logger.info(`Server listening on port ${config.port}`);
  });
}

export default app;
