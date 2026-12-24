import type { PaymentOutcome } from '../../../../shared/hooks/usePaymentOutcome';
import type { PurchaseOutcomeActions } from '../../../../ui/components/purchases/PurchaseOutcomeCard';
import { PurchaseOutcomeView } from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { useAuthContext } from '../../../auth';
import { StripePaymentElement } from '../../../payment';
import { useTicketPaymentSource } from '../../hooks/useTicketPaymentSource';

interface TicketPaymentOutcomeProps {
  orderId: string;
  /** `payment_intent` que o Stripe põe no endereço de volta. */
  returnedPaymentIntentId?: string;
  actions: PurchaseOutcomeActions;
  startPaying?: boolean;
  onPayingChange?: (paying: boolean) => void;
  onFinal?: (outcome: PaymentOutcome) => void;
  heading?: 'h1' | 'h2';
}

/** Pagamento de um pedido de ingresso, do formulário ao resultado (D52). */
export function TicketPaymentOutcome({
  orderId,
  returnedPaymentIntentId,
  ...view
}: TicketPaymentOutcomeProps) {
  const { user } = useAuthContext();
  const source = useTicketPaymentSource(orderId, returnedPaymentIntentId);
  return (
    <PurchaseOutcomeView
      {...view}
      copy="tickets"
      source={source}
      renderForm={({ clientSecret, submitLabel, payNote, onSucceeded, onFailed }) => (
        <StripePaymentElement
          clientSecret={clientSecret}
          orderId={orderId}
          holdKept
          submitLabel={submitLabel}
          payNote={payNote}
          payerEmail={user?.email ?? undefined}
          onSuccess={onSucceeded}
          onError={onFailed}
        />
      )}
    />
  );
}
