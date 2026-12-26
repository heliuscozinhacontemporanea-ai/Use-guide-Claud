import { partnerShareNotDue } from '../errors/refundRecoveryErrors';
import type { PayoutEntryRepositoryPort } from '../ports/payoutEntryRepositoryPort';
import type { RefundRecoveryRepositoryPort } from '../ports/refundRecoveryRepositoryPort';
import type { PayoutEntry } from '../types/payoutEntry';
import type { RefundRecovery } from '../types/refundRecovery';
import { isDueOutsideStripe, isPayoutOpen, withHold, withoutHold } from '../utils/payoutRules';
import { isFinished, refundRecoveryId, withoutKey } from '../utils/refundRecoveryRules';
import type { DebtService } from './debtService';
import { entryIdFor } from './payoutService';

export interface PartnerShareInput {
  referenceType: string;
  referenceId: string;
  /** Dono da conta do CNPJ que vendeu. */
  recipientUid: string;
  title: string;
}

/**
 * Parte do parceiro numa compra que continua valendo, mas cujo valor já voltou ao comprador pelo painel do
 * Stripe (D57). No Brasil, a transferência precisa da cobrança de origem e só leva o que sobrou dela: sem
 * isso, a parte sai por Pix, com a chave que o parceiro informar e duas pessoas (`RefundPixPaymentService`).
 * Referência: https://docs.stripe.com/connect/separate-charges-and-transfers#transfer-availability
 */
export class PartnerShareService {
  constructor(
    private readonly recoveries: RefundRecoveryRepositoryPort,
    private readonly entries: PayoutEntryRepositoryPort,
    private readonly debts: Pick<DebtService, 'offsetFromPayout'>,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** `null`: as dívidas vencidas do CNPJ consomem a venda inteira, e a rotina dos repasses a encerra. */
  async open(input: PartnerShareInput): Promise<RefundRecovery | null> {
    const { referenceType, referenceId } = input;
    const entryId = entryIdFor(referenceType, referenceId);
    const id = refundRecoveryId({ kind: 'partner_share', id: entryId });
    const existing = await this.recoveries.get(id);
    if (existing) return existing;
    const entry = await this.entries.get(entryId);
    if (!entry || !isDueOutsideStripe(entry, this.now())) throw partnerShareNotDue();

    // A mesma regra do repasse comum: a dívida vencida sai antes (D14).
    const offsetMinor = await this.debts.offsetFromPayout({
      accountKey: entry.accountKey,
      payoutEntryId: entryId,
      availableMinor: entry.partnerAmountMinor,
    });
    const amountMinor = entry.partnerAmountMinor - offsetMinor;
    const held = await this.changeEntry(entryId, (current) => ({
      ...(amountMinor > 0
        ? (withHold(current, 'refund') ?? current)
        : (withoutHold(current, 'refund') ?? current)),
      ...(offsetMinor > 0 ? { offsetMinor } : {}),
    }));
    if (!held || amountMinor <= 0) return null;
    return this.recoveries.upsert(id, (current) => current ?? this.shareOf(id, held, input));
  }

  /** O Pix saiu: o repasse termina sem transferência no Stripe. Repetir não muda nada. */
  async settle(recovery: RefundRecovery): Promise<void> {
    const { payment } = recovery;
    if (recovery.source.kind !== 'partner_share' || !payment) return;
    const { paidAt, transactionCode } = payment;
    await this.changeEntry(recovery.source.id, (current) => {
      if (!isPayoutOpen(current)) return null;
      const { holdReasons: _released, ...rest } = current;
      return {
        ...rest,
        status: 'released',
        releasedAt: paidAt,
        pixPayment: { paidAt, transactionCode },
      };
    });
  }

  /** Contestação perdida sem prova de uso: o repasse foi cancelado, e não há mais o que pagar ao parceiro. */
  async cancelByDispute(paymentIntentId: string): Promise<RefundRecovery | null> {
    const entry = await this.entries.getByPaymentIntentId(paymentIntentId);
    if (entry?.status !== 'canceled') return null;
    const id = refundRecoveryId({ kind: 'partner_share', id: entry.id });
    if (!(await this.recoveries.get(id))) return null;
    const at = this.now().toISOString();
    const recovery = await this.recoveries.upsert(id, (current) =>
      !current || isFinished(current)
        ? null
        : {
            ...current,
            ...withoutKey(current),
            status: 'settled_by_dispute',
            approval: null,
            finishedAt: at,
            updatedAt: at,
          }
    );
    return recovery?.status === 'settled_by_dispute' ? recovery : null;
  }

  private changeEntry(
    id: string,
    change: (current: PayoutEntry) => PayoutEntry | null
  ): Promise<PayoutEntry | null> {
    return this.entries.update(id, (current) => {
      const next = change(current);
      return next && { ...next, updatedAt: this.now().toISOString() };
    });
  }

  private shareOf(id: string, entry: PayoutEntry, input: PartnerShareInput): RefundRecovery {
    const at = this.now().toISOString();
    return {
      id,
      source: { kind: 'partner_share', id: entry.id },
      referenceType: entry.referenceType,
      referenceId: entry.referenceId,
      paymentIntentId: entry.paymentIntentId,
      recipientUid: input.recipientUid,
      title: input.title.slice(0, 160),
      code: entry.code,
      amountMinor: entry.partnerAmountMinor - (entry.offsetMinor ?? 0),
      buyerFeesMinor: 0,
      metadata: {},
      status: 'awaiting_key',
      cause: 'outside_refund',
      failureReason: null,
      returnedToBalance: false,
      failedRefundIds: [],
      requestedAt: at,
      failedAt: at,
      attempts: 0,
      providerRefundId: null,
      caseId: null,
      pixKey: null,
      keyRefusedAt: null,
      approval: null,
      payment: null,
      eraseKeyAt: null,
      finishedAt: null,
      createdAt: at,
      updatedAt: at,
    };
  }
}
