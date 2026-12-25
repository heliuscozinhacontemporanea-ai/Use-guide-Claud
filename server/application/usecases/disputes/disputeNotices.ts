import {
  createNotificationUseCase,
  type NotificationLink,
  type NotificationParams,
  type NotificationType,
} from '../../../domain/notifications';
import type { DisputeOutcome, PaymentDispute } from '../../../domain/payment';
import type { RestoredPurchase } from './restorePurchaseAfterDispute';

/** Aviso não desfaz o que já foi gravado: a falha vai para o log. Um aviso de cada por contestação. */
async function notify(
  dispute: PaymentDispute,
  recipientUid: string | null,
  type: NotificationType,
  link: NotificationLink,
  params: NotificationParams = {}
): Promise<void> {
  if (!recipientUid || !dispute.caseId) return;
  await createNotificationUseCase({
    recipientUid,
    type,
    params: { offer: dispute.title, amountMinor: dispute.amountMinor, ...params },
    link,
    dedupeKey: `${type}_${dispute.id}`,
  }).catch((error: unknown) => {
    console.error(
      { domain: 'payment', operation: 'dispute.notify' },
      `Aviso não gravado: ${type}`,
      error instanceof Error ? error.name : 'unknown'
    );
  });
}

const notifyBuyer = (dispute: PaymentDispute, type: NotificationType) =>
  notify(dispute, dispute.buyerUid, type, { screen: 'purchases' });

const notifySeller = (
  dispute: PaymentDispute,
  type: NotificationType,
  params?: NotificationParams
) =>
  notify(
    dispute,
    dispute.sellerUid,
    type,
    { screen: 'partner_sale', id: `${dispute.referenceType}:${dispute.referenceId}` },
    params
  );

export const notifyPurchaseDisputed = (dispute: PaymentDispute) =>
  notifyBuyer(dispute, 'purchase_disputed');

export const notifyPurchaseReturned = (dispute: PaymentDispute) =>
  notifyBuyer(dispute, 'purchase_dispute_returned');

export const notifySaleDisputed = (dispute: PaymentDispute) =>
  notifySeller(dispute, 'sale_disputed');

export async function notifyDisputeSettled(
  dispute: PaymentDispute,
  end: { outcome: DisputeOutcome; sellerAmountMinor: number; restored?: RestoredPurchase }
): Promise<void> {
  const { outcome, sellerAmountMinor, restored } = end;
  if (outcome === 'lost_partner_pays') {
    return notifySeller(dispute, 'sale_dispute_lost', { amountMinor: sellerAmountMinor });
  }
  if (outcome === 'lost_platform_absorbs') {
    return notifySeller(dispute, 'sale_dispute_covered', { amountMinor: sellerAmountMinor });
  }
  if (restored?.kept === false) {
    // A data foi cancelada: a compra não volta a valer, e quem cancelou precisa saber da multa.
    const { penaltyMinor } = restored;
    if (penaltyMinor > 0) {
      await notifySeller(dispute, 'sale_dispute_penalty', { amountMinor: penaltyMinor });
    }
    return;
  }
  await notifyBuyer(dispute, 'purchase_dispute_kept');
  await notifySeller(dispute, 'sale_dispute_won', { amountMinor: sellerAmountMinor });
}
