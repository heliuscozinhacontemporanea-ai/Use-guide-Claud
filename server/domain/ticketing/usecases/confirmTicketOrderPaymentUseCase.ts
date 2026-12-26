import { ticketOrderService } from '../factory';
import type { PurchasePaymentMethod } from '../../../shared/kernel/purchasePaymentMethod';
import type { Ticket, TicketOrder } from '../types/ticketingTypes';

/**
 * Confirma o pedido com o pagamento criado para ele. Recusas: PAYMENT_MISMATCH (outro pagamento ou outro
 * valor) e LATE_PAYMENT_REJECTED (o pedido não pode mais ser pago); quem chama devolve o dinheiro.
 */
export async function confirmTicketOrderPaymentUseCase(params: {
  orderId: string;
  paymentId?: string;
  paymentIntentId?: string;
  amountMinor?: number;
  paymentMethod?: PurchasePaymentMethod;
}): Promise<{ order: TicketOrder; tickets: Ticket[]; alreadyPaid: boolean }> {
  return ticketOrderService.confirmTicketOrderPayment(params);
}
