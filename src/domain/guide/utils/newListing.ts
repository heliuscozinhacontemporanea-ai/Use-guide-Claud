import type { GuideItem } from '../types/guide';

/** Por quanto tempo o anúncio sem avaliações aparece como "Novo no Use Guide" (2026-11-30). */
export const NEW_LISTING_DAYS = 60;

const DAY_MS = 86_400_000;

/**
 * "Novo no Use Guide" (DESIGN.md §8): sem avaliações e publicado há menos de 60 dias. Sem a data
 * de publicação, não é novo.
 */
export function isNewListing(item: GuideItem, now: Date): boolean {
  if ((item.reviewCount ?? 0) > 0 || !item.publishedAt) return false;
  const published = Date.parse(item.publishedAt);
  return Number.isFinite(published) && now.getTime() - published < NEW_LISTING_DAYS * DAY_MS;
}
