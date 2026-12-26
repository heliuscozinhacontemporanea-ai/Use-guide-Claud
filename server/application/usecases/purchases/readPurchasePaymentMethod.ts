import { retrievePaymentIntentUseCase } from '../../../domain/payment';
import type { PurchasePaymentMethod } from '../../../shared/kernel/purchasePaymentMethod';
import { toPurchasePaymentMethod } from './paymentIntentFacts';

/** Sem resposta do Stripe a compra é confirmada mesmo assim: a forma de pagar é só informativa. */
export async function readPurchasePaymentMethod(
  paymentIntentId: string
): Promise<PurchasePaymentMethod | undefined> {
  const live = await retrievePaymentIntentUseCase(paymentIntentId).catch(() => null);
  return toPurchasePaymentMethod(live?.paymentMethodType);
}
