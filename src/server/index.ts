import { Router } from 'express';
import { authRouter } from './routes/auth.routes.ts';
import { barbersRouter } from './routes/barbers.routes.ts';
import { appointmentsRouter } from './routes/appointments.routes.ts';
import { queueRouter } from './routes/queue.routes.ts';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/barbers', barbersRouter);
apiRouter.use('/appointments', appointmentsRouter);
apiRouter.use('/queue', queueRouter);

apiRouter.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Barberly API', timestamp: new Date().toISOString() });
});
