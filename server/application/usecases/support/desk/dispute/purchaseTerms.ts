import type { CancellationPolicyFamily } from '../../../../../shared/kernel/cancellationPolicy';
import type { TermsAcceptance } from '../../../../../shared/kernel/legalTerms';
import type { SupportPurchase } from '../../supportPurchase';

/** O que o comprador aceitou ao pagar: prova numa contestação. */
export interface PurchaseTerms {
  paidAt: string;
  family: CancellationPolicyFamily;
  policy: string;
  acceptance: TermsAcceptance | null;
}

export function purchaseTermsOf(purchase: SupportPurchase): PurchaseTerms {
  if (purchase.type === 'ticket_order') {
    const { order } = purchase;
    return {
      paidAt: order.paidAt ?? order.createdAt,
      family: 'event',
      policy: order.salesPolicySnapshot.cancellationPolicy,
      acceptance: order.termsAcceptance ?? null,
    };
  }
  const { booking } = purchase;
  return {
    paidAt: booking.createdAt,
    family: booking.kind === 'transfer' ? 'transfer' : 'booking',
    policy: booking.offerSnapshot.cancellationPolicy,
    acceptance: booking.termsAcceptance ?? null,
  };
}
