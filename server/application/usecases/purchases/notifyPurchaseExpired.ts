import { createNotificationUseCase } from '../../../domain/notifications';

/**
 * "Compra não concluída", uma vez por compra (D52). Só quem chegou ao pagamento é avisado: sem pagamento
 * criado, a pessoa só olhou.
 */
export async function notifyPurchaseExpired(purchase: {
  id: string;
  buyerId: string;
  title: string;
  paymentIntentId?: string;
}): Promise<void> {
  if (!purchase.paymentIntentId) return;
  await createNotificationUseCase({
    recipientUid: purchase.buyerId,
    type: 'purchase_expired',
    params: { offer: purchase.title },
    link: { screen: 'purchases' },
    dedupeKey: `purchase_expired_${purchase.id}`,
  }).catch(() => undefined);
}
