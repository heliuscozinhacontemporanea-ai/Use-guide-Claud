import { partnerShareService } from '../factory';

export function cancelPartnerShareByDisputeUseCase(paymentIntentId: string) {
  return partnerShareService.cancelByDispute(paymentIntentId);
}
