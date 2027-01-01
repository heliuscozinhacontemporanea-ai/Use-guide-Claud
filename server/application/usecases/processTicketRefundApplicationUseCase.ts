import { processProviderRefundUseCase, type RefundPaymentResult } from '../../domain/payment';
import {
  finalizeTicketRefundStatusUseCase,
  type Refund,
  requestTicketRefundUseCase,
} from '../../domain/ticketing';
import { queuePurchaseCanceledEmail } from './emails/queuePurchaseEmail';
import { OrchestrationActor } from './orchestrationActor';
import { applyTicketRefundToPayoutApplicationUseCase } from './payouts/applyTicketRefundToPayoutApplicationUseCase';
import {
  recoverTicketRefundApplicationUseCase,
  ticketRefundMetadata,
} from './refunds/recoverTicketRefundApplicationUseCase';
import { REFUND_NOT_CREATED } from './refunds/refundAttempt';
import { refundRecoveryStarted } from './refunds/refundRecoveryStarted';

const FINAL_STATUS: Record<RefundPaymentResult['status'], Refund['status']> = {
  succeeded: 'approved',
  pending: 'pending_provider',
  failed: 'failed',
};

export async function processTicketRefundApplicationUseCase(
  actor: OrchestrationActor,
  params: {
    orderId: string;
    ticketId?: string;
    reason: string;
    idempotencyKey: string;
    isEventCanceledByOrganizer?: boolean;
  }
): Promise<{
  refund: Refund;
  isReplay: boolean;
}> {
  const { refund, isReplay, order } = await requestTicketRefundUseCase(actor, params);

  if (isReplay && refund.status === 'approved') {
    return { refund, isReplay: true };
  }
  if (isReplay && (await refundRecoveryStarted({ kind: 'ticket', id: refund.id }))) {
    return { refund, isReplay: true };
  }

  const announceCancellation = () =>
    queuePurchaseCanceledEmail({ type: 'ticket_order', id: order.id }, order.buyerId, {
      refundId: refund.id,
      dateCanceled: params.isEventCanceledByOrganizer === true,
    });

  const paymentIntentId = order.paymentIntentId || order.paymentId;
  if (!paymentIntentId || paymentIntentId === 'free_order') {
    const updated = await finalizeTicketRefundStatusUseCase(
      refund.id,
      'approved',
      'free_order_refund'
    );
    await announceCancellation();
    return { refund: updated, isReplay };
  }

  let sent: RefundPaymentResult;
  try {
    sent = await processProviderRefundUseCase({
      paymentIntentId,
      amountMinor: refund.amountMinor,
      idempotencyKey: `stripe_ref_${refund.id}_${params.idempotencyKey}`,
      metadata: ticketRefundMetadata(refund),
    });
  } catch (error) {
    // Pedido do comprador: nada mudou, os ingressos voltam a valer e ele tenta de novo.
    if (refund.requestedBy === 'buyer') {
      await finalizeTicketRefundStatusUseCase(refund.id, 'failed', undefined, {
        returnTickets: true,
      }).catch(() => undefined);
      throw error;
    }
    // Cancelamento, falha do app ou contestação: a decisão continua valendo e a equipe termina (D56).
    console.error({ domain: 'ticketing', operation: 'refund.request' }, 'reembolso não pedido', {
      orderId: refund.orderId,
      refundId: refund.id,
      error: error instanceof Error ? error.name : 'unknown',
    });
    const failed = await finalizeTicketRefundStatusUseCase(refund.id, 'failed');
    await recoverTicketRefundApplicationUseCase(failed, REFUND_NOT_CREATED);
    await announceCancellation();
    return { refund: failed, isReplay };
  }

  // Recusado pelo banco, os ingressos continuam devolvidos; o motivo chega pelo webhook, que abre a
  // recuperação do reembolso (D56).
  const finalized = await finalizeTicketRefundStatusUseCase(
    refund.id,
    FINAL_STATUS[sent.status],
    sent.providerRefundId || undefined
  );
  // Concluído na hora (cartão, em geral): desconta já; senão o webhook desconta ao concluir.
  await applyTicketRefundToPayoutApplicationUseCase(finalized);
  await announceCancellation();
  return { refund: finalized, isReplay };
}
