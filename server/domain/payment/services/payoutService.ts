import type { ChargeSettlement, PaymentGatewayPort } from '../ports/paymentGatewayPort';
import type { PayoutEntryRepositoryPort } from '../ports/payoutEntryRepositoryPort';
import type { PayoutTransferPort } from '../ports/payoutTransferPort';
import type { DisputeOutcome } from '../types/paymentDispute';
import type { PayoutEntry, PayoutEntryView, PayoutHoldReason } from '../types/payoutEntry';
import {
  computeReleaseAt,
  partnerAmountAfterRefunds,
  payoutExpectedAt,
  withHold,
  withoutHold,
} from '../utils/payoutRules';
import type { DebtService } from './debtService';

export interface RecordSaleInput {
  referenceType: string;
  referenceId: string;
  code: string;
  accountKey: string;
  paymentIntentId: string;
  chargeId: string;
  grossMinor: number;
  buyerFeesMinor: number;
  platformFeeMinor: number;
  serviceStartsAt: string;
  serviceEndsAt: string;
  timeZone: string | null;
  units: number;
  title?: string;
  /** Retenções desde a criação (ex.: `service_proof`), para não haver momento em que o repasse saia. */
  holdReasons?: PayoutHoldReason[];
}

export interface ReleaseSummary {
  released: number;
  /** Conta do CNPJ ainda sem repasses habilitados: a entrada espera a próxima rodada. */
  waitingAccount: number;
  failed: number;
}

/** Consulta só o que o repasse precisa da conta do CNPJ (evita depender do serviço inteiro). */
export interface PayoutDestinationLookup {
  getPayoutDestination(accountKey: string): Promise<string | null>;
}

function toEntryView(entry: PayoutEntry, now: Date): PayoutEntryView {
  const refunds = Object.values(entry.refunds);
  const refundedMinor = refunds.reduce((sum, refund) => sum + refund.amountMinor, 0);
  const refundedFees = refunds.reduce((sum, refund) => sum + refund.buyerFeesMinor, 0);
  const buyerFeesMinor = Math.max(0, entry.buyerFeesMinor - refundedFees);
  // O que sobra depois das taxas do comprador, dos reembolsos e da parte do proprietário é a taxa que ele assumiu.
  const platformFeeMinor = Math.max(
    0,
    entry.grossMinor - buyerFeesMinor - refundedMinor - entry.partnerAmountMinor
  );
  const expectedAt = payoutExpectedAt(entry);
  return {
    id: entry.id,
    referenceType: entry.referenceType,
    referenceId: entry.referenceId,
    code: entry.code,
    title: entry.title ?? null,
    accountKey: entry.accountKey,
    grossMinor: entry.grossMinor,
    buyerFeesMinor,
    refundedMinor,
    platformFeeMinor,
    partnerAmountMinor: entry.partnerAmountMinor,
    offsetMinor: entry.offsetMinor ?? 0,
    status: entry.status,
    holdReasons: entry.holdReasons ?? [],
    serviceStartsAt: entry.serviceStartsAt,
    serviceEndsAt: entry.serviceEndsAt,
    timeZone: entry.timeZone,
    units: entry.units,
    method: entry.method,
    releaseAt: entry.releaseAt,
    releasedAt: entry.releasedAt ?? null,
    pixPayment: entry.pixPayment ?? null,
    expectedAt,
    arrived: entry.status === 'released' && expectedAt <= now.toISOString(),
    canceledReason: entry.canceledReason ?? null,
    createdAt: entry.createdAt,
  };
}

export function entryIdFor(referenceType: string, referenceId: string): string {
  return `po_${referenceType}_${referenceId}`;
}

/** Repasses por venda (D14): retidos até o fim do serviço + 48 h e transferidos pelo job. */
export class PayoutService {
  constructor(
    private readonly entries: PayoutEntryRepositoryPort,
    private readonly transfers: PayoutTransferPort,
    private readonly accounts: PayoutDestinationLookup,
    private readonly debts: Pick<DebtService, 'offsetFromPayout' | 'createDebt'>,
    private readonly gateway: Pick<PaymentGatewayPort, 'getChargeSettlement'>,
    private readonly now: () => Date = () => new Date()
  ) {}

