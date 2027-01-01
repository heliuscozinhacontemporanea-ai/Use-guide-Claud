import type {
  ConnectedAccountStatus,
  MarketplaceAccountPort,
} from '../ports/marketplaceAccountPort';
import type { PaymentAccountRepositoryPort } from '../ports/paymentAccountRepositoryPort';
import type {
  FailedDepositNotice,
  PaymentAccountFollowUp,
  PaymentAccountRecord,
  PaymentAccountView,
  PayoutAccountCheck,
} from '../types/paymentAccount';
import { dueRequirements, requirementsDueKind, sendByOf } from '../utils/accountRequirements';
import { isSellerAccountReady } from '../utils/sellerReadiness';
import type { DebtService } from './debtService';
import { PaymentDomainError } from '../errors/paymentDomainError';

/** Contas conferidas ao mesmo tempo no job do dia. */
const REFRESH_AT_ONCE = 10;

export interface EnsurePaymentAccountInput {
  accountKey: string;
  ownerUid: string;
  email: string;
  companyTaxId: string;
}

/** Uma conta Stripe Express por CNPJ (D14): criação, cadastro, status e checagem antes de vender. */
export class PaymentAccountService {
  constructor(
    private readonly repository: PaymentAccountRepositoryPort,
    private readonly marketplace: MarketplaceAccountPort,
    private readonly debts: Pick<DebtService, 'hasOverdueDebt'>,
    private readonly now: () => Date = () => new Date()
  ) {}

  async createSession(input: EnsurePaymentAccountInput): Promise<{ clientSecret: string }> {
    const record = await this.ensure(input);
    return this.marketplace.createAccountSession(record.stripeAccountId);
  }

  /** Status atualizado no Stripe de cada conta do parceiro (o webhook pode chegar depois do cadastro). */
  async listForOwner(ownerUid: string): Promise<PaymentAccountView[]> {
    const records = await this.repository.listByOwner(ownerUid);
    const synced = await Promise.all(records.map((record) => this.syncOrLastKnown(record)));
    return synced.map((record) => toView(record, this.now()));
  }

  /** Dono de cada conta, para o admin identificar o vendedor; contas sem cadastro ficam de fora. */
  async getOwners(accountKeys: string[]): Promise<Record<string, string>> {
    const records = await Promise.all(
      [...new Set(accountKeys)].map((key) => this.repository.get(key))
    );
    return Object.fromEntries(
      records.flatMap((record) => (record ? [[record.accountKey, record.ownerUid]] : []))
    );
  }

  async assertReady(accountKey: string): Promise<PaymentAccountRecord> {
    const existing = await this.repository.get(accountKey);
    const record = existing ? await this.syncIfChanged(existing) : null;
    if (!record || !isSellerAccountReady(record)) {
      throw new PaymentDomainError(
        'SELLER_ACCOUNT_NOT_ELIGIBLE',
        'Vendas online indisponíveis. Conclua a configuração financeira deste CNPJ.',
        422
      );
    }
    // Dívida vencida bloqueia novas vendas de todos os estabelecimentos do CNPJ (D16, 6A). Quem compra também
    // recebe esta resposta: ela não diz o motivo, que é assunto do parceiro.
    if (await this.debts.hasOverdueDebt(accountKey)) {
      throw new PaymentDomainError(
        'SELLER_ACCOUNT_BLOCKED',
        'As vendas deste estabelecimento estão pausadas. Nada foi cobrado.',
        422
      );
    }
    return record;
  }

  /** Dono e razão social do CNPJ que vende, para quem está comprando (D56). */
  async getSeller(
    accountKey: string
  ): Promise<{ ownerUid: string; legalName: string | null } | null> {
    const record = await this.repository.get(accountKey);
    return record ? { ownerUid: record.ownerUid, legalName: record.legalName ?? null } : null;
  }

  /** Conta Stripe que recebe o repasse, ou `null` enquanto o CNPJ não pode receber (D14). */
  async getPayoutDestination(accountKey: string): Promise<string | null> {
    // Sem consultar o Stripe a cada entrada: `account.updated` mantém o registro atualizado.
    const record = await this.repository.get(accountKey);
    return record?.payoutsEnabled ? record.stripeAccountId : null;
  }

