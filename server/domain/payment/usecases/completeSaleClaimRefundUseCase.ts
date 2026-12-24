import { saleClaimService } from '../factory';

/** `refundReference`: o reembolso no Stripe ou o código do Pix pago pela equipe. */
export function completeSaleClaimRefundUseCase(claimId: string, refundReference: string) {
  return saleClaimService.completeRefund(claimId, refundReference);
}
