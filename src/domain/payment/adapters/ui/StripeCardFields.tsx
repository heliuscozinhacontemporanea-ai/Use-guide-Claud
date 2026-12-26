import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { StripePaymentElementOptions } from '@stripe/stripe-js';
import { type Ref, useImperativeHandle } from 'react';
import { cn } from '../../../../shared/utils/cn';
import type { CardTokenResult } from '../../types/purchasePayment';
import { loadedStripe } from '../stripeLoader';
import { cardReason } from './stripeErrorReason';
import { usePurchaseElementsOptions } from './usePurchaseElementsOptions';

export interface CardFieldsHandle {
  createToken: () => Promise<CardTokenResult>;
}

const OPTIONS: StripePaymentElementOptions = {
  layout: 'tabs',
  // Apple Pay e Google Pay são outra opção da lista; o Link pediria mais um cadastro.
  wallets: { applePay: 'never', googlePay: 'never', link: 'never' },
  terms: { card: 'never' },
};

function CardForm({ ref }: { ref: Ref<CardFieldsHandle> }) {
  const stripe = useStripe();
  const elements = useElements();
  useImperativeHandle(
    ref,
    () => ({
      createToken: async () => {
        if (!stripe || !elements) return { message: null };
        const checked = await elements.submit();
        if (checked.error) return { message: null };
        const { confirmationToken, error } = await stripe.createConfirmationToken({ elements });
        return confirmationToken
          ? { tokenId: confirmationToken.id }
          : { message: error ? (cardReason(error) ?? '') : '' };
      },
    }),
    [stripe, elements]
  );
  return <PaymentElement options={OPTIONS} />;
}

/** Campos do cartão, do Stripe já carregado: o número nunca passa pelo app (AGENTS.md §8.4). */
export function StripeCardFields({
  amountMinor,
  hidden,
  ref,
}: {
  amountMinor: number;
  /** Continua montado para não perder o que a pessoa digitou. */
  hidden: boolean;
  ref: Ref<CardFieldsHandle>;
}) {
  const options = usePurchaseElementsOptions(amountMinor);
  return (
    <div className={cn('rounded-card border border-line bg-surface p-4', hidden && 'hidden')}>
      <Elements stripe={loadedStripe()} options={options}>
        <CardForm ref={ref} />
      </Elements>
    </div>
  );
}
