import {
  assertRecoveryStatus,
  recoveryAlreadyReturned,
  recoveryDisputed,
  recoveryNotFound,
  recoveryWrongStep,
} from '../errors/refundRecoveryErrors';
import type { PaymentGatewayPort, ProviderRefund } from '../ports/paymentGatewayPort';
import type { RefundRecoveryRepositoryPort } from '../ports/refundRecoveryRepositoryPort';
import type {
  MyRefundRecoveryView,
  RefundFailureCause,
  RefundRecovery,
  RefundRecoveryStatus,
  RefundSource,
} from '../types/refundRecovery';
import {
  causeOfFailedRefund,
  isFinished,
  refundRecoveryId,
  statusAfterFailure,
  toMyRecoveryView,
  withoutKey,
} from '../utils/refundRecoveryRules';
import type { PayoutService } from './payoutService';
import { RECOVERY_LIST_LIMIT, type RefundRecoveryInspector } from './refundRecoveryInspector';

export interface RefundFailure {
  source: RefundSource;
  referenceType: string;
  referenceId: string;
  paymentIntentId: string;
  recipientUid: string;
  title: string;
  amountMinor: number;
  buyerFeesMinor: number;
  metadata: Record<string, string>;
  cause: RefundFailureCause;
  failureReason: string | null;
  returnedToBalance: boolean;
  /** `null`: o Stripe nem chegou a criar o reembolso. */
  providerRefundId: string | null;
  /** Quando o reembolso foi pedido ao banco; `null`: agora mesmo. */
  requestedAt: string | null;
}

/** Resposta do Stripe a uma nova tentativa; `failed` já está gravada como nova falha. */
export interface RefundRetryResult {
  recovery: RefundRecovery;
  status: 'succeeded' | 'pending' | 'failed';
}

const RETRY_FROM: readonly RefundRecoveryStatus[] = ['retry', 'awaiting_key', 'key_received'];

/**
 * Reembolso que não chegou ao comprador (D56): tentar de novo pelo Stripe ou, quando o banco recusa, pagar
 * por Pix (`RefundPixPaymentService`). O repasse da venda fica retido até o fim.
 */
export class RefundRecoveryService {
  constructor(
    private readonly recoveries: RefundRecoveryRepositoryPort,
    private readonly gateway: Pick<PaymentGatewayPort, 'refundPayment' | 'listRefunds'>,
    private readonly payouts: Pick<PayoutService, 'hold' | 'releaseHold'>,
    private readonly inspector: RefundRecoveryInspector,
    private readonly now: () => Date = () => new Date()
  ) {}

  /** `opened`: esta falha é nova. O mesmo aviso do Stripe, repetido, não muda nada. */
  async recordFailure(
    failure: RefundFailure
  ): Promise<{ recovery: RefundRecovery; opened: boolean }> {
    const id = refundRecoveryId(failure.source);
    const at = this.nowIso();
    let opened = false;
    const recovery = await this.recoveries.upsert(id, (current) => {
      opened = !current || isNewFailure(current, failure.providerRefundId);
      if (!opened) return null;
      const failedRefundIds = [
        ...(current?.failedRefundIds ?? []),
        ...(failure.providerRefundId ? [failure.providerRefundId] : []),
      ];
      const outcome = {
        cause: failure.cause,
        failureReason: failure.failureReason,
        returnedToBalance: failure.returnedToBalance,
        failedRefundIds,
        failedAt: at,
        status: statusAfterFailure(failure.cause, Boolean(current?.pixKey?.value)),
        updatedAt: at,
      };
      if (current) {
        return { ...current, ...outcome, approval: null, providerRefundId: null, finishedAt: null };
      }
      const { source, referenceType, referenceId, paymentIntentId, recipientUid, title } = failure;
      return {
        id,
        source,
        referenceType,
        referenceId,
        paymentIntentId,
        recipientUid,
        title: title.slice(0, 160),
        amountMinor: failure.amountMinor,
        buyerFeesMinor: failure.buyerFeesMinor,
        metadata: failure.metadata,
        ...outcome,
        requestedAt: failure.requestedAt ?? at,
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
      };
    });
    if (!recovery) throw recoveryNotFound();
    if (!isFinished(recovery)) await this.holdPayout(recovery, true);
    return { recovery, opened };
  }

