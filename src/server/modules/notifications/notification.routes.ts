import { Router, Request, Response, NextFunction } from 'express';
import { env } from '../../core/config/env.ts';
import { authenticate } from '../../core/middleware/auth.middleware.ts';
import { notificationService } from './notification.service.ts';

export const notificationsRouter = Router();

notificationsRouter.get('/vapid-public-key', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      enabled: Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
      publicKey: env.VAPID_PUBLIC_KEY || null,
    },
  });
});

notificationsRouter.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const data = await notificationService.listForUser(req.authUser!.userId, page, limit);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.post(
  '/:id/read',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await notificationService.markAsRead(
        String(req.params.id),
        req.authUser!.userId
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
