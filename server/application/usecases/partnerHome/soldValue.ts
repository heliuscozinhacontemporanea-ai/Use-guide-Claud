import type { PayoutEntryView } from '../../../domain/payment';

/** "Vendido" no painel inteiro: o preço, sem as taxas do comprador e sem o que voltou a ele. */
export const soldValueMinor = (entry: PayoutEntryView): number =>
  Math.max(0, entry.grossMinor - entry.buyerFeesMinor - entry.refundedMinor);
