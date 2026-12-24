import type {
  ConnectedAccountStatus,
  MarketplaceAccountPort,
} from '../ports/marketplaceAccountPort';
import type { PaymentAccountRepositoryPort } from '../ports/paymentAccountRepositoryPort';
import type { PaymentAccountRecord, PaymentAccountView } from '../types/paymentAccount';
import { isSellerAccountReady } from '../utils/sellerReadiness';
import type { DebtService } from './debtService';
import { PaymentDomainError } from '../errors/paymentDomainError';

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
    const synced = await Promise.all(records.map((record) => this.sync(record)));
    return synced.map(toView);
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
    const record = existing ? await this.sync(existing) : null;
    if (!record || !isSellerAccountReady(record)) {
      throw new PaymentDomainError(
        'SELLER_ACCOUNT_NOT_ELIGIBLE',
        'Vendas online indisponíveis. Conclua a configuração financeira deste CNPJ.',
        422
      );
    }
    // Dívida vencida bloqueia novas vendas de todos os estabelecimentos do CNPJ (D16, 6A).
    if (await this.debts.hasOverdueDebt(accountKey)) {
      throw new PaymentDomainError(
        'SELLER_ACCOUNT_BLOCKED',
        'Vendas pausadas: este CNPJ tem uma dívida vencida com a plataforma.',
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

  async syncFromWebhook(stripeAccountId: string): Promise<void> {
    const record = await this.repository.getByStripeAccountId(stripeAccountId);
    if (record) await this.sync(record);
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

  private async sync(record: PaymentAccountRecord): Promise<PaymentAccountRecord> {
    const status = await this.marketplace.getAccountStatus(record.stripeAccountId);
    const synced = withStatus(record, status, this.now().toISOString());
    await this.repository.save(synced);
    return synced;
  }
}

function withStatus(
  base: Pick<
    PaymentAccountRecord,
    'accountKey' | 'ownerUid' | 'stripeAccountId' | 'createdAt' | 'legalName'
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
    legalName: status.legalName ?? base.legalName ?? null,
    createdAt: base.createdAt,
    updatedAt,
  };
}

function toView(record: PaymentAccountRecord): PaymentAccountView {
  return {
    accountKey: record.accountKey,
    status: record.status,
    chargesEnabled: record.chargesEnabled,
    payoutsEnabled: record.payoutsEnabled,
    detailsSubmitted: record.detailsSubmitted,
    requirementsDueCount:
      record.requirementsCurrentlyDue.length + record.requirementsPastDue.length,
    readyForSales: isSellerAccountReady(record),
  };
}
