import { type CountedPurchase, countPurchaseStep } from './countPurchaseStep';
import { schedulePurchaseReminder } from './purchaseReminder';

/** Primeira vez que a compra chega ao pagamento: marca o aviso único e conta a etapa. Retomar não repete. */
export async function firstPaymentOpened(
  purchase: CountedPurchase & Parameters<typeof schedulePurchaseReminder>[0]
): Promise<void> {
  await Promise.all([
    schedulePurchaseReminder(purchase),
    countPurchaseStep(purchase, 'purchase_payment_opened'),
  ]);
}
