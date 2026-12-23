import {
  closePayoutDisputeUseCase,
  markAccountDebtPaidUseCase,
  settleSaleClaimRefundUseCase,
  syncPaymentAccountFromWebhookUseCase,
  updatePaymentTransactionStatusUseCase,
  type VerifiedWebhookEvent,
} from '../../domain/payment';
import { activatePaidPlanApplicationUseCase } from './activatePaidPlanApplicationUseCase';
import { reconcileBookingWebhookApplicationUseCase } from './bookings/reconcileBookingWebhookApplicationUseCase';
import { disputeOutcomeApplicationUseCase } from './payouts/disputeOutcomeApplicationUseCase';
import {
  openDisputeApplicationUseCase,
  reapplyOpenDisputeApplicationUseCase,
} from './payouts/openDisputeApplicationUseCase';
import { REFUND_WEBHOOK_EVENTS } from './purchases/paymentIntentFacts';
import {
  PLAN_SUBSCRIPTION_WEBHOOK_EVENTS,
  reconcilePlanSubscriptionWebhookApplicationUseCase,
} from './reconcilePlanSubscriptionWebhookApplicationUseCase';
import { reconcileTicketOrderWebhookApplicationUseCase } from './reconcileTicketOrderWebhookApplicationUseCase';

/** Porta de entrada dos eventos do Stripe: cada produto trata os seus, e o resto fica aqui. */
export async function reconcileStripeWebhookEventApplicationUseCase(
  event: VerifiedWebhookEvent
): Promise<{ processed: boolean; eventType: string }> {
  const obj = event.dataObject || {};

  if (event.type === 'charge.dispute.created') {
    if (obj.payment_intent) await openDisputeApplicationUseCase(String(obj.payment_intent));
    return { processed: true, eventType: event.type };
  }
  if (event.type === 'charge.dispute.closed') {
    if (obj.payment_intent) {
      await closePayoutDisputeUseCase(
        String(obj.payment_intent),
        await disputeOutcomeApplicationUseCase(String(obj.payment_intent), String(obj.status || ''))
      );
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
      await settleSaleClaimRefundUseCase(
        metadata.claimId,
        String(obj.id || ''),
        String(obj.status || '')
      );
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
