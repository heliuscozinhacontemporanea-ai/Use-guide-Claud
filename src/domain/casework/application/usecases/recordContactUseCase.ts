import { getCaseworkApi } from '../../factory';
import type { ContactInput, PurchaseRef } from '../../types/casework';

export function recordContactUseCase(ref: PurchaseRef, input: ContactInput) {
  return getCaseworkApi().recordContact(ref, input);
}
