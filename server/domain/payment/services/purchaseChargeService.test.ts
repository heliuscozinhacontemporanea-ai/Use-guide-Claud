import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PurchaseChargeService } from './purchaseChargeService';

const gateway = {
  retrievePaymentIntent: vi.fn(),
  readCardCountry: vi.fn(),
  changePaymentAmount: vi.fn(),
  confirmPayment: vi.fn(),
};
const transactions = { updateTransactionAmount: vi.fn() };
const service = new PurchaseChargeService(gateway as never, transactions as never);

const INPUT = {
  paymentIntentId: 'pi_1',
  amountMinor: 22265,
  method: { type: 'pix' as const },
  returnUrl: 'https://useguide.com.br/checkout/result?orderId=ord-1',
  attemptKey: 'toque-0001',
};
const CARD = { type: 'card' as const, confirmationTokenId: 'ctoken_1' };

describe('PurchaseChargeService (D57)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    gateway.retrievePaymentIntent.mockResolvedValue({
      status: 'requires_payment_method',
      amountMinor: 22000,
      clientSecret: 'cs',
    });
    gateway.confirmPayment.mockResolvedValue({
      status: 'requires_action',
      clientSecret: 'cs',
      declineCode: null,
    });
  });

  it('acerta o valor da cobrança antes de confirmar, com uma chave por toque', async () => {
    await expect(service.charge(INPUT)).resolves.toMatchObject({ status: 'requires_action' });
    expect(gateway.changePaymentAmount).toHaveBeenCalledWith({
      paymentIntentId: 'pi_1',
      amountMinor: 22265,
      idempotencyKey: 'amount_pi_1_toque-0001',
    });
    expect(transactions.updateTransactionAmount).toHaveBeenCalledWith('pi_1', 22265);
    expect(gateway.confirmPayment).toHaveBeenCalledWith({
      paymentIntentId: 'pi_1',
      method: { type: 'pix' },
      returnUrl: INPUT.returnUrl,
      idempotencyKey: 'pay_pi_1_toque-0001',
    });
    expect(gateway.changePaymentAmount.mock.invocationCallOrder[0]).toBeLessThan(
      gateway.confirmPayment.mock.invocationCallOrder[0] ?? 0
    );
  });

  it('com o valor já certo, só confirma', async () => {
    await service.charge({ ...INPUT, amountMinor: 22000 });
    expect(gateway.changePaymentAmount).not.toHaveBeenCalled();
    expect(gateway.confirmPayment).toHaveBeenCalledOnce();
  });

  it.each(['succeeded', 'processing', 'canceled'])(
    'cobrança %s não é cobrada de novo',
    async (status) => {
      gateway.retrievePaymentIntent.mockResolvedValue({ status, amountMinor: 22265 });
      await expect(service.charge(INPUT)).resolves.toEqual({
        status,
        clientSecret: null,
        declineCode: null,
      });
      expect(gateway.changePaymentAmount).not.toHaveBeenCalled();
      expect(gateway.confirmPayment).not.toHaveBeenCalled();
    }
  );

  it('QR do Pix já aberto com o mesmo valor volta como está; no cartão, a cobrança troca de forma', async () => {
    gateway.retrievePaymentIntent.mockResolvedValue({
      status: 'requires_action',
      paymentMethodType: 'pix',
      amountMinor: 22265,
      clientSecret: 'cs_pix',
    });
    await expect(service.charge(INPUT)).resolves.toEqual({
      status: 'requires_action',
      clientSecret: 'cs_pix',
      declineCode: null,
    });
    expect(gateway.confirmPayment).not.toHaveBeenCalled();
    await service.charge({ ...INPUT, amountMinor: 22955, method: CARD });
    expect(gateway.changePaymentAmount).toHaveBeenCalledWith(
      expect.objectContaining({ amountMinor: 22955 })
    );
    expect(gateway.confirmPayment).toHaveBeenCalledWith(expect.objectContaining({ method: CARD }));
  });

  it('país do cartão: daqui, de fora e, sem o país, vale a tarifa daqui', async () => {
    gateway.readCardCountry.mockResolvedValueOnce('BR');
    await expect(service.cardVariantOf('ctoken_1')).resolves.toBe('card');
    gateway.readCardCountry.mockResolvedValueOnce('FR');
    await expect(service.cardVariantOf('ctoken_1')).resolves.toBe('foreign_card');
    gateway.readCardCountry.mockResolvedValueOnce(null);
    await expect(service.cardVariantOf('ctoken_1')).resolves.toBe('card');
  });
});