  async attachCase(id: string, caseId: string): Promise<RefundRecovery> {
    return this.inspector.change(id, (current) =>
      current.caseId === caseId ? null : { ...current, caseId, updatedAt: this.nowIso() }
    );
  }

  async get(id: string): Promise<RefundRecovery | null> {
    return this.recoveries.get(id);
  }

  async listForRecipient(recipientUid: string): Promise<MyRefundRecoveryView[]> {
    return (await this.recoveries.listByRecipient(recipientUid, RECOVERY_LIST_LIMIT)).map(
      toMyRecoveryView
    );
  }

  /** Dinheiro da pessoa ainda por chegar: trava a exclusão da conta. */
  async hasOpenFor(recipientUid: string): Promise<boolean> {
    const rows = await this.recoveries.listByRecipient(recipientUid, RECOVERY_LIST_LIMIT);
    return rows.some((recovery) => !isFinished(recovery));
  }

  /** Novo reembolso no Stripe. Antes, confere se um dos anteriores não saiu afinal. */
  async retry(id: string): Promise<RefundRetryResult> {
    const before = await this.inspector.required(id);
    // A parte do parceiro nunca saiu pelo Stripe: não há o que tentar de novo lá.
    if (before.source.kind === 'partner_share') throw recoveryWrongStep();
    const { checks, sent } = await this.inspector.inspect(before);
    if (!checks.notDisputed) throw recoveryDisputed();
    if (sent) return this.adopt(id, sent);
    if (!checks.noOtherRefund) throw recoveryAlreadyReturned();

    const started = await this.inspector.change(id, (current) => {
      // Sem resposta da tentativa anterior: repete a mesma chave, que o Stripe reconhece.
      if (current.status === 'retrying' && !current.providerRefundId) return null;
      assertRecoveryStatus(current, RETRY_FROM);
      return {
        ...current,
        status: 'retrying',
        attempts: current.attempts + 1,
        updatedAt: this.nowIso(),
      };
    });
    if (started.status !== 'retrying') throw recoveryWrongStep();
    const result = await this.gateway
      .refundPayment({
        paymentIntentId: started.paymentIntentId,
        amountMinor: started.amountMinor,
        idempotencyKey: `refund_recovery_${id}_${started.attempts}`,
        metadata: started.metadata,
      })
      .catch(async (error: unknown) => {
        await this.backToRetry(id);
        throw error;
      });
    const { providerRefundId } = result;
    if (result.status === 'failed' || !providerRefundId) {
      const { recovery } = await this.recordRetryFailure(started, providerRefundId);
      return { recovery, status: 'failed' };
    }
    const recovery = await this.inspector.change(id, (current) =>
      current.status === 'retrying'
        ? { ...current, providerRefundId, updatedAt: this.nowIso() }
        : null
    );
    return { recovery, status: result.status };
  }

  /**
   * O reembolso saiu: pelo Stripe, novo ou o primeiro que se julgava perdido. Um aviso atrasado de um
   * reembolso que já falhou não conta.
   */
  async markRefunded(
    source: RefundSource,
    providerRefundId: string
  ): Promise<RefundRecovery | null> {
    const at = this.nowIso();
    return this.recoveries.upsert(refundRecoveryId(source), (current) => {
      if (!current || isFinished(current)) return null;
      if (current.failedRefundIds.includes(providerRefundId)) return null;
      return {
        ...current,
        ...withoutKey(current),
        status: 'refunded',
        approval: null,
        providerRefundId,
        finishedAt: at,
        updatedAt: at,
      };
    });
  }

