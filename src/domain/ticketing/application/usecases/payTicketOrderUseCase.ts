import type { PayPurchaseInput } from '../../../../shared/utils/purchaseCheckout';
import { ticketingAdapter } from '../../factory';

/** Paga o pedido pela forma escolhida (D57); quem confirma é o webhook (AGENTS.md §8.4). */
export function payTicketOrderUseCase(orderId: string, input: PayPurchaseInput) {
  return ticketingAdapter.payOrder(orderId, input);
}
