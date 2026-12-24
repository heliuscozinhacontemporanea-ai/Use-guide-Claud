import {
  getRefundRecoveryUseCase,
  type RefundSource,
  refundRecoveryId,
} from '../../../domain/payment';

/**
 * Este reembolso já está com o Financeiro: pedir de novo ao Stripe pagaria duas vezes, se ele já tiver
 * saído por Pix.
 */
export async function refundRecoveryStarted(source: RefundSource): Promise<boolean> {
  return (await getRefundRecoveryUseCase(refundRecoveryId(source))) !== null;
}
