import { getCaseworkApi } from '../../factory';
import type { OutsideRefundInput } from '../../types/casework';

export function cancelRefundedPurchaseUseCase(id: string, input: OutsideRefundInput) {
  return getCaseworkApi().cancelRefundedPurchase(id, input);
}
