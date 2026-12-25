import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../domain/payment', () => ({
  createPlanPaymentIntentUseCase: vi.fn(),
}));
vi.mock('./listingPlans/assertListingPlanPurchasableApplicationUseCase', () => ({
  assertListingPlanPurchasableApplicationUseCase: vi.fn(),
}));
vi.mock('./paidPlanForBilling', () => ({ loadPaidPlanForBilling: vi.fn() }));

import { createPlanPaymentIntentUseCase } from '../../domain/payment';
import { assertListingPlanPurchasableApplicationUseCase } from './listingPlans/assertListingPlanPurchasableApplicationUseCase';
import { loadPaidPlanForBilling } from './paidPlanForBilling';
import { startPlanPixPaymentApplicationUseCase } from './startPlanPixPaymentApplicationUseCase';

const INPUT = { itemId: 'item-1', planId: 'semi-annual', idempotencyKey: 'chave' };

describe('plano pago por Pix', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadPaidPlanForBilling).mockResolvedValue({
      planId: 'semi-annual',
      planName: 'Semestral',
      amountMinor: 26940,
      interval: 'month',
      intervalCount: 6,
    });
  });

  it('cobra o preço do catálogo do servidor', async () => {
    vi.mocked(createPlanPaymentIntentUseCase).mockResolvedValue({
      paymentIntentId: 'pi_1',
      clientSecret: 'segredo',
      status: 'pending',
      transactionId: 'pi_1',
    });
    await expect(startPlanPixPaymentApplicationUseCase({ uid: 'dono' }, INPUT)).resolves.toEqual({
      paymentIntentId: 'pi_1',
      clientSecret: 'segredo',
    });
    expect(createPlanPaymentIntentUseCase).toHaveBeenCalledWith(
      expect.objectContaining({ buyerId: 'dono', itemId: 'item-1', amountMinor: 26940 })
    );
  });

  it('quem não é o dono não gera cobrança', async () => {
    vi.mocked(assertListingPlanPurchasableApplicationUseCase).mockRejectedValue(new Error('403'));
    await expect(startPlanPixPaymentApplicationUseCase({ uid: 'x' }, INPUT)).rejects.toThrow('403');
    expect(createPlanPaymentIntentUseCase).not.toHaveBeenCalled();
  });
});
