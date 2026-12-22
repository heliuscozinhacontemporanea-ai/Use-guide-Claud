import type { ReactNode } from 'react';
import type { PurchaseOutcomeActions } from '../../../../ui/components/purchases/PurchaseOutcomeCard';
import {
  type PurchasePayingFrame,
  PurchaseOutcomeView,
} from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { StripePaymentElement } from '../../../payment';
import { useTicketPaymentSource } from '../../hooks/useTicketPaymentSource';

interface TicketPaymentOutcomeProps {
  orderId: string;
  /** `payment_intent` que o Stripe põe no endereço de volta. */
  returnedPaymentIntentId?: string;
  actions: PurchaseOutcomeActions;
  startPaying?: boolean;
  renderPaying?: (frame: PurchasePayingFrame) => ReactNode;
  heading?: 'h1' | 'h2';
}

/** Pagamento de um pedido de ingresso, do formulário ao resultado (D52). */
export function TicketPaymentOutcome({
  orderId,
  returnedPaymentIntentId,
  ...view
}: TicketPaymentOutcomeProps) {
  const source = useTicketPaymentSource(orderId, returnedPaymentIntentId);
  return (
    <PurchaseOutcomeView
      {...view}
      copy="tickets"
      code={orderId.slice(0, 8)}
      source={source}
      renderForm={({ clientSecret, submitLabel, onSucceeded, onFailed }) => (
        <StripePaymentElement
          clientSecret={clientSecret}
          orderId={orderId}
          holdKept
          submitLabel={submitLabel}
          onSuccess={onSucceeded}
          onError={onFailed}
        />
      )}
    />
  );
}
