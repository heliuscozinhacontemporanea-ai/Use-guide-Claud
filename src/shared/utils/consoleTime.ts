import type { Translate } from '../i18n/translate';
import { formatBusinessDate, formatBusinessDay } from './businessDateTime';
import { isDeviceInOtherZone } from './placeTime';
import { PLATFORM_TIME_ZONE, zonedDayKey } from './timeZones';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Tempo que passou entre dois momentos: "18 min", "3 h" ou "2 dias". */
export function elapsedText(from: string, to: string, t: Translate): string {
  const ms = Math.max(0, Date.parse(to) - Date.parse(from));
  if (ms < HOUR_MS) return t('time.minutes', { count: Math.max(1, Math.round(ms / MINUTE_MS)) });
  if (ms < DAY_MS) return t('time.hours', { count: Math.round(ms / HOUR_MS) });
  return t('time.days', { count: Math.round(ms / DAY_MS) });
}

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
