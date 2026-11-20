import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import { env } from './src/server/core/config/env.ts';
import { connectDatabase, disconnectDatabase } from './src/server/core/database/connection.ts';
import { runMigrationsAndSeed } from './src/server/core/database/migrations.ts';
import {
  apiRateLimiter,
  buildCorsMiddleware,
  buildHelmetMiddleware,
} from './src/server/core/middleware/security.middleware.ts';
import { errorHandler } from './src/server/core/middleware/errorHandler.ts';
import { sseBroker } from './src/server/infrastructure/events/sseBroker.ts';
import {
  startOutboxRelayWorker,
  stopOutboxRelayWorker,
} from './src/server/infrastructure/outbox/outboxRelay.ts';
import { apiRouter } from './src/server/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProd = env.NODE_ENV === 'production';
const PORT = isProd ? env.PORT : 3000;

async function bootstrap() {
  let dbInitError: unknown = null;
  const readyPromise = (async () => {
    await connectDatabase();
    await runMigrationsAndSeed();
    sseBroker.init();
    startOutboxRelayWorker(2000);
  })().catch((err) => {
    dbInitError = err;
    console.error('[Barberly] Database bootstrap failed:', err);
    throw err;
  });

  const app = express();

  app.set('trust proxy', 1);
  app.use(buildHelmetMiddleware());
  app.use(buildCorsMiddleware());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Ensure API requests (other than /api/health) wait for database & migrations to finish booting
  app.use('/api', async (req, res, next) => {
    if (req.path === '/health') {
      return next();
    }
    try {
      await readyPromise;
      return next();
    } catch {
      return res.status(503).json({
        success: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message:
            dbInitError instanceof Error
              ? dbInitError.message
              : 'Database initialization failed',
        },
      });
    }
  });

  // Mount API endpoints
  app.use('/api', apiRateLimiter, apiRouter);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  // Error handler must be registered after routes
  app.use(errorHandler);

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Barberly] Express server running at http://0.0.0.0:${PORT}`);
  });

  // Fail fast if initial DB connection fails unrecoverably
  readyPromise.catch(async () => {
    stopOutboxRelayWorker();
    server.close(async () => {
      await disconnectDatabase().catch(() => undefined);
      process.exit(1);
    });
  });

  const shutdown = async (signal: string) => {
    console.log(`[Barberly] ${signal} received, shutting down gracefully...`);
    stopOutboxRelayWorker();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch(async (err) => {
  console.error('[Barberly] Failed to start server:', err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
