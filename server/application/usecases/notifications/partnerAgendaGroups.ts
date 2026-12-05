import type { Booking } from '../../../domain/bookings';
import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../../shared/kernel/timeZones';

/** A portaria (evento e atração) abre 2 h antes do início (D20, D27). */
export const GATE_OPENS_BEFORE_MS = 2 * 60 * 60_000;

/** O que o job precisa saber do evento de cada ingresso: dono e estabelecimento. */
export interface EventInfo {
  ownerId: string;
  establishmentId?: string;
  placeName?: string;
}

export function zoneOf(place: { timeZone?: string } | undefined): string {
  return place?.timeZone || PLATFORM_TIME_ZONE;
}

export function bookingDay(booking: Booking): string {
  return zonedDayKey(booking.offerSnapshot.startsAt, zoneOf(booking.offerSnapshot));
}

export function groupBy<T>(items: T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

export function people(bookings: Booking[]): number {
  return bookings.reduce((sum, booking) => sum + booking.participantsCount, 0);
}

export function earliest(bookings: Booking[]): Booking | undefined {
  return [...bookings].sort((a, b) =>
    a.offerSnapshot.startsAt.localeCompare(b.offerSnapshot.startsAt)
  )[0];
}
