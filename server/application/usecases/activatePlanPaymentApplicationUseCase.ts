import { updatePaymentTransactionStatusUseCase } from '../../domain/payment';
import { activatePaidPlanApplicationUseCase } from './activatePaidPlanApplicationUseCase';

/** Plano pago por Pix: o pagamento passa a aprovado, e o estabelecimento recebe a duração comprada. */
export async function activatePlanPaymentApplicationUseCase(
  paymentIntentId: string,
  metadata: Record<string, string>
): Promise<void> {
  const { itemId, partnerId, planId } = metadata;
  await updatePaymentTransactionStatusUseCase(paymentIntentId, 'succeeded');
  if (!itemId || !partnerId || !planId) return;
  await activatePaidPlanApplicationUseCase({
    itemId,
    partnerId,
    planId,
    paymentReference: paymentIntentId,
  });
}
