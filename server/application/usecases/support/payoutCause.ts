import type { CaseCause } from '../../../domain/casework';
import {
  getPayoutEntryForReferenceUseCase,
  listOwnerPaymentAccountsUseCase,
  type PayoutHoldReason,
  payoutExpectedAt,
} from '../../../domain/payment';
import type { SupportPurchase } from './supportPurchase';
import { cause } from './ticketCause';

const HOLD_CAUSE: Record<PayoutHoldReason, CaseCause['code']> = {
  dispute: 'payout_dispute',
  claim: 'payout_claim',
  service_proof: 'payout_proof',
  refund: 'payout_refund',
};

async function sellerAccount({ sellerUid }: SupportPurchase, accountKey: string) {
  const accounts = sellerUid ? await listOwnerPaymentAccountsUseCase(sellerUid) : [];
  return accounts.find((candidate) => candidate.accountKey === accountKey);
}

/** P1 — o motivo exato de o repasse desta venda não ter chegado. `null`: a venda não gera repasse. */
export async function causeOfPayout(
  purchase: SupportPurchase,
  now: Date
): Promise<CaseCause | null> {
  const entry = await getPayoutEntryForReferenceUseCase(purchase.type, purchase.subject.id);
  if (!entry) return null;
  const amountMinor = entry.partnerAmountMinor;
  const expectedAt = payoutExpectedAt(entry);
  const waiting = expectedAt > now.toISOString();
  if (entry.status === 'released') {
    if (waiting) return cause('payout_waiting', { amountMinor, date: expectedAt });
    // Enviado e devolvido pelo banco: dizer só "enviado" deixaria o parceiro esperando (D56).
    const refusedMinor = (await sellerAccount(purchase, entry.accountKey))?.refusedDepositMinor;
    return refusedMinor
      ? cause('deposit_refused', { amountMinor: refusedMinor })
      : cause('payout_sent', { amountMinor, date: expectedAt });
  }
  if (entry.status === 'canceled') {
    const lost = entry.canceledReason === 'dispute_lost';
    return cause(lost ? 'payout_dispute' : 'payout_refunded', { amountMinor });
  }
  const [hold] = entry.holdReasons ?? [];
  if (hold) return cause(HOLD_CAUSE[hold], { amountMinor, date: expectedAt });
  if (waiting) return cause('payout_waiting', { amountMinor, date: expectedAt });
  const account = await sellerAccount(purchase, entry.accountKey);
  if (account && !account.payoutsEnabled) {
    // Em análise ou desativada pelo Stripe, não há o que o parceiro completar (D57).
    return cause(account.status === 'pending' ? 'payout_account' : 'payout_blocked', {
      amountMinor,
    });
  }
  // Conta já corrigida: sai na próxima rodada. Por outro motivo, a correção é nossa, e dizer isso seria falso.
  const refusal = entry.transferRefusal?.reason ?? 'account';
  return cause(refusal === 'account' ? 'payout_ready' : 'payout_delayed', { amountMinor });
}
