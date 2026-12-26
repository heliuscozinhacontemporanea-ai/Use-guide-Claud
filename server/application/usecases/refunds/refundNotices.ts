import {
  createNotificationUseCase,
  type NewNotification,
  type NotificationType,
} from '../../../domain/notifications';
import type { RefundRecovery } from '../../../domain/payment';
import { queueRefundRefusedEmail } from '../emails/queuePurchaseEmail';

/** Aviso não desfaz o que já foi gravado: a falha vai para o log e o reembolso continua valendo. */
async function notifyRecipient(
  recovery: RefundRecovery,
  type: NotificationType,
  step: string
): Promise<void> {
  if (!recovery.recipientUid) return;
  const toPartner = recovery.source.kind === 'partner_share';
  const notification: NewNotification = {
    recipientUid: recovery.recipientUid,
    type,
    params: { offer: recovery.title, amountMinor: recovery.amountMinor },
    link: toPartner
      ? { screen: 'partner_sale', id: `${recovery.referenceType}:${recovery.referenceId}` }
      : { screen: 'purchases' },
    dedupeKey: `${type}_${recovery.id}_${step}`,
  };
  await createNotificationUseCase(notification).catch((error: unknown) => {
    console.error(
      { domain: 'payment', operation: 'refundRecovery.notify' },
      `Aviso não gravado: ${type}`,
      error instanceof Error ? error.name : 'unknown'
    );
  });
}

/** No app e por e-mail: sem a chave Pix, o dinheiro não volta, e a pessoa pode não abrir o app. */
export async function notifyRefundRefused(recovery: RefundRecovery): Promise<void> {
  const step = String(recovery.failedRefundIds.length);
  await notifyRecipient(recovery, 'refund_refused', step);
  if (!recovery.recipientUid) return;
  const booking = recovery.source.kind === 'booking';
  await queueRefundRefusedEmail(
    { type: booking ? 'booking' : 'ticket_order', id: recovery.referenceId },
    recovery.recipientUid,
    { step: `${recovery.source.id}_${step}`, ...(booking ? {} : { refundId: recovery.source.id }) }
  );
}

/** A venda continua valendo, e a parte do parceiro sai por Pix (D57). */
export const notifyPartnerPixKeyNeeded = (recovery: RefundRecovery) =>
  notifyRecipient(recovery, 'payout_pix_key', 'open');

export const notifyPixKeyAskedAgain = (recovery: RefundRecovery) =>
  notifyRecipient(
    recovery,
    recovery.source.kind === 'partner_share' ? 'payout_pix_key_again' : 'refund_pix_key_again',
    recovery.keyRefusedAt ?? ''
  );

export const notifyPaidByPix = (recovery: RefundRecovery) =>
  notifyRecipient(
    recovery,
    recovery.source.kind === 'partner_share' ? 'payout_pix_sent' : 'refund_pix_sent',
    'paid'
  );

/** Só para quem tinha recebido o pedido da chave: os outros não souberam da recusa. */
export async function notifyRefundAccepted(recovery: RefundRecovery): Promise<void> {
  if (recovery.cause !== 'bank') return;
  await notifyRecipient(recovery, 'refund_accepted', recovery.providerRefundId ?? '');
}
