import { stripePaymentService } from '../factory';
import type { CreatePaymentIntentResult } from '../ports/paymentGatewayPort';

/**
 * Cobrança na plataforma para qualquer venda de parceiro (D14); `referenceType`/`referenceId` vão na metadata.
 * `serviceStartsAt` decide se o Pix é oferecido.
 */
export async function createMarketplacePaymentIntentUseCase(params: {
  referenceType: string;
  referenceId: string;
  /** Número da compra (§9.6). */
  orderReference: string;
  buyerId: string;
  sellerPartnerId: string;
  sellerAccountKey: string;
  description: string;
  serviceStartsAt: string;
  totalMinor: number;
  platformFeeMinor: number;
  /** Fim da reserva; o Pix vence junto (D52). */
  payBy?: string;
  idempotencyKey: string;
}): Promise<CreatePaymentIntentResult & { transactionId: string }> {
  return stripePaymentService.createMarketplacePaymentIntent(params);
}
