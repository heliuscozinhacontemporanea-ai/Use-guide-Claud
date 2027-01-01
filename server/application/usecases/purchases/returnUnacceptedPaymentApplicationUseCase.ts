import { createNotificationUseCase } from '../../../domain/notifications';
import {
  processProviderRefundUseCase,
  updatePaymentTransactionStatusUseCase,
} from '../../../domain/payment';
import { latePaymentMetadata } from '../refunds/recoverLatePaymentApplicationUseCase';
import { refundRecoveryStarted } from '../refunds/refundRecoveryStarted';
import type { SupportPurchaseRef } from '../support/supportPurchase';

/**
 * Dinheiro recebido que a compra não pode mais aceitar volta inteiro ao comprador (D52). O pagamento só
 * fica como "devolução pedida" depois que o Stripe aceita o pedido: é o que a tela do resultado mostra.
 * Sem resposta do Stripe, o erro sobe e o webhook é reenviado por até 3 dias.
 */
export async function returnUnacceptedPaymentApplicationUseCase(params: {
  paymentIntentId: string;
  purchase: SupportPurchaseRef;
  /** Sem aviso quando o pagamento não era desta compra: não há prazo perdido a explicar. */
  notice?: { buyerUid: string; title: string; amountMinor: number };
}): Promise<void> {
  const { paymentIntentId, purchase, notice } = params;
  if (await refundRecoveryStarted({ kind: 'late_payment', id: paymentIntentId })) return;
  await processProviderRefundUseCase({
    paymentIntentId,
    idempotencyKey: `refund_late_${paymentIntentId}`,
    metadata: latePaymentMetadata(purchase),
  });
  await updatePaymentTransactionStatusUseCase(paymentIntentId, 'refund_requested');
  if (!notice) return;
  await createNotificationUseCase({
    recipientUid: notice.buyerUid,
    type: 'purchase_late_refund',
    params: { offer: notice.title, amountMinor: notice.amountMinor },
    link: { screen: 'purchases' },
    dedupeKey: `purchase_late_refund_${purchase.id}`,
  }).catch(() => undefined);
}
