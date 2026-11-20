import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { env } from '../../core/config/env.ts';
import { authenticate } from '../../core/middleware/auth.middleware.ts';
import { authRateLimiter, otpRateLimiter } from '../../core/middleware/security.middleware.ts';
import { validate } from '../../core/middleware/validate.ts';
import { userService } from '../users/user.service.ts';
import { authService } from './auth.service.ts';

export const authRouter = Router();

const REFRESH_COOKIE_NAME = 'barberly_refresh_token';

function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
  });
}

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required').max(100),
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  phone: z.string().trim().max(32).optional(),
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email(),
  code: z.string().trim().regex(/^\d{4}$/, 'OTP code must be 4 digits'),
});

const resendOtpSchema = z.object({
  email: z.string().trim().email(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1, 'Password is required'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});

authRouter.post(
  '/register',
  authRateLimiter,
  validate({ body: registerSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.register(req.body, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      if ('refreshToken' in result && result.refreshToken) {
        setRefreshCookie(res, result.refreshToken);
      }
      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/verify-otp',
  otpRateLimiter,
  validate({ body: verifyOtpSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.verifyOtp(req.body, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      setRefreshCookie(res, result.refreshToken);
      res.json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/resend-otp',
  otpRateLimiter,
  validate({ body: resendOtpSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.resendOtp(req.body.email);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/login',
  authRateLimiter,
  validate({ body: loginSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.login(req.body, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      setRefreshCookie(res, result.refreshToken);
      res.json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/refresh',
  authRateLimiter,
  validate({ body: refreshSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawToken =
        (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ||
        req.body?.refreshToken ||
        '';
      const result = await authService.refresh(rawToken, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      setRefreshCookie(res, result.refreshToken);
      res.json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post('/logout', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawToken =
      (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ||
      req.body?.refreshToken;
    await authService.logout(rawToken);
    clearRefreshCookie(res);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await userService.getProfile(req.authUser!.userId);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});
