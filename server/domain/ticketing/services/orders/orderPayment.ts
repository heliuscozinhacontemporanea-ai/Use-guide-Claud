import { TicketingDomainError } from '../../errors/ticketingDomainError';
import type { TicketOrder } from '../../types/ticketingTypes';

/**
 * O pedido só aceita o pagamento criado para ele, com o mesmo valor (D52). Pedido grátis é confirmado
 * sem pagamento.
 */
export function assertPaymentBelongsToOrder(
  order: Pick<TicketOrder, 'totalMinor' | 'paymentIntentId'>,
  payment: { paymentIntentId?: string; amountMinor?: number }
): void {
  if (order.totalMinor === 0 && !payment.paymentIntentId) return;
  if (
    !order.paymentIntentId ||
    payment.paymentIntentId !== order.paymentIntentId ||
    payment.amountMinor !== order.totalMinor
  ) {
    throw new TicketingDomainError(
      'PAYMENT_MISMATCH',
      'O pagamento não corresponde ao pedido informado.'
    );
  }
}
