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

/** Pix ou cartão, para a folha do pedido do parceiro (p12); só informativo. */
export function toTicketPaymentMethod(
  type: string | null | undefined
): 'card' | 'pix' | 'other' | undefined {
  if (!type) return undefined;
  return type === 'card' || type === 'pix' ? type : 'other';
}
