import { Router, Request, Response, NextFunction } from 'express';
import { authenticate, requireRole } from '../../core/middleware/auth.middleware.ts';
import { queueService } from './queue.service.ts';

export const queueRouter = Router();

queueRouter.get(
  '/:appointmentId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await queueService.getClientLiveQueue(
        String(req.params.appointmentId),
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

queueRouter.post(
  '/:appointmentId/check-in',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const doc = await queueService.checkIn(String(req.params.appointmentId), req.authUser!);
      res.json({
        success: true,
        data: {
          appointmentId: doc._id.toString(),
          checkInStatus: doc.checkInStatus,
          checkedInAt: doc.checkedInAt?.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

queueRouter.post(
  '/:appointmentId/notify',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const idempotencyKey = req.get('Idempotency-Key') || undefined;
      const data = await queueService.notifyClient(
        String(req.params.appointmentId),
        req.authUser!,
        idempotencyKey
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

queueRouter.post(
  '/:appointmentId/start',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const doc = await queueService.startService(String(req.params.appointmentId), req.authUser!);
      res.json({
        success: true,
        data: {
          appointmentId: doc._id.toString(),
          queueStatus: doc.queueStatus,
          startedAt: doc.startedAt?.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

queueRouter.post(
  '/:appointmentId/complete',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const doc = await queueService.completeService(
        String(req.params.appointmentId),
        req.authUser!
      );
      res.json({
        success: true,
        data: {
          appointmentId: doc._id.toString(),
          bookingStatus: doc.bookingStatus,
          queueStatus: doc.queueStatus,
          completedAt: doc.completedAt?.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

queueRouter.post(
  '/:appointmentId/skip',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const doc = await queueService.skipClient(String(req.params.appointmentId), req.authUser!);
      res.json({
        success: true,
        data: {
          appointmentId: doc._id.toString(),
          bookingStatus: doc.bookingStatus,
          queueStatus: doc.queueStatus,
          skippedAt: doc.skippedAt?.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);
