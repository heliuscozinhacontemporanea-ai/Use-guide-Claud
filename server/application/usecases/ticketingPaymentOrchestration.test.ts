import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../domain/events', () => ({ getEventListingByIdUseCase: vi.fn() }));
vi.mock('../../domain/notifications', () => ({
  createNotificationUseCase: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('./activatePaidPlanApplicationUseCase', () => ({
  activatePaidPlanApplicationUseCase: vi.fn(),
}));
vi.mock('./refunds/closeRefundRecoveryApplicationUseCase', () => ({
  closeRefundRecoveryApplicationUseCase: vi.fn(),
}));
vi.mock('./refunds/refundRecoveryStarted', () => ({
  refundRecoveryStarted: vi.fn().mockResolvedValue(false),
}));
vi.mock('./refunds/recoverTicketRefundApplicationUseCase', async (original) => ({
  ...(await original<typeof import('./refunds/recoverTicketRefundApplicationUseCase')>()),
  recoverTicketRefundApplicationUseCase: vi.fn(),
}));
vi.mock('./refunds/recoverLatePaymentApplicationUseCase', async (original) => ({
  ...(await original<typeof import('./refunds/recoverLatePaymentApplicationUseCase')>()),
  recoverLatePaymentApplicationUseCase: vi.fn(),
}));
vi.mock('./refunds/recoverClaimRefundApplicationUseCase', () => ({
  recoverClaimRefundApplicationUseCase: vi.fn(),
}));
vi.mock('./refunds/settleRefundsByDisputeApplicationUseCase', () => ({
  settleRefundsByDisputeApplicationUseCase: vi.fn(),
}));
vi.mock('../../domain/payment', async () => ({
  causeOfFailedRefund: (await import('../../domain/payment/utils/refundRecoveryRules'))
    .causeOfFailedRefund,
  applyPayoutRefundUseCase: vi.fn(),
  closePayoutDisputeUseCase: vi.fn(),
  holdPayoutForDisputeUseCase: vi.fn(),
  markAccountDebtPaidUseCase: vi.fn(),
  completeSaleClaimRefundUseCase: vi.fn(),
  recordSalePayoutUseCase: vi.fn(),
  createPaymentForTicketOrderUseCase: vi.fn(),
  getPaymentReferenceUseCase: vi.fn().mockResolvedValue(null),
  PaymentDomainError: class extends Error {},
  processProviderRefundUseCase: vi.fn(),
  reopenWonDisputeUseCase: vi.fn(),
  retrievePaymentIntentUseCase: vi.fn().mockResolvedValue({ paymentMethodType: 'card' }),
  syncConnectedAccountFromWebhookUseCase: vi.fn(),
  updatePaymentTransactionStatusUseCase: vi.fn(),
}));
vi.mock('../../domain/ticketing', async () => ({
  TicketingDomainError: (await import('../../domain/ticketing/errors/ticketingDomainError'))
    .TicketingDomainError,
  confirmTicketOrderPaymentUseCase: vi.fn(),
  finalizeTicketRefundStatusUseCase: vi.fn(),
  getTicketOrderUseCase: vi.fn(),
  hasCheckedInTicketForOrderUseCase: vi.fn(),
  markTicketOrderDisputedUseCase: vi.fn(),
  markTicketOrderPaymentFailedUseCase: vi.fn(),
  requestTicketRefundUseCase: vi.fn(),
  restoreDisputedTicketOrderUseCase: vi.fn(),
}));

import { createNotificationUseCase } from '../../domain/notifications';
import {
  applyPayoutRefundUseCase,
  closePayoutDisputeUseCase,
  completeSaleClaimRefundUseCase,
  getPaymentReferenceUseCase,
  holdPayoutForDisputeUseCase,
  markAccountDebtPaidUseCase,
  processProviderRefundUseCase,
  recordSalePayoutUseCase,
  updatePaymentTransactionStatusUseCase,
  retrievePaymentIntentUseCase,
} from '../../domain/payment';
import {
  confirmTicketOrderPaymentUseCase,
  finalizeTicketRefundStatusUseCase,
  getTicketOrderUseCase,
  hasCheckedInTicketForOrderUseCase,
  markTicketOrderDisputedUseCase,
  markTicketOrderPaymentFailedUseCase,
  type Refund,
  requestTicketRefundUseCase,
  TicketingDomainError,
  type TicketOrder,
} from '../../domain/ticketing';
import { processTicketRefundApplicationUseCase } from './processTicketRefundApplicationUseCase';
import { reconcileStripeWebhookEventApplicationUseCase } from './reconcileStripeWebhookEventApplicationUseCase';
import { recoverLatePaymentApplicationUseCase } from './refunds/recoverLatePaymentApplicationUseCase';
import { recoverTicketRefundApplicationUseCase } from './refunds/recoverTicketRefundApplicationUseCase';
import { refundRecoveryStarted } from './refunds/refundRecoveryStarted';

describe('ticketingPaymentOrchestrationUseCases — refunds', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('repassa metadata.refundId e orderId ao provedor ao criar reembolso', async () => {
    vi.mocked(requestTicketRefundUseCase).mockResolvedValue({
      refund: {
        id: 'ref_1',
        orderId: 'ord_1',
        amountMinor: 5000,
        status: 'pending_provider',
      } as Refund,
      isReplay: false,
      order: { id: 'ord_1', paymentIntentId: 'pi_1' } as TicketOrder,
    });
    vi.mocked(processProviderRefundUseCase).mockResolvedValue({
      providerRefundId: 're_stripe_1',
      status: 'pending',
    });
    vi.mocked(finalizeTicketRefundStatusUseCase).mockResolvedValue({
      id: 'ref_1',
      status: 'pending_provider',
    } as Refund);

    await processTicketRefundApplicationUseCase(
      { uid: 'u1' },
      { orderId: 'ord_1', reason: 'desistencia', idempotencyKey: 'idem_1' }
    );

    expect(processProviderRefundUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentIntentId: 'pi_1',
        amountMinor: 5000,
        metadata: { refundId: 'ref_1', orderId: 'ord_1', referenceType: 'ticket_refund' },
      })
    );
  });

  it('refund.updated com status pending não chama finalizeTicketRefundStatusUseCase', async () => {
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_1',
      type: 'refund.updated',
      created: 1,
      dataObject: { id: 're_1', status: 'pending', metadata: { refundId: 'ref_1' } },
    });
    expect(finalizeTicketRefundStatusUseCase).not.toHaveBeenCalled();
  });

  it('refund.updated com status succeeded aprova o reembolso e desconta o repasse', async () => {
    vi.mocked(finalizeTicketRefundStatusUseCase).mockResolvedValue({
      id: 'ref_1',
      orderId: 'ord_1',
      amountMinor: 5300,
      serviceFeeMinor: 300,
      status: 'approved',
    } as Refund);
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_2',
      type: 'refund.updated',
      created: 1,
      dataObject: { id: 're_1', status: 'succeeded', metadata: { refundId: 'ref_1' } },
    });
    expect(finalizeTicketRefundStatusUseCase).toHaveBeenCalledWith('ref_1', 'approved', 're_1');
    expect(applyPayoutRefundUseCase).toHaveBeenCalledWith({
      referenceType: 'ticket_order',
      referenceId: 'ord_1',
      refundKey: 'ref_1',
      amountMinor: 5300,
      serviceFeeMinor: 300,
    });
  });

  it('refund.updated com status failed marca como failed', async () => {
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_3',
      type: 'refund.updated',
      created: 1,
      dataObject: { id: 're_1', status: 'failed', metadata: { refundId: 'ref_1' } },
    });
    expect(finalizeTicketRefundStatusUseCase).toHaveBeenCalledWith('ref_1', 'failed', 're_1');
  });

  const requested = (requestedBy: string) => {
    vi.mocked(requestTicketRefundUseCase).mockResolvedValue({
      refund: { id: 'ref_1', orderId: 'ord_1', amountMinor: 5000, requestedBy } as Refund,
      isReplay: false,
      order: { id: 'ord_1', paymentIntentId: 'pi_1' } as TicketOrder,
    });
    vi.mocked(finalizeTicketRefundStatusUseCase).mockResolvedValue({ id: 'ref_1' } as Refund);
    vi.mocked(processProviderRefundUseCase).mockRejectedValueOnce(new Error('stripe fora'));
    return processTicketRefundApplicationUseCase(
      { uid: 'u1' },
      { orderId: 'ord_1', reason: 'x', idempotencyKey: 'idem_1' }
    );
  };

  it('sem resposta do Stripe no pedido do comprador: os ingressos voltam a valer', async () => {
    await expect(requested('buyer')).rejects.toThrow('stripe fora');
    expect(finalizeTicketRefundStatusUseCase).toHaveBeenCalledWith('ref_1', 'failed', undefined, {
      returnTickets: true,
    });
    expect(recoverTicketRefundApplicationUseCase).not.toHaveBeenCalled();
  });

  it('sem resposta do Stripe no cancelamento: a equipe termina a devolução (D56)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await requested('organizer');
    expect(finalizeTicketRefundStatusUseCase).toHaveBeenCalledWith('ref_1', 'failed');
    expect(recoverTicketRefundApplicationUseCase).toHaveBeenCalledWith(
      { id: 'ref_1' },
      expect.objectContaining({ cause: 'provider', providerRefundId: null })
    );
  });

  it('já com o Financeiro, repetir o cancelamento não pede outro reembolso', async () => {
    vi.mocked(requestTicketRefundUseCase).mockResolvedValue({
      refund: { id: 'ref_1', orderId: 'ord_1', status: 'failed' } as Refund,
      isReplay: true,
      order: { id: 'ord_1', paymentIntentId: 'pi_1' } as TicketOrder,
    });
    vi.mocked(refundRecoveryStarted).mockResolvedValueOnce(true);
    await processTicketRefundApplicationUseCase(
      { uid: 'u1' },
      { orderId: 'ord_1', reason: 'x', idempotencyKey: 'idem_1' }
    );
    expect(processProviderRefundUseCase).not.toHaveBeenCalled();
  });

  it('charge.refunded com refunded=true atualiza transação para refunded', async () => {
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_4',
      type: 'charge.refunded',
      created: 1,
      dataObject: {
        id: 'ch_1',
        payment_intent: 'pi_1',
        refunded: true,
      },
    });
    expect(updatePaymentTransactionStatusUseCase).toHaveBeenCalledWith('pi_1', 'refunded');
  });
});

