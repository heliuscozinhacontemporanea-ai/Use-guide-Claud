import { describe, expect, it, vi } from 'vitest';
import type {
  ConnectedAccountStatus,
  MarketplaceAccountPort,
} from '../ports/marketplaceAccountPort';
import type { PaymentAccountRepositoryPort } from '../ports/paymentAccountRepositoryPort';
import type { PaymentAccountRecord } from '../types/paymentAccount';
import { PaymentAccountService } from './paymentAccountService';

class InMemoryAccounts implements PaymentAccountRepositoryPort {
  records = new Map<string, PaymentAccountRecord>();
  async get(accountKey: string) {
    return this.records.get(accountKey) ?? null;
  }
  async getByStripeAccountId(stripeAccountId: string) {
    return [...this.records.values()].find((r) => r.stripeAccountId === stripeAccountId) ?? null;
  }
  async listByOwner(ownerUid: string) {
    return [...this.records.values()].filter((r) => r.ownerUid === ownerUid);
  }
  async save(record: PaymentAccountRecord) {
    this.records.set(record.accountKey, record);
  }
  async listWithDeadline(limit: number) {
    return [...this.records.values()].filter((r) => r.requirementsDeadline).slice(0, limit);
  }
  async listStalest(limit: number) {
    return [...this.records.values()]
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
      .slice(0, limit);
  }
  async update(
    accountKey: string,
    change: (current: PaymentAccountRecord) => PaymentAccountRecord | null
  ) {
    const current = this.records.get(accountKey);
    const next = current ? change(current) : null;
    if (next) this.records.set(accountKey, next);
    return next ?? current ?? null;
  }
}

const ENABLED: Omit<ConnectedAccountStatus, 'accountId'> = {
  chargesEnabled: true,
  payoutsEnabled: true,
  detailsSubmitted: true,
  requirementsCurrentlyDue: [],
  requirementsPastDue: [],
  requirementsDeadline: null,
  bankAccountRefused: false,
  legalName: 'Duna Eventos Ltda.',
  status: 'enabled',
};
const PENDING: Omit<ConnectedAccountStatus, 'accountId'> = {
  chargesEnabled: false,
  payoutsEnabled: false,
  detailsSubmitted: false,
  requirementsCurrentlyDue: ['company.tax_id', 'external_account'],
  requirementsPastDue: [],
  requirementsDeadline: null,
  bankAccountRefused: false,
  legalName: null,
  status: 'pending',
};

function setup(status = PENDING, overdue = false) {
  const repository = new InMemoryAccounts();
  let created = 0;
  const marketplace = {
    createConnectedAccount: vi.fn(async () => ({ accountId: `acct_${++created}` })),
    createAccountSession: vi.fn(async (accountId: string) => ({ clientSecret: `cs_${accountId}` })),
    getAccountStatus: vi.fn(async (accountId: string) => ({ accountId, ...status })),
  } satisfies MarketplaceAccountPort;
  const debts = { hasOverdueDebt: vi.fn(async () => overdue) };
  const service = new PaymentAccountService(
    repository,
    marketplace,
    debts,
    () => new Date('2026-10-25T12:00:00.000Z')
  );
  return { repository, marketplace, service };
}

const INPUT = {
  accountKey: 'key-cnpj-1',
  ownerUid: 'owner-1',
  email: 'dono@pousada.test',
  companyTaxId: '11222333000181',
};

