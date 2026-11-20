import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../../core/middleware/auth.middleware.ts';
import { barberRepo } from '../../modules/barbers/barber.repo.ts';
import { sseBroker } from './sseBroker.ts';

export const eventsRouter = Router();

eventsRouter.get('/stream', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.authUser!;
    let barberId: string | undefined;
    if (user.role === 'barber') {
      const barber = await barberRepo.findByUserId(user.userId);
      barberId = barber?._id.toString();
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const lastEventId =
      req.get('Last-Event-ID') ||
      (typeof req.query.lastEventId === 'string' ? req.query.lastEventId : undefined);

    const clientId = crypto.randomUUID();
    const cleanup = sseBroker.addClient(clientId, res, user, barberId, lastEventId);

    req.on('close', () => {
      cleanup();
    });
  } catch (err) {
    next(err);
  }
});
