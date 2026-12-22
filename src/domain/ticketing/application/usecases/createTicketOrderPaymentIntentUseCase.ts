import { ticketingAdapter } from '../../factory';

/** Cobrança do pedido; tentar de novo usa a mesma (D52, regra 6). */
export function createTicketOrderPaymentIntentUseCase(orderId: string) {
  return ticketingAdapter.createOrderPaymentIntent(orderId);
}