  async getForReference(referenceType: string, referenceId: string): Promise<PayoutEntry | null> {
    return this.entries.get(entryIdFor(referenceType, referenceId));
  }

  /** Repasses já pagos desde `sinceIso` (Ganhos, p20). */
  async listReleasedForAccounts(
    accountKeys: string[],
    sinceIso: string,
    limit: number
  ): Promise<PayoutEntryView[]> {
    return this.toViews(await this.entries.listReleasedSince(accountKeys, sinceIso, limit));
  }

  /** Repasses de várias vendas do mesmo tipo (ex.: os pedidos de um evento). */
  async listForReferences(
    referenceType: string,
    referenceIds: string[]
  ): Promise<PayoutEntryView[]> {
    const entries = await this.entries.getMany(
      referenceIds.map((referenceId) => entryIdFor(referenceType, referenceId))
    );
    return this.toViews(entries);
  }

  /** Extrato do parceiro, paginado por cursor (AGENTS.md §6.4). */
  async listForAccounts(
    accountKeys: string[],
    limit: number,
    cursor?: string
  ): Promise<{ data: PayoutEntryView[]; nextCursor: string | null }> {
    const entries = await this.entries.listByAccountKeys(accountKeys, limit, cursor);
    const last = entries[entries.length - 1];
    return {
      data: this.toViews(entries),
      nextCursor: entries.length === limit && last ? last.id : null,
    };
  }

  async listOpenForAccounts(accountKeys: string[], limit: number): Promise<PayoutEntryView[]> {
    return this.toViews(await this.entries.listOpenByAccountKeys(accountKeys, limit));
  }

