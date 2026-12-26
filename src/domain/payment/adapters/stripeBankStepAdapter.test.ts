import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ getStripe: vi.fn(), handleNextAction: vi.fn() }));
vi.mock('./stripeLoader', () => ({ getStripe: m.getStripe }));

import { StripeBankStepAdapter } from './stripeBankStepAdapter';

const open = () => new StripeBankStepAdapter().open('pi_1_secret');

describe('StripeBankStepAdapter: QR do Pix e confirmação do banco (D57)', () => {
  beforeEach(() => {
    m.handleNextAction.mockReset();
    m.getStripe.mockReset().mockResolvedValue({ handleNextAction: m.handleNextAction });
  });

  it.each(['succeeded', 'processing'])('%s: terminou, e o webhook confirma', async (status) => {
    m.handleNextAction.mockResolvedValue({ paymentIntent: { id: 'pi_1', status } });
    expect(await open()).toEqual({ state: 'done', paymentIntentId: 'pi_1' });
    expect(m.handleNextAction).toHaveBeenCalledWith({ clientSecret: 'pi_1_secret' });
  });

  it('QR fechado sem pagar não é falha', async () => {
    m.handleNextAction.mockResolvedValue({
      paymentIntent: { id: 'pi_1', status: 'requires_action' },
    });
    expect(await open()).toEqual({ state: 'left' });
  });

  it('banco que não confirmou devolve o motivo; sem o Stripe.js, falha sem motivo', async () => {
    m.handleNextAction.mockResolvedValue({
      error: { code: 'payment_intent_authentication_failure' },
    });
    expect(await open()).toEqual({
      state: 'failed',
      code: 'payment_intent_authentication_failure',
    });
    m.getStripe.mockResolvedValue(null);
    expect(await open()).toEqual({ state: 'failed', code: null });
  });
});