  /** Confere no Stripe antes de dizer ao parceiro que falta algo: a conta pode estar só em análise (D57). */
  async checkPayouts(accountKey: string): Promise<PayoutAccountCheck | null> {
    const known = await this.repository.get(accountKey);
    if (!known) return null;
    const { ownerUid, legalName, status } = await this.syncOrLastKnown(known);
    return { ownerUid, legalName: legalName ?? null, partnerFixes: status === 'pending' };
  }

  /** `null`: conta que não é deste ambiente (o Stripe avisa também das contas de teste). */
  async syncFromWebhook(stripeAccountId: string): Promise<PaymentAccountFollowUp | null> {
    const record = await this.repository.getByStripeAccountId(stripeAccountId);
    return record ? this.toFollowUp(await this.sync(record)) : null;
  }

  /** O banco devolveu um depósito (D56). Outro devolvido antes da correção soma no mesmo caso. */
  async recordFailedDeposit(
    stripeAccountId: string,
    deposit: FailedDepositNotice
  ): Promise<PaymentAccountFollowUp | null> {
    const record = await this.repository.getByStripeAccountId(stripeAccountId);
    if (!record) return null;
    const saved = await this.repository.update(record.accountKey, (current) => {
      const before = current.failedDeposit;
      if (before?.payoutIds.includes(deposit.payoutId)) return null;
      return {
        ...current,
        failedDeposit: {
          payoutIds: [...(before?.payoutIds ?? []), deposit.payoutId],
          amountMinor: (before?.amountMinor ?? 0) + deposit.amountMinor,
          failureCode: deposit.failureCode,
          failedAt: deposit.failedAt,
        },
      };
    });
    return this.toFollowUp(await this.sync(saved ?? record));
  }

  /**
   * Conta bancária corrigida e caso encerrado: o próximo depósito devolvido abre outro. Se um chegou neste meio
   * tempo, o registro fica.
   */
  async clearFailedDeposit(accountKey: string, lastPayoutId: string): Promise<void> {
    await this.repository.update(accountKey, (current) =>
      current.failedDeposit?.payoutIds.at(-1) === lastPayoutId
        ? { ...current, failedDeposit: null }
        : null
    );
  }

  /** Confere no Stripe as contas com prazo e as que há mais tempo não são conferidas, mesmo sem aviso dele. */
  async refresh(limit: number): Promise<PaymentAccountFollowUp[]> {
    const [withDeadline, stalest] = await Promise.all([
      this.repository.listWithDeadline(limit),
      this.repository.listStalest(limit),
    ]);
    const accounts = new Map(
      [...withDeadline, ...stalest].map((record) => [record.accountKey, record])
    );
    const refreshed: PaymentAccountFollowUp[] = [];
    const pending = [...accounts.values()];
    while (pending.length > 0) {
      // Aos poucos: uma chamada ao Stripe por conta, sem passar do limite dele nem do tempo do job.
      const batch = pending.splice(0, REFRESH_AT_ONCE);
      const results = await Promise.allSettled(batch.map((record) => this.sync(record)));
      for (const result of results) {
        if (result.status === 'fulfilled') {
          refreshed.push(this.toFollowUp(result.value));
          continue;
        }
        // Uma conta com problema no Stripe não para a conferência das outras.
        console.error(
          { domain: 'payment', operation: 'paymentAccount.refresh' },
          'Conta de recebimento não conferida',
          result.reason instanceof Error ? result.reason.name : 'unknown'
        );
      }
    }
    return refreshed;
  }

  private async ensure(input: EnsurePaymentAccountInput): Promise<PaymentAccountRecord> {
    const existing = await this.repository.get(input.accountKey);
    if (existing) {
      // O CNPJ pertence a uma conta só (D12); um dono diferente aqui é dado inconsistente.
      if (existing.ownerUid !== input.ownerUid) {
        throw new PaymentDomainError('FORBIDDEN', 'Conta de recebimento de outro parceiro.', 403);
      }
      return existing;
    }
    const created = await this.marketplace.createConnectedAccount({
      accountKey: input.accountKey,
      ownerUid: input.ownerUid,
      email: input.email,
      companyTaxId: input.companyTaxId,
      country: 'BR',
    });
    const nowIso = this.now().toISOString();
    const status = await this.marketplace.getAccountStatus(created.accountId);
    const record = withStatus(
      {
        accountKey: input.accountKey,
        ownerUid: input.ownerUid,
        stripeAccountId: created.accountId,
        createdAt: nowIso,
      },
      status,
      nowIso
    );
    await this.repository.save(record);
    return record;
  }

