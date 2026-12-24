import { getCaseworkApi } from '../../factory';

export function returnPaymentUseCase(id: string, note: string) {
  return getCaseworkApi().returnPayment(id, note);
}
