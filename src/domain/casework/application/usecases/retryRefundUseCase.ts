import { getCaseworkApi } from '../../factory';

export function retryRefundUseCase(id: string) {
  return getCaseworkApi().retryRefund(id);
}
