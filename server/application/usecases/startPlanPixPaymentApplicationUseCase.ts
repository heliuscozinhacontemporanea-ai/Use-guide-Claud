import { createPlanPaymentIntentUseCase } from '../../domain/payment';
import { assertListingPlanPurchasableApplicationUseCase } from './listingPlans/assertListingPlanPurchasableApplicationUseCase';
import { loadPaidPlanForBilling } from './paidPlanForBilling';

/** Pagamento avulso do plano, sem renovação (D2): mesmo preço e mesmas travas da assinatura no cartão. */
export async function startPlanPixPaymentApplicationUseCase(
  actor: { uid: string },
  input: { itemId: string; planId: string; idempotencyKey: string }
): Promise<{ paymentIntentId: string; clientSecret: string }> {
  const plan = await loadPaidPlanForBilling(input.planId);
  // Plano é do estabelecimento verificado e do próprio dono (D11).
  await assertListingPlanPurchasableApplicationUseCase(actor, input.itemId);
  const { paymentIntentId, clientSecret } = await createPlanPaymentIntentUseCase({
    buyerId: actor.uid,
    itemId: input.itemId,
    planId: plan.planId,
    planName: plan.planName,
    amountMinor: plan.amountMinor,
    idempotencyKey: input.idempotencyKey,
  });
  return { paymentIntentId, clientSecret };
}