describe('ticketingPaymentOrchestrationUseCases — repasse (D14)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('pagamento confirmado registra o repasse com a conta do CNPJ e a cobrança de origem', async () => {
    vi.mocked(confirmTicketOrderPaymentUseCase).mockResolvedValue({
      order: {
        id: 'ord_1',
        totalMinor: 10600,
        serviceFeeMinor: 600,
        platformFeeMinor: 1000,
        eventSnapshot: {
          title: 'Show',
          startsAt: '2026-12-20T22:00:00.000Z',
          endsAt: '2026-12-21T03:00:00.000Z',
        },
      } as TicketOrder,
      tickets: [],
      alreadyPaid: true,
    });
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_pi',
      type: 'payment_intent.succeeded',
      created: 1,
      dataObject: {
        id: 'pi_1',
        latest_charge: 'ch_1',
        metadata: { referenceType: 'ticket_order', referenceId: 'ord_1', accountKey: 'key-1' },
      },
    });
    expect(recordSalePayoutUseCase).toHaveBeenCalledWith({
      referenceType: 'ticket_order',
      referenceId: 'ord_1',
      accountKey: 'key-1',
      paymentIntentId: 'pi_1',
      chargeId: 'ch_1',
      grossMinor: 10600,
      serviceFeeMinor: 600,
      platformFeeMinor: 1000,
      serviceEndsAt: '2026-12-21T03:00:00.000Z',
      title: 'Show',
    });
  });

  it('pagamento confirmado grava o meio (Pix) no pedido; sem resposta do Stripe confirma igual', async () => {
    vi.mocked(confirmTicketOrderPaymentUseCase).mockResolvedValue({
      order: {
        id: 'ord_1',
        totalMinor: 100,
        serviceFeeMinor: 0,
        platformFeeMinor: 0,
      } as TicketOrder,
      tickets: [],
      alreadyPaid: true,
    });
    const event = {
      id: 'evt_pix',
      type: 'payment_intent.succeeded',
      created: 1,
      dataObject: {
        id: 'pi_1',
        latest_charge: 'ch_1',
        metadata: { referenceType: 'ticket_order', referenceId: 'ord_1', accountKey: 'key-1' },
      },
    };
    vi.mocked(retrievePaymentIntentUseCase).mockResolvedValueOnce({
      paymentMethodType: 'pix',
    } as never);
    await reconcileStripeWebhookEventApplicationUseCase(event);
    expect(confirmTicketOrderPaymentUseCase).toHaveBeenLastCalledWith(
      expect.objectContaining({ orderId: 'ord_1', paymentMethod: 'pix' })
    );

    vi.mocked(retrievePaymentIntentUseCase).mockRejectedValueOnce(new Error('stripe fora'));
    await reconcileStripeWebhookEventApplicationUseCase({ ...event, id: 'evt_pix_2' });
    expect(confirmTicketOrderPaymentUseCase).toHaveBeenLastCalledWith(
      expect.objectContaining({ orderId: 'ord_1', paymentMethod: undefined })
    );
  });

  it('pagamento de dívida do parceiro quita a dívida, sem tocar em pedido (D16)', async () => {
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_debt',
      type: 'payment_intent.succeeded',
      created: 1,
      dataObject: {
        id: 'pi_debt',
        metadata: { referenceType: 'account_debt', referenceId: 'debt_x' },
      },
    });
    expect(markAccountDebtPaidUseCase).toHaveBeenCalledWith('debt_x', 'pi_debt');
    expect(confirmTicketOrderPaymentUseCase).not.toHaveBeenCalled();
  });

  it('reembolso de reclamação vai para a reclamação, não para o pedido (D16)', async () => {
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_claim',
      type: 'refund.updated',
      created: 1,
      dataObject: {
        id: 're_1',
        status: 'succeeded',
        metadata: { referenceType: 'claim_refund', claimId: 'claim_x' },
      },
    });
    expect(completeSaleClaimRefundUseCase).toHaveBeenCalledWith('claim_x', 're_1');
    expect(finalizeTicketRefundStatusUseCase).not.toHaveBeenCalled();
  });

  it('contestação perdida: com check-in a plataforma arca, sem check-in o CNPJ paga (D16)', async () => {
    vi.mocked(getPaymentReferenceUseCase).mockResolvedValue({
      referenceType: 'ticket_order',
      referenceId: 'ord_1',
    } as never);
    for (const [checkedIn, outcome] of [
      [true, 'lost_platform_absorbs'],
      [false, 'lost_partner_pays'],
    ] as const) {
      vi.mocked(hasCheckedInTicketForOrderUseCase).mockResolvedValue(checkedIn);
      await reconcileStripeWebhookEventApplicationUseCase({
        id: `evt_lost_${checkedIn}`,
        type: 'charge.dispute.closed',
        created: 1,
        dataObject: { payment_intent: 'pi_1', status: 'lost' },
      });
      expect(closePayoutDisputeUseCase).toHaveBeenLastCalledWith('pi_1', outcome);
    }
    vi.mocked(getPaymentReferenceUseCase).mockResolvedValue(null);
  });

  it('contestação segura o repasse; encerrada ganha ou perdida avisa o repasse', async () => {
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_d1',
      type: 'charge.dispute.created',
      created: 1,
      dataObject: { payment_intent: 'pi_1', metadata: {} },
    });
    expect(holdPayoutForDisputeUseCase).toHaveBeenCalledWith('pi_1');
    for (const [status, won] of [
      ['won', 'won'],
      ['warning_closed', 'won'],
      ['lost', 'lost_partner_pays'],
    ] as const) {
      await reconcileStripeWebhookEventApplicationUseCase({
        id: `evt_${status}`,
        type: 'charge.dispute.closed',
        created: 1,
        dataObject: { payment_intent: 'pi_1', status },
      });
      expect(closePayoutDisputeUseCase).toHaveBeenLastCalledWith('pi_1', won);
    }
  });
});

