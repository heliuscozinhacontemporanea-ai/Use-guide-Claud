import { disputeService } from '../factory';

export function listBuyerDisputesUseCase(buyerUid: string) {
  return disputeService.listForBuyer(buyerUid);
}
