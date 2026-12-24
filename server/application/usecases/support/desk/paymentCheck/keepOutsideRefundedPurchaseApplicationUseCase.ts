import {
  CaseworkError,
  finishPaymentCheckCaseUseCase,
  type OutsideRefundReason,
  type SupportCase,
} from '../../../../../domain/casework';
import { getRefundedTotalUseCase, releasePayoutHoldUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { recordCaseAudit } from '../caseAudit';
import { heldPaymentCheck } from './heldPaymentCheck';
import { outsideRefundLimitsOf } from './outsideRefundRules';

/**
 * A compra continua valendo e o parceiro recebe inteiro: o Use Guide arca com o que voltou ao comprador fora
 * do app, dentro da alçada de quem decide (D56).
 */
export async function keepOutsideRefundedPurchaseApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  decision: { reason: OutsideRefundReason; note: string }
): Promise<SupportCase> {
  const held = await heldPaymentCheck(actor, caseId, 'refund_outside_app');
  const { purchase, agent } = held;
  const refund = await getRefundedTotalUseCase(held.paymentIntentId);
  if (!(await outsideRefundLimitsOf(purchase, refund)).partnerPayable) {
    throw new CaseworkError(
      'REFUND_NOT_AVAILABLE',
      'O que sobrou da cobrança não paga a parte do parceiro.'
    );
  }
  if (held.coverLimitMinor !== null && refund.refundedMinor > held.coverLimitMinor) {
    throw new CaseworkError(
      'REFUND_ABOVE_LIMIT',
      'O valor passa da sua alçada. Encaminhe ao Aprovador financeiro.'
    );
  }
  await releasePayoutHoldUseCase(purchase.type, purchase.subject.id, 'refund');
  const finished = await finishPaymentCheckCaseUseCase(caseId, 'purchase_kept', {
    staffUid: agent.uid,
    ...decision,
  });
  await recordCaseAudit(actor, 'case.outsideRefund.keep', finished, {
    ...decision,
    flags: ['stepUp'],
  });
  return finished;
}
