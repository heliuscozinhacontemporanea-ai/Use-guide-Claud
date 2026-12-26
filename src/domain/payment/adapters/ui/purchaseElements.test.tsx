import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ elements: vi.fn(), stripe: { id: 'stripe-carregado' } }));
vi.mock('../stripeLoader', () => ({ loadedStripe: () => h.stripe }));
vi.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children, ...props }: { children: ReactNode }) => {
    h.elements(props);
    return children;
  },
  PaymentElement: () => null,
  ExpressCheckoutElement: () => null,
  useStripe: () => null,
  useElements: () => null,
}));

import { StripeCardFields } from './StripeCardFields';
import { StripeWalletButton } from './StripeWalletButton';

describe('campos do cartão e carteiras (Stripe.js)', () => {
  beforeEach(() => {
    h.elements.mockReset();
  });

  it.each([
    ['cartão', <StripeCardFields key="c" ref={null} amountMinor={9207} hidden={false} />],
    [
      'carteira',
      <StripeWalletButton
        key="w"
        amountMinor={9207}
        hidden={false}
        onAvailable={() => undefined}
        onToken={() => undefined}
      />,
    ],
  ])('%s: usa o Stripe carregado e só opções que ele aceita', (_name, field) => {
    render(field);
    const { stripe, options } = h.elements.mock.calls[0]?.[0] ?? {};
    // Com a promessa, os campos não aparecem no StrictMode do React.
    expect(stripe).toBe(h.stripe);
    // `paymentMethodTypes` derruba a tela, e a lista de aceitos recusa a cobrança automática.
    expect(Object.keys(options).sort()).toEqual([
      'amount',
      'appearance',
      'currency',
      'excludedPaymentMethodTypes',
      'locale',
      'mode',
    ]);
    expect(options).toMatchObject({ amount: 9207, excludedPaymentMethodTypes: ['pix'] });
  });
});
