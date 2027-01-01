import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { purchaseCheckout } from '../../../test/purchaseCheckout';
import { useTicketPaymentSource } from './useTicketPaymentSource';

const port = vi.hoisted(() => ({
  confirmPaymentReturn: vi.fn(),
  createOrderPaymentIntent: vi.fn(),
  expireOrder: vi.fn(),
  getOrderPaymentStatus: vi.fn(),
}));
vi.mock('../application/usecases/confirmTicketOrderPaymentReturnUseCase', () => ({
  confirmTicketOrderPaymentReturnUseCase: port.confirmPaymentReturn,
}));
vi.mock('../application/usecases/createTicketOrderPaymentIntentUseCase', () => ({
  createTicketOrderPaymentIntentUseCase: port.createOrderPaymentIntent,
}));
vi.mock('../application/usecases/expireTicketOrderUseCase', () => ({
  expireTicketOrderUseCase: port.expireOrder,
}));
vi.mock('../application/usecases/getTicketOrderPaymentStatusUseCase', () => ({
  getTicketOrderPaymentStatusUseCase: port.getOrderPaymentStatus,
}));

const sourceOf = (paymentIntentId?: string) =>
  renderHook(() => useTicketPaymentSource('ord_1', paymentIntentId)).result.current;

describe('useTicketPaymentSource', () => {
  beforeEach(() => vi.resetAllMocks());

  it('na volta do banco adianta a confirmação uma vez; se falhar, a consulta segue', async () => {
    port.confirmPaymentReturn.mockRejectedValue(new Error('409'));
    port.getOrderPaymentStatus.mockResolvedValue({ outcome: 'confirming' });
    const source = sourceOf('pi_1');
    await expect(source.load()).resolves.toEqual({ outcome: 'confirming' });
    await source.load();
    expect(port.confirmPaymentReturn).toHaveBeenCalledTimes(1);
    expect(port.confirmPaymentReturn).toHaveBeenCalledWith('ord_1', { paymentIntentId: 'pi_1' });
    expect(port.getOrderPaymentStatus).toHaveBeenCalledTimes(2);
  });

  it('retoma a mesma cobrança; já paga ou em análise não abre o formulário', async () => {
    const source = sourceOf();
    const checkout = purchaseCheckout();
    port.createOrderPaymentIntent.mockResolvedValueOnce({
      clientSecret: 'cs_1',
      status: 'requires_payment_method',
      orderStatus: 'payment_failed',
      checkout,
    });
    await expect(source.resume()).resolves.toEqual({ clientSecret: 'cs_1', checkout });
    port.createOrderPaymentIntent.mockResolvedValueOnce({
      clientSecret: 'cs_1',
      status: 'processing',
      checkout,
    });
    await expect(source.resume()).resolves.toBeNull();
    port.createOrderPaymentIntent.mockResolvedValueOnce({
      clientSecret: '',
      status: 'x',
      orderStatus: 'paid',
      checkout: null,
    });
    await expect(source.resume()).resolves.toBeNull();
  });
});
