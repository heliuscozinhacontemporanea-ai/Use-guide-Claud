import { stripePaymentService } from '../factory';

export async function getPaymentReferenceUseCase(
  paymentIntentId: string
): Promise<{ referenceType: string; referenceId: string; status: string | null } | null> {
  return stripePaymentService.getPaymentReference(paymentIntentId);
}
