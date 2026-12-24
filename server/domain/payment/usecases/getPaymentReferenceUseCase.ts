import { stripePaymentService } from '../factory';
import type { PaymentReference } from '../services/stripePaymentService';

export async function getPaymentReferenceUseCase(
  paymentIntentId: string
): Promise<PaymentReference | null> {
  return stripePaymentService.getPaymentReference(paymentIntentId);
}
