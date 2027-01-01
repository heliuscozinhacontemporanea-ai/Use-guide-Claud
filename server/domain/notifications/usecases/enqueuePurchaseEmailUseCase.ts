import { emailOutbox } from '../factory';
import type { PurchaseEmailEntry } from '../types/emailTypes';

/** Põe o e-mail da compra na fila. Devolve `false` quando ele já estava lá. */
export function enqueuePurchaseEmailUseCase(
  entry: Omit<PurchaseEmailEntry, 'attempts' | 'createdAt'>,
  now = new Date()
): Promise<boolean> {
  return emailOutbox.enqueue(entry, now);
}
