import type { Translate } from '../../../shared/i18n/translate';
import { formatBusinessDate } from '../../../shared/utils/businessDateTime';
import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../../shared/utils/timeZones';
import type { StaffReviewItemView } from '../types/staffConsole';
import { formatStaffShortDate } from './staffDates';
import { STAFF_REVIEW_URGENT_DAYS } from './staffReviewCycle';

const DAY_MS = 86_400_000;
/** Até uma semana antes, "termina em 5 dias"; antes disso, a data. */
const DAYS_AS_COUNT = 6;

const capitalize = (text: string, locale: string) =>
  text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/** "Março de 2027": a revisão pelo mês em que abre, no topo da tela (EQ11). */
export function formatReviewMonth(opensAt: string, locale: string): string {
  return capitalize(
    formatBusinessDate(opensAt, locale, { month: 'long', year: 'numeric' }),
    locale
  );
}

/** "março": o mês na linha da Equipe (EQ1). */
export function formatReviewMonthShort(opensAt: string, locale: string): string {
  return formatBusinessDate(opensAt, locale, { month: 'long' });
}

/** "domingo, 14 de mar.": o último dia, em Brasília. A hora (23h59) fica no texto traduzido. */
export function formatReviewCloseDay(closesAt: string, locale: string): string {
  return formatBusinessDate(closesAt, locale, { weekday: 'long', day: 'numeric', month: 'short' });
}

/**
 * "hoje", "amanhã", "em 2 dias" ou "em 14 de mar.": quando a revisão termina, contado em dias de
 * Brasília. `urgent` nos 3 últimos dias, quando o prazo fica destacado (IN0).
 */
export function reviewEndsWhen(
  closesAt: string,
  t: Translate,
  locale: string,
  now: Date = new Date()
): { text: string; urgent: boolean } {
  const days = Math.round(
    (Date.parse(`${zonedDayKey(closesAt, PLATFORM_TIME_ZONE)}T00:00:00Z`) -
      Date.parse(`${zonedDayKey(now.toISOString(), PLATFORM_TIME_ZONE)}T00:00:00Z`)) /
      DAY_MS
  );
  const urgent = days < STAFF_REVIEW_URGENT_DAYS;
  if (days <= 0) return { text: t('review.whenToday'), urgent };
  if (days === 1) return { text: t('time.tomorrow'), urgent };
  if (days <= DAYS_AS_COUNT) return { text: t('time.inDays', { count: days }), urgent };
  return {
    text: t('review.onDate', { date: formatStaffShortDate(closesAt, locale, now) }),
    urgent,
  };
}

/** Quanto falta: as concessões da lista que ninguém manteve. */
export function reviewCounts(items: readonly StaffReviewItemView[]): {
  done: number;
  total: number;
  left: number;
} {
  const done = items.filter((item) => item.kept).length;
  return { done, total: items.length, left: items.length - done };
}
