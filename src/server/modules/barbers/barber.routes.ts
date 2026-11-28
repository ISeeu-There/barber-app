import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../../core/middleware/auth.middleware.ts';
import { validate } from '../../core/middleware/validate.ts';
import { barberService } from './barber.service.ts';
import { appointmentService } from '../appointments/appointment.service.ts';
import { queueService } from '../queue/queue.service.ts';
import { DATE_KEY_REGEX } from '../../core/utils/dateKey.ts';
import { optimizedImageSchema } from '../../core/utils/imageValidation.ts';

export const barbersRouter = Router();

const availabilityQuerySchema = z.object({
  from: z.string().regex(DATE_KEY_REGEX, 'Expected YYYY-MM-DD').optional(),
  days: z.coerce.number().int().min(1).max(60).optional(),
});

const workingDaysSchema = z.object({
  workingDays: z
    .array(
      z.object({
        dayKey: z.enum(['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']),
        name: z.string().trim().min(1),
        enabled: z.boolean(),
        startTime: z.string().min(4).max(8),
        endTime: z.string().min(4).max(8),
      })
    )
    .length(7),
});

const capacitySchema = z.object({
  maxClientsPerDay: z.number().int().min(1).max(100).optional(),
  autoCloseWhenFull: z.boolean().optional(),
  allowWalkIns: z.boolean().optional(),
  queuePolicy: z.enum(['hybrid', 'fifo', 'checked_in_first']).optional(),
  noShowGraceMinutes: z.number().int().min(1).max(120).optional(),
});

const dateOverridesSchema = z.object({
  dateOverrides: z.array(
    z.object({
      dateKey: z.string().regex(DATE_KEY_REGEX),
      isClosed: z.boolean(),
      maxClientsOverride: z.number().int().min(0).max(100).optional(),
      reason: z.string().trim().max(200).optional(),
    })
  ),
});

const createServiceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional(),
  details: z.string().trim().max(800).optional(),
  imageUrl: optimizedImageSchema.optional(),
  durationMinutes: z.number().int().min(5).max(240),
  price: z.number().min(0),
  rating: z.number().min(0).max(5).optional(),
  reviewsCount: z.number().int().min(0).optional(),
  productIds: z.array(z.string().trim().min(1)).optional(),
});

const updateServiceSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(400).optional(),
  details: z.string().trim().max(800).optional(),
  imageUrl: optimizedImageSchema.optional(),
  durationMinutes: z.number().int().min(5).max(240).optional(),
  price: z.number().min(0).optional(),
  rating: z.number().min(0).max(5).optional(),
  reviewsCount: z.number().int().min(0).optional(),
  productIds: z.array(z.string().trim().min(1)).optional(),
  isActive: z.boolean().optional(),
});

const createProductSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional(),
  price: z.number().min(0),
  imageUrl: optimizedImageSchema.optional(),
});

const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(400).optional(),
  price: z.number().min(0).optional(),
  imageUrl: optimizedImageSchema.optional(),
  isActive: z.boolean().optional(),
});

barbersRouter.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await barberService.listBarbers();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

barbersRouter.get(
  '/me/profile',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.getBarberByUserId(req.authUser!.userId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.get('/:barberId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await barberService.getBarberById(String(req.params.barberId));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

barbersRouter.get(
  '/:barberId/availability',
  validate({ query: availabilityQuerySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const from = typeof req.query.from === 'string' ? req.query.from : undefined;
      const days = typeof req.query.days === 'number' ? req.query.days : 30;
      const data = await barberService.getAvailability(String(req.params.barberId), from, days);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.get('/:barberId/services', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await barberService.listServices(String(req.params.barberId), false);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

barbersRouter.post(
  '/:barberId/services',
  authenticate,
  requireRole('barber'),
  validate({ body: createServiceSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.createService(
        String(req.params.barberId),
        req.body,
        req.authUser!
      );
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.patch(
  '/:barberId/services/:serviceId',
  authenticate,
  requireRole('barber'),
  validate({ body: updateServiceSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.updateService(
        String(req.params.barberId),
        String(req.params.serviceId),
        req.body,
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.delete(
  '/:barberId/services/:serviceId',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.deleteService(
        String(req.params.barberId),
        String(req.params.serviceId),
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.get('/:barberId/products', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await barberService.listProducts(String(req.params.barberId), false);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

barbersRouter.post(
  '/:barberId/products',
  authenticate,
  requireRole('barber'),
  validate({ body: createProductSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.createProduct(
        String(req.params.barberId),
        req.body,
        req.authUser!
      );
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.patch(
  '/:barberId/products/:productId',
  authenticate,
  requireRole('barber'),
  validate({ body: updateProductSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.updateProduct(
        String(req.params.barberId),
        String(req.params.productId),
        req.body,
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.delete(
  '/:barberId/products/:productId',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.deleteProduct(
        String(req.params.barberId),
        String(req.params.productId),
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.patch(
  '/:barberId/working-days',
  authenticate,
  requireRole('barber'),
  validate({ body: workingDaysSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.updateWorkingDays(
        String(req.params.barberId),
        req.body.workingDays,
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.patch(
  '/:barberId/capacity',
  authenticate,
  requireRole('barber'),
  validate({ body: capacitySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.updateCapacityConfig(
        String(req.params.barberId),
        req.body,
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

const barberAppointmentsQuerySchema = z.object({
  dateKey: z.string().regex(DATE_KEY_REGEX).optional(),
  bookingStatus: z.enum(['confirmed', 'cancelled', 'completed', 'no_show']).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

barbersRouter.get(
  '/:barberId/appointments',
  authenticate,
  requireRole('barber'),
  validate({ query: barberAppointmentsQuerySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await appointmentService.getBarberAppointments(
        String(req.params.barberId),
        {
          dateKey: typeof req.query.dateKey === 'string' ? req.query.dateKey : undefined,
          bookingStatus: req.query.bookingStatus as
            | 'confirmed'
            | 'cancelled'
            | 'completed'
            | 'no_show'
            | undefined,
          search: typeof req.query.search === 'string' ? req.query.search : undefined,
          page: req.query.page ? Number(req.query.page) : 1,
          limit: req.query.limit ? Number(req.query.limit) : 30,
        },
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.get(
  '/:barberId/queue',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const dateKey = typeof req.query.dateKey === 'string' ? req.query.dateKey : undefined;
      const data = await queueService.getBarberDailyQueue(
        String(req.params.barberId),
        dateKey,
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.post(
  '/:barberId/queue/notify-next',
  authenticate,
  requireRole('barber'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const dateKey = typeof req.body?.dateKey === 'string' ? req.body.dateKey : undefined;
      const data = await queueService.notifyNextEligible(
        String(req.params.barberId),
        dateKey,
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

const resetQueueSchema = z.object({
  dateKey: z.string().regex(DATE_KEY_REGEX).optional(),
  confirmReset: z.literal(true),
  force: z.boolean().optional(),
});

barbersRouter.post(
  '/:barberId/queue/reset',
  authenticate,
  requireRole('barber'),
  validate({ body: resetQueueSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await queueService.resetDailyQueue(
        String(req.params.barberId),
        req.body.dateKey,
        { confirmReset: req.body.confirmReset, force: req.body.force },
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

barbersRouter.put(
  '/:barberId/date-overrides',
  authenticate,
  requireRole('barber'),
  validate({ body: dateOverridesSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await barberService.updateDateOverrides(
        String(req.params.barberId),
        req.body.dateOverrides,
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
