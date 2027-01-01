import { providerActivity } from '../../factory';

/** Quanto entrou e quanto já voltou de um pagamento, no Stripe, agora. */
export function getRefundedTotalUseCase(paymentIntentId: string): Promise<{
  paidMinor: number;
  refundedMinor: number;
  outsideRefundIds: string[];
}> {
  return providerActivity.getRefundedTotal(paymentIntentId);
}
