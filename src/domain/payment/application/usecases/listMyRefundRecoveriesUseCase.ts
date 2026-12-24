import { receivablesApiAdapter } from '../../factory';

export function listMyRefundRecoveriesUseCase() {
  return receivablesApiAdapter.listMyRefundRecoveries();
}
