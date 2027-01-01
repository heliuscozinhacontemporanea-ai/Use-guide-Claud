import { disputeService } from '../factory';

export function listSellerDisputesUseCase(sellerUid: string) {
  return disputeService.listForSeller(sellerUid);
}
