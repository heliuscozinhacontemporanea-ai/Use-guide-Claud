import { openPaymentCheckCaseUseCase } from '../../../domain/casework';
import {
  getPaymentReferenceUseCase,
  getPayoutEntryForReferenceUseCase,
  getProviderPaymentObjectUseCase,
  markAccountDebtPaidUseCase,
  type ProviderPayment,
} from '../../../domain/payment';
import { DEFAULT_LOCALE } from '../../../shared/kernel/locale';
import { confirmPaidBookingApplicationUseCase } from '../bookings/confirmPaidBookingApplicationUseCase';
import { reapplyOpenDisputeApplicationUseCase } from '../disputes/reapplyOpenDisputeApplicationUseCase';
import { confirmPaidTicketOrderApplicationUseCase } from '../purchases/confirmPaidTicketOrderApplicationUseCase';
import { activatePlanPaymentApplicationUseCase } from '../activatePlanPaymentApplicationUseCase';
import { findSupportPurchase, type SupportPurchase } from '../support/supportPurchase';

/** `null`: o pagamento não é de uma venda, de um plano nem de uma dívida do app. */
export type PaymentCheckResult = 'settled' | 'corrected' | 'case_opened' | null;

/** O dinheiro já está voltando, ou o banco decide: não há compra a confirmar. */
const NOT_KEPT: ReadonlySet<string> = new Set(['refund_requested', 'refunded', 'disputed']);

/**
 * Um pagamento aprovado no Stripe contra o app (D56). Só confirma sozinha o que já está pago; o que a compra
 * não aceita mais vira caso, porque dinheiro a devolver passa por uma pessoa.
 */
export async function checkProviderPayment(payment: ProviderPayment): Promise<PaymentCheckResult> {
  const { metadata, paymentIntentId } = payment;
  const { referenceType, referenceId } = metadata;
  if (!referenceId) return null;
  // O dinheiro já voltou inteiro (valor errado, fora do prazo): não há o que confirmar nem devolver.
  if (payment.returned) return 'settled';
  if (referenceType === 'ticket_order' || referenceType === 'booking') {
    return checkPurchase(referenceType, referenceId, payment);
  }
  if (referenceType === 'account_debt') {
    return (await markAccountDebtPaidUseCase(referenceId, paymentIntentId))
      ? 'corrected'
      : 'settled';
  }
  if (referenceType === 'plan_payment') {
    const status = (await getPaymentReferenceUseCase(paymentIntentId))?.status;
    if (status === 'succeeded' || NOT_KEPT.has(status ?? '')) return 'settled';
    await activatePlanPaymentApplicationUseCase(paymentIntentId, metadata);
    return 'corrected';
  }
  return null;
}

async function checkPurchase(
  type: 'ticket_order' | 'booking',
  id: string,
  { paymentIntentId }: ProviderPayment
): Promise<PaymentCheckResult> {
  const reference = await getPaymentReferenceUseCase(paymentIntentId);
  if (NOT_KEPT.has(reference?.status ?? '')) return 'settled';
  // O repasse é gravado depois da compra: se existe para este pagamento, tudo antes dele também foi feito.
  const payout = await getPayoutEntryForReferenceUseCase(type, id);
  if (payout?.paymentIntentId === paymentIntentId) return 'settled';

  const purchase = await findSupportPurchase(type, id);
  if (!purchase) {
    console.error({ domain: 'payment', operation: 'paymentCheck' }, 'pago e sem compra no app', {
      paymentIntentId,
      referenceType: type,
      referenceId: id,
    });
    return null;
  }
  const intent = await getProviderPaymentObjectUseCase(paymentIntentId);
  const result = await (type === 'booking'
    ? confirmPaidBookingApplicationUseCase(intent, id)
    : confirmPaidTicketOrderApplicationUseCase(intent, id));
  if (result === 'confirmed') {
    await reapplyOpenDisputeApplicationUseCase(paymentIntentId);
    return 'corrected';
  }
  const { opened } = await openUnmatched(purchase, paymentIntentId, {
    late: result === 'late',
    amountMinor: typeof intent.amount_received === 'number' ? intent.amount_received : 0,
  });
  return opened ? 'case_opened' : 'settled';
}

function openUnmatched(
  purchase: SupportPurchase,
  paymentIntentId: string,
  { late, amountMinor }: { late: boolean; amountMinor: number }
) {
  return openPaymentCheckCaseUseCase({
    topic: 'payment_unmatched',
    subject: purchase.subject,
    linkId: paymentIntentId,
    cause: {
      code: late ? 'payment_unmatched_late' : 'payment_unmatched_other',
      facts: { amountMinor },
    },
    relatedUids: [purchase.buyerUid, ...(purchase.sellerUid ? [purchase.sellerUid] : [])],
    locale: DEFAULT_LOCALE,
  });
}
