import {
  openPaymentCheckCaseUseCase,
  settlePaymentCheckCaseUseCase,
} from '../../../domain/casework';
import { holdPayoutForRefundUseCase, type ProviderRefundActivity } from '../../../domain/payment';
import { DEFAULT_LOCALE } from '../../../shared/kernel/locale';
import { findSupportPurchase, type SupportPurchase } from '../support/supportPurchase';

const STILL_VALID: ReadonlySet<string> = new Set([
  'paid',
  'partially_refunded',
  'confirmed',
  'completed',
  'no_show',
]);

const statusOf = (purchase: SupportPurchase): string =>
  purchase.type === 'booking' ? purchase.booking.status : purchase.order.status;

/**
 * Devolução que não saiu do app, em geral pelo painel do Stripe (D56): a compra continua valendo aqui. Vira
 * caso, e o repasse espera a decisão da equipe. Devolve se abriu um caso novo.
 */
export async function checkOutsideRefund(refund: ProviderRefundActivity): Promise<boolean> {
  const { paymentIntentId, paymentMetadata, paidMinor, refundedMinor } = refund;
  const { referenceType = '', referenceId = '' } = paymentMetadata;
  const purchase = referenceId ? await findSupportPurchase(referenceType, referenceId) : null;
  if (!purchase) {
    // Plano, multa ou dívida: ainda sem caso próprio (débito B146).
    console.error({ domain: 'payment', operation: 'paymentCheck' }, 'reembolso fora do app', {
      paymentIntentId,
      referenceType,
      referenceId,
    });
    return false;
  }
  if (!STILL_VALID.has(statusOf(purchase))) {
    // A compra já terminou: se havia um pagamento parado, foi ele que voltou.
    if (refundedMinor >= paidMinor) {
      await settlePaymentCheckCaseUseCase(
        'payment_unmatched',
        purchase.subject,
        paymentIntentId,
        'payment_returned'
      );
    }
    return false;
  }
  const { supportCase, opened } = await openPaymentCheckCaseUseCase({
    topic: 'refund_outside_app',
    subject: purchase.subject,
    linkId: paymentIntentId,
    cause: { code: 'refund_outside_app', facts: { amountMinor: refundedMinor, paidMinor } },
    relatedUids: [purchase.buyerUid, ...(purchase.sellerUid ? [purchase.sellerUid] : [])],
    locale: DEFAULT_LOCALE,
  });
  if (supportCase.state !== 'resolved') {
    await holdPayoutForRefundUseCase(purchase.type, purchase.subject.id);
  }
  return opened;
}
