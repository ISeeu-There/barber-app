import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate } from '../../core/middleware/auth.middleware.ts';
import { validate } from '../../core/middleware/validate.ts';
import { userService } from './user.service.ts';

export const usersRouter = Router();

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().max(32).optional(),
  avatarImage: z.string().max(1_500_000).nullable().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(128),
});

const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

usersRouter.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dto = await userService.getProfile(req.authUser!.userId);
    res.json({ success: true, data: dto });
  } catch (err) {
    next(err);
  }
});

usersRouter.patch(
  '/me',
  authenticate,
  validate({ body: updateProfileSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const dto = await userService.updateProfile(req.authUser!.userId, req.body);
      res.json({ success: true, data: dto });
    } catch (err) {
      next(err);
    }
  }
);

usersRouter.post(
  '/me/password',
  authenticate,
  validate({ body: changePasswordSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await userService.changePassword(
        req.authUser!.userId,
        req.body.currentPassword,
        req.body.newPassword
      );
      res.json({ success: true, message: 'Password updated successfully' });
    } catch (err) {
      next(err);
    }
  }
);

usersRouter.post(
  '/me/push-subscription',
  authenticate,
  validate({ body: pushSubscriptionSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await userService.savePushSubscription(req.authUser!.userId, req.body);
      res.status(201).json({ success: true, message: 'Push subscription registered' });
    } catch (err) {
      next(err);
    }
  }
);
