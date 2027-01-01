import { providerActivity } from '../../factory';

/** O pagamento como o aviso do Stripe o traria, para o app confirmar a compra pelo mesmo caminho. */
export function getProviderPaymentObjectUseCase(
  paymentIntentId: string
): Promise<Record<string, unknown>> {
  return providerActivity.getPaymentObject(paymentIntentId);
}
