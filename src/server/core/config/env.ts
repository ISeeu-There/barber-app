import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_URL: z.string().default('http://localhost:3000'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  MONGODB_URI: z.string().optional().default(''),
  DEV_IN_MEMORY_REPLSET: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('barberly_dev_access_secret_do_not_use_in_prod_32chars'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('barberly_dev_refresh_secret_do_not_use_in_prod_32chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  OTP_HMAC_SECRET: z
    .string()
    .min(16)
    .default('barberly_dev_otp_hmac_secret_do_not_use_in_prod_32chars'),
  // TODO: Set ENABLE_REGISTRATION_OTP=true once external SMTP email OTP delivery is configured
  ENABLE_REGISTRATION_OTP: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  EXPOSE_DEV_OTP: z
    .enum(['true', 'false'])
    .optional()
    .default('true')
    .transform((v) => v === 'true'),
  VAPID_PUBLIC_KEY: z.string().optional().default(''),
  VAPID_PRIVATE_KEY: z.string().optional().default(''),
  VAPID_SUBJECT: z.string().optional().default('mailto:support@barberly.app'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[Barberly] Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;

export function assertProductionSecrets(): void {
  if (env.NODE_ENV !== 'production') return;

  if (!env.MONGODB_URI.trim()) {
    throw new Error('FATAL: MONGODB_URI is required in production. In-memory fallback is forbidden.');
  }
  if (env.JWT_ACCESS_SECRET.includes('do_not_use_in_prod')) {
    throw new Error('FATAL: JWT_ACCESS_SECRET must be set to a strong production secret.');
  }
  if (env.JWT_REFRESH_SECRET.includes('do_not_use_in_prod')) {
    throw new Error('FATAL: JWT_REFRESH_SECRET must be set to a strong production secret.');
  }
  if (env.OTP_HMAC_SECRET.includes('do_not_use_in_prod')) {
    throw new Error('FATAL: OTP_HMAC_SECRET must be set to a strong production secret.');
  }
}
