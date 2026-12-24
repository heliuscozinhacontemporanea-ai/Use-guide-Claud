import {
  markAccountDebtPaidUseCase,
  syncPaymentAccountFromWebhookUseCase,
  updatePaymentTransactionStatusUseCase,
  type VerifiedWebhookEvent,
} from '../../domain/payment';
import { activatePaidPlanApplicationUseCase } from './activatePaidPlanApplicationUseCase';
import { reconcileBookingWebhookApplicationUseCase } from './bookings/reconcileBookingWebhookApplicationUseCase';
import { reapplyOpenDisputeApplicationUseCase } from './disputes/reapplyOpenDisputeApplicationUseCase';
import { reconcileDisputeApplicationUseCase } from './disputes/reconcileDisputeApplicationUseCase';
import { reconcileClaimRefundApplicationUseCase } from './payouts/reconcileClaimRefundApplicationUseCase';
import { REFUND_WEBHOOK_EVENTS } from './purchases/paymentIntentFacts';
import {
  PLAN_SUBSCRIPTION_WEBHOOK_EVENTS,
  reconcilePlanSubscriptionWebhookApplicationUseCase,
} from './reconcilePlanSubscriptionWebhookApplicationUseCase';
import { reconcileTicketOrderWebhookApplicationUseCase } from './reconcileTicketOrderWebhookApplicationUseCase';

// `updated`: muda o prazo do banco, ou a consulta vira contestação com a retirada do dinheiro.
const DISPUTE_WEBHOOK_EVENTS: ReadonlySet<string> = new Set([
  'charge.dispute.created',
  'charge.dispute.updated',
  'charge.dispute.closed',
]);

/** Porta de entrada dos eventos do Stripe: cada produto trata os seus, e o resto fica aqui. */
export async function reconcileStripeWebhookEventApplicationUseCase(
  event: VerifiedWebhookEvent
): Promise<{ processed: boolean; eventType: string }> {
  const obj = event.dataObject || {};

  if (DISPUTE_WEBHOOK_EVENTS.has(event.type)) {
    if (obj.id && obj.payment_intent) {
      await reconcileDisputeApplicationUseCase(String(obj.id), String(obj.payment_intent));
    }
    return { processed: true, eventType: event.type };
  }

  if (
    (await reconcileBookingWebhookApplicationUseCase(event)) ||
    (await reconcileTicketOrderWebhookApplicationUseCase(event))
  ) {
    if (event.type === 'payment_intent.succeeded') {
      await reapplyOpenDisputeApplicationUseCase(String(obj.id || ''));
    }
    return { processed: true, eventType: event.type };
  }

  if (event.type === 'account.updated') {
    const stripeAccountId = String(obj.id || event.account || '');
    if (stripeAccountId) {
      await syncPaymentAccountFromWebhookUseCase(stripeAccountId);
    }
    return { processed: true, eventType: event.type };
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntentId = String(obj.id || '');
    const metadata = (obj.metadata as Record<string, string> | undefined) || {};
    if (metadata.referenceType === 'account_debt' && metadata.referenceId) {
      await markAccountDebtPaidUseCase(metadata.referenceId, paymentIntentId);
      return { processed: true, eventType: event.type };
    }
    await updatePaymentTransactionStatusUseCase(paymentIntentId, 'succeeded');

    if (
      metadata.referenceType === 'plan_payment' &&
      metadata.partnerId &&
      metadata.planId &&
      metadata.itemId
    ) {
      await activatePaidPlanApplicationUseCase({
        itemId: metadata.itemId,
        partnerId: metadata.partnerId,
        planId: metadata.planId,
        paymentReference: paymentIntentId,
      });
    }

    return { processed: true, eventType: event.type };
  }

  if (event.type === 'payment_intent.payment_failed') {
    await updatePaymentTransactionStatusUseCase(String(obj.id || ''), 'failed');
    return { processed: true, eventType: event.type };
  }

  if (REFUND_WEBHOOK_EVENTS.has(event.type)) {
    const metadata = (obj.metadata as Record<string, string> | undefined) || {};
    if (metadata.referenceType === 'claim_refund' && metadata.claimId) {
      await reconcileClaimRefundApplicationUseCase(metadata.claimId, obj);
    }
    return { processed: true, eventType: event.type };
  }

  if (event.type === 'charge.refunded') {
    const paymentIntentId = String(obj.payment_intent || '');
    if (paymentIntentId && obj.refunded === true) {
      await updatePaymentTransactionStatusUseCase(paymentIntentId, 'refunded');
    }
    return { processed: true, eventType: event.type };
  }

  if (PLAN_SUBSCRIPTION_WEBHOOK_EVENTS.has(event.type)) {
    await reconcilePlanSubscriptionWebhookApplicationUseCase(event);
    return { processed: true, eventType: event.type };
  }

  return { processed: true, eventType: event.type };
}
