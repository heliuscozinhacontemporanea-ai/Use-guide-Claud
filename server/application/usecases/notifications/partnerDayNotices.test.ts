import { describe, expect, it } from 'vitest';
import type { Booking } from '../../../domain/bookings';
import type { Ticket } from '../../../domain/ticketing';
import {
  entryGateNotices,
  eventGateNotices,
  rentalDayNotices,
  slotSoonNotices,
  staffGateNotice,
} from './partnerDayNotices';

const FORTALEZA = { timeZone: 'America/Fortaleza', city: 'Jijoca de Jericoacoara' };

function booking(id: string, over: Partial<Booking> & { startsAt?: string } = {}): Booking {
  const { startsAt = '2026-12-06T11:00:00.000Z', ...rest } = over;
  return {
    id,
    offerId: 'offer-1',
    slotId: 'slot-1',
    guideItemId: 'place-1',
    buyerId: 'comprador',
    sellerPartnerId: 'dono',
    kind: 'tour',
    participantsCount: 2,
    offerSnapshot: {
      title: 'Buggy do Preá',
      startsAt,
      meetingPoint: 'Praça do Preá',
      businessName: 'Buggy do Preá',
      ...FORTALEZA,
    },
    ...rest,
  } as Booking;
}

function ticket(id: string, occurrenceId: string): Ticket {
  return {
    id,
    eventListingId: 'event-1',
    occurrenceId,
    ownerUserId: 'comprador',
    eventSnapshot: {
      title: 'Festa do Branco',
      startsAt: '2026-12-07T02:00:00.000Z',
      endsAt: '2026-12-07T08:00:00.000Z',
      ...FORTALEZA,
    },
  } as Ticket;
}

describe('avisos do dia do parceiro (D41)', () => {
  it('passeio: um aviso por horário com as pessoas, o encontro e o link do horário', () => {
    const notices = slotSoonNotices([
      booking('b1'),
      booking('b2', { participantsCount: 4 }),
      booking('b3', { kind: 'rental', slotId: '' }),
    ]);
    expect(notices).toEqual([
      {
        recipientUid: 'dono',
        type: 'partner_slot_soon',
        params: {
          offer: 'Buggy do Preá',
          startsAt: '2026-12-06T11:00:00.000Z',
          ...FORTALEZA,
          count: 6,
          meetingPoint: 'Praça do Preá',
        },
        link: { screen: 'partner_slot', id: 'slot-1', date: '2026-12-06' },
        dedupeKey: 'partner_slot_soon_slot-1',
      },
    ]);
  });

  it('translado por veículo (sem horário): cada reserva é uma saída e abre as reservas da oferta', () => {
    const [notice] = slotSoonNotices([
      booking('b7', {
        kind: 'transfer',
        slotId: '',
        offerSnapshot: { title: 'Translado', startsAt: '2026-12-06T11:00:00.000Z' } as never,
      }),
    ]);
    expect(notice?.link).toEqual({ screen: 'partner_offer_bookings', id: 'offer-1' });
    expect(notice?.params?.meetingPoint).toBe('');
    expect(notice?.dedupeKey).toBe('partner_slot_soon_booking_b7');
  });

  it('aluguel: um aviso por oferta e dia, com as retiradas que faltam a partir da primeira', () => {
    const due = booking('r1', { kind: 'rental', slotId: '', startsAt: '2026-12-06T12:00:00.000Z' });
    const later = booking('r2', {
      kind: 'rental',
      slotId: '',
      startsAt: '2026-12-06T17:00:00.000Z',
    });
    // 01:00 do dia seguinte em Fortaleza: outro dia, fica de fora.
    const nextDay = booking('r3', {
      kind: 'rental',
      slotId: '',
      startsAt: '2026-12-07T04:00:00.000Z',
    });
    const notices = rentalDayNotices([due], [later, due, nextDay]);
    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatchObject({
      type: 'partner_rental_day',
      params: { count: 2, startsAt: '2026-12-06T12:00:00.000Z' },
      link: { screen: 'partner_offer_bookings', id: 'offer-1' },
      dedupeKey: 'partner_rental_day_offer-1_2026-12-06',
    });
  });

  it('atração: portaria do primeiro horário do dia, com as entradas do dia e o escopo do lugar', () => {
    const first = booking('e1', { kind: 'private_entry', startsAt: '2026-12-06T12:00:00.000Z' });
    const second = booking('e2', {
      kind: 'private_entry',
      slotId: 'slot-2',
      participantsCount: 3,
      startsAt: '2026-12-06T15:00:00.000Z',
    });
    const [notice] = entryGateNotices([first], [second, first]);
    expect(notice?.scope).toEqual({ type: 'place', id: 'place-1' });
    expect(notice?.owner).toMatchObject({
      recipientUid: 'dono',
      type: 'partner_entries_soon',
      params: { count: 5, gateOpensAt: '2026-12-06T10:00:00.000Z' },
      link: { screen: 'partner_gate', id: 'slot:slot-1', date: '2026-12-06' },
    });
  });

  it('evento: um aviso por sessão, para o dono do evento, com a portaria 2 h antes', () => {
    const events = new Map([['event-1', { ownerId: 'produtor' }]]);
    const notices = eventGateNotices(
      [ticket('t1', 'occ-1'), ticket('t2', 'occ-1'), ticket('t3', 'occ-2')],
      events
    );
    expect(notices).toHaveLength(2);
    expect(notices[0]?.owner).toMatchObject({
      recipientUid: 'produtor',
      type: 'partner_gate_soon',
      params: { event: 'Festa do Branco', count: 2, gateOpensAt: '2026-12-07T00:00:00.000Z' },
      // 23:00 de 06/12 em Fortaleza: a Agenda abre no dia do lugar, não no dia em UTC.
      link: { screen: 'partner_gate', id: 'session:occ-1', date: '2026-12-06' },
      dedupeKey: 'partner_gate_soon_produtor_occ-1',
    });
    expect(eventGateNotices([ticket('t1', 'occ-1')], new Map())).toEqual([]);
  });

  it('equipe da portaria: o mesmo aviso, abrindo "Minhas portarias", com chave própria', () => {
    const [notice] = eventGateNotices(
      [ticket('t1', 'occ-1')],
      new Map([['event-1', { ownerId: 'produtor' }]])
    );
    if (!notice) throw new Error('sem aviso');
    expect(staffGateNotice(notice, 'ana')).toMatchObject({
      recipientUid: 'ana',
      type: 'partner_gate_soon',
      link: { screen: 'gate' },
      dedupeKey: 'partner_gate_soon_ana_occ-1',
    });
  });
});
