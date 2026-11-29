import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../shared/utils/timeZones';

/** Um ingresso ou reserva pela frente, com o fuso do lugar onde acontece (D28). */
export interface DatedEntry {
  startsAt: string;
  timeZone?: string;
}

/**
 * Acontece hoje no calendário do lugar, e não no do aparelho: quem planeja de Lisboa às 23h vê
 * "hoje" o passeio que ainda é hoje em Jericoacoara (D37).
 */
export function isTodayAtPlace(entry: DatedEntry, now: Date): boolean {
  const timeZone = entry.timeZone ?? PLATFORM_TIME_ZONE;
  return zonedDayKey(entry.startsAt, timeZone) === zonedDayKey(now.toISOString(), timeZone);
}

/** Quantos dos próximos são hoje e quantos ficam para depois, para a linha do atalho. */
export function splitToday(entries: readonly DatedEntry[], now: Date) {
  const today = entries.filter((entry) => isTodayAtPlace(entry, now)).length;
  return { today, later: entries.length - today };
}
