import { finishRefundRecoveryCaseUseCase } from '../../../domain/casework';
import {
  applyPayoutRefundUseCase,
  completeSaleClaimRefundUseCase,
  type RefundRecovery,
  settleRefundRecoveriesByDisputeUseCase,
} from '../../../domain/payment';
import { discountBookingRefund } from './completeRefundApplicationUseCase';

/**
 * Contestação perdida: o banco já devolveu a compra inteira, e o reembolso que estava por fazer não é mais
 * devido. O desconto no repasse vem antes do fim da contestação, que decide sobre o que sobrou.
 */
export async function settleRefundsByDisputeApplicationUseCase(
  paymentIntentId: string
): Promise<void> {
  for (const recovery of await settleRefundRecoveriesByDisputeUseCase(paymentIntentId)) {
    await discount(recovery);
    if (recovery.caseId) {
      await finishRefundRecoveryCaseUseCase(recovery.caseId, 'settled_by_dispute');
    }
  }
}

async function discount(recovery: RefundRecovery): Promise<void> {
  const { source, amountMinor, serviceFeeMinor } = recovery;
  if (source.kind === 'booking') await discountBookingRefund(source.id, amountMinor);
  if (source.kind === 'claim') await completeSaleClaimRefundUseCase(source.id, recovery.id);
  if (source.kind === 'ticket') {
    await applyPayoutRefundUseCase({
      referenceType: recovery.referenceType,
      referenceId: recovery.referenceId,
      refundKey: source.id,
      amountMinor,
      serviceFeeMinor,
    });
  }
}
