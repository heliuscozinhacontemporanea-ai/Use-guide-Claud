import type { PurchaseEmailEntry, PurchaseEmailKind } from '../types/emailTypes';

/** ID fixo do e-mail: repetir o mesmo passo da compra não manda dois. `step` separa os que podem se repetir. */
export function purchaseEmailId(
  kind: PurchaseEmailKind,
  purchase: PurchaseEmailEntry['purchase'],
  step?: string
): string {
  return [kind, purchase.type, purchase.id, ...(step ? [step.replace(/[^\w-]/g, '')] : [])].join(
    '_'
  );
}
