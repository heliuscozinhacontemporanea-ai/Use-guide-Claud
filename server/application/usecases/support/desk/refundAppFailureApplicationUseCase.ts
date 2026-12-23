import type { AuditFlag } from '../../../../domain/audit';
import { cancelBookingForAppFailureUseCase } from '../../../../domain/bookings';
import {
  type AppFailureReason,
  type CaseAgent,
  CaseworkError,
  finishCaseRefundUseCase,
  getDeskCaseUseCase,
  openCaseIncidentUseCase,
  planCaseRefundUseCase,
  requestCaseRefundApprovalUseCase,
  type SupportCase,
} from '../../../../domain/casework';
import {
  getPayoutEntryForReferenceUseCase,
  processProviderRefundUseCase,
} from '../../../../domain/payment';
import { hasOtherStaffInRoleUseCase, type StaffActor, StaffError } from '../../../../domain/staff';
import { releaseServiceProofHold } from '../../bookings/releaseServiceProofHold';
import { processTicketRefundApplicationUseCase } from '../../processTicketRefundApplicationUseCase';
import { notifyAppFailureRefund } from '../supportNotices';
import { loadSupportPurchase, type SupportPurchase } from '../supportPurchase';
import { caseAgentOf, refundLimitOf } from './caseAccess';
import { recordCaseAudit } from './caseAudit';

export interface AppFailureRefundResult {
  supportCase: SupportCase;
  outcome: 'refunded' | 'awaiting_second_person';
}

/**
 * Falha do app sem solução antes do evento (D54, decisão 5): valor inteiro de volta, com a taxa de
 * serviço, sem multa ao parceiro, vaga de volta à venda e a causa para a Operação técnica.
 */
export async function refundAppFailureApplicationUseCase(
  actor: StaffActor,
  id: string,
  input: { reason: AppFailureReason; note: string }
): Promise<AppFailureRefundResult> {
  const agent = caseAgentOf(actor);
  if (!actor.secondFactorForMoney) {
    throw new StaffError(
      'STEP_UP_REQUIRED',
      'Confirme a segunda etapa para decidir sobre dinheiro.'
    );
  }
  const limitMinor = refundLimitOf(actor);
  if (limitMinor === undefined) throw new StaffError('FORBIDDEN', 'Sem permissão para reembolsar.');

  const { supportCase, purchase } = await refundableCase(agent, id);
  const amountMinor = purchase.totalMinor;
  const { step } = await planCaseRefundUseCase(agent, id, { amountMinor, limitMinor });
  const flags: AuditFlag[] = ['stepUp'];
  if (step === 'awaiting_second_person') {
    const waiting = await requestCaseRefundApprovalUseCase(agent, id, {
      amountMinor,
      reason: input.reason,
    });
    await recordCaseAudit(actor, 'case.refund.request', waiting, input);
    return { supportCase: waiting, outcome: 'awaiting_second_person' };
  }
  if (step === 'confirm_alone') {
    if (await hasOtherStaffInRoleUseCase('financeApprover', [agent.uid])) {
      throw new CaseworkError('REFUND_SAME_PERSON', 'Outra pessoa precisa aprovar este reembolso.');
    }
    if (!actor.recentSecondFactor) {
      throw new StaffError(
        'STEP_UP_REQUIRED',
        'Confirme a segunda etapa para aprovar sem outra pessoa.'
      );
    }
    flags.push('noSecondPerson');
  }

  // O incidente vem antes: se o Stripe falhar, a causa já está com a Operação técnica.
  await openCaseIncidentUseCase(supportCase, { staffUid: agent.uid, note: input.note });
  await refundWholePurchase(purchase, supportCase, agent.uid);
  const finished = await finishCaseRefundUseCase(agent, id, { amountMinor, reason: input.reason });
  await recordCaseAudit(actor, 'case.refund.appFailure', finished, { ...input, flags });
  await notifyAppFailureRefund(finished, {
    buyerUid: purchase.buyerUid,
    sellerUid: purchase.sellerUid,
    amountMinor,
  });
  return { supportCase: finished, outcome: 'refunded' };
}

async function refundableCase(
  agent: CaseAgent,
  id: string
): Promise<{ supportCase: SupportCase; purchase: SupportPurchase }> {
  const { supportCase } = await getDeskCaseUseCase(agent, id);
  const purchase = await loadSupportPurchase(supportCase.subject);
  if (!isWholeAndUnused(purchase)) {
    throw new CaseworkError(
      'REFUND_NOT_AVAILABLE',
      'Só uma compra paga, sem uso e sem reembolso anterior pode ser devolvida por inteiro.'
    );
  }
  // Repasse já enviado: o dinheiro está com o parceiro, e o caso vai para o financeiro.
  const payout = await getPayoutEntryForReferenceUseCase(purchase.type, purchase.subject.id);
  if (payout?.status === 'released') {
    throw new CaseworkError('REFUND_NOT_AVAILABLE', 'O repasse desta venda já foi enviado.');
  }
  return { supportCase, purchase };
}

function isWholeAndUnused(purchase: SupportPurchase): boolean {
  if (purchase.type === 'ticket_order') {
    const used = purchase.tickets.some((ticket) => ticket.status === 'checked_in');
    return purchase.order.status === 'paid' && !used;
  }
  const { booking } = purchase;
  // Cancelada por esta mesma decisão: o Stripe falhou, e a nova tentativa só repete o reembolso.
  if (booking.status === 'canceled') return booking.cancellation?.reason === 'app_failure';
  return booking.status === 'confirmed' && (booking.checkIns ?? []).length === 0;
}

function refundFailed(): CaseworkError {
  return new CaseworkError('REFUND_FAILED', 'O banco recusou a devolução. Tente de novo.');
}

/** A chave é da compra: repetir depois de uma falha no Stripe não devolve duas vezes. */
async function refundWholePurchase(
  purchase: SupportPurchase,
  supportCase: SupportCase,
  staffUid: string
): Promise<void> {
  if (purchase.type === 'ticket_order') {
    const { refund } = await processTicketRefundApplicationUseCase(
      { uid: staffUid, admin: true },
      {
        orderId: purchase.order.id,
        reason: `app_failure ${supportCase.code}`,
        idempotencyKey: `app_failure_${purchase.order.id}`,
      }
    );
    if (refund.status === 'failed') throw refundFailed();
    return;
  }
  const booking = await cancelBookingForAppFailureUseCase(purchase.booking.id, staffUid);
  if (booking.paymentIntentId) {
    const { status } = await processProviderRefundUseCase({
      paymentIntentId: booking.paymentIntentId,
      amountMinor: booking.totalMinor,
      idempotencyKey: `refund_booking_${booking.id}`,
      metadata: { referenceType: 'booking_refund', bookingId: booking.id },
    });
    if (status === 'failed') throw refundFailed();
  }
  await releaseServiceProofHold(booking.id);
}
