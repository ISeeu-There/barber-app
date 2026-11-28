import { z } from 'zod';

export const MAX_IMAGE_DATA_URL_LENGTH = 350_000;

export function isValidImagePayload(val: string): boolean {
  if (!val) return true;
  if (val.length > MAX_IMAGE_DATA_URL_LENGTH) return false;
  if (val.startsWith('/assets/')) return true;
  if (val.startsWith('https://') || val.startsWith('http://')) return true;
  return /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/.test(val);
}

export const optimizedImageSchema = z
  .string()
  .trim()
  .max(MAX_IMAGE_DATA_URL_LENGTH, 'Optimized image must be under 260 KB')
  .refine(isValidImagePayload, {
    message: 'Image must be an optimized WebP/JPEG/PNG data URI or HTTPS/local asset URL',
  });
