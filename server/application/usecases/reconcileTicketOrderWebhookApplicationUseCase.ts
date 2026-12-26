import {
  updatePaymentTransactionStatusUseCase,
  type VerifiedWebhookEvent,
} from '../../domain/payment';
import {
  finalizeTicketRefundStatusUseCase,
  getTicketOrderUseCase,
  markTicketOrderPaymentFailedUseCase,
} from '../../domain/ticketing';
import { confirmPaidTicketOrderApplicationUseCase } from './purchases/confirmPaidTicketOrderApplicationUseCase';
import { REFUND_WEBHOOK_EVENTS } from './purchases/paymentIntentFacts';
import { reconcileLateRefund } from './purchases/reconcileLateRefund';
import { returnUnacceptedPaymentApplicationUseCase } from './purchases/returnUnacceptedPaymentApplicationUseCase';
import { closeRefundRecoveryApplicationUseCase } from './refunds/closeRefundRecoveryApplicationUseCase';
import { completeRefundApplicationUseCase } from './refunds/completeRefundApplicationUseCase';
import { recoverTicketRefundApplicationUseCase } from './refunds/recoverTicketRefundApplicationUseCase';
import { refundAttemptOf, refundOutcomeOf } from './refunds/refundAttempt';

const WEBHOOK_ACTOR = { uid: 'system:webhook', admin: true };

function readMetadata(obj: Record<string, unknown>): Record<string, string> {
  return (obj.metadata as Record<string, string> | undefined) ?? {};
}

/** Pagamento que o pedido não pode mais aceitar, ou que não era dele: devolve tudo (D52). */
async function returnPayment(
  orderId: string,
  paymentIntent: Record<string, unknown>,
  reason: 'late' | 'mismatch'
): Promise<void> {
  const paymentIntentId = String(paymentIntent.id || '');
  if (reason === 'mismatch') {
    console.error({ domain: 'payment', operation: 'reconcileTicketOrderWebhook' }, 'divergente', {
      orderId,
      paymentIntentId,
    });
  }
  // O dinheiro volta mesmo que o pedido não possa ser lido: só o aviso depende dele.
  const found = await getTicketOrderUseCase(WEBHOOK_ACTOR, orderId).catch(() => null);
  await returnUnacceptedPaymentApplicationUseCase({
    paymentIntentId,
    purchase: { type: 'ticket_order', id: orderId },
    reason,
    buyer: found && {
      uid: found.order.buyerId,
      title: found.order.eventSnapshot?.title ?? '',
    },
    amountMinor: Number(paymentIntent.amount_received ?? 0),
  });
}

async function handlePaymentSucceeded(
  paymentIntent: Record<string, unknown>,
  orderId: string
): Promise<void> {
  const result = await confirmPaidTicketOrderApplicationUseCase(paymentIntent, orderId);
  if (result === 'confirmed') return;
  await returnPayment(orderId, paymentIntent, result === 'late' ? 'late' : 'mismatch');
}

async function handleRefundUpdate(refund: Record<string, unknown>, refundId: string) {
  const reference = String(refund.id || '');
  const outcome = refundOutcomeOf(refund);
  if (outcome === 'failed') {
    await recoverTicketRefundApplicationUseCase(
      await finalizeTicketRefundStatusUseCase(refundId, 'failed', reference),
      refundAttemptOf(refund)
    );
  } else if (outcome === 'succeeded') {
    const source = { kind: 'ticket', id: refundId } as const;
    await completeRefundApplicationUseCase(source, { reference, amountMinor: 0 });
    await closeRefundRecoveryApplicationUseCase(source, reference);
  }
}

/** Trata os eventos do Stripe de ingressos. Devolve false quando o evento não é de ingresso. */
export async function reconcileTicketOrderWebhookApplicationUseCase(
  event: VerifiedWebhookEvent
): Promise<boolean> {
  const obj = event.dataObject || {};
  const metadata = readMetadata(obj);

  if (event.type === 'payment_intent.succeeded' || event.type === 'payment_intent.payment_failed') {
    if (metadata.referenceType !== 'ticket_order' || !metadata.referenceId) return false;
    if (event.type === 'payment_intent.succeeded') {
      await handlePaymentSucceeded(obj, metadata.referenceId);
    } else {
      await updatePaymentTransactionStatusUseCase(String(obj.id || ''), 'failed');
      await markTicketOrderPaymentFailedUseCase(metadata.referenceId);
    }
    return true;
  }

  if (REFUND_WEBHOOK_EVENTS.has(event.type)) {
    if (metadata.referenceType === 'ticket_late_refund' && metadata.orderId) {
      await reconcileLateRefund({ type: 'ticket_order', id: metadata.orderId }, obj);
      return true;
    }
    if (!metadata.refundId) return false;
    await handleRefundUpdate(obj, metadata.refundId);
    return true;
  }

  return false;
}
