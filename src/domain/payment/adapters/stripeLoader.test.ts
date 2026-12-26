import { afterEach, describe, expect, it, vi } from 'vitest';

const loadStripe = vi.fn();
vi.mock('@stripe/stripe-js/pure', () => ({ loadStripe }));

async function importLoader(key: string) {
  vi.resetModules();
  vi.stubEnv('VITE_STRIPE_PUBLISHABLE_KEY', key);
  return import('./stripeLoader');
}

describe('stripeLoader (Stripe.js só na etapa de pagamento)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    loadStripe.mockReset();
  });

  it('importar o módulo não baixa o Stripe.js', async () => {
    await importLoader('pk_test_x');
    expect(loadStripe).not.toHaveBeenCalled();
  });

  it('baixa uma vez e reaproveita; depois de uma falha, a próxima chamada tenta de novo', async () => {
    const stripe = { elements: vi.fn() };
    loadStripe
      .mockRejectedValueOnce(new Error('Failed to load Stripe.js'))
      .mockResolvedValue(stripe);
    const { getStripe, loadedStripe } = await importLoader('pk_test_x');

    await expect(getStripe()).rejects.toThrow('Failed to load Stripe.js');
    expect(loadedStripe()).toBeNull();
    await expect(getStripe()).resolves.toBe(stripe);
    await expect(getStripe()).resolves.toBe(stripe);
    expect(loadedStripe()).toBe(stripe);
    expect(loadStripe).toHaveBeenCalledTimes(2);
    expect(loadStripe).toHaveBeenCalledWith('pk_test_x', {
      developerTools: { assistant: { enabled: false } },
    });
  });

  it('sem chave publicável, não tenta baixar', async () => {
    const { getStripe, isStripeConfigured } = await importLoader('');
    expect(isStripeConfigured).toBe(false);
    await expect(getStripe()).resolves.toBeNull();
    expect(loadStripe).not.toHaveBeenCalled();
  });
});
