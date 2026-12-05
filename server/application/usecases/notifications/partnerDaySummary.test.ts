import { describe, expect, it } from 'vitest';
import type { Booking } from '../../../domain/bookings';
import type { Ticket } from '../../../domain/ticketing';
import { daySummaryNotices, tomorrowRange, zonesAtSummaryHour } from './partnerDaySummary';

const ZONES = ['America/Fortaleza', 'America/Manaus', 'America/Noronha'];
// 18:10 em Fortaleza, 17:10 em Manaus e 19:10 em Noronha.
const NOW = new Date('2026-12-05T21:10:00.000Z');

function booking(id: string, kind: Booking['kind'], over: Partial<Booking> = {}): Booking {
  return {
    id,
    offerId: `offer-${kind}`,
    slotId: `slot-${id}`,
    guideItemId: 'place-1',
    sellerPartnerId: 'dono',
    kind,
    participantsCount: 2,
    offerSnapshot: {
      title: 'Oferta',
      startsAt: '2026-12-06T12:00:00.000Z',
      businessName: 'Buggy do Preá',
      timeZone: 'America/Fortaleza',
    },
    ...over,
  } as Booking;
}

describe('resumo da véspera (D41)', () => {
  it('sai às 18:xx na hora de cada lugar', () => {
    expect(zonesAtSummaryHour(ZONES, NOW)).toEqual(['America/Fortaleza']);
    expect(tomorrowRange(NOW, 'America/Fortaleza')).toEqual({
      day: '2026-12-06',
      from: '2026-12-06T03:00:00.000Z',
      to: '2026-12-07T03:00:00.000Z',
    });
  });

  it('um aviso por conta, somando passeios (pessoas), aluguéis, entradas e eventos de amanhã', () => {
    const tickets = ['t1', 't2', 't3'].map(
      (id) =>
        ({
          id,
          eventListingId: 'event-1',
          occurrenceId: 'occ-1',
          eventSnapshot: {
            title: 'Festa',
            startsAt: '2026-12-07T02:00:00.000Z',
            endsAt: '',
            timeZone: 'America/Fortaleza',
          },
        }) as Ticket
    );
    const notices = daySummaryNotices({
      bookings: [
        booking('b1', 'tour'),
        booking('b2', 'tour', { slotId: 'slot-b1', participantsCount: 3 }),
        booking('b3', 'tour'),
        booking('b4', 'rental', { slotId: '' }),
        booking('b5', 'private_entry', { participantsCount: 4 }),
        // Depois de amanhã e em outro fuso: ficam de fora.
        booking('b6', 'tour', {
          offerSnapshot: { title: 'x', startsAt: '2026-12-07T12:00:00.000Z' } as never,
        }),
        booking('b7', 'tour', {
          sellerPartnerId: 'outro',
          offerSnapshot: {
            title: 'x',
            startsAt: '2026-12-06T15:00:00.000Z',
            timeZone: 'America/Manaus',
          } as never,
        }),
      ],
      tickets,
      events: new Map([
        ['event-1', { ownerId: 'dono', establishmentId: 'place-1', placeName: 'Buggy do Preá' }],
      ]),
      zones: ['America/Fortaleza'],
      now: NOW,
    });
    expect(notices).toEqual([
      {
        recipientUid: 'dono',
        type: 'partner_day_summary',
        params: {
          business: 'Buggy do Preá',
          tours: 2,
          tourPeople: 7,
          transfers: 0,
          transferPeople: 0,
          rentals: 1,
          entries: 4,
          events: 1,
          tickets: 3,
        },
        link: { screen: 'partner_agenda', date: '2026-12-06' },
        dedupeKey: 'partner_day_summary_dono_2026-12-06',
      },
    ]);
  });

  it('vários estabelecimentos: sem nome no título; sem nada marcado, nenhum aviso', () => {
    const [notice] = daySummaryNotices({
      bookings: [booking('b1', 'tour'), booking('b2', 'tour', { guideItemId: 'place-2' })],
      tickets: [],
      events: new Map(),
      zones: ['America/Fortaleza'],
      now: NOW,
    });
    expect(notice?.params?.business).toBe('');
    expect(
      daySummaryNotices({
        bookings: [],
        tickets: [],
        events: new Map(),
        zones: ['America/Fortaleza'],
        now: NOW,
      })
    ).toEqual([]);
  });
});
