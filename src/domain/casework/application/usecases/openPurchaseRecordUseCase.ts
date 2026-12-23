import { getCaseworkApi } from '../../factory';
import type { PurchaseRef, RecordReadReason } from '../../types/casework';

export function openPurchaseRecordUseCase(ref: PurchaseRef, reason?: RecordReadReason) {
  return getCaseworkApi().openRecord(ref, reason);
}
