import { stripePaymentService } from '../factory';
import type { CreatePaymentIntentResult } from '../ports/paymentGatewayPort';

export async function createPaymentForTicketOrderUseCase(params: {
  orderId: string;
  /** Número da compra (§9.6). */
  orderReference: string;
  buyerId: string;
  sellerPartnerId: string;
  sellerAccountKey: string;
  eventListingId: string;
  occurrenceId: string;
  eventTitle: string;
  serviceStartsAt: string;
  totalMinor: number;
  platformFeeMinor: number;
  /** Fim da reserva; o Pix vence junto (D52). */
  payBy?: string;
  idempotencyKey: string;
}): Promise<CreatePaymentIntentResult & { transactionId: string }> {
  return stripePaymentService.createTicketOrderPaymentIntent(params);
}
