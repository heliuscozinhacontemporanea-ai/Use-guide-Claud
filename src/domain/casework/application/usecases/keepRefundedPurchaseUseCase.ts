import { getCaseworkApi } from '../../factory';
import type { OutsideRefundInput } from '../../types/casework';

export function keepRefundedPurchaseUseCase(id: string, input: OutsideRefundInput) {
  return getCaseworkApi().keepRefundedPurchase(id, input);
}
