import type { Booking } from '../../../domain/bookings';
import type { NewNotification } from '../../../domain/notifications';
import type { Ticket } from '../../../domain/ticketing';
import {
  isoToZonedDateTime,
  zonedDateTimeToIso,
  zonedDayKey,
} from '../../../shared/kernel/timeZones';
import { type EventInfo, zoneOf } from './partnerAgendaGroups';

/** "AAAA-MM-DD" do dia seguinte. */
function nextDayKey(day: string): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, date + 1)).toISOString().slice(0, 10);
}

/** Fusos em que agora são 18:xx: a hora do resumo da véspera (D41). */
export function zonesAtSummaryHour(zones: readonly string[], now: Date, hour = 18): string[] {
  const at = String(hour).padStart(2, '0');
  return zones.filter((zone) => isoToZonedDateTime(now.toISOString(), zone).slice(11, 13) === at);
}

/** Início do dia seguinte e fim dele, na hora do lugar, em ISO UTC: o período do resumo. */
export function tomorrowRange(now: Date, zone: string): { day: string; from: string; to: string } {
  const day = nextDayKey(zonedDayKey(now.toISOString(), zone));
  return {
    day,
    from: zonedDateTimeToIso(`${day}T00:00`, zone),
    to: zonedDateTimeToIso(`${nextDayKey(day)}T00:00`, zone),
  };
}

interface SummaryTotals {
  day: string;
  tours: Set<string>;
  tourPeople: number;
  transfers: Set<string>;
  transferPeople: number;
  rentals: number;
  entries: number;
  events: Set<string>;
  tickets: number;
  places: Map<string, string>;
}

/**
 * Resumo da véspera (D41): um aviso por conta, somando os estabelecimentos, com o que tem reserva ou
 * ingresso no dia seguinte. Entram só os itens dos fusos em que agora é a hora do resumo.
 */
export function daySummaryNotices(input: {
  bookings: Booking[];
  tickets: Ticket[];
  events: Map<string, EventInfo>;
  zones: readonly string[];
  now: Date;
}): NewNotification[] {
  const totals = new Map<string, SummaryTotals>();
  const tomorrowOf = new Map(input.zones.map((zone) => [zone, tomorrowRange(input.now, zone).day]));
  const totalsOf = (owner: string, day: string): SummaryTotals => {
    const current = totals.get(owner);
    if (current) return current;
    const created: SummaryTotals = {
      day,
      tours: new Set(),
      tourPeople: 0,
      transfers: new Set(),
      transferPeople: 0,
      rentals: 0,
      entries: 0,
      events: new Set(),
      tickets: 0,
      places: new Map(),
    };
    totals.set(owner, created);
    return created;
  };
  const tomorrowFor = (place: { timeZone?: string } | undefined, startsAt: string) => {
    const day = tomorrowOf.get(zoneOf(place));
    return day && zonedDayKey(startsAt, zoneOf(place)) === day ? day : null;
  };

  for (const booking of input.bookings) {
    const day = tomorrowFor(booking.offerSnapshot, booking.offerSnapshot.startsAt);
    if (!day) continue;
    const sum = totalsOf(booking.sellerPartnerId, day);
    const departure = booking.slotId || `booking_${booking.id}`;
    if (booking.kind === 'tour') {
      sum.tours.add(departure);
      sum.tourPeople += booking.participantsCount;
    } else if (booking.kind === 'transfer') {
      sum.transfers.add(departure);
      sum.transferPeople += booking.participantsCount;
    } else if (booking.kind === 'rental') {
      sum.rentals += 1;
    } else {
      sum.entries += booking.participantsCount;
    }
    sum.places.set(booking.guideItemId, booking.offerSnapshot.businessName ?? '');
  }
  for (const ticket of input.tickets) {
    const event = input.events.get(ticket.eventListingId);
    const snapshot = ticket.eventSnapshot;
    const day = snapshot ? tomorrowFor(snapshot, snapshot.startsAt) : null;
    if (!event || !day) continue;
    const sum = totalsOf(event.ownerId, day);
    sum.events.add(ticket.occurrenceId);
    sum.tickets += 1;
    sum.places.set(
      event.establishmentId ?? `event_${ticket.eventListingId}`,
      event.placeName ?? ''
    );
  }

  return [...totals].map(([owner, sum]) => ({
    recipientUid: owner,
    type: 'partner_day_summary',
    params: {
      // Um estabelecimento só: o nome no título; vários, a versão sem nome.
      business: sum.places.size === 1 ? ([...sum.places.values()][0] ?? '') : '',
      tours: sum.tours.size,
      tourPeople: sum.tourPeople,
      transfers: sum.transfers.size,
      transferPeople: sum.transferPeople,
      rentals: sum.rentals,
      entries: sum.entries,
      events: sum.events.size,
      tickets: sum.tickets,
    },
    link: { screen: 'partner_agenda', date: sum.day },
    dedupeKey: `partner_day_summary_${owner}_${sum.day}`,
  }));
}
