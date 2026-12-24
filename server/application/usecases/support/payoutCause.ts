import type { CaseCause } from '../../../domain/casework';
import {
  getPayoutEntryForReferenceUseCase,
  listOwnerPaymentAccountsUseCase,
  type PayoutHoldReason,
} from '../../../domain/payment';
import type { SupportPurchase } from './supportPurchase';
import { cause } from './ticketCause';

const HOLD_CAUSE: Record<PayoutHoldReason, CaseCause['code']> = {
  dispute: 'payout_dispute',
  claim: 'payout_claim',
  service_proof: 'payout_proof',
  refund: 'payout_refund',
};

/** P1 — o motivo exato de o repasse desta venda não ter chegado. `null`: a venda não gera repasse. */
export async function causeOfPayout(
  purchase: SupportPurchase,
  now: Date
): Promise<CaseCause | null> {
  const entry = await getPayoutEntryForReferenceUseCase(purchase.type, purchase.subject.id);
  if (!entry) return null;
  const amountMinor = entry.partnerAmountMinor;
  if (entry.status === 'released') {
    return cause('payout_sent', { amountMinor, date: entry.releasedAt });
  }
  if (entry.status === 'canceled') {
    const lost = entry.canceledReason === 'dispute_lost';
    return cause(lost ? 'payout_dispute' : 'payout_refunded', { amountMinor });
  }
  const [hold] = entry.holdReasons ?? [];
  if (hold) return cause(HOLD_CAUSE[hold], { amountMinor, date: entry.releaseAt });
  if (Date.parse(entry.releaseAt) > now.getTime()) {
    return cause('payout_waiting', { amountMinor, date: entry.releaseAt });
  }
  const accounts = purchase.sellerUid
    ? await listOwnerPaymentAccountsUseCase(purchase.sellerUid)
    : [];
  const account = accounts.find((candidate) => candidate.accountKey === entry.accountKey);
  return account && !account.payoutsEnabled
    ? cause('payout_account', { amountMinor })
    : cause('payout_ready', { amountMinor });
}
