import { purchaseChargeService } from '../factory';
import type { ChargeAttempt } from '../ports/paymentGatewayPort';
import type { ChargePurchaseInput } from '../services/purchaseChargeService';

export async function chargePurchaseUseCase(input: ChargePurchaseInput): Promise<ChargeAttempt> {
  return purchaseChargeService.charge(input);
}
