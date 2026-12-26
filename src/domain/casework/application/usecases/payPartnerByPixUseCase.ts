import { getCaseworkApi } from '../../factory';
import type { OutsideRefundInput } from '../../types/casework';

export function payPartnerByPixUseCase(id: string, input: OutsideRefundInput) {
  return getCaseworkApi().payPartnerByPix(id, input);
}
