import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentDomainError } from '../errors/paymentDomainError';
import { callStripe, lazyStripe } from './stripeClient';

const stripeError = (type: string) => Object.assign(new Error('detalhe interno'), { type });

describe('cliente do Stripe', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('sem a chave, falha só na primeira chamada e sem dizer o nome da variável', () => {
    vi.stubEnv('STRIPE_SECRET_KEY', '');
    const stripe = lazyStripe();
    expect(stripe).toThrow(PaymentDomainError);
    expect(stripe).not.toThrow(/STRIPE_SECRET_KEY/);
  });

  it('cria o cliente uma vez, com tempo limite', () => {
    const stripe = lazyStripe('sk_test_x');
    expect(stripe()).toBe(stripe());
    expect(stripe().getApiField('timeout')).toBe(20_000);
  });

  it.each(['StripeConnectionError', 'StripeAPIError', 'StripeAuthenticationError'])(
    '%s vira 503, sem o detalhe do Stripe',
    async (type) => {
      const call = callStripe('teste', () => Promise.reject(stripeError(type)));
      await expect(call).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE', statusCode: 503 });
      await expect(call).rejects.not.toThrow('detalhe interno');
    }
  );

  it('reembolso de compra contestada tem código próprio', async () => {
    const error = Object.assign(stripeError('StripeInvalidRequestError'), {
      code: 'charge_disputed',
    });
    await expect(callStripe('teste', () => Promise.reject(error))).rejects.toMatchObject({
      code: 'PAYMENT_DISPUTED',
      statusCode: 409,
    });
  });

  it('recusa do pedido (reembolso repetido, valor) segue como veio', async () => {
    const error = stripeError('StripeInvalidRequestError');
    await expect(callStripe('teste', () => Promise.reject(error))).rejects.toBe(error);
  });
});
