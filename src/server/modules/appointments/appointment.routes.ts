import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate } from '../../core/middleware/auth.middleware.ts';
import { validate } from '../../core/middleware/validate.ts';
import { DATE_KEY_REGEX } from '../../core/utils/dateKey.ts';
import { appointmentService } from './appointment.service.ts';

export const appointmentsRouter = Router();

const createBookingSchema = z.object({
  barberId: z.string().trim().min(1, 'Barber selection is required'),
  serviceId: z.string().trim().min(1, 'Service selection is required'),
  productIds: z.array(z.string().trim().min(1)).max(20).optional(),
  dateKey: z.string().regex(DATE_KEY_REGEX, 'dateKey must be YYYY-MM-DD'),
  idempotencyKey: z.string().trim().min(4).max(128).optional(),
});

const myAppointmentsQuerySchema = z.object({
  status: z.enum(['confirmed', 'cancelled', 'completed', 'no_show']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const cancelSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

appointmentsRouter.post(
  '/',
  authenticate,
  validate({ body: createBookingSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const headerIdempotency = req.get('Idempotency-Key');
      const result = await appointmentService.createDailyBooking(
        {
          barberId: req.body.barberId,
          serviceId: req.body.serviceId,
          productIds: req.body.productIds,
          dateKey: req.body.dateKey,
          idempotencyKey: req.body.idempotencyKey || headerIdempotency || undefined,
        },
        req.authUser!
      );

      res.status(result.idempotentReplay ? 200 : 201).json({
        success: true,
        idempotentReplay: result.idempotentReplay,
        data: result.appointment,
      });
    } catch (err) {
      next(err);
    }
  }
);

appointmentsRouter.get(
  '/me',
  authenticate,
  validate({ query: myAppointmentsQuerySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await appointmentService.getMyAppointments(req.authUser!, {
        status: req.query.status as 'confirmed' | 'cancelled' | 'completed' | 'no_show' | undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

appointmentsRouter.get(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await appointmentService.getAppointmentById(
        String(req.params.id),
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

appointmentsRouter.post(
  '/:id/cancel',
  authenticate,
  validate({ body: cancelSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await appointmentService.cancelAppointment(
        String(req.params.id),
        req.authUser!,
        req.body.reason
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
