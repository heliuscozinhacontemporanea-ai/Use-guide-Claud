import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/payment', () => ({ hasOpenRefundRecoveryUseCase: vi.fn() }));
vi.mock('./listAccountClosureBlockersApplicationUseCase', () => ({
  listAccountClosureBlockersApplicationUseCase: vi.fn(),
}));

import { assertAccountCanDeleteApplicationUseCase } from './assertAccountCanDeleteApplicationUseCase';

const deps = (sales: ('bookings' | 'payouts')[], refund: boolean) => ({
  listSalesBlockers: async () => sales,
  hasOpenRefund: async () => refund,
});

describe('assertAccountCanDeleteApplicationUseCase (D56)', () => {
  it('reembolso que ainda não chegou segura a exclusão, depois das vendas', async () => {
    await expect(
      assertAccountCanDeleteApplicationUseCase('u1', deps([], true))
    ).rejects.toMatchObject({ code: 'ACCOUNT_HAS_ACTIVE_SALES', blockers: ['refunds'] });
    await expect(
      assertAccountCanDeleteApplicationUseCase('u1', deps(['payouts'], true))
    ).rejects.toMatchObject({ blockers: ['payouts', 'refunds'] });
  });

  it('sem pendência, segue; leitura com falha nunca libera', async () => {
    await expect(
      assertAccountCanDeleteApplicationUseCase('u1', deps([], false))
    ).resolves.toBeUndefined();
    await expect(
      assertAccountCanDeleteApplicationUseCase('u1', {
        ...deps([], false),
        hasOpenRefund: () => Promise.reject(new Error('fora')),
      })
    ).rejects.toThrow('fora');
  });
});
