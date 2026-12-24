import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/partners', () => ({
  listOwnerSalesDocumentsUseCase: vi.fn(),
  getOwnerSalesDocumentUseCase: vi.fn(),
  assertPartnerTermsAcceptedUseCase: vi.fn(),
}));
vi.mock('../../../domain/payment', async () => ({
  PaymentDomainError: (await import('../../../domain/payment/errors/paymentDomainError'))
    .PaymentDomainError,
  listPayoutEntriesUseCase: vi.fn().mockResolvedValue({ data: [], nextCursor: null }),
  listOwnerPaymentAccountsUseCase: vi.fn(),
  createPaymentAccountSessionUseCase: vi.fn(),
  listAccountDebtsUseCase: vi.fn().mockResolvedValue([]),
  startAccountDebtPaymentUseCase: vi.fn().mockResolvedValue({ clientSecret: 'cs' }),
}));

import {
  assertPartnerTermsAcceptedUseCase,
  getOwnerSalesDocumentUseCase,
  listOwnerSalesDocumentsUseCase,
} from '../../../domain/partners';
import {
  createPaymentAccountSessionUseCase,
  listAccountDebtsUseCase,
  listOwnerPaymentAccountsUseCase,
  listPayoutEntriesUseCase,
  startAccountDebtPaymentUseCase,
} from '../../../domain/payment';
import { listPartnerDebtsApplicationUseCase } from './listPartnerDebtsApplicationUseCase';
import { listPartnerPaymentAccountsApplicationUseCase } from './listPartnerPaymentAccountsApplicationUseCase';
import { listPartnerPayoutsApplicationUseCase } from './listPartnerPayoutsApplicationUseCase';
import { startPartnerDebtPaymentApplicationUseCase } from './startPartnerDebtPaymentApplicationUseCase';
import { startPaymentAccountSessionApplicationUseCase } from './startPaymentAccountSessionApplicationUseCase';

const READY_VIEW = {
  accountKey: 'key-1',
  status: 'enabled' as const,
  chargesEnabled: true,
  payoutsEnabled: true,
  detailsSubmitted: true,
  requirementsDueCount: 0,
  requirementsDueKind: null,
  requirementsSendBy: null,
  refusedDepositMinor: null,
  legalName: 'Duna Eventos Ltda.',
  readyForSales: true,
};

describe('contas de recebimento por CNPJ (D14)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lista um cartão por CNPJ aprovado, com a conta quando já existe', async () => {
    vi.mocked(listOwnerSalesDocumentsUseCase).mockResolvedValue([
      { accountKey: 'key-1', maskedDocument: '**.***.***/0001-81', itemIds: ['item-1'] },
      { accountKey: 'key-2', maskedDocument: '**.***.***/0001-61', itemIds: ['item-2'] },
    ]);
    vi.mocked(listOwnerPaymentAccountsUseCase).mockResolvedValue([READY_VIEW]);
    const result = await listPartnerPaymentAccountsApplicationUseCase('owner-1');
    expect(result).toEqual([
      {
        accountKey: 'key-1',
        maskedDocument: '**.***.***/0001-81',
        itemIds: ['item-1'],
        account: READY_VIEW,
      },
      {
        accountKey: 'key-2',
        maskedDocument: '**.***.***/0001-61',
        itemIds: ['item-2'],
        account: null,
      },
    ]);
  });

  it('a sessão usa o CNPJ da verificação do próprio parceiro', async () => {
    vi.mocked(getOwnerSalesDocumentUseCase).mockResolvedValue('11222333000181');
    vi.mocked(createPaymentAccountSessionUseCase).mockResolvedValue({ clientSecret: 'cs' });
    await startPaymentAccountSessionApplicationUseCase(
      { uid: 'owner-1', email: 'dono@pousada.test' },
      'key-1'
    );
    expect(getOwnerSalesDocumentUseCase).toHaveBeenCalledWith('owner-1', 'key-1');
    expect(createPaymentAccountSessionUseCase).toHaveBeenCalledWith({
      accountKey: 'key-1',
      ownerUid: 'owner-1',
      email: 'dono@pousada.test',
      companyTaxId: '11222333000181',
    });
  });

  it('CNPJ de outro parceiro: nenhuma conta é criada', async () => {
    vi.mocked(getOwnerSalesDocumentUseCase).mockRejectedValue(
      Object.assign(new Error('Documento de vendas não encontrado.'), { code: 'NOT_FOUND' })
    );
    await expect(
      startPaymentAccountSessionApplicationUseCase({ uid: 'intruso', email: '' }, 'key-1')
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(createPaymentAccountSessionUseCase).not.toHaveBeenCalled();
  });

  it('sem os termos do parceiro aceitos, não abre o cadastro no Stripe (D15)', async () => {
    vi.mocked(assertPartnerTermsAcceptedUseCase).mockRejectedValueOnce(new Error('terms'));
    await expect(
      startPaymentAccountSessionApplicationUseCase({ uid: 'owner-1', email: 'a@b.c' }, 'key-1')
    ).rejects.toThrow('terms');
    expect(createPaymentAccountSessionUseCase).not.toHaveBeenCalled();
  });
});

describe('dívidas do parceiro (D16)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lista e paga só com os CNPJs do próprio parceiro', async () => {
    vi.mocked(listOwnerSalesDocumentsUseCase).mockResolvedValue([
      { accountKey: 'key-1', maskedDocument: '**.***.***/0001-81', itemIds: [] },
    ]);
    await listPartnerDebtsApplicationUseCase('owner-1');
    expect(listOwnerSalesDocumentsUseCase).toHaveBeenCalledWith('owner-1');
    expect(listAccountDebtsUseCase).toHaveBeenCalledWith(['key-1']);
    await startPartnerDebtPaymentApplicationUseCase('owner-1', 'debt_x');
    expect(startAccountDebtPaymentUseCase).toHaveBeenCalledWith('debt_x', ['key-1']);
  });
});

describe('extrato do parceiro (D14)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('todos os CNPJs do parceiro, ou um só; CNPJ de outra pessoa responde 404', async () => {
    vi.mocked(listOwnerSalesDocumentsUseCase).mockResolvedValue([
      { accountKey: 'key-1', maskedDocument: '', itemIds: [] },
      { accountKey: 'key-2', maskedDocument: '', itemIds: [] },
    ]);
    await listPartnerPayoutsApplicationUseCase('owner-1', { limit: 30 });
    expect(listPayoutEntriesUseCase).toHaveBeenLastCalledWith(['key-1', 'key-2'], 30, undefined);
    await listPartnerPayoutsApplicationUseCase('owner-1', {
      accountKey: 'key-2',
      limit: 10,
      cursor: 'c',
    });
    expect(listPayoutEntriesUseCase).toHaveBeenLastCalledWith(['key-2'], 10, 'c');
    await expect(
      listPartnerPayoutsApplicationUseCase('owner-1', { accountKey: 'key-9', limit: 10 })
    ).rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });
  });
});
