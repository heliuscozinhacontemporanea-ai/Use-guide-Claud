import { ticketingAdapter } from '../../factory';

/** Em que ponto está o pagamento do pedido, decidido pelo servidor (D52). */
export function getTicketOrderPaymentStatusUseCase(orderId: string) {
  return ticketingAdapter.getOrderPaymentStatus(orderId);
}
