import type { PaymentVariant } from '../../../shared/kernel/platformFees';
import { purchaseChargeService } from '../factory';

/** Cartão daqui ou de fora, lido no Stripe antes de cobrar. */
export async function readCardVariantUseCase(confirmationTokenId: string): Promise<PaymentVariant> {
  return purchaseChargeService.cardVariantOf(confirmationTokenId);
}
