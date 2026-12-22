import { createNotificationUseCase } from '../../../domain/notifications';
import {
  processProviderRefundUseCase,
  updatePaymentTransactionStatusUseCase,
} from '../../../domain/payment';

/**
 * Dinheiro recebido que a compra não pode mais aceitar volta inteiro ao comprador (D52). O pagamento só
 * fica como "devolução pedida" depois que o Stripe aceita o pedido: é o que a tela do resultado mostra.
 */
export async function returnUnacceptedPaymentApplicationUseCase(params: {
  paymentIntentId: string;
  metadata: Record<string, string>;
  /** Sem aviso quando o pagamento não era desta compra: não há prazo perdido a explicar. */
  notice?: { purchaseId: string; buyerUid: string; title: string; amountMinor: number };
}): Promise<void> {
  const { paymentIntentId, notice } = params;
  await processProviderRefundUseCase({
    paymentIntentId,
    idempotencyKey: `refund_late_${paymentIntentId}`,
    metadata: params.metadata,
  });
  await updatePaymentTransactionStatusUseCase(paymentIntentId, 'refund_requested');
  if (!notice) return;
  await createNotificationUseCase({
    recipientUid: notice.buyerUid,
    type: 'purchase_late_refund',
    params: { offer: notice.title, amountMinor: notice.amountMinor },
    link: { screen: 'purchases' },
    dedupeKey: `purchase_late_refund_${notice.purchaseId}`,
  }).catch(() => undefined);
}
