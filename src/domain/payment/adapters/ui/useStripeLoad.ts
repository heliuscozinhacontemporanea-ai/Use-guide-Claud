import type { Stripe } from '@stripe/stripe-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { reportHandledError } from '../../../../shared/infrastructure/errorReporting/clientErrorReporter';
import { getStripe } from '../stripeLoader';

export type StripeLoad =
  | { status: 'loading' }
  | { status: 'ready'; stripe: Stripe }
  | { status: 'failed' };

class StripeLoadError extends Error {
  constructor() {
    super('STRIPE_JS_LOAD_FAILED');
    this.name = 'StripeLoadError';
  }
}

/** O Stripe.js é baixado só aqui, quando a etapa de pagamento abre (decisão de 2026-11-29). */
export function useStripeLoad(): { load: StripeLoad; retry: () => void } {
  const [load, setLoad] = useState<StripeLoad>({ status: 'loading' });
  const mounted = useRef(false);
  const start = useCallback(() => {
    setLoad({ status: 'loading' });
    getStripe().then(
      (stripe) => {
        if (mounted.current) setLoad(stripe ? { status: 'ready', stripe } : { status: 'failed' });
      },
      () => {
        // Quem chegou a pagar e ficou sem o formulário: é o caso que vale o Error Reporting.
        reportHandledError(new StripeLoadError());
        if (mounted.current) setLoad({ status: 'failed' });
      }
    );
  }, []);
  useEffect(() => {
    mounted.current = true;
    start();
    return () => {
      mounted.current = false;
    };
  }, [start]);
  return { load, retry: start };
}
