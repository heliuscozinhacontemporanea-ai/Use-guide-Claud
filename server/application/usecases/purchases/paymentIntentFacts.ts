/** Um reembolso recusado pelo banco chega como `refund.failed` e também como `refund.updated`. */
export const REFUND_WEBHOOK_EVENTS: ReadonlySet<string> = new Set([
  'refund.created',
  'refund.updated',
  'refund.failed',
]);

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
