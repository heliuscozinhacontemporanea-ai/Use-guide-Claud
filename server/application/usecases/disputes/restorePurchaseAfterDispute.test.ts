import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/payment', () => ({ reopenWonDisputeUseCase: vi.fn() }));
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
vi.mock('../payouts/chargeCancellationPenaltyApplicationUseCase', () => ({
  chargeCancellationPenaltyApplicationUseCase: vi.fn(),
}));

import { restoreDisputedBookingUseCase } from '../../../domain/bookings';
import { getEventOccurrenceByIdUseCase } from '../../../domain/events';
import { type PaymentDispute, reopenWonDisputeUseCase } from '../../../domain/payment';
import { restoreDisputedTicketOrderUseCase, TicketingDomainError } from '../../../domain/ticketing';
import { refundCanceledSlotBookingApplicationUseCase } from '../bookings/refundCanceledSlotBookingApplicationUseCase';
import { chargeCancellationPenaltyApplicationUseCase } from '../payouts/chargeCancellationPenaltyApplicationUseCase';
import { processTicketRefundApplicationUseCase } from '../processTicketRefundApplicationUseCase';
import { restorePurchaseAfterDispute } from './restorePurchaseAfterDispute';

const dispute = (referenceType: string) =>
  ({ paymentIntentId: 'pi_1', referenceType, referenceId: 'ref_1' }) as PaymentDispute;

describe('contestação ganha: como a compra fica (B136)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(restoreDisputedTicketOrderUseCase).mockResolvedValue({
      id: 'ref_1',
      occurrenceId: 'occ_1',
      status: 'paid',
    } as never);
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({ status: 'scheduled' } as never);
  });

  it('ganha no ingresso: o pedido volta a valer, sem reembolso', async () => {
    const restored = await restorePurchaseAfterDispute(dispute('ticket_order'));
    expect(restored).toEqual({ kept: true, penaltyMinor: 0 });
    expect(reopenWonDisputeUseCase).toHaveBeenCalledWith('pi_1');
    expect(restoreDisputedTicketOrderUseCase).toHaveBeenCalledWith('ref_1');
    expect(processTicketRefundApplicationUseCase).not.toHaveBeenCalled();
  });

  it('evento cancelado enquanto o banco decidia: devolve tudo com a chave do cancelamento', async () => {
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({ status: 'canceled' } as never);
    vi.mocked(processTicketRefundApplicationUseCase).mockResolvedValue({} as never);
    await restorePurchaseAfterDispute(dispute('ticket_order'));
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
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({ status: 'canceled' } as never);
    vi.mocked(processTicketRefundApplicationUseCase).mockRejectedValueOnce(
      new TicketingDomainError('REFUND_TICKET_USED', 'usado')
    );
    await expect(restorePurchaseAfterDispute(dispute('ticket_order'))).resolves.toMatchObject({
      kept: false,
    });
    vi.mocked(processTicketRefundApplicationUseCase).mockRejectedValueOnce(new Error('fora do ar'));
    // Quem chama só solta o repasse depois: o dinheiro do comprador precisa estar a caminho.
    await expect(restorePurchaseAfterDispute(dispute('ticket_order'))).rejects.toThrow(
      'fora do ar'
    );
  });

  it.each([
    ['partner', 1],
    ['admin', 0],
  ] as const)(
    'data cancelada (%s) durante a contestação: multa só do proprietário (B145)',
    async (canceledBy, penalties) => {
      const calls: string[] = [];
      vi.mocked(getEventOccurrenceByIdUseCase).mockResolvedValue({
        id: 'occ_1',
        status: 'canceled',
        canceledBy,
      } as never);
      vi.mocked(chargeCancellationPenaltyApplicationUseCase).mockImplementation(async () => {
        calls.push('multa');
        return 3_000;
      });
      vi.mocked(processTicketRefundApplicationUseCase).mockImplementation((async () => {
        calls.push('reembolso');
      }) as never);
      expect(await restorePurchaseAfterDispute(dispute('ticket_order'))).toEqual({
        kept: false,
        penaltyMinor: penalties ? 3_000 : 0,
      });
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
      vi.mocked(restoreDisputedBookingUseCase).mockResolvedValue({
        booking: { id: 'ref_1', slotId: 'slot_1' } as never,
        slotCanceledBy,
      });
      vi.mocked(chargeCancellationPenaltyApplicationUseCase).mockResolvedValue(3_000);
      const restored = await restorePurchaseAfterDispute(dispute('booking'));
      expect(restored).toEqual({ kept: refunds === 0, penaltyMinor: penalties * 3_000 });
      expect(restoreDisputedBookingUseCase).toHaveBeenCalledWith('ref_1');
      expect(refundCanceledSlotBookingApplicationUseCase).toHaveBeenCalledTimes(refunds);
      expect(chargeCancellationPenaltyApplicationUseCase).toHaveBeenCalledTimes(penalties);
    }
  );
});
