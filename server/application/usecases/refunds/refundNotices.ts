import {
  createNotificationUseCase,
  type NewNotification,
  type NotificationType,
} from '../../../domain/notifications';
import type { RefundRecovery } from '../../../domain/payment';

/** Aviso não desfaz o que já foi gravado: a falha vai para o log e o reembolso continua valendo. */
async function notifyBuyer(
  recovery: RefundRecovery,
  type: NotificationType,
  step: string
): Promise<void> {
  if (!recovery.buyerUid) return;
  const notification: NewNotification = {
    recipientUid: recovery.buyerUid,
    type,
    params: { offer: recovery.title, amountMinor: recovery.amountMinor },
    link: { screen: 'purchases' },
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

export const notifyRefundRefused = (recovery: RefundRecovery) =>
  notifyBuyer(recovery, 'refund_refused', String(recovery.failedRefundIds.length));

export const notifyPixKeyAskedAgain = (recovery: RefundRecovery) =>
  notifyBuyer(recovery, 'refund_pix_key_again', recovery.keyRefusedAt ?? '');

export const notifyRefundPaidByPix = (recovery: RefundRecovery) =>
  notifyBuyer(recovery, 'refund_pix_sent', 'paid');

/** Só para quem tinha recebido o pedido da chave: os outros não souberam da recusa. */
export async function notifyRefundAccepted(recovery: RefundRecovery): Promise<void> {
  if (recovery.cause !== 'bank') return;
  await notifyBuyer(recovery, 'refund_accepted', recovery.providerRefundId ?? '');
}
