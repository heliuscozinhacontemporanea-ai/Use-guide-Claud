import { beforeEach, describe, expect, it, vi } from 'vitest';

const events = vi.hoisted(() => ({ listing: vi.fn(), occurrence: vi.fn() }));
vi.mock('../../events', () => ({
  getEventListingByIdUseCase: events.listing,
  getEventOccurrenceByIdUseCase: events.occurrence,
}));

import type { TicketingPort } from '../ports/ticketingPort';
import type { Ticket, TicketOrder } from '../types/ticketingTypes';
import { loadTransferContext, readTransferWindow, transferDeadline } from './transferEligibility';

const STARTS = '2026-12-31T23:00:00.000Z';
const port = { getOrderById: vi.fn().mockResolvedValue(null) } as unknown as TicketingPort;
const ticket = { id: 't1', orderId: 'o1', eventListingId: 'e1', occurrenceId: 'd1' } as Ticket;

describe('prazo da transferência (D54)', () => {
  beforeEach(() => {
    events.listing.mockResolvedValue(null);
  });

  it('vai até o fim das vendas da data', () => {
    expect(transferDeadline({ startsAt: STARTS, salesEndsAt: '2026-12-31T21:00:00.000Z' })).toBe(
      '2026-12-31T21:00:00.000Z'
    );
    expect(transferDeadline({ startsAt: STARTS, salesEndsAt: '2026-12-31T22:30:00.000Z' })).toBe(
      '2026-12-31T22:30:00.000Z'
    );
    expect(transferDeadline({ startsAt: STARTS })).toBe(STARTS);
  });

  it('vendas encerradas dias antes não tiram o direito de quem comprou: até 2 h antes', () => {
    expect(transferDeadline({ startsAt: STARTS, salesEndsAt: '2026-12-28T12:00:00.000Z' })).toBe(
      '2026-12-31T21:00:00.000Z'
    );
  });

  it('aceita 3 h antes do início e recusa depois do prazo', async () => {
    events.occurrence.mockResolvedValue({
      status: 'scheduled',
      startsAt: STARTS,
      salesEndsAt: '2026-12-31T21:00:00.000Z',
    });
    await expect(
      loadTransferContext(port, ticket, Date.parse('2026-12-31T20:00:00.000Z'))
    ).resolves.toEqual({ order: null });
    await expect(
      loadTransferContext(port, ticket, Date.parse('2026-12-31T21:00:00.000Z'))
    ).rejects.toMatchObject({ code: 'TRANSFER_TOO_LATE' });
  });

  it('o atendimento lê o mesmo prazo, e nenhum quando a data foi cancelada', async () => {
    const order = {
      occurrenceId: 'd1',
      salesPolicySnapshot: { allowTicketTransfer: true },
    } as TicketOrder;
    events.occurrence.mockResolvedValue({ status: 'scheduled', startsAt: STARTS });
    expect(await readTransferWindow(order)).toEqual({ allowed: true, until: STARTS });
    events.occurrence.mockResolvedValue({ status: 'canceled', startsAt: STARTS });
    expect(await readTransferWindow(order)).toEqual({ allowed: true, until: null });
  });
});
