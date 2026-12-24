import { describe, expect, it, vi } from 'vitest';

const { paymentIntents } = vi.hoisted(() => ({
  paymentIntents: { create: vi.fn(), retrieve: vi.fn(), cancel: vi.fn() },
}));
vi.mock('stripe', () => ({
  default: class {
    paymentIntents = paymentIntents;
  },
}));

import { StripePaymentGatewayAdapter } from './stripePaymentGatewayAdapter';

function setup(intent: Record<string, unknown> = {}) {
  const { create, retrieve } = paymentIntents;
  create.mockReset().mockResolvedValue({ id: 'pi_1', client_secret: 'cs', status: 'pending' });
  retrieve.mockReset().mockResolvedValue({
    id: 'pi_1',
    status: 'requires_payment_method',
    amount: 5000,
    metadata: {},
    payment_method: null,
    last_payment_error: null,
    ...intent,
  });
  return { create, adapter: new StripePaymentGatewayAdapter('chave-de-teste') };
}

const INPUT = {
  amountMinor: 5000,
  description: 'Use Guide — Show',
  transferGroup: 'ord-1',
  metadata: {},
  idempotencyKey: 'pi_order_ord-1',
  pixExpiresAt: '2026-10-25T12:15:00.000Z',
};

describe('StripePaymentGatewayAdapter (D52)', () => {
  it('manda ao Stripe a hora em que o Pix vence, em segundos', async () => {
    const { create, adapter } = setup();
    await adapter.createPaymentIntent({ ...INPUT, paymentMethodTypes: ['card', 'pix'] } as never);
    expect(create.mock.calls[0]?.[0]).toMatchObject({
      payment_method_options: { pix: { expires_at: 1792930500 } },
    });
  });

  it('leva o número da compra na descrição e na referência do pedido, nunca na metadata', async () => {
    const { create, adapter } = setup();
    await adapter.createPaymentIntent({
      ...INPUT,
      orderReference: 'UG-7K4M-9XWR',
      paymentMethodTypes: ['card'],
    } as never);
    const sent = create.mock.calls[0]?.[0];
    expect(sent).toMatchObject({
      description: 'Use Guide — Show · UG-7K4M-9XWR',
      payment_details: { order_reference: 'UG-7K4M-9XWR' },
    });
    expect(JSON.stringify(sent.metadata)).not.toContain('UG-');
  });

  it('sem Pix na compra, nada de Pix vai para o Stripe', async () => {
    const { create, adapter } = setup();
    await adapter.createPaymentIntent({ ...INPUT, paymentMethodTypes: ['card'] } as never);
    expect(create.mock.calls[0]?.[0]).toMatchObject({ excluded_payment_method_types: ['pix'] });
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty('payment_method_options');
  });

  it.each([
    ['ainda não tentou pagar', { last_payment_error: null }, false],
    ['o banco recusou', { last_payment_error: { code: 'card_declined' } }, true],
    [
      'recusou antes e agora está em análise',
      { status: 'processing', last_payment_error: { code: 'card_declined' } },
      false,
    ],
  ])('quando %s, declined = %s', async (_name, intent, declined) => {
    const { adapter } = setup(intent);
    await expect(adapter.retrievePaymentIntent('pi_1')).resolves.toMatchObject({ declined });
  });

  describe('desistir da cobrança (B137)', () => {
    const refused = Object.assign(new Error('x'), {
      type: 'StripeInvalidRequestError',
      code: 'payment_intent_unexpected_state',
    });

    it('cancela uma vez só, com a chave da cobrança', async () => {
      const { adapter } = setup();
      paymentIntents.cancel.mockReset().mockResolvedValue({ id: 'pi_1', status: 'canceled' });
      await expect(adapter.cancelPaymentIntent('pi_1')).resolves.toBe(true);
      expect(paymentIntents.cancel).toHaveBeenCalledWith(
        'pi_1',
        { cancellation_reason: 'requested_by_customer' },
        { idempotencyKey: 'cancel_pi_1' }
      );
    });

    it.each([
      ['succeeded', false],
      ['processing', false],
      ['canceled', true],
    ])('o Stripe recusa e a situação é %s: devolve %s', async (status, expected) => {
      const { adapter } = setup({ status });
      paymentIntents.cancel.mockReset().mockRejectedValue(refused);
      await expect(adapter.cancelPaymentIntent('pi_1')).resolves.toBe(expected);
    });

    it('outra falha não passa por cobrança cancelada', async () => {
      const { adapter } = setup();
      paymentIntents.cancel.mockReset().mockRejectedValue(new Error('x'));
      await expect(adapter.cancelPaymentIntent('pi_1')).rejects.toThrow('x');
    });
  });
});