  private toFollowUp(record: PaymentAccountRecord): PaymentAccountFollowUp {
    const { failedDeposit } = record;
    const kind = requirementsDueKind(dueRequirements(record));
    const sendBy = sendByOf(record.requirementsDeadline, this.now());
    return {
      accountKey: record.accountKey,
      ownerUid: record.ownerUid,
      legalName: record.legalName ?? null,
      // Quem ainda não terminou o cadastro não vende: não há venda a perder, e o painel já pede para completar.
      due: kind && sendBy && isSellerAccountReady(record) ? { kind, sendBy } : null,
      deposit: failedDeposit ? { ...failedDeposit, corrected: !record.bankAccountRefused } : null,
    };
  }

  /** Grava sempre: `updatedAt` diz à rotina do dia qual conta está há mais tempo sem conferência. */
  private async sync(record: PaymentAccountRecord): Promise<PaymentAccountRecord> {
    return this.saveStatus(record, await this.marketplace.getAccountStatus(record.stripeAccountId));
  }

  /**
   * Para o painel e a compra. Muitos compradores do mesmo CNPJ ao mesmo tempo disputariam o registro, e o
   * Firestore recusa parte das transações: sem mudança no Stripe, não grava.
   */
  private async syncIfChanged(record: PaymentAccountRecord): Promise<PaymentAccountRecord> {
    const status = await this.marketplace.getAccountStatus(record.stripeAccountId);
    return hasStatus(record, status) ? record : this.saveStatus(record, status);
  }

  /** Com o Stripe fora do ar, a última situação gravada, que o webhook mantém em dia. */
  private async syncOrLastKnown(record: PaymentAccountRecord): Promise<PaymentAccountRecord> {
    try {
      return await this.syncIfChanged(record);
    } catch (error: unknown) {
      console.error(
        { domain: 'payment', operation: 'paymentAccount.sync' },
        'Conta de recebimento não conferida',
        error instanceof Error ? error.name : 'unknown'
      );
      return record;
    }
  }

  private async saveStatus(
    record: PaymentAccountRecord,
    status: ConnectedAccountStatus
  ): Promise<PaymentAccountRecord> {
    const at = this.now().toISOString();
    return (
      (await this.repository.update(record.accountKey, (current) =>
        withStatus(current, status, at)
      )) ?? record
    );
  }
}

function hasStatus(record: PaymentAccountRecord, status: ConnectedAccountStatus): boolean {
  const next = withStatus(record, status, record.updatedAt);
  return (Object.keys(next) as (keyof PaymentAccountRecord)[]).every(
    (field) => JSON.stringify(next[field] ?? null) === JSON.stringify(record[field] ?? null)
  );
}

function withStatus(
  base: Pick<
    PaymentAccountRecord,
    'accountKey' | 'ownerUid' | 'stripeAccountId' | 'createdAt' | 'legalName' | 'failedDeposit'
  >,
  status: ConnectedAccountStatus,
  updatedAt: string
): PaymentAccountRecord {
  return {
    accountKey: base.accountKey,
    ownerUid: base.ownerUid,
    stripeAccountId: base.stripeAccountId,
    status: status.status,
    chargesEnabled: status.chargesEnabled,
    payoutsEnabled: status.payoutsEnabled,
    detailsSubmitted: status.detailsSubmitted,
    requirementsCurrentlyDue: status.requirementsCurrentlyDue,
    requirementsPastDue: status.requirementsPastDue,
    requirementsDeadline: status.requirementsDeadline,
    bankAccountRefused: status.bankAccountRefused,
    failedDeposit: base.failedDeposit ?? null,
    legalName: status.legalName ?? base.legalName ?? null,
    createdAt: base.createdAt,
    updatedAt,
  };
}

function toView(record: PaymentAccountRecord, now: Date): PaymentAccountView {
  const requirements = dueRequirements(record);
  return {
    accountKey: record.accountKey,
    status: record.status,
    chargesEnabled: record.chargesEnabled,
    payoutsEnabled: record.payoutsEnabled,
    detailsSubmitted: record.detailsSubmitted,
    requirementsDueCount: requirements.length,
    requirementsDueKind: requirementsDueKind(requirements),
    requirementsSendBy: sendByOf(record.requirementsDeadline, now),
    refusedDepositMinor:
      record.bankAccountRefused && record.failedDeposit ? record.failedDeposit.amountMinor : null,
    legalName: record.legalName ?? null,
    readyForSales: isSellerAccountReady(record),
  };
}
