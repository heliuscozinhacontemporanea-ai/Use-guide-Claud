import { disputeService } from '../factory';

/** Contestações de um pagamento que ainda não terminaram. */
export function listOpenDisputesOfPaymentUseCase(paymentIntentId: string) {
  return disputeService.listOpenOfPayment(paymentIntentId);
}
