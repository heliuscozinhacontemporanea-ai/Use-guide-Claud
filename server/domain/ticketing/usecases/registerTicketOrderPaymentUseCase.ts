import { ticketOrderService } from '../factory';

/** Guarda no pedido o pagamento criado para ele, antes de a pessoa poder pagar. */
export function registerTicketOrderPaymentUseCase(
  orderId: string,
  paymentIntentId: string
): Promise<void> {
  return ticketOrderService.registerOrderPayment(orderId, paymentIntentId);
}
