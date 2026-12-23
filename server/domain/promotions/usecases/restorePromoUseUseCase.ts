import { promoCodeService } from '../factory';

export function restorePromoUseUseCase(redemptionId: string): Promise<void> {
  return promoCodeService.restoreUse(redemptionId);
}
