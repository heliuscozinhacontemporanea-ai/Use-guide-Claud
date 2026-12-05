import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/notifications', () => ({
  createNotificationUseCase: vi.fn().mockResolvedValue(true),
}));
vi.mock('../../../domain/bookings', () => ({
  listConfirmedBookingsStartingBetweenUseCase: vi.fn().mockResolvedValue([]),
}));
vi.mock('../../../domain/ticketing', () => ({
  listIssuedTicketsStartingBetweenUseCase: vi.fn().mockResolvedValue([]),
}));
vi.mock('../../../domain/events', () => ({
  getEventListingByIdUseCase: vi.fn(),
}));
vi.mock('../../../domain/gateStaff', () => ({
  listOwnerGateStaffUseCase: vi.fn().mockResolvedValue([]),
}));

import { listConfirmedBookingsStartingBetweenUseCase } from '../../../domain/bookings';
import { getEventListingByIdUseCase } from '../../../domain/events';
import { listOwnerGateStaffUseCase } from '../../../domain/gateStaff';
import { createNotificationUseCase } from '../../../domain/notifications';
import { listIssuedTicketsStartingBetweenUseCase } from '../../../domain/ticketing';
import { sendPartnerDayRemindersApplicationUseCase } from './sendPartnerDayRemindersApplicationUseCase';

// 10:00 em Fortaleza.
const NOW = new Date('2026-12-06T13:00:00.000Z');
const FORTALEZA = { timeZone: 'America/Fortaleza' };

function sent() {
  return vi.mocked(createNotificationUseCase).mock.calls.map(([notice]) => notice);
}

describe('job dos avisos do dia do parceiro (D41)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(createNotificationUseCase).mockResolvedValue(true);
    vi.mocked(listConfirmedBookingsStartingBetweenUseCase).mockResolvedValue([]);
    vi.mocked(listIssuedTicketsStartingBetweenUseCase).mockResolvedValue([]);
    vi.mocked(listOwnerGateStaffUseCase).mockResolvedValue([]);
  });

  it('horário 1 h antes: busca a janela de 15 min a 1 h e avisa o dono', async () => {
    vi.mocked(listConfirmedBookingsStartingBetweenUseCase).mockImplementation(async (from) =>
      from === '2026-12-06T13:15:00.000Z'
        ? ([
            {
              id: 'b1',
              offerId: 'o1',
              slotId: 's1',
              sellerPartnerId: 'dono',
              kind: 'tour',
              participantsCount: 3,
              offerSnapshot: { title: 'Buggy', startsAt: '2026-12-06T14:00:00.000Z', ...FORTALEZA },
            },
          ] as never)
        : []
    );
    const result = await sendPartnerDayRemindersApplicationUseCase(NOW);
    expect(result).toEqual({ slots: 1, rentals: 0, gates: 0, summaries: 0 });
    expect(sent()[0]).toMatchObject({ recipientUid: 'dono', type: 'partner_slot_soon' });
  });

  it('portaria do evento: dono e só a equipe ativa daquele evento', async () => {
    vi.mocked(listIssuedTicketsStartingBetweenUseCase).mockImplementation(async (from) =>
      from === '2026-12-06T16:00:00.000Z'
        ? ([
            {
              id: 't1',
              eventListingId: 'ev1',
              occurrenceId: 'occ1',
              eventSnapshot: {
                title: 'Festa',
                startsAt: '2026-12-06T16:30:00.000Z',
                endsAt: '',
                ...FORTALEZA,
              },
            },
          ] as never)
        : []
    );
    vi.mocked(getEventListingByIdUseCase).mockResolvedValue({ ownerId: 'produtor' } as never);
    const member = (staffUid: string, status: string, id: string) => ({
      staffUid,
      status,
      scope: { type: 'event', id },
    });
    vi.mocked(listOwnerGateStaffUseCase).mockResolvedValue([
      member('ana', 'active', 'ev1'),
      member('bia', 'invited', 'ev1'),
      member('caio', 'active', 'outro-evento'),
    ] as never);

    const result = await sendPartnerDayRemindersApplicationUseCase(NOW);
    expect(result.gates).toBe(2);
    expect(sent().map((notice) => [notice.recipientUid, notice.link?.screen])).toEqual([
      ['produtor', 'partner_gate'],
      ['ana', 'gate'],
    ]);
    expect(listOwnerGateStaffUseCase).toHaveBeenCalledWith('produtor');
  });

  it('resumo da véspera só às 18:xx da hora do lugar', async () => {
    const booking = {
      id: 'b1',
      offerId: 'o1',
      slotId: 's1',
      guideItemId: 'place',
      sellerPartnerId: 'dono',
      kind: 'tour',
      participantsCount: 2,
      offerSnapshot: { title: 'Buggy', startsAt: '2026-12-07T12:00:00.000Z', ...FORTALEZA },
    };
    vi.mocked(listConfirmedBookingsStartingBetweenUseCase).mockImplementation(async (from) =>
      from === '2026-12-07T03:00:00.000Z' ? ([booking] as never) : []
    );
    expect((await sendPartnerDayRemindersApplicationUseCase(NOW)).summaries).toBe(0);

    // 18:05 em Fortaleza.
    const evening = new Date('2026-12-06T21:05:00.000Z');
    expect((await sendPartnerDayRemindersApplicationUseCase(evening)).summaries).toBe(1);
    expect(sent().at(-1)).toMatchObject({
      recipientUid: 'dono',
      type: 'partner_day_summary',
      link: { screen: 'partner_agenda', date: '2026-12-07' },
    });
  });

  it('aviso que já existe (dedupe) não conta de novo', async () => {
    vi.mocked(createNotificationUseCase).mockResolvedValue(false);
    vi.mocked(listConfirmedBookingsStartingBetweenUseCase).mockResolvedValue([
      {
        id: 'b1',
        slotId: 's1',
        sellerPartnerId: 'dono',
        kind: 'tour',
        participantsCount: 1,
        offerSnapshot: { title: 'Buggy', startsAt: '2026-12-06T14:00:00.000Z' },
      },
    ] as never);
    expect((await sendPartnerDayRemindersApplicationUseCase(NOW)).slots).toBe(0);
  });
});
