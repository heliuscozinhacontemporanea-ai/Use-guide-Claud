import { getPayoutEntryForReferenceUseCase } from '../../../../../domain/payment';
import { isWholeAndUnused, type SupportPurchase, wasCanceledFor } from '../../supportPurchase';

interface RefundedTotal {
  refundedMinor: number;
  paidMinor: number;
}

/** Por que a compra não pode mais ser cancelada junto do dinheiro que voltou; `null`: pode. */
export type CancelBlock = 'partial' | 'used' | 'payout_sent' | null;

type Payout = Awaited<ReturnType<typeof getPayoutEntryForReferenceUseCase>>;

function cancelBlockOf(
  purchase: SupportPurchase,
  { refundedMinor, paidMinor }: RefundedTotal,
  payout: Payout
): CancelBlock {
  if (refundedMinor < paidMinor) return 'partial';
  if (wasCanceledFor(purchase, 'outside_refund')) return null;
  if (!isWholeAndUnused(purchase)) return 'used';
  return payout?.status === 'released' ? 'payout_sent' : null;
}

/**
 * O parceiro ainda pode receber esta venda? No Brasil, toda transferência precisa da cobrança de origem, e o
 * Stripe só transfere o que sobrou dela depois das devoluções.
 * Referência: https://docs.stripe.com/connect/separate-charges-and-transfers#transfer-availability
 */
function canStillPayPartner({ refundedMinor, paidMinor }: RefundedTotal, payout: Payout): boolean {
  if (payout?.status !== 'pending' && payout?.status !== 'on_hold') return true;
  return paidMinor - refundedMinor >= payout.partnerAmountMinor;
}

/** O que ainda dá para decidir sobre uma compra devolvida fora do app (D56). */
export async function outsideRefundLimitsOf(
  purchase: SupportPurchase,
  refund: RefundedTotal
): Promise<{ cancelBlock: CancelBlock; partnerPayable: boolean }> {
  const payout = await getPayoutEntryForReferenceUseCase(purchase.type, purchase.subject.id);
  return {
    cancelBlock: cancelBlockOf(purchase, refund, payout),
    partnerPayable: canStillPayPartner(refund, payout),
  };
}
