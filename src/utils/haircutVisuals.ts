import skinFadeImg from '../assets/images/skin_fade_haircut_1795337143663.jpg';
import classicCutImg from '../assets/images/classic_scissor_cut_1795337145027.jpg';
import hotTowelImg from '../assets/images/hot_towel_shave_1795337145496.jpg';
import { ServiceOption } from '../types/index.ts';

/**
 * Resolves the display image for a haircut card / details hero.
 * Prefers the barber's uploaded optimized imageUrl when present; otherwise
 * maps seeded/default haircuts to bundled high-resolution studio photos.
 */
export function resolveHaircutImage(service: Pick<ServiceOption, 'name' | 'imageUrl'>): string {
  if (service.imageUrl && service.imageUrl.trim().length > 0) {
    return service.imageUrl;
  }

  const normalized = service.name.toLowerCase();
  if (
    normalized.includes('shave') ||
    normalized.includes('towel') ||
    normalized.includes('beard') ||
    normalized.includes('grooming')
  ) {
    return hotTowelImg;
  }
  if (
    normalized.includes('classic') ||
    normalized.includes('gentleman') ||
    normalized.includes('scissor')
  ) {
    return classicCutImg;
  }
  return skinFadeImg;
}