describe('PaymentAccountService (D14)', () => {
  it('cria uma conta por CNPJ, com o CNPJ pré-preenchido, e reaproveita na segunda sessão', async () => {
    const { marketplace, service, repository } = setup();
    await expect(service.createSession(INPUT)).resolves.toEqual({ clientSecret: 'cs_acct_1' });
    await service.createSession(INPUT);
    expect(marketplace.createConnectedAccount).toHaveBeenCalledTimes(1);
    expect(marketplace.createConnectedAccount).toHaveBeenCalledWith(
      expect.objectContaining({ accountKey: 'key-cnpj-1', companyTaxId: '11222333000181' })
    );
    expect(repository.records.get('key-cnpj-1')).toMatchObject({
      ownerUid: 'owner-1',
      stripeAccountId: 'acct_1',
    });
  });

  it('dois CNPJs do mesmo parceiro têm contas separadas', async () => {
    const { service } = setup();
    await service.createSession(INPUT);
    await service.createSession({ ...INPUT, accountKey: 'key-cnpj-2' });
    const accounts = await service.listForOwner('owner-1');
    expect(accounts.map((account) => account.accountKey).sort()).toEqual([
      'key-cnpj-1',
      'key-cnpj-2',
    ]);
  });

  it('conta de outro dono é recusada', async () => {
    const { service } = setup();
    await service.createSession(INPUT);
    await expect(service.createSession({ ...INPUT, ownerUid: 'owner-2' })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('a lista não expõe o ID da conta Stripe e conta as pendências', async () => {
    const { service } = setup();
    await service.createSession(INPUT);
    const [view] = await service.listForOwner('owner-1');
    expect(view).toEqual({
      accountKey: 'key-cnpj-1',
      status: 'pending',
      chargesEnabled: false,
      payoutsEnabled: false,
      detailsSubmitted: false,
      requirementsDueCount: 2,
      requirementsDueKind: 'details',
      requirementsSendBy: null,
      refusedDepositMinor: null,
      legalName: null,
      readyForSales: false,
    });
  });

  it('venda exige a conta do CNPJ pronta', async () => {
    const pending = setup();
    await expect(pending.service.assertReady('key-cnpj-1')).rejects.toMatchObject({
      code: 'SELLER_ACCOUNT_NOT_ELIGIBLE',
    });
    await pending.service.createSession(INPUT);
    await expect(pending.service.assertReady('key-cnpj-1')).rejects.toMatchObject({
      code: 'SELLER_ACCOUNT_NOT_ELIGIBLE',
    });

    const ready = setup(ENABLED);
    await ready.service.createSession(INPUT);
    await expect(ready.service.assertReady('key-cnpj-1')).resolves.toMatchObject({
      stripeAccountId: 'acct_1',
    });
  });

  it('dívida vencida bloqueia novas vendas do CNPJ (D16)', async () => {
    const blocked = setup(ENABLED, true);
    await blocked.service.createSession(INPUT);
    await expect(blocked.service.assertReady('key-cnpj-1')).rejects.toMatchObject({
      code: 'SELLER_ACCOUNT_BLOCKED',
      statusCode: 422,
    });
  });

  it('webhook atualiza a conta certa e ignora conta desconhecida', async () => {
    const { service, marketplace, repository } = setup();
    await service.createSession(INPUT);
    marketplace.getAccountStatus.mockImplementation(async (accountId: string) => ({
      accountId,
      ...ENABLED,
    }));
    await service.syncFromWebhook('acct_1');
    await service.syncFromWebhook('acct_desconhecida');
    expect(repository.records.get('key-cnpj-1')?.status).toBe('enabled');
    expect(repository.records.size).toBe(1);
  });
});

describe('de quem é a correção quando o repasse para (D57)', () => {
  const check = async (over: Partial<Omit<ConnectedAccountStatus, 'accountId'>>) => {
    const { service, marketplace } = setup();
    await service.createSession(INPUT);
    marketplace.getAccountStatus.mockImplementation(async (accountId: string) => ({
      accountId,
      ...ENABLED,
      payoutsEnabled: false,
      ...over,
    }));
    return service.checkPayouts('key-cnpj-1');
  };

  it('falta algo no cadastro: do parceiro; em análise ou desativada: do Stripe', async () => {
    await expect(check({ status: 'pending' })).resolves.toMatchObject({
      ownerUid: 'owner-1',
      partnerFixes: true,
    });
    await expect(check({ status: 'restricted' })).resolves.toMatchObject({ partnerFixes: false });
    await expect(check({ status: 'disabled' })).resolves.toMatchObject({ partnerFixes: false });
  });

  it('conta que não existe não tem a quem avisar', async () => {
    await expect(setup().service.checkPayouts('outra')).resolves.toBeNull();
  });
});

describe('muitas leituras ao mesmo tempo da mesma conta', () => {
  async function ready() {
    const context = setup(ENABLED);
    await context.service.createSession(INPUT);
    return { ...context, update: vi.spyOn(context.repository, 'update') };
  }

  it('painel e compra não gravam quando nada mudou no Stripe', async () => {
    const { service, update } = await ready();
    await service.listForOwner('owner-1');
    await service.assertReady('key-cnpj-1');
    expect(update).not.toHaveBeenCalled();
  });

  it('o que mudou no Stripe é gravado e já vale na resposta', async () => {
    const { service, marketplace, repository } = await ready();
    marketplace.getAccountStatus.mockImplementation(async (accountId: string) => ({
      accountId,
      ...PENDING,
    }));
    await expect(service.assertReady('key-cnpj-1')).rejects.toMatchObject({
      code: 'SELLER_ACCOUNT_NOT_ELIGIBLE',
    });
    expect(repository.records.get('key-cnpj-1')?.chargesEnabled).toBe(false);
  });

  it('a rotina do dia grava a conferência mesmo sem mudança, para a próxima conta ter a vez', async () => {
    const { service, update } = await ready();
    await service.refresh(1);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('com o Stripe fora do ar, o painel mostra a última situação gravada, e a compra é recusada', async () => {
    const { service, marketplace } = await ready();
    marketplace.getAccountStatus.mockRejectedValue(new Error('stripe'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(service.listForOwner('owner-1')).resolves.toMatchObject([{ status: 'enabled' }]);
    await expect(service.assertReady('key-cnpj-1')).rejects.toThrow('stripe');
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});

describe('pendência com prazo e depósito devolvido (D56)', () => {
  const DEPOSIT = {
    payoutId: 'po_1',
    amountMinor: 124000,
    failureCode: 'account_closed',
    failedAt: '2026-10-25T11:00:00.000Z',
  };
  type Status = Omit<ConnectedAccountStatus, 'accountId'>;

  async function selling(status: Partial<Status> = {}) {
    const context = setup(ENABLED);
    await context.service.createSession(INPUT);
    const now = (next: Partial<Status>) =>
      context.marketplace.getAccountStatus.mockImplementation(async (accountId: string) => ({
        accountId,
        ...ENABLED,
        ...next,
      }));
    now(status);
    return { ...context, now };
  }

  it('conta que vende e tem prazo pede o que falta até o último dia inteiro', async () => {
    const { service } = await selling({
      requirementsCurrentlyDue: ['person_1.verification.document'],
      requirementsDeadline: '2026-11-16T09:00:00.000Z',
    });
    await expect(service.syncFromWebhook('acct_1')).resolves.toMatchObject({
      accountKey: 'key-cnpj-1',
      ownerUid: 'owner-1',
      due: { kind: 'person_document', sendBy: '2026-11-15T09:00:00.000Z' },
      deposit: null,
    });
    const [view] = await service.listForOwner('owner-1');
    expect(view).toMatchObject({
      readyForSales: true,
      requirementsDueKind: 'person_document',
      requirementsSendBy: '2026-11-15T09:00:00.000Z',
    });
  });

  it('cadastro por terminar não avisa que as vendas vão parar: elas nem começaram', async () => {
    const { service } = await selling({
      ...PENDING,
      requirementsDeadline: '2026-11-16T09:00:00.000Z',
    });
    await expect(service.syncFromWebhook('acct_1')).resolves.toMatchObject({ due: null });
  });

  it('depósitos devolvidos somam uma vez cada; corrigida a conta, o painel limpa', async () => {
    const { service, now } = await selling({ bankAccountRefused: true });
    await service.recordFailedDeposit('acct_1', DEPOSIT);
    await service.recordFailedDeposit('acct_1', DEPOSIT);
    const account = await service.recordFailedDeposit('acct_1', {
      ...DEPOSIT,
      payoutId: 'po_2',
      amountMinor: 6000,
    });
    expect(account?.deposit).toMatchObject({
      payoutIds: ['po_1', 'po_2'],
      amountMinor: 130000,
      corrected: false,
    });
    expect((await service.listForOwner('owner-1'))[0]?.refusedDepositMinor).toBe(130000);

    now({ bankAccountRefused: false });
    expect((await service.listForOwner('owner-1'))[0]?.refusedDepositMinor).toBeNull();
    expect((await service.syncFromWebhook('acct_1'))?.deposit?.corrected).toBe(true);
  });

  it('limpar um depósito não apaga outro que chegou neste meio tempo', async () => {
    const { service, repository } = await selling({ bankAccountRefused: true });
    await service.recordFailedDeposit('acct_1', DEPOSIT);
    await service.recordFailedDeposit('acct_1', { ...DEPOSIT, payoutId: 'po_2' });
    await service.clearFailedDeposit('key-cnpj-1', 'po_1');
    expect(repository.records.get('key-cnpj-1')?.failedDeposit).not.toBeNull();
    await service.clearFailedDeposit('key-cnpj-1', 'po_2');
    expect(repository.records.get('key-cnpj-1')?.failedDeposit).toBeNull();
  });

  it('conta de outro ambiente é ignorada', async () => {
    const { service } = await selling();
    await expect(service.recordFailedDeposit('acct_x', DEPOSIT)).resolves.toBeNull();
  });

  it('a rotina do dia confere cada conta uma vez, e uma falha não para as outras', async () => {
    const { service, marketplace } = await selling({
      requirementsDeadline: '2026-11-16T09:00:00.000Z',
    });
    await service.createSession({ ...INPUT, accountKey: 'key-cnpj-2' });
    marketplace.getAccountStatus.mockClear();
    marketplace.getAccountStatus.mockRejectedValueOnce(new Error('stripe'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(service.refresh(100)).resolves.toHaveLength(1);
    expect(marketplace.getAccountStatus).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
