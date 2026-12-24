import { cancelBookingByTeamUseCase } from '../../../../../domain/bookings';
import {
  CaseworkError,
  finishPaymentCheckCaseUseCase,
  type OutsideRefundReason,
  type SupportCase,
} from '../../../../../domain/casework';
import { getRefundedTotalUseCase, releasePayoutHoldUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { requestTicketRefundUseCase } from '../../../../../domain/ticketing';
import { releaseServiceProofHold } from '../../../bookings/releaseServiceProofHold';
import { queuePurchaseCanceledEmail } from '../../../emails/queuePurchaseEmail';
import { completeRefundApplicationUseCase } from '../../../refunds/completeRefundApplicationUseCase';
import { notifyOutsideRefundCancellation } from '../../supportNotices';
import type { SupportPurchase } from '../../supportPurchase';
import { recordCaseAudit } from '../caseAudit';
import { heldPaymentCheck } from './heldPaymentCheck';
import { outsideRefundLimitsOf } from './outsideRefundRules';

/**
 * O valor inteiro já voltou ao comprador pelo Stripe: a compra termina no app, sem devolver de novo, sem
 * multa ao parceiro e com a vaga de volta à venda (D56).
 */
export async function cancelOutsideRefundedPurchaseApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  decision: { reason: OutsideRefundReason; note: string }
): Promise<SupportCase> {
  const held = await heldPaymentCheck(actor, caseId, 'refund_outside_app');
  const { agent, supportCase, paymentIntentId, purchase } = held;
  // O valor que vale é o do Stripe agora, e não o de quando o caso abriu.
  const refund = await getRefundedTotalUseCase(paymentIntentId);
  const reference = refund.outsideRefundIds[0];
  const isDone = isAlreadyRefunded(purchase);
  if (
    !reference ||
    (!isDone && (await outsideRefundLimitsOf(purchase, refund)).cancelBlock !== null)
  ) {
    throw new CaseworkError(
      'REFUND_NOT_AVAILABLE',
      'Só uma compra sem uso, com o valor inteiro devolvido e o repasse ainda aqui, pode ser cancelada.'
    );
  }
  if (!isDone) await endPurchase(purchase, supportCase, { staffUid: agent.uid, reference });
  await releasePayoutHoldUseCase(purchase.type, purchase.subject.id, 'refund');

  const finished = await finishPaymentCheckCaseUseCase(caseId, 'purchase_canceled', {
    staffUid: agent.uid,
    ...decision,
  });
  await recordCaseAudit(actor, 'case.outsideRefund.cancel', finished, {
    ...decision,
    flags: ['stepUp'],
  });
  await notifyOutsideRefundCancellation(finished, {
    buyerUid: purchase.buyerUid,
    sellerUid: purchase.sellerUid,
    amountMinor: purchase.totalMinor,
  });
  return finished;
}

/** Tentativa anterior que cancelou a compra e parou antes de fechar o caso. */
const isAlreadyRefunded = (purchase: SupportPurchase): boolean =>
  (purchase.type === 'booking' ? purchase.booking.status : purchase.order.status) === 'refunded';

async function endPurchase(
  purchase: SupportPurchase,
  supportCase: SupportCase,
  { staffUid, reference }: { staffUid: string; reference: string }
): Promise<void> {
  if (purchase.type === 'ticket_order') {
    const { refund } = await requestTicketRefundUseCase(
      { uid: staffUid, admin: true },
      {
        orderId: purchase.order.id,
        reason: `outside_refund ${supportCase.code}`,
        idempotencyKey: `outside_refund_${purchase.order.id}`,
      }
    );
    await completeRefundApplicationUseCase(
      { kind: 'ticket', id: refund.id },
      { reference, amountMinor: 0 }
    );
    await queuePurchaseCanceledEmail(
      { type: 'ticket_order', id: purchase.order.id },
      purchase.buyerUid,
      { refundId: refund.id }
    );
    return;
  }
  const { booking } = purchase;
  await cancelBookingByTeamUseCase(booking.id, staffUid, 'outside_refund');
  await completeRefundApplicationUseCase(
    { kind: 'booking', id: booking.id },
    { reference, amountMinor: booking.totalMinor }
  );
  await releaseServiceProofHold(booking.id);
  await queuePurchaseCanceledEmail({ type: 'booking', id: booking.id }, booking.buyerId);
}
