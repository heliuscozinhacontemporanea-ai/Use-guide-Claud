import { partnerShareService } from '../factory';
import type { PartnerShareInput } from '../services/partnerShareService';

export function openPartnerShareUseCase(input: PartnerShareInput) {
  return partnerShareService.open(input);
}
