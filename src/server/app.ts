import express from 'express';
import cookieParser from 'cookie-parser';
import {
  apiRateLimiter,
  buildCorsMiddleware,
  buildHelmetMiddleware,
} from './core/middleware/security.middleware.ts';
import { errorHandler } from './core/middleware/errorHandler.ts';
import { apiRouter } from './index.ts';

export function createApiApp(): express.Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(buildHelmetMiddleware());
  app.use(buildCorsMiddleware());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use('/api', apiRateLimiter, apiRouter);
  app.use(errorHandler);

  return app;
}
