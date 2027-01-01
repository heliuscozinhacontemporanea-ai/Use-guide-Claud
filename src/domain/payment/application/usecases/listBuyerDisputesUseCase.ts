import { receivablesApiAdapter } from '../../factory';

export function listBuyerDisputesUseCase() {
  return receivablesApiAdapter.listBuyerDisputes();
}
