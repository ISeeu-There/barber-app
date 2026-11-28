import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validate } from '../../core/middleware/validate.ts';
import { DATE_KEY_REGEX } from '../../core/utils/dateKey.ts';
import { shopService } from './shop.service.ts';

export const shopsRouter = Router();

const listShopsQuerySchema = z.object({
  wilayaCode: z.string().trim().max(4).optional(),
  baladia: z.string().trim().max(100).optional(),
});

const availabilityQuerySchema = z.object({
  from: z.string().regex(DATE_KEY_REGEX, 'Expected YYYY-MM-DD').optional(),
  days: z.coerce.number().int().min(1).max(60).optional(),
});

shopsRouter.get(
  '/',
  validate({ query: listShopsQuerySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await shopService.listPublicShops({
        wilayaCode: typeof req.query.wilayaCode === 'string' ? req.query.wilayaCode : undefined,
        baladia: typeof req.query.baladia === 'string' ? req.query.baladia : undefined,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

shopsRouter.get(
  '/:shopId/availability',
  validate({ query: availabilityQuerySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const from = typeof req.query.from === 'string' ? req.query.from : undefined;
      const days = typeof req.query.days === 'number' ? req.query.days : 35;
      const data = await shopService.getShopAvailability(String(req.params.shopId), from, days);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);
