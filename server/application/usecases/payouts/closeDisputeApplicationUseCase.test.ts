import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/payment', () => ({
  closePayoutDisputeUseCase: vi.fn(),
  getPaymentReferenceUseCase: vi.fn(),
  reopenWonDisputeUseCase: vi.fn(),
}));
vi.mock('../refunds/settleRefundsByDisputeApplicationUseCase', () => ({
  settleRefundsByDisputeApplicationUseCase: vi.fn(),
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
vi.mock('./chargeCancellationPenaltyApplicationUseCase', () => ({
  chargeCancellationPenaltyApplicationUseCase: vi.fn(),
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
import { settleRefundsByDisputeApplicationUseCase } from '../refunds/settleRefundsByDisputeApplicationUseCase';
import { chargeCancellationPenaltyApplicationUseCase } from './chargeCancellationPenaltyApplicationUseCase';
import { closeDisputeApplicationUseCase } from './closeDisputeApplicationUseCase';
import { disputeOutcomeApplicationUseCase } from './disputeOutcomeApplicationUseCase';

const reference = (referenceType: string) =>
  vi.mocked(getPaymentReferenceUseCase).mockResolvedValue({
    referenceType,
    referenceId: 'ref_1',
    status: 'disputed',
    payerUid: 'b1',
    amountMinor: 1000,
  });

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

  it('perdida: a compra segue travada, o reembolso por fazer termina e o repasse é decidido', async () => {
    reference('ticket_order');
    vi.mocked(disputeOutcomeApplicationUseCase).mockResolvedValue('lost_partner_pays');
    await closeDisputeApplicationUseCase('pi_1', 'lost');
    expect(closePayoutDisputeUseCase).toHaveBeenCalledWith('pi_1', 'lost_partner_pays');
    // O desconto entra antes: o repasse é decidido sobre o que sobrou.
    const [settled] = vi.mocked(settleRefundsByDisputeApplicationUseCase).mock.invocationCallOrder;
    const [closed] = vi.mocked(closePayoutDisputeUseCase).mock.invocationCallOrder;
    expect(settled).toBeLessThan(closed ?? 0);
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
    ['partner', 1],
    ['admin', 0],
  ] as const)(
    'data cancelada (%s) durante a contestação: multa só do proprietário (B145)',
    async (canceledBy, penalties) => {
      reference('ticket_order');
      const calls: string[] = [];
      vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({
        id: 'occ_1',
        status: 'canceled',
        canceledBy,
      } as never);
      vi.mocked(chargeCancellationPenaltyApplicationUseCase).mockImplementation(async () => {
        calls.push('multa');
        return 0;
      });
      vi.mocked(processTicketRefundApplicationUseCase).mockImplementation((async () => {
        calls.push('reembolso');
      }) as never);
      await closeDisputeApplicationUseCase('pi_1', 'won');
      expect(chargeCancellationPenaltyApplicationUseCase).toHaveBeenCalledTimes(penalties);
      // A multa é calculada sobre o valor vendido, que o reembolso zera.
      expect(calls).toEqual(penalties ? ['multa', 'reembolso'] : ['reembolso']);
      if (!penalties) return;
      expect(chargeCancellationPenaltyApplicationUseCase).toHaveBeenCalledWith({
        referenceType: 'event_occurrence',
        // Chave da venda: a multa das outras vendas da data já existe com a chave da data.
        referenceId: 'occ_1_ref_1',
        sales: [{ referenceType: 'ticket_order', referenceId: 'ref_1' }],
      });
    }
  );

  it.each([
    [null, 0, 0],
    ['admin', 1, 0],
    ['partner', 1, 1],
  ] as const)(
    'ganha na reserva, horário cancelado por %s',
    async (slotCanceledBy, refunds, penalties) => {
      reference('booking');
      vi.mocked(restoreDisputedBookingUseCase).mockResolvedValue({
        booking: { id: 'ref_1', slotId: 'slot_1' } as never,
        slotCanceledBy,
      });
      await closeDisputeApplicationUseCase('pi_1', 'won');
      expect(restoreDisputedBookingUseCase).toHaveBeenCalledWith('ref_1');
      expect(refundCanceledSlotBookingApplicationUseCase).toHaveBeenCalledTimes(refunds);
      expect(chargeCancellationPenaltyApplicationUseCase).toHaveBeenCalledTimes(penalties);
      expect(closePayoutDisputeUseCase).toHaveBeenCalledWith('pi_1', 'won');
    }
  );
});
