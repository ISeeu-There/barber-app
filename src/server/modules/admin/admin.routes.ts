import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../../core/middleware/auth.middleware.ts';
import { validate } from '../../core/middleware/validate.ts';
import { adminService } from './admin.service.ts';
import { auditService } from './audit.service.ts';

export const adminRouter = Router();

// Admin can ONLY create/manage Barbers and Barber Groups (Sessions)
adminRouter.use(authenticate, requireRole('admin'));

const createBarberSchema = z.object({
  name: z.string().trim().min(1, 'Barber name is required').max(100),
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  phone: z.string().trim().max(32).optional(),
  roleTitle: z.string().trim().max(60).optional(),
  chairNumber: z.coerce.number().int().min(1).max(100).optional(),
  maxClientsPerDay: z.coerce.number().int().min(1).max(100).optional(),
  specialties: z.array(z.string().trim().min(1)).optional(),
  bio: z.string().trim().max(400).optional(),
  groupId: z.string().trim().optional(),
});

const barberStatusSchema = z.object({
  isActive: z.boolean(),
});

const createGroupSchema = z.object({
  name: z.string().trim().min(1, 'Barber shop name is required').max(100),
  description: z.string().trim().max(300).optional(),
  wilayaCode: z.string().trim().min(1).max(4).optional(),
  baladia: z.string().trim().min(1).max(100).optional(),
  barberIds: z.array(z.string().trim()).optional(),
});

const updateGroupSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(300).optional(),
  wilayaCode: z.string().trim().min(1).max(4).optional(),
  baladia: z.string().trim().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
  barberIds: z.array(z.string().trim()).optional(),
});

// Barbers management
adminRouter.get('/barbers', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await adminService.listBarbers();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/barbers',
  validate({ body: createBarberSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await adminService.createBarber(req.body, req.authUser!);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/barbers/:barberId/status',
  validate({ body: barberStatusSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await adminService.updateBarberActiveStatus(
        String(req.params.barberId),
        req.body.isActive,
        req.authUser!
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

// Barber Shops (Sessions) management — supports both /shops and legacy /groups routes
for (const basePath of ['/shops', '/groups']) {
  adminRouter.get(basePath, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await adminService.listGroups();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  });

  adminRouter.post(
    basePath,
    validate({ body: createGroupSchema }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const data = await adminService.createGroup(req.body, req.authUser!);
        res.status(201).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    }
  );

  adminRouter.patch(
    `${basePath}/:groupId`,
    validate({ body: updateGroupSchema }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const data = await adminService.updateGroup(
          String(req.params.groupId),
          req.body,
          req.authUser!
        );
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    }
  );

  adminRouter.delete(
    `${basePath}/:groupId`,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const data = await adminService.deleteGroup(String(req.params.groupId), req.authUser!);
        res.json({ success: true, data });
      } catch (err) {
        next(err);
      }
    }
  );
}

adminRouter.get('/audit-logs', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 25;
    const data = await auditService.listLogs(page, limit);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});
