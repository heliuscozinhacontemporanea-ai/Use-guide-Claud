import type { Translate } from '../i18n/translate';
import { formatBusinessDate } from './businessDateTime';
import { placeTimeSuffix } from './placeTime';

interface HeldPurchase {
  expiresAt?: string | null;
  timeZone?: string | null;
  city?: string | null;
}

/** "14:32" na hora do lugar, com o lugar para quem está em outro fuso (D28): até quando dá para pagar. */
export function holdUntil(t: Translate, purchase: HeldPurchase, locale: string): string {
  if (!purchase.expiresAt) return '';
  const place = { timeZone: purchase.timeZone ?? undefined, city: purchase.city ?? undefined };
  const time = formatBusinessDate(
    purchase.expiresAt,
    locale,
    { hour: '2-digit', minute: '2-digit' },
    place.timeZone
  );
  return `${time}${placeTimeSuffix(t, place, purchase.expiresAt)}`;
}
