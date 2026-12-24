import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/payment', () => ({
  closePayoutDisputeUseCase: vi.fn(),
  getPaymentReferenceUseCase: vi.fn(),
  reopenWonDisputeUseCase: vi.fn(),
}));
vi.mock('../../../domain/events', () => ({ getEventOccurrenceByIdUseCase: vi.fn() }));
vi.mock('../../../domain/bookings', () => ({ restoreDisputedBookingUseCase: vi.fn() }));
vi.mock('../../../domain/ticketing', async () => ({
  TicketingDomainError: (await import('../../../domain/ticketing/errors/ticketingDomainError'))
    .TicketingDomainError,
  restoreDisputedTicketOrderUseCase: vi.fn(),
}));
vi.mock('../bookings/refundCanceledSlotBookingApplicationUseCase', () => ({
  refundCanceledSlotBookingApplicationUseCase: vi.fn(),
}));
vi.mock('../processTicketRefundApplicationUseCase', () => ({
  processTicketRefundApplicationUseCase: vi.fn(),
}));
vi.mock('./disputeOutcomeApplicationUseCase', () => ({
  disputeOutcomeApplicationUseCase: vi.fn(),
}));

import { restoreDisputedBookingUseCase } from '../../../domain/bookings';
import { getEventOccurrenceByIdUseCase } from '../../../domain/events';
import {
  closePayoutDisputeUseCase,
  getPaymentReferenceUseCase,
  reopenWonDisputeUseCase,
} from '../../../domain/payment';
import { restoreDisputedTicketOrderUseCase, TicketingDomainError } from '../../../domain/ticketing';
import { refundCanceledSlotBookingApplicationUseCase } from '../bookings/refundCanceledSlotBookingApplicationUseCase';
import { processTicketRefundApplicationUseCase } from '../processTicketRefundApplicationUseCase';
import { closeDisputeApplicationUseCase } from './closeDisputeApplicationUseCase';
import { disputeOutcomeApplicationUseCase } from './disputeOutcomeApplicationUseCase';

const reference = (referenceType: string) =>
  vi
    .mocked(getPaymentReferenceUseCase)
    .mockResolvedValue({ referenceType, referenceId: 'ref_1', status: 'disputed' });

describe('contestação encerrada (B136)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(disputeOutcomeApplicationUseCase).mockResolvedValue('won');
    vi.mocked(restoreDisputedTicketOrderUseCase).mockResolvedValue({
      id: 'ref_1',
      occurrenceId: 'occ_1',
      status: 'paid',
    } as never);
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({ status: 'scheduled' } as never);
  });

  it('perdida: a compra segue travada e só o repasse é decidido', async () => {
    reference('ticket_order');
    vi.mocked(disputeOutcomeApplicationUseCase).mockResolvedValue('lost_partner_pays');
    await closeDisputeApplicationUseCase('pi_1', 'lost');
    expect(closePayoutDisputeUseCase).toHaveBeenCalledWith('pi_1', 'lost_partner_pays');
    expect(reopenWonDisputeUseCase).not.toHaveBeenCalled();
    expect(restoreDisputedTicketOrderUseCase).not.toHaveBeenCalled();
  });

  it('ganha no ingresso: o pedido volta a valer, sem reembolso, e o repasse anda', async () => {
    reference('ticket_order');
    await closeDisputeApplicationUseCase('pi_1', 'won');
    expect(reopenWonDisputeUseCase).toHaveBeenCalledWith('pi_1');
    expect(restoreDisputedTicketOrderUseCase).toHaveBeenCalledWith('ref_1');
    expect(processTicketRefundApplicationUseCase).not.toHaveBeenCalled();
    expect(closePayoutDisputeUseCase).toHaveBeenCalledWith('pi_1', 'won');
  });

  it('evento cancelado enquanto o banco decidia: devolve tudo com a chave do cancelamento', async () => {
    reference('ticket_order');
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({ status: 'canceled' } as never);
    vi.mocked(processTicketRefundApplicationUseCase).mockResolvedValue({} as never);
    await closeDisputeApplicationUseCase('pi_1', 'won');
    expect(processTicketRefundApplicationUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ admin: true }),
      expect.objectContaining({
        orderId: 'ref_1',
        idempotencyKey: 'cancel_occ_occ_1_ord_ref_1',
        isEventCanceledByOrganizer: true,
      })
    );
  });

  it('reembolso: recusa de regra não trava o aviso; falha do Stripe faz ele ser reenviado', async () => {
    reference('ticket_order');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({ status: 'canceled' } as never);
    vi.mocked(processTicketRefundApplicationUseCase).mockRejectedValueOnce(
      new TicketingDomainError('REFUND_TICKET_USED', 'usado')
    );
    await closeDisputeApplicationUseCase('pi_1', 'won');
    expect(closePayoutDisputeUseCase).toHaveBeenCalledTimes(1);
    vi.mocked(processTicketRefundApplicationUseCase).mockRejectedValueOnce(new Error('fora do ar'));
    await expect(closeDisputeApplicationUseCase('pi_1', 'won')).rejects.toThrow('fora do ar');
    // O repasse não é solto enquanto o dinheiro do comprador não estiver a caminho.
    expect(closePayoutDisputeUseCase).toHaveBeenCalledTimes(1);
  });

  it.each([
    [false, 0],
    [true, 1],
  ])('ganha na reserva, horário cancelado = %s', async (slotCanceled, refunds) => {
    reference('booking');
    vi.mocked(restoreDisputedBookingUseCase).mockResolvedValue({
      booking: {} as never,
      slotCanceled,
    });
    await closeDisputeApplicationUseCase('pi_1', 'won');
    expect(restoreDisputedBookingUseCase).toHaveBeenCalledWith('ref_1');
    expect(refundCanceledSlotBookingApplicationUseCase).toHaveBeenCalledTimes(refunds);
    expect(closePayoutDisputeUseCase).toHaveBeenCalledWith('pi_1', 'won');
  });
});
