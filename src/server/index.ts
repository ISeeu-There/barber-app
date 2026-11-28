import { Router } from 'express';
import mongoose from 'mongoose';
import swaggerUi from 'swagger-ui-express';
import { authRouter } from './modules/auth/auth.routes.ts';
import { usersRouter } from './modules/users/user.routes.ts';
import { barbersRouter } from './modules/barbers/barber.routes.ts';
import { appointmentsRouter } from './modules/appointments/appointment.routes.ts';
import { queueRouter } from './modules/queue/queue.routes.ts';
import { notificationsRouter } from './modules/notifications/notification.routes.ts';
import { adminRouter } from './modules/admin/admin.routes.ts';
import { shopsRouter } from './modules/shops/shop.routes.ts';
import { eventsRouter } from './infrastructure/events/sse.routes.ts';
import { openApiSpec } from './core/docs/openapi.ts';
import { getDatabaseMode } from './core/database/connection.ts';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/barbers', barbersRouter);
apiRouter.use('/shops', shopsRouter);
apiRouter.use('/appointments', appointmentsRouter);
apiRouter.use('/queue', queueRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/events', eventsRouter);

apiRouter.get('/docs.json', (_req, res) => {
  res.json(openApiSpec);
});
apiRouter.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

apiRouter.get('/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  res.json({
    status: readyState === 1 ? 'ok' : 'degraded',
    service: 'Barberly API',
    database: {
      connected: readyState === 1,
      mode: getDatabaseMode(),
    },
    timestamp: new Date().toISOString(),
  });
});