describe('ticketingPaymentOrchestrationUseCases — pagamento que falha ou atrasa (D52)', () => {
  const intentEvent = (type: string, over: Record<string, unknown> = {}) => ({
    id: `evt_${type}`,
    type,
    created: 1,
    dataObject: {
      id: 'pi_1',
      amount_received: 11000,
      latest_charge: 'ch_1',
      metadata: {
        referenceType: 'ticket_order',
        referenceId: 'ord_1',
        partnerId: 'p1',
        accountKey: 'key-1',
      },
      ...over,
    },
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getTicketOrderUseCase).mockResolvedValue({
      order: { id: 'ord_1', buyerId: 'b1', totalMinor: 11000, eventSnapshot: { title: 'Luau' } },
      tickets: [],
    } as never);
  });

  it('confirma com o valor recebido e avisa quem comprou e quem vende, mesmo se o app confirmou antes', async () => {
    vi.mocked(confirmTicketOrderPaymentUseCase).mockResolvedValue({
      order: { id: 'ord_1', buyerId: 'b1', totalMinor: 11000 } as TicketOrder,
      tickets: [{}, {}] as never,
      alreadyPaid: true,
    });
    await reconcileStripeWebhookEventApplicationUseCase(intentEvent('payment_intent.succeeded'));
    expect(confirmTicketOrderPaymentUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ paymentIntentId: 'pi_1', amountMinor: 11000 })
    );
    const sent = vi
      .mocked(createNotificationUseCase)
      .mock.calls.map(([input]) => [input.type, input.recipientUid, input.dedupeKey]);
    expect(sent).toEqual([
      ['purchase_ticket_paid', 'b1', 'purchase_ticket_paid_ord_1'],
      ['sale_ticket', 'p1', 'sale_ticket_ord_1'],
    ]);
  });

  it('pagamento depois do prazo e sem lugar: devolve tudo, marca a devolução e avisa', async () => {
    vi.mocked(confirmTicketOrderPaymentUseCase).mockRejectedValueOnce(
      new TicketingDomainError('LATE_PAYMENT_REJECTED', 'x')
    );
    await reconcileStripeWebhookEventApplicationUseCase(intentEvent('payment_intent.succeeded'));
    expect(processProviderRefundUseCase).toHaveBeenCalledWith({
      paymentIntentId: 'pi_1',
      idempotencyKey: 'refund_late_pi_1',
      metadata: { referenceType: 'ticket_late_refund', orderId: 'ord_1' },
    });
    expect(updatePaymentTransactionStatusUseCase).toHaveBeenLastCalledWith(
      'pi_1',
      'refund_requested'
    );
    expect(createNotificationUseCase).toHaveBeenCalledTimes(1);
    expect(createNotificationUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientUid: 'b1',
        type: 'purchase_late_refund',
        params: { offer: 'Luau', amountMinor: 11000 },
      })
    );
    expect(recordSalePayoutUseCase).not.toHaveBeenCalled();
  });

  it('se o Stripe não aceitar a devolução, o evento falha e volta; nada é prometido ao comprador', async () => {
    vi.mocked(confirmTicketOrderPaymentUseCase).mockRejectedValueOnce(
      new TicketingDomainError('LATE_PAYMENT_REJECTED', 'x')
    );
    vi.mocked(processProviderRefundUseCase).mockRejectedValueOnce(new Error('stripe fora'));
    await expect(
      reconcileStripeWebhookEventApplicationUseCase(intentEvent('payment_intent.succeeded'))
    ).rejects.toThrow('stripe fora');
    expect(updatePaymentTransactionStatusUseCase).not.toHaveBeenCalledWith(
      'pi_1',
      'refund_requested'
    );
    expect(createNotificationUseCase).not.toHaveBeenCalled();
  });

  it('pagamento que não é do pedido é devolvido, sem aviso de prazo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(confirmTicketOrderPaymentUseCase).mockRejectedValueOnce(
      new TicketingDomainError('PAYMENT_MISMATCH', 'x')
    );
    await reconcileStripeWebhookEventApplicationUseCase(intentEvent('payment_intent.succeeded'));
    expect(processProviderRefundUseCase).toHaveBeenCalledTimes(1);
    expect(createNotificationUseCase).not.toHaveBeenCalled();
  });

  it('recusa do banco muda o pedido, mas não manda aviso (B124)', async () => {
    await reconcileStripeWebhookEventApplicationUseCase(
      intentEvent('payment_intent.payment_failed')
    );
    expect(updatePaymentTransactionStatusUseCase).toHaveBeenCalledWith('pi_1', 'failed');
    expect(markTicketOrderPaymentFailedUseCase).toHaveBeenCalledWith('ord_1');
    expect(createNotificationUseCase).not.toHaveBeenCalled();
  });

  it('a contestação acha o pedido pelo pagamento: o Stripe não manda o pedido no evento (B126)', async () => {
    vi.mocked(getPaymentReferenceUseCase).mockResolvedValue({
      referenceType: 'ticket_order',
      referenceId: 'ord_1',
      status: 'succeeded',
      payerUid: 'b1',
      amountMinor: 11000,
    });
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_dispute',
      type: 'charge.dispute.created',
      created: 1,
      dataObject: { payment_intent: 'pi_1' },
    });
    expect(markTicketOrderDisputedUseCase).toHaveBeenCalledWith('ord_1');
    expect(holdPayoutForDisputeUseCase).toHaveBeenCalledWith('pi_1');
    vi.mocked(getPaymentReferenceUseCase).mockResolvedValue(null);
  });

  it('a devolução atrasada que falha não mexe no pedido e vai para a equipe (D56)', async () => {
    await reconcileStripeWebhookEventApplicationUseCase({
      id: 'evt_late_failed',
      type: 'refund.updated',
      created: 1,
      dataObject: {
        id: 're_1',
        status: 'failed',
        failure_reason: 'expired_or_canceled_card',
        failure_balance_transaction: 'txn_1',
        payment_intent: 'pi_1',
        metadata: { referenceType: 'ticket_late_refund', orderId: 'ord_1' },
      },
    });
    expect(finalizeTicketRefundStatusUseCase).not.toHaveBeenCalled();
    expect(recoverLatePaymentApplicationUseCase).toHaveBeenCalledWith(
      { type: 'ticket_order', id: 'ord_1' },
      'pi_1',
      {
        cause: 'bank',
        failureReason: 'expired_or_canceled_card',
        returnedToBalance: true,
        providerRefundId: 're_1',
      }
    );
  });
});
