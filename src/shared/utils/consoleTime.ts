import type { Translate } from '../i18n/translate';
import { formatBusinessDate, formatBusinessDay } from './businessDateTime';
import { isDeviceInOtherZone } from './placeTime';
import { PLATFORM_TIME_ZONE, zonedDayKey } from './timeZones';

const DAY_MS = 86_400_000;

/**
 * "hoje, 09:02", "ontem, 18:40", "amanhã, 09:00" (prazo) ou "3 de dez." na hora de Brasília: o console é conta da plataforma
 * (AGENTS.md §1). Com a hora, indica "(Brasília)" para quem está em outro fuso.
 */
export function formatConsoleWhen(
  iso: string,
  t: Translate,
  locale: string,
  now: Date = new Date()
): string {
  const day = zonedDayKey(iso, PLATFORM_TIME_ZONE);
  const time = formatBusinessDate(iso, locale, { hour: '2-digit', minute: '2-digit' });
  let text: string;
  if (day === zonedDayKey(now.toISOString(), PLATFORM_TIME_ZONE)) {
    text = t('time.todayAt', { time });
  } else if (
    day === zonedDayKey(new Date(now.getTime() - DAY_MS).toISOString(), PLATFORM_TIME_ZONE)
  ) {
    text = t('time.yesterdayAt', { time });
  } else if (
    day === zonedDayKey(new Date(now.getTime() + DAY_MS).toISOString(), PLATFORM_TIME_ZONE)
  ) {
    text = t('time.tomorrowAt', { time });
  } else {
    return formatBusinessDay(iso, locale);
  }
  return isDeviceInOtherZone(undefined, iso) ? `${text} ${t('common.brasilia')}` : text;
}
