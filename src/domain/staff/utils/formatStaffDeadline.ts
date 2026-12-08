import type { Translate } from '../../../shared/i18n/translate';
import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../../shared/utils/timeZones';
import { formatStaffShortDate } from './staffDates';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Quando um prazo vence (proposta de 24 h, convite de 72 h): "em 40 min", "em 3 h", "amanhã" ou a data,
 * no dia de Brasília (conta da plataforma, AGENTS.md §1). Quem chama trata o prazo que já passou.
 */
export function formatStaffDeadline(
  iso: string,
  t: Translate,
  locale: string,
  now: Date = new Date()
): string {
  const left = Date.parse(iso) - now.getTime();
  if (left < HOUR_MS) return t('time.inMinutes', { count: Math.max(1, Math.ceil(left / 60_000)) });
  if (left < DAY_MS) return t('time.inHours', { count: Math.floor(left / HOUR_MS) });
  const tomorrow = zonedDayKey(new Date(now.getTime() + DAY_MS).toISOString(), PLATFORM_TIME_ZONE);
  if (zonedDayKey(iso, PLATFORM_TIME_ZONE) === tomorrow) return t('time.tomorrow');
  return formatStaffShortDate(iso, locale, now);
}
