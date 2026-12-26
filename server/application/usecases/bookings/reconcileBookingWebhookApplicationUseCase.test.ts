import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/bookings', async () => {
  const { BookingDomainError } = await import('../../../domain/bookings/errors/bookingDomainError');
  return {
    requiresServiceProof: (await import('../../../domain/bookings/utils/serviceProof'))
      .requiresServiceProof,
    bookingServiceEndsAt: (await import('../../../domain/bookings/utils/serviceTime'))
      .bookingServiceEndsAt,
    BookingDomainError,
    confirmBookingPaymentUseCase: vi.fn(),
    getBookingUseCase: vi.fn(),
    markBookingPaymentFailedUseCase: vi.fn().mockResolvedValue(undefined),
    markBookingRefundedUseCase: vi.fn().mockResolvedValue({}),
  };
});
vi.mock('../../../domain/insights', () => ({
  recordPurchaseStepUseCase: vi.fn().mockResolvedValue(true),
}));
vi.mock('../../../domain/notifications', () => ({
  createNotificationUseCase: vi.fn().mockResolvedValue(undefined),
  enqueuePurchaseEmailUseCase: vi.fn().mockResolvedValue(true),
  purchaseEmailId: (...parts: unknown[]) => JSON.stringify(parts),
}));
vi.mock('../refunds/closeRefundRecoveryApplicationUseCase', () => ({
  closeRefundRecoveryApplicationUseCase: vi.fn(),
}));
vi.mock('../refunds/refundRecoveryStarted', () => ({
  refundRecoveryStarted: vi.fn().mockResolvedValue(false),
}));
vi.mock('../refunds/recoverBookingRefundApplicationUseCase', async (original) => ({
  ...(await original<typeof import('../refunds/recoverBookingRefundApplicationUseCase')>()),
  recoverBookingRefundApplicationUseCase: vi.fn(),
}));
vi.mock('../../../domain/payment', async () => ({
  causeOfFailedRefund: (await import('../../../domain/payment/utils/refundRecoveryRules'))
    .causeOfFailedRefund,
  applyPayoutRefundUseCase: vi.fn().mockResolvedValue(null),
  recordSalePayoutUseCase: vi.fn().mockResolvedValue({}),
  getPaymentReferenceUseCase: vi.fn(),
  retrievePaymentIntentUseCase: vi.fn().mockResolvedValue({ paymentMethodType: 'pix' }),
  processProviderRefundUseCase: vi.fn().mockResolvedValue({}),
  updatePaymentTransactionStatusUseCase: vi.fn().mockResolvedValue(undefined),
}));

import {
  BookingDomainError,
  confirmBookingPaymentUseCase,
  getBookingUseCase,
  markBookingRefundedUseCase,
} from '../../../domain/bookings';
import { recordPurchaseStepUseCase } from '../../../domain/insights';
import {
  createNotificationUseCase,
  enqueuePurchaseEmailUseCase,
} from '../../../domain/notifications';
import {
  applyPayoutRefundUseCase,
  processProviderRefundUseCase,
  recordSalePayoutUseCase,
  updatePaymentTransactionStatusUseCase,
} from '../../../domain/payment';
import { reconcileBookingWebhookApplicationUseCase } from './reconcileBookingWebhookApplicationUseCase';

function event(type: string, dataObject: Record<string, unknown>) {
  return { id: 'evt_1', type, created: 0, dataObject };
}

const SUCCEEDED = event('payment_intent.succeeded', {
  id: 'pi_1',
  latest_charge: 'ch_1',
  amount_received: 30000,
  metadata: { referenceType: 'booking', referenceId: 'bk_1', partnerId: 'p1', accountKey: 'key-1' },
});

