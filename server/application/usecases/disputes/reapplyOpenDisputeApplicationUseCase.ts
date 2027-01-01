import {
  getPaymentReferenceUseCase,
  listOpenDisputesOfPaymentUseCase,
} from '../../../domain/payment';
import { openDisputeApplicationUseCase } from './openDisputeApplicationUseCase';
import { reconcileDisputeApplicationUseCase } from './reconcileDisputeApplicationUseCase';

/**
 * O Stripe não garante a ordem dos avisos: a contestação pode chegar antes do pagamento, quando ainda não
 * há repasse a segurar nem compra paga a travar. Depois de confirmar a compra, ela é aplicada de novo, e a
 * contestação passa a saber quanto do parceiro está em jogo.
 * Referência: https://docs.stripe.com/webhooks#event-ordering
 */
export async function reapplyOpenDisputeApplicationUseCase(paymentIntentId: string): Promise<void> {
  const reference = await getPaymentReferenceUseCase(paymentIntentId);
  if (reference?.status !== 'disputed') return;
  await openDisputeApplicationUseCase(paymentIntentId);
  for (const dispute of await listOpenDisputesOfPaymentUseCase(paymentIntentId)) {
    await reconcileDisputeApplicationUseCase(dispute.id, paymentIntentId);
  }
}
