import { getCaseworkApi } from '../../factory';

export function markPaidByPixUseCase(id: string, transactionCode: string) {
  return getCaseworkApi().markPaidByPix(id, transactionCode);
}
