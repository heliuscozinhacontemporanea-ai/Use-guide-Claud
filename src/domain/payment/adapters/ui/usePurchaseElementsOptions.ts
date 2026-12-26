import type { StripeElementsOptions } from '@stripe/stripe-js';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useResolvedTheme } from '../../../../shared/context/ThemeContext';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n';
import { STRIPE_APPEARANCE } from './stripeAppearance';

/** Cartão e carteiras, com o valor da forma escolhida: a cobrança nasce no servidor, e não aqui (D57). */
export function usePurchaseElementsOptions(amountMinor: number): StripeElementsOptions {
  const { i18n } = useTranslation();
  const theme = useResolvedTheme();
  // O tipo de retorno escrito aqui faz o TypeScript recusar uma opção que o Stripe.js não conhece: ela
  // derruba a tela ao abrir.
  return useMemo(
    (): StripeElementsOptions => ({
      mode: 'payment',
      amount: amountMinor,
      currency: 'brl',
      // Tira o Pix, que é outra opção da tela. A lista de aceitos só valeria com a mesma lista na cobrança,
      // que é automática (AGENTS.md §8.3).
      // Referência: https://docs.stripe.com/changelog/endive/2026-09-30/remove-elements-deferred-intent-payment-method-types
      excludedPaymentMethodTypes: ['pix'],
      locale: normalizeLocale(i18n.language) ?? DEFAULT_LOCALE,
      appearance: STRIPE_APPEARANCE[theme === 'light' ? 'light' : 'dark'],
    }),
    [amountMinor, i18n.language, theme]
  );
}
