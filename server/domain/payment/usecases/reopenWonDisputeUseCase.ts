import { stripePaymentService } from '../factory';

export async function reopenWonDisputeUseCase(paymentIntentId: string): Promise<boolean> {
  return stripePaymentService.reopenWonDispute(paymentIntentId);
}
