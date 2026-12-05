import type { Booking } from '../../../domain/bookings';
import type { GateScope } from '../../../domain/gateStaff';
import type { NewNotification } from '../../../domain/notifications';
import type { Ticket } from '../../../domain/ticketing';
import { placeTimeOf, zonedDayKey } from '../../../shared/kernel/timeZones';
import {
  bookingDay,
  earliest,
  type EventInfo,
  GATE_OPENS_BEFORE_MS,
  groupBy,
  people,
  zoneOf,
} from './partnerAgendaGroups';

/** Aviso da portaria do dono e o escopo para avisar também a equipe convidada pelo @ (D41). */
export interface GateNotice {
  owner: NewNotification;
  scope: GateScope;
  key: string;
}

/** Passeio e translado: um aviso por horário com reserva, 1 h antes (D41). */
export function slotSoonNotices(bookings: Booking[]): NewNotification[] {
  const services = bookings.filter(
    (booking) => booking.kind === 'tour' || booking.kind === 'transfer'
  );
  // Translado por veículo não tem horário (F3b): cada reserva é uma saída.
  const groups = groupBy(services, (booking) => booking.slotId || `booking_${booking.id}`);
  return [...groups].flatMap(([key, group]) => {
    const first = group[0];
    if (!first) return [];
    const snapshot = first.offerSnapshot;
    return [
      {
        recipientUid: first.sellerPartnerId,
        type: 'partner_slot_soon',
        params: {
          offer: snapshot.title,
          startsAt: snapshot.startsAt,
          ...placeTimeOf(snapshot),
          count: people(group),
          meetingPoint: snapshot.meetingPoint ?? '',
        },
        link: first.slotId
          ? { screen: 'partner_slot', id: first.slotId, date: bookingDay(first) }
          : { screen: 'partner_offer_bookings', id: first.offerId },
        dedupeKey: `partner_slot_soon_${key}`,
      },
    ];
  });
}

/**
 * Aluguel: um aviso por oferta e dia, 1 h antes da primeira retirada (D41), com as retiradas que
 * faltam no dia. `dayBookings` são as reservas do resto do dia, a partir do começo da janela.
 */
export function rentalDayNotices(
  windowBookings: Booking[],
  dayBookings: Booking[]
): NewNotification[] {
  const keyOf = (booking: Booking) => `${booking.offerId}_${bookingDay(booking)}`;
  const due = new Set(windowBookings.filter((b) => b.kind === 'rental').map(keyOf));
  const groups = groupBy(
    dayBookings.filter((booking) => booking.kind === 'rental' && due.has(keyOf(booking))),
    keyOf
  );
  return [...groups].flatMap(([key, group]) => {
    const first = earliest(group);
    if (!first) return [];
    return [
      {
        recipientUid: first.sellerPartnerId,
        type: 'partner_rental_day',
        params: {
          offer: first.offerSnapshot.title,
          startsAt: first.offerSnapshot.startsAt,
          ...placeTimeOf(first.offerSnapshot),
          count: group.length,
        },
        link: { screen: 'partner_offer_bookings', id: first.offerId },
        dedupeKey: `partner_rental_day_${key}`,
      },
    ];
  });
}

function gateOpensAt(startsAt: string): string {
  return new Date(new Date(startsAt).getTime() - GATE_OPENS_BEFORE_MS).toISOString();
}

/**
 * Atração com entrada: um aviso por oferta e dia, 2 h antes de a portaria do primeiro horário abrir
 * (D41), com as entradas do resto do dia.
 */
export function entryGateNotices(windowBookings: Booking[], dayBookings: Booking[]): GateNotice[] {
  const keyOf = (booking: Booking) => `${booking.offerId}_${bookingDay(booking)}`;
  const due = new Set(windowBookings.filter((b) => b.kind === 'private_entry').map(keyOf));
  const groups = groupBy(
    dayBookings.filter((booking) => booking.kind === 'private_entry' && due.has(keyOf(booking))),
    keyOf
  );
  return [...groups].flatMap(([key, group]) => {
    const first = earliest(group);
    if (!first) return [];
    const snapshot = first.offerSnapshot;
    return [
      {
        key,
        scope: { type: 'place', id: first.guideItemId },
        owner: {
          recipientUid: first.sellerPartnerId,
          type: 'partner_entries_soon',
          params: {
            offer: snapshot.title,
            startsAt: snapshot.startsAt,
            gateOpensAt: gateOpensAt(snapshot.startsAt),
            ...placeTimeOf(snapshot),
            count: people(group),
          },
          link: { screen: 'partner_gate', id: `slot:${first.slotId}`, date: bookingDay(first) },
          dedupeKey: `partner_entries_soon_${first.sellerPartnerId}_${key}`,
        },
      },
    ];
  });
}

/** Evento: um aviso por sessão com ingresso, 2 h antes de a portaria abrir (D41). */
export function eventGateNotices(tickets: Ticket[], events: Map<string, EventInfo>): GateNotice[] {
  const groups = groupBy(
    tickets.filter((ticket) => ticket.eventSnapshot),
    (ticket) => ticket.occurrenceId
  );
  return [...groups].flatMap(([occurrenceId, group]) => {
    const first = group[0];
    const event = first ? events.get(first.eventListingId) : undefined;
    const snapshot = first?.eventSnapshot;
    if (!first || !event || !snapshot) return [];
    return [
      {
        key: occurrenceId,
        scope: { type: 'event', id: first.eventListingId },
        owner: {
          recipientUid: event.ownerId,
          type: 'partner_gate_soon',
          params: {
            event: snapshot.title,
            startsAt: snapshot.startsAt,
            gateOpensAt: gateOpensAt(snapshot.startsAt),
            ...placeTimeOf(snapshot),
            count: group.length,
          },
          link: {
            screen: 'partner_gate',
            id: `session:${occurrenceId}`,
            date: zonedDayKey(snapshot.startsAt, zoneOf(snapshot)),
          },
          dedupeKey: `partner_gate_soon_${event.ownerId}_${occurrenceId}`,
        },
      },
    ];
  });
}

/** Mesmo aviso da portaria para quem trabalha nela: abre "Minhas portarias" (C1). */
export function staffGateNotice(notice: GateNotice, staffUid: string): NewNotification {
  return {
    ...notice.owner,
    recipientUid: staffUid,
    link: { screen: 'gate' },
    dedupeKey: `${notice.owner.type}_${staffUid}_${notice.key}`,
  };
}