  /** Chamado pelo webhook de pagamento confirmado; repetir não cria outra entrada. */
  async recordSale(input: RecordSaleInput): Promise<PayoutEntry> {
    const existing = await this.getForReference(input.referenceType, input.referenceId);
    if (existing) return existing;
    const nowIso = this.now().toISOString();
    const amounts = partnerAmountAfterRefunds({ ...input, refundedServiceMinor: 0 });
    const settlement = await this.settlementOf(input.chargeId);
    return this.entries.createIfAbsent({
      id: entryIdFor(input.referenceType, input.referenceId),
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      code: input.code,
      ...(input.title ? { title: input.title.slice(0, 160) } : {}),
      accountKey: input.accountKey,
      paymentIntentId: input.paymentIntentId,
      chargeId: input.chargeId,
      grossMinor: input.grossMinor,
      buyerFeesMinor: input.buyerFeesMinor,
      platformFeeMinor: input.platformFeeMinor,
      partnerAmountMinor: amounts.partnerAmountMinor,
      serviceStartsAt: input.serviceStartsAt,
      serviceEndsAt: input.serviceEndsAt,
      timeZone: input.timeZone,
      units: input.units,
      ...settlement,
      releaseAt: computeReleaseAt(input.serviceEndsAt),
      ...(input.holdReasons?.length
        ? { status: 'on_hold' as const, holdReasons: [...new Set(input.holdReasons)] }
        : { status: 'pending' as const }),
      refunds: {},
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  /** Completa o dia do dinheiro das vendas que o Stripe ainda não tinha fechado na confirmação. */
  async fillSettlements(limit = 50): Promise<number> {
    let filled = 0;
    for (const entry of await this.entries.listWithoutSettlement(limit)) {
      const settlement = await this.settlementOf(entry.chargeId);
      if (!settlement.availableOn) continue;
      await this.entries.update(entry.id, (current) => ({
        ...current,
        ...settlement,
        updatedAt: this.now().toISOString(),
      }));
      filled += 1;
    }
    return filled;
  }

  /** O repasse não depende desta data: sem resposta do Stripe, ela é completada depois. */
  private async settlementOf(chargeId: string): Promise<ChargeSettlement> {
    try {
      const { method, availableOn } = await this.gateway.getChargeSettlement(chargeId);
      return { method, availableOn };
    } catch (error) {
      console.error(
        { domain: 'payment', operation: 'payout.settlement' },
        'Dia do dinheiro não lido no Stripe',
        error instanceof Error ? error.name : 'unknown'
      );
      return { method: null, availableOn: null };
    }
  }

  private toViews(entries: PayoutEntry[]): PayoutEntryView[] {
    const now = this.now();
    return entries.map((entry) => toEntryView(entry, now));
  }

  /**
   * Desconta um reembolso concluído antes do repasse. A chave identifica o reembolso: o mesmo reembolso
   * chega pela resposta do Stripe e pelo webhook, e só conta uma vez.
   */
  async applyRefund(params: {
    referenceType: string;
    referenceId: string;
    refundKey: string;
    amountMinor: number;
    buyerFeesMinor: number;
  }): Promise<PayoutEntry | null> {
    const id = entryIdFor(params.referenceType, params.referenceId);
    let owedBack = 0;
    const updated = await this.entries.update(id, (entry) => {
      if (entry.refunds[params.refundKey]) return null;
      const refunds = {
        ...entry.refunds,
        [params.refundKey]: {
          amountMinor: params.amountMinor,
          buyerFeesMinor: Math.min(params.buyerFeesMinor, params.amountMinor),
          at: this.now().toISOString(),
        },
      };
      const refundedMinor = Object.values(refunds).reduce((sum, r) => sum + r.amountMinor, 0);
      const refundedServiceMinor = Object.values(refunds).reduce(
        (sum, r) => sum + (r.amountMinor - r.buyerFeesMinor),
        0
      );
      const { partnerAmountMinor } = partnerAmountAfterRefunds({ ...entry, refundedServiceMinor });
      if (entry.status === 'released') {
        // Já transferido: a diferença vira dívida do CNPJ (B29), e a entrada registra o reembolso.
        owedBack = Math.max(0, entry.partnerAmountMinor - partnerAmountMinor);
        return { ...entry, refunds, partnerAmountMinor, updatedAt: this.now().toISOString() };
      }
      const fullyRefunded = refundedMinor >= entry.grossMinor;
      return {
        ...entry,
        refunds,
        partnerAmountMinor,
        ...(fullyRefunded
          ? { status: 'canceled' as const, canceledReason: 'fully_refunded' as const }
          : {}),
        updatedAt: this.now().toISOString(),
      };
    });
    if (updated && owedBack > 0) {
      await this.debts.createDebt({
        accountKey: updated.accountKey,
        reason: 'post_release_refund',
        referenceType: updated.referenceType,
        referenceId: `${updated.referenceId}_${params.refundKey}`,
        amountMinor: owedBack,
      });
    }
    return updated;
  }

  /** Venda reagendada (D16, 4A): o repasse passa a sair 48 h depois do fim na nova data. */
  async reschedule(
    referenceType: string,
    referenceId: string,
    service: { startsAt: string; endsAt: string }
  ): Promise<PayoutEntry | null> {
    return this.entries.update(entryIdFor(referenceType, referenceId), (current) =>
      current.status === 'pending' || current.status === 'on_hold'
        ? {
            ...current,
            serviceStartsAt: service.startsAt,
            serviceEndsAt: service.endsAt,
            releaseAt: computeReleaseAt(service.endsAt),
            updatedAt: this.now().toISOString(),
          }
        : null
    );
  }

  /** Contestação aberta: o repasse espera a decisão (D14). */
  async holdForDispute(paymentIntentId: string): Promise<PayoutEntry | null> {
    const entry = await this.entries.getByPaymentIntentId(paymentIntentId);
    return entry ? this.setHold(entry.id, 'dispute', true) : null;
  }

  /** Retém a venda pela referência; sem entrada, não faz nada. */
  async hold(
    referenceType: string,
    referenceId: string,
    reason: PayoutHoldReason
  ): Promise<PayoutEntry | null> {
    return this.setHold(entryIdFor(referenceType, referenceId), reason, true);
  }

  /** Solta uma retenção da venda pela referência; sem entrada ou sem essa retenção, não faz nada. */
  async releaseHold(
    referenceType: string,
    referenceId: string,
    reason: PayoutHoldReason
  ): Promise<PayoutEntry | null> {
    return this.setHold(entryIdFor(referenceType, referenceId), reason, false);
  }

  /** Retém ou solta a venda por um motivo; as outras retenções continuam valendo. */
  async setHold(
    entryId: string,
    reason: PayoutHoldReason,
    hold: boolean
  ): Promise<PayoutEntry | null> {
    return this.entries.update(entryId, (current) => {
      const next = hold ? withHold(current, reason) : withoutHold(current, reason);
      return next ? { ...next, updatedAt: this.now().toISOString() } : null;
    });
  }

  /**
   * Contestação encerrada. Ganha, ou perdida com prova de uso (a plataforma arca), o repasse volta à
   * fila. Perdida sem prova: o proprietário não recebe a venda ou, se já recebeu, a parte dele vira
   * dívida do CNPJ (D14, D16).
   */
  async closeDispute(
    paymentIntentId: string,
    outcome: DisputeOutcome
  ): Promise<PayoutEntry | null> {
    const entry = await this.entries.getByPaymentIntentId(paymentIntentId);
    if (!entry) return null;
    if (entry.status === 'released') {
      if (outcome === 'lost_partner_pays') {
        await this.debts.createDebt({
          accountKey: entry.accountKey,
          reason: 'dispute_lost',
          referenceType: entry.referenceType,
          referenceId: entry.referenceId,
          amountMinor: entry.partnerAmountMinor,
        });
      }
      return entry;
    }
    if (outcome !== 'lost_partner_pays') return this.setHold(entry.id, 'dispute', false);
    return this.entries.update(entry.id, (current) => {
      if (!current.holdReasons?.includes('dispute')) return null;
      const { holdReasons: _released, ...rest } = current;
      return {
        ...rest,
        status: 'canceled',
        canceledReason: 'dispute_lost',
        partnerAmountMinor: 0,
        updatedAt: this.now().toISOString(),
      };
    });
  }

  /** Job de hora em hora: idempotente, pode rodar de novo sem transferir duas vezes. */
  async releaseDue(limit = 200): Promise<ReleaseSummary> {
    const summary: ReleaseSummary = { released: 0, waitingAccount: 0, failed: 0 };
    const due = await this.entries.listDue(this.now().toISOString(), limit);
    for (const entry of due) {
      try {
        const destination = await this.accounts.getPayoutDestination(entry.accountKey);
        if (!destination) {
          summary.waitingAccount += 1;
          continue;
        }
        // Dívida vencida do CNPJ sai do repasse antes da transferência (D14).
        const offsetMinor = await this.debts.offsetFromPayout({
          accountKey: entry.accountKey,
          payoutEntryId: entry.id,
          availableMinor: entry.partnerAmountMinor,
        });
        const transferMinor = entry.partnerAmountMinor - offsetMinor;
        const transfer =
          transferMinor > 0
            ? await this.transfers.createTransfer({
                amountMinor: transferMinor,
                destinationAccountId: destination,
                sourceChargeId: entry.chargeId,
                transferGroup: entry.referenceId,
                // Mesma chave em toda rodada: o Stripe devolve a transferência já criada.
                idempotencyKey: `tr_${entry.id}`,
                metadata: {
                  referenceType: entry.referenceType,
                  referenceId: entry.referenceId,
                  payoutEntryId: entry.id,
                },
              })
            : null;
        await this.entries.update(entry.id, (current) =>
          current.status === 'pending'
            ? {
                ...current,
                status: 'released',
                ...(transfer ? { transferId: transfer.transferId } : {}),
                ...(offsetMinor > 0 ? { offsetMinor } : {}),
                releasedAt: this.now().toISOString(),
                updatedAt: this.now().toISOString(),
              }
            : null
        );
        summary.released += 1;
      } catch (error) {
        // Uma entrada com problema não pode travar as outras; a próxima rodada tenta de novo.
        summary.failed += 1;
        console.error({ domain: 'payment', operation: 'payout.release' }, 'falhou', {
          entryId: entry.id,
          // O código diz o motivo da recusa (conta sem permissão, sem saldo); a mensagem pode trazer dados.
          code: error instanceof Error && 'code' in error ? error.code : 'UNKNOWN',
        });
      }
    }
    return summary;
  }
}
