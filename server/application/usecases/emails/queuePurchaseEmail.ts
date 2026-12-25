import {
  enqueuePurchaseEmailUseCase,
  type PurchaseEmailEntry,
  type PurchaseEmailKind,
  purchaseEmailId,
} from '../../../domain/notifications';

type Purchase = PurchaseEmailEntry['purchase'];

async function queue(
  kind: PurchaseEmailKind,
  purchase: Purchase,
  recipientUid: string,
  options: { step?: string; refundId?: string; dateCanceled?: boolean } = {}
): Promise<void> {
  const { step, ...details } = options;
  await enqueuePurchaseEmailUseCase({
    id: purchaseEmailId(kind, purchase, step),
    kind,
    purchase,
    recipientUid,
    ...details,
  });
}

/** O e-mail não desfaz o que já foi gravado: a falha vai para o log e a compra continua como ficou. */
async function queueSafely(...args: Parameters<typeof queue>): Promise<void> {
  await queue(...args).catch((error: unknown) => {
    console.error(
      { domain: 'notifications', operation: 'email.enqueue' },
      `E-mail não entrou na fila: ${args[0]}`,
      { purchaseId: args[1].id, name: error instanceof Error ? error.name : 'UnknownError' }
    );
  });
}

/** Comprovante. A falha sobe de propósito: o Stripe reenvia o aviso do pagamento, e a fila não repete. */
export const queuePurchaseConfirmedEmail = (purchase: Purchase, recipientUid: string) =>
  queue('purchase_confirmed', purchase, recipientUid);

export const queuePurchaseCanceledEmail = (
  purchase: Purchase,
  recipientUid: string,
  details: { refundId?: string; dateCanceled?: boolean } = {}
) =>
  queueSafely('purchase_canceled', purchase, recipientUid, { step: details.refundId, ...details });

export const queuePurchaseRescheduledEmail = (
  purchase: Purchase,
  recipientUid: string,
  startsAt: string
) => queueSafely('purchase_rescheduled', purchase, recipientUid, { step: startsAt });

export const queueRefundRefusedEmail = (
  purchase: Purchase,
  recipientUid: string,
  details: { step: string; refundId?: string }
) => queueSafely('refund_refused', purchase, recipientUid, details);
