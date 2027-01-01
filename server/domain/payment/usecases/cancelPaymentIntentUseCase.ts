import { stripePaymentService } from '../factory';

export async function cancelPaymentIntentUseCase(paymentIntentId: string): Promise<boolean> {
  return stripePaymentService.cancelPayment(paymentIntentId);
}
