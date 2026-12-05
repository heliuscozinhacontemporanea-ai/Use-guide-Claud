import {
  type Booking,
  listConfirmedBookingsStartingBetweenUseCase,
} from '../../../domain/bookings';
import { getEventListingByIdUseCase } from '../../../domain/events';
import { type GateStaffMember, listOwnerGateStaffUseCase } from '../../../domain/gateStaff';
import { createNotificationUseCase, type NewNotification } from '../../../domain/notifications';
import { listIssuedTicketsStartingBetweenUseCase } from '../../../domain/ticketing';
import { BRAZIL_TIME_ZONES } from '../../../shared/kernel/timeZones';
import type { EventInfo } from './partnerAgendaGroups';
import {
  entryGateNotices,
  eventGateNotices,
  type GateNotice,
  rentalDayNotices,
  slotSoonNotices,
  staffGateNotice,
} from './partnerDayNotices';
import { daySummaryNotices, tomorrowRange, zonesAtSummaryHour } from './partnerDaySummary';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * Janelas largas de propósito, como nos lembretes do comprador: o job roda a cada 15 min e o
 * `dedupeKey` garante um aviso só, mesmo com rodada perdida ou sobreposta (D41).
 * Horário (passeio, translado) e primeira retirada: 1 h antes. Portaria: 2 h antes de abrir, e ela
 * abre 2 h antes do início.
 */
const SLOT = { from: 15 * MINUTE_MS, to: HOUR_MS };
const GATE = { from: 3 * HOUR_MS, to: 4 * HOUR_MS };
// O dia inteiro de reservas de uma cidade movimentada cabe com folga; acima disso, a conta fica curta.
const BOOKINGS_LIMIT = 2000;

function range(now: Date, window: { from: number; to: number }): [string, string] {
  return [
    new Date(now.getTime() + window.from).toISOString(),
    new Date(now.getTime() + window.to).toISOString(),
  ];
}

function plusDay(fromIso: string): string {
  return new Date(new Date(fromIso).getTime() + DAY_MS).toISOString();
}

async function send(notification: NewNotification): Promise<boolean> {
  return createNotificationUseCase(notification).catch(() => false);
}

async function sendAll(notifications: NewNotification[]): Promise<number> {
  let sent = 0;
  for (const notification of notifications) {
    if (await send(notification)) sent += 1;
  }
  return sent;
}

async function eventInfos(ids: string[]): Promise<Map<string, EventInfo>> {
  const infos = new Map<string, EventInfo>();
  for (const id of new Set(ids)) {
    const event = await getEventListingByIdUseCase(id).catch(() => null);
    if (event) {
      infos.set(id, {
        ownerId: event.ownerId,
        establishmentId: event.establishmentId,
        placeName: event.location?.name,
      });
    }
  }
  return infos;
}

/** Dono e equipe ativa da portaria do evento ou do lugar (C1), cada um com o seu aviso. */
async function sendGateNotices(notices: GateNotice[]): Promise<number> {
  const staffByOwner = new Map<string, GateStaffMember[]>();
  let sent = 0;
  for (const notice of notices) {
    if (await send(notice.owner)) sent += 1;
    const owner = notice.owner.recipientUid;
    if (!staffByOwner.has(owner)) {
      staffByOwner.set(owner, await listOwnerGateStaffUseCase(owner).catch(() => []));
    }
    const staff = (staffByOwner.get(owner) ?? []).filter(
      (member) =>
        member.status === 'active' &&
        member.scope.type === notice.scope.type &&
        member.scope.id === notice.scope.id
    );
    for (const member of staff) {
      if (await send(staffGateNotice(notice, member.staffUid))) sent += 1;
    }
  }
  return sent;
}

async function bookingsOf(kind: Booking['kind'], fromIso: string, toIso: string) {
  return (await listConfirmedBookingsStartingBetweenUseCase(fromIso, toIso, BOOKINGS_LIMIT)).filter(
    (booking) => booking.kind === kind
  );
}

async function sendSummaries(now: Date): Promise<number> {
  const zones = zonesAtSummaryHour(BRAZIL_TIME_ZONES, now);
  if (zones.length === 0) return 0;
  const ranges = zones.map((zone) => tomorrowRange(now, zone));
  const fromIso = ranges.map((r) => r.from).sort()[0] ?? '';
  const toIso =
    ranges
      .map((r) => r.to)
      .sort()
      .at(-1) ?? '';
  const [bookings, tickets] = await Promise.all([
    listConfirmedBookingsStartingBetweenUseCase(fromIso, toIso, BOOKINGS_LIMIT),
    listIssuedTicketsStartingBetweenUseCase(fromIso, toIso),
  ]);
  const events = await eventInfos(tickets.map((ticket) => ticket.eventListingId));
  return sendAll(daySummaryNotices({ bookings, tickets, events, zones, now }));
}

/**
 * Job dos avisos do dia do parceiro (D41): resumo da véspera às 18:00, cada horário de passeio e
 * translado, a primeira retirada de aluguel e a portaria de evento e atração. Só com reserva ou
 * ingresso; chegam sempre (avisos de operação).
 */
export async function sendPartnerDayRemindersApplicationUseCase(now = new Date()): Promise<{
  slots: number;
  rentals: number;
  gates: number;
  summaries: number;
}> {
  const [slotFrom, slotTo] = range(now, SLOT);
  const soon = await listConfirmedBookingsStartingBetweenUseCase(slotFrom, slotTo, BOOKINGS_LIMIT);
  const slots = await sendAll(slotSoonNotices(soon));
  const dueRentals = soon.filter((booking) => booking.kind === 'rental');
  const rentals = dueRentals.length
    ? await sendAll(
        rentalDayNotices(dueRentals, await bookingsOf('rental', slotFrom, plusDay(slotFrom)))
      )
    : 0;

  const [gateFrom, gateTo] = range(now, GATE);
  const dueEntries = await bookingsOf('private_entry', gateFrom, gateTo);
  const entryNotices = dueEntries.length
    ? entryGateNotices(dueEntries, await bookingsOf('private_entry', gateFrom, plusDay(gateFrom)))
    : [];
  const tickets = await listIssuedTicketsStartingBetweenUseCase(gateFrom, gateTo);
  const events = await eventInfos(tickets.map((ticket) => ticket.eventListingId));
  const gates = await sendGateNotices([...entryNotices, ...eventGateNotices(tickets, events)]);

  return { slots, rentals, gates, summaries: await sendSummaries(now) };
}
