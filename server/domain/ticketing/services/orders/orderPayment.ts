import { TicketingDomainError } from '../../errors/ticketingDomainError';
import type { TicketOrder } from '../../types/ticketingTypes';

/**
 * O pedido só aceita o pagamento criado para ele (D52), nunca com menos do que o preço e a taxa de serviço;
 * o que vem acima é a taxa de transação (D57). Pedido grátis é confirmado sem pagamento.
 */
export function assertPaymentBelongsToOrder(
  order: Pick<TicketOrder, 'totalMinor' | 'paymentIntentId'>,
  payment: { paymentIntentId?: string; amountMinor?: number }
): void {
  if (order.totalMinor === 0 && !payment.paymentIntentId) return;
  if (
    !order.paymentIntentId ||
    payment.paymentIntentId !== order.paymentIntentId ||
    payment.amountMinor === undefined ||
    payment.amountMinor < order.totalMinor
  ) {
    throw new TicketingDomainError(
      'PAYMENT_MISMATCH',
      'O pagamento não corresponde ao pedido informado.'
    );
  }
}
