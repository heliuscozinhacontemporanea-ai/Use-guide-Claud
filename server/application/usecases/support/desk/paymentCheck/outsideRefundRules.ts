import {
  getPayoutEntryForReferenceUseCase,
  isDueOutsideStripe,
} from '../../../../../domain/payment';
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

/** O repasse que o Stripe não transfere mais e, por isso, sai por Pix (D57). */
export interface PartnerPixOption {
  amountMinor: number;
  /** 48 h depois do serviço: antes disso ninguém é pago (AGENTS.md §8.1). */
  from: string;
  /** `early`: ainda não chegou a hora; `held`: reclamação, contestação ou prova do serviço seguram a venda. */
  block: 'early' | 'held' | null;
}

function partnerPixOf(payout: NonNullable<Payout>, now: Date): PartnerPixOption {
  const early = payout.releaseAt > now.toISOString();
  return {
    amountMinor: payout.partnerAmountMinor - (payout.offsetMinor ?? 0),
    from: payout.releaseAt,
    block: isDueOutsideStripe(payout, now) ? null : early ? 'early' : 'held',
  };
}

/** O que ainda dá para decidir sobre uma compra devolvida fora do app (D56). */
export async function outsideRefundLimitsOf(
  purchase: SupportPurchase,
  refund: RefundedTotal,
  now: Date = new Date()
): Promise<{
  cancelBlock: CancelBlock;
  partnerPayable: boolean;
  partnerPix: PartnerPixOption | null;
}> {
  const payout = await getPayoutEntryForReferenceUseCase(purchase.type, purchase.subject.id);
  const partnerPayable = canStillPayPartner(refund, payout);
  return {
    cancelBlock: cancelBlockOf(purchase, refund, payout),
    partnerPayable,
    partnerPix: payout && !partnerPayable ? partnerPixOf(payout, now) : null,
  };
}
