import { finishPaymentCheckCaseUseCase, type SupportCase } from '../../../../../domain/casework';
import { getPaymentReferenceUseCase } from '../../../../../domain/payment';
import type { StaffActor } from '../../../../../domain/staff';
import { returnUnacceptedPaymentApplicationUseCase } from '../../../purchases/returnUnacceptedPaymentApplicationUseCase';
import { recordCaseAudit } from '../caseAudit';
import { heldPaymentCheck } from './heldPaymentCheck';

/** Pago no Stripe sem compra que o aceite: o valor inteiro volta ao comprador (D52, D56). */
export async function returnUnmatchedPaymentApplicationUseCase(
  actor: StaffActor,
  caseId: string,
  { note }: { note: string }
): Promise<SupportCase> {
  const held = await heldPaymentCheck(actor, caseId, 'payment_unmatched');
  const { agent, supportCase, paymentIntentId, purchase } = held;
  const isLate = supportCase.cause?.code === 'payment_unmatched_late';
  const reference = await getPaymentReferenceUseCase(paymentIntentId);
  // Já devolvido, por uma tentativa anterior ou pelo aviso do Stripe que chegou depois: só falta fechar.
  if (reference?.status !== 'refund_requested' && reference?.status !== 'refunded') {
    await returnUnacceptedPaymentApplicationUseCase({
      paymentIntentId,
      purchase: purchase.subject,
      ...(isLate
        ? {
            notice: {
              buyerUid: purchase.buyerUid,
              title: purchase.subject.title,
              amountMinor: Number(supportCase.cause?.facts.amountMinor ?? purchase.totalMinor),
            },
          }
        : {}),
    });
  }
  // Não há outra saída para este dinheiro: o motivo é o que a conferência encontrou.
  const reason = isLate ? 'payment_late' : 'payment_mismatch';
  const finished = await finishPaymentCheckCaseUseCase(caseId, 'payment_returned', {
    staffUid: agent.uid,
    reason,
    note,
  });
  await recordCaseAudit(actor, 'case.payment.return', finished, {
    reason,
    note,
    flags: ['stepUp'],
  });
  return finished;
}
