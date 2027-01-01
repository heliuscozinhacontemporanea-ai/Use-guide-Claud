import { receivablesApiAdapter } from '../../factory';

export function listSellerDisputesUseCase() {
  return receivablesApiAdapter.listSellerDisputes();
}
