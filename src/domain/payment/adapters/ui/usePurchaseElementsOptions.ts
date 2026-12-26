import type { StripeElementsOptions } from '@stripe/stripe-js';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useResolvedTheme } from '../../../../shared/context/ThemeContext';
import { DEFAULT_LOCALE, normalizeLocale } from '../../../../shared/i18n';
import { STRIPE_APPEARANCE } from './stripeAppearance';

/** Só cartão, com o valor da forma escolhida: a cobrança nasce no servidor, e não aqui (D57). */
export function usePurchaseElementsOptions(amountMinor: number): StripeElementsOptions {
  const { i18n } = useTranslation();
  const theme = useResolvedTheme();
  return useMemo(
    () => ({
      mode: 'payment',
      amount: amountMinor,
      currency: 'brl',
      paymentMethodTypes: ['card'],
      locale: normalizeLocale(i18n.language) ?? DEFAULT_LOCALE,
      appearance: STRIPE_APPEARANCE[theme === 'light' ? 'light' : 'dark'],
    }),
    [amountMinor, i18n.language, theme]
  );
}
