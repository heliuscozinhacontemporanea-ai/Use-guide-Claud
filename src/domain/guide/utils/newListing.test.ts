import { describe, expect, it } from 'vitest';
import type { GuideItem } from '../types/guide';
import { isNewListing, NEW_LISTING_DAYS } from './newListing';

const NOW = new Date('2026-11-30T12:00:00.000Z');
const item = (extra: Partial<GuideItem>) => ({ id: 'a', category: 'tour', ...extra }) as GuideItem;
const daysBefore = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();

describe('isNewListing (DESIGN.md §8, 2026-11-30)', () => {
  it('sem avaliações e publicado há menos de 60 dias', () => {
    expect(NEW_LISTING_DAYS).toBe(60);
    expect(isNewListing(item({ publishedAt: daysBefore(0) }), NOW)).toBe(true);
    expect(isNewListing(item({ publishedAt: daysBefore(59.9) }), NOW)).toBe(true);
    expect(isNewListing(item({ publishedAt: daysBefore(60) }), NOW)).toBe(false);
  });

  it('com avaliação, sem data ou com data inválida, não é novo', () => {
    expect(isNewListing(item({ publishedAt: daysBefore(1), reviewCount: 1 }), NOW)).toBe(false);
    expect(isNewListing(item({}), NOW)).toBe(false);
    expect(isNewListing(item({ publishedAt: 'ontem' }), NOW)).toBe(false);
  });
});