  /** O banco devolveu o valor pela contestação: nada mais a pagar por aqui. */
  async settleByDispute(paymentIntentId: string): Promise<RefundRecovery[]> {
    const at = this.nowIso();
    const settled: RefundRecovery[] = [];
    for (const row of await this.recoveries.listByPayment(paymentIntentId, RECOVERY_LIST_LIMIT)) {
      // A parte do parceiro depende de quem paga a contestação (`PartnerShareService`).
      if (row.source.kind === 'partner_share') continue;
      // Já encerrada por esta contestação: o aviso repetido só termina o que faltou.
      if (isFinished(row) && row.status !== 'settled_by_dispute') continue;
      const updated = await this.inspector.change(row.id, (current) =>
        isFinished(current)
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
      await this.releasePayout(updated);
      settled.push(updated);
    }
    return settled;
  }

  /** Depois do desconto no repasse: solta a venda. Repetir não muda nada. */
  async releasePayout(recovery: RefundRecovery): Promise<void> {
    await this.holdPayout(recovery, false);
  }

  /** Exclusão de conta (§7.5): o pagamento fica, sem ligação com a pessoa. */
  async erasePerson(recipientUid: string): Promise<number> {
    const rows = await this.recoveries.listByRecipient(recipientUid, 500);
    for (const { id } of rows) {
      await this.inspector.change(id, (current) => ({
        ...current,
        recipientUid: null,
        pixKey: null,
        eraseKeyAt: null,
        updatedAt: this.nowIso(),
      }));
    }
    return rows.length;
  }

  private async adopt(id: string, sent: ProviderRefund): Promise<RefundRetryResult> {
    const recovery = await this.inspector.change(id, (current) =>
      isFinished(current)
        ? null
        : {
            ...current,
            status: 'retrying',
            providerRefundId: sent.id,
            updatedAt: this.nowIso(),
          }
    );
    return { recovery, status: sent.status === 'succeeded' ? 'succeeded' : 'pending' };
  }

  private async recordRetryFailure(started: RefundRecovery, providerRefundId: string | null) {
    const refunds = await this.gateway.listRefunds(started.paymentIntentId).catch(() => []);
    const failed = refunds.find((refund) => refund.id === providerRefundId);
    return this.recordFailure({
      ...started,
      recipientUid: started.recipientUid ?? '',
      cause: providerRefundId
        ? causeOfFailedRefund(failed?.status ?? 'failed', failed?.failureReason ?? null)
        : 'provider',
      failureReason: failed?.failureReason ?? null,
      returnedToBalance: failed?.returnedToBalance ?? false,
      providerRefundId,
    });
  }

  /** O Stripe não respondeu: volta a poder tentar, com outra chave só se este pedido não existir lá. */
  private async backToRetry(id: string): Promise<void> {
    await this.recoveries.upsert(id, (current) =>
      current?.status === 'retrying' && !current.providerRefundId
        ? {
            ...current,
            status: statusAfterFailure(current.cause, Boolean(current.pixKey?.value)),
            updatedAt: this.nowIso(),
          }
        : null
    );
  }

  private async holdPayout(recovery: RefundRecovery, hold: boolean): Promise<void> {
    // Pagamento fora do prazo não virou venda: não há repasse.
    if (recovery.source.kind === 'late_payment') return;
    const { referenceType, referenceId } = recovery;
    if (hold) await this.payouts.hold(referenceType, referenceId, 'refund');
    else await this.payouts.releaseHold(referenceType, referenceId, 'refund');
  }

  private nowIso(): string {
    return this.now().toISOString();
  }
}

function isNewFailure(current: RefundRecovery, providerRefundId: string | null): boolean {
  if (current.status === 'paid' || current.status === 'settled_by_dispute') return false;
  if (providerRefundId) return !current.failedRefundIds.includes(providerRefundId);
  return current.status === 'retrying';
}
