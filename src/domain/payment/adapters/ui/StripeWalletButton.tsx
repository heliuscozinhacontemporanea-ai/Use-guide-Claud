import { Elements, ExpressCheckoutElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type {
  StripeExpressCheckoutElementConfirmEvent,
  StripeExpressCheckoutElementOptions,
} from '@stripe/stripe-js';
import type { CardTokenResult } from '../../types/purchasePayment';
import { loadedStripe } from '../stripeLoader';
import { cardReason } from './stripeErrorReason';
import { usePurchaseElementsOptions } from './usePurchaseElementsOptions';

/** As carteiras que o aparelho tem prontas para usar. */
export interface AvailableWallets {
  applePay: boolean;
  googlePay: boolean;
}

interface WalletButtonProps {
  onAvailable: (wallets: AvailableWallets) => void;
  onToken: (result: CardTokenResult) => void;
}

const OPTIONS: StripeExpressCheckoutElementOptions = {
  buttonHeight: 48,
  buttonType: { applePay: 'plain', googlePay: 'plain' },
  paymentMethods: {
    applePay: 'auto',
    googlePay: 'auto',
    link: 'never',
    amazonPay: 'never',
    paypal: 'never',
    klarna: 'never',
  },
};

function WalletButton({ onAvailable, onToken }: WalletButtonProps) {
  const stripe = useStripe();
  const elements = useElements();

  const confirm = async (event: StripeExpressCheckoutElementConfirmEvent) => {
    if (!stripe || !elements) return event.paymentFailed({ reason: 'fail' });
    const checked = await elements.submit();
    const created = checked.error ? checked : await stripe.createConfirmationToken({ elements });
    if ('confirmationToken' in created && created.confirmationToken) {
      return onToken({ tokenId: created.confirmationToken.id });
    }
    event.paymentFailed({ reason: 'fail' });
    onToken({ message: created.error ? (cardReason(created.error) ?? '') : '' });
  };

  return (
    <ExpressCheckoutElement
      options={OPTIONS}
      onReady={({ availablePaymentMethods }) =>
        onAvailable({
          applePay: Boolean(availablePaymentMethods?.applePay),
          googlePay: Boolean(availablePaymentMethods?.googlePay),
        })
      }
      onConfirm={(event) => void confirm(event)}
    />
  );
}

/** Botão do Apple Pay ou do Google Pay; montado e escondido, serve para saber se o aparelho tem um deles. */
export function StripeWalletButton({
  amountMinor,
  hidden,
  ...button
}: WalletButtonProps & { amountMinor: number; hidden: boolean }) {
  const options = usePurchaseElementsOptions(amountMinor);
  return (
    <div className={hidden ? 'h-0 overflow-hidden' : undefined} aria-hidden={hidden || undefined}>
      <Elements stripe={loadedStripe()} options={options}>
        <WalletButton {...button} />
      </Elements>
    </div>
  );
}