describe('reconcileBookingWebhookApplicationUseCase', () => {
  beforeEach(() => vi.clearAllMocks());

  it('pagamento aprovado confirma a reserva, registra o repasse e avisa o parceiro', async () => {
    vi.mocked(confirmBookingPaymentUseCase).mockResolvedValue({
      id: 'bk_1',
      guideItemId: 'item-1',
      buyerId: 'b1',
      sellerPartnerId: 'p1',
      kind: 'tour',
      participantsCount: 2,
      totalMinor: 30000,
      serviceFeeMinor: 3800,
      paymentFeeMinor: 357,
      platformFeeMinor: 0,
      offerSnapshot: {
        title: 'Passeio',
        startsAt: '2026-11-10T12:00:00.000Z',
        durationMinutes: 240,
      },
    } as never);
    await expect(reconcileBookingWebhookApplicationUseCase(SUCCEEDED)).resolves.toBe(true);
    expect(confirmBookingPaymentUseCase).toHaveBeenCalledWith('bk_1', {
      paymentIntentId: 'pi_1',
      amountMinor: 30000,
      paymentMethod: 'pix',
    });
    expect(recordPurchaseStepUseCase).toHaveBeenCalledWith({
      itemId: 'item-1',
      itemCollection: 'items',
      purchaseId: 'bk_1',
      step: 'purchase_paid',
    });
    expect(recordSalePayoutUseCase).toHaveBeenCalledWith({
      referenceType: 'booking',
      referenceId: 'bk_1',
      accountKey: 'key-1',
      paymentIntentId: 'pi_1',
      chargeId: 'ch_1',
      grossMinor: 30000,
      buyerFeesMinor: 4157,
      platformFeeMinor: 0,
      serviceStartsAt: expect.any(String),
      timeZone: null,
      units: 2,
      serviceEndsAt: '2026-11-10T16:00:00.000Z',
      title: 'Passeio',
      // D20: o repasse do passeio nasce retido até a prova do serviço.
      holdReasons: ['service_proof'],
    });
    expect(createNotificationUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ recipientUid: 'p1' })
    );
    expect(enqueuePurchaseEmailUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'purchase_confirmed',
        recipientUid: 'b1',
        purchase: { type: 'booking', id: 'bk_1' },
      })
    );
  });

  it('pagamento que não é da reserva é devolvido, com aviso próprio (B149)', async () => {
    vi.mocked(getBookingUseCase).mockResolvedValueOnce({
      id: 'bk_1',
      buyerId: 'b1',
      totalMinor: 30000,
      offerSnapshot: { title: 'Passeio' },
    } as never);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(confirmBookingPaymentUseCase).mockRejectedValue(
      new BookingDomainError('PAYMENT_MISMATCH', 'x')
    );
    await reconcileBookingWebhookApplicationUseCase(SUCCEEDED);
    expect(processProviderRefundUseCase).toHaveBeenCalledTimes(1);
    expect(createNotificationUseCase).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        recipientUid: 'b1',
        type: 'purchase_unmatched_refund',
        params: { offer: 'Passeio', amountMinor: 30000 },
      })
    );
  });

  it('pagamento tardio sem vaga é reembolsado por inteiro, com aviso ao comprador', async () => {
    vi.mocked(getBookingUseCase).mockResolvedValueOnce({
      id: 'bk_1',
      buyerId: 'b1',
      totalMinor: 30000,
      offerSnapshot: { title: 'Passeio' },
    } as never);
    vi.mocked(confirmBookingPaymentUseCase).mockRejectedValue(
      new BookingDomainError('LATE_PAYMENT_REJECTED', 'x')
    );
    await reconcileBookingWebhookApplicationUseCase(SUCCEEDED);
    expect(processProviderRefundUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentIntentId: 'pi_1',
        idempotencyKey: 'refund_late_pi_1',
      })
    );
    expect(updatePaymentTransactionStatusUseCase).toHaveBeenLastCalledWith(
      'pi_1',
      'refund_requested'
    );
    expect(createNotificationUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientUid: 'b1',
        type: 'purchase_late_refund',
        params: { offer: 'Passeio', amountMinor: 30000 },
      })
    );
    expect(recordSalePayoutUseCase).not.toHaveBeenCalled();
  });

  it('erro inesperado sobe para o webhook responder 5xx', async () => {
    vi.mocked(confirmBookingPaymentUseCase).mockRejectedValue(new Error('firestore down'));
    await expect(reconcileBookingWebhookApplicationUseCase(SUCCEEDED)).rejects.toThrow(
      'firestore down'
    );
  });

  it('reembolso pendente não marca a reserva como reembolsada', async () => {
    const pending = event('refund.updated', {
      status: 'pending',
      metadata: { referenceType: 'booking_refund', bookingId: 'bk_1' },
    });
    await expect(reconcileBookingWebhookApplicationUseCase(pending)).resolves.toBe(true);
    expect(markBookingRefundedUseCase).not.toHaveBeenCalled();
  });

  it('reembolso aprovado desconta o repasse e marca só reserva cancelada', async () => {
    const succeeded = event('refund.updated', {
      id: 're_1',
      amount: 15000,
      status: 'succeeded',
      metadata: { referenceType: 'booking_refund', bookingId: 'bk_1' },
    });
    vi.mocked(getBookingUseCase).mockResolvedValue({
      status: 'canceled',
      cancellation: { refundFeesMinor: 2000 },
    } as never);
    await reconcileBookingWebhookApplicationUseCase(succeeded);
    expect(markBookingRefundedUseCase).toHaveBeenCalledWith('bk_1');
    expect(applyPayoutRefundUseCase).toHaveBeenCalledWith({
      referenceType: 'booking',
      referenceId: 'bk_1',
      refundKey: 'booking_bk_1',
      amountMinor: 15000,
      // As taxas que voltam saem da plataforma, não do parceiro (D57).
      buyerFeesMinor: 2000,
    });
    vi.mocked(getBookingUseCase).mockResolvedValue({ status: 'expired' } as never);
    await reconcileBookingWebhookApplicationUseCase(succeeded);
    expect(markBookingRefundedUseCase).toHaveBeenCalledTimes(1);
  });

  it('eventos que não são de reserva seguem para o fluxo de ingressos', async () => {
    await expect(
      reconcileBookingWebhookApplicationUseCase(
        event('payment_intent.succeeded', {
          id: 'pi_2',
          metadata: { referenceType: 'ticket_order' },
        })
      )
    ).resolves.toBe(false);
    await expect(
      reconcileBookingWebhookApplicationUseCase(
        event('refund.updated', { metadata: { refundId: 'r1' } })
      )
    ).resolves.toBe(false);
  });
});
