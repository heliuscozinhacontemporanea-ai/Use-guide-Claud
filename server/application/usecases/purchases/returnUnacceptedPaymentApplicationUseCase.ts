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
  /** `late`: pagou depois do prazo; `mismatch`: o valor não era desta compra (B149). */
  reason: 'late' | 'mismatch';
  /** `null`: a compra não existe mais, e não há a quem avisar. */
  buyer: { uid: string; title: string } | null;
  amountMinor: number;
}): Promise<void> {
  const { paymentIntentId, purchase, buyer, amountMinor } = params;
  if (await refundRecoveryStarted({ kind: 'late_payment', id: paymentIntentId })) return;
  await processProviderRefundUseCase({
    paymentIntentId,
    idempotencyKey: `refund_late_${paymentIntentId}`,
    metadata: latePaymentMetadata(purchase),
  });
  await updatePaymentTransactionStatusUseCase(paymentIntentId, 'refund_requested');
  if (!buyer) return;
  const type = params.reason === 'late' ? 'purchase_late_refund' : 'purchase_unmatched_refund';
  await createNotificationUseCase({
    recipientUid: buyer.uid,
    type,
    params: { offer: buyer.title, amountMinor },
    link: { screen: 'purchases' },
    dedupeKey: `${type}_${paymentIntentId}`,
  }).catch(() => undefined);
}
