import type { PurchasePaymentMethod } from '../../../shared/kernel/purchasePaymentMethod';

/** Um reembolso recusado pelo banco chega como `refund.failed` e também como `refund.updated`. */
export const REFUND_WEBHOOK_EVENTS: ReadonlySet<string> = new Set([
  'refund.created',
  'refund.updated',
  'refund.failed',
]);

/** `late`: a compra não pode mais ser paga; `mismatch`: o pagamento não era dela. */
export type PaidPurchaseResult = 'confirmed' | 'late' | 'mismatch';

/** Valor recebido em centavos, do objeto PaymentIntent que o webhook traz. */
export function receivedAmountMinor(paymentIntent: Record<string, unknown>): number {
  const received = paymentIntent.amount_received ?? paymentIntent.amount;
  return typeof received === 'number' ? received : 0;
}

/** Pix ou cartão, para mostrar qual taxa de transação foi paga; só informativo. */
export function toPurchasePaymentMethod(
  type: string | null | undefined
): PurchasePaymentMethod | undefined {
  if (!type) return undefined;
  return type === 'card' || type === 'pix' ? type : 'other';
}
