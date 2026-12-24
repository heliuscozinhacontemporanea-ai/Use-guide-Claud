import { emailOutbox } from '../factory';
import type { PurchaseEmailEntry } from '../types/emailTypes';
import { purchaseEmailId } from '../utils/purchaseEmailId';

/** Quando saiu o e-mail da compra confirmada, para a prova de uma contestação no banco (D56). */
export function getPurchaseEmailSentAtUseCase(
  purchase: PurchaseEmailEntry['purchase']
): Promise<string | null> {
  return emailOutbox.sentAt(purchaseEmailId('purchase_confirmed', purchase));
}
