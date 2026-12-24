import type { PaymentOutcome } from '../../../../shared/hooks/usePaymentOutcome';
import type { PurchasePayment } from '../../../../shared/utils/purchaseCheckout';
import type { PurchaseOutcomeActions } from '../../../../ui/components/purchases/PurchaseOutcomeCard';
import { PurchaseOutcomeView } from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { useBookingPaymentSource } from '../../hooks/useBookingPaymentSource';
import type { RenderPaymentElement } from './types';

interface BookingPaymentOutcomeProps {
  bookingId: string;
  actions: PurchaseOutcomeActions;
  renderPaymentElement: RenderPaymentElement;
  startPaying?: boolean;
  initialPayment?: PurchasePayment;
  onPayingChange?: (paying: boolean) => void;
  heading?: 'h1' | 'h2';
  onFinal?: (outcome: PaymentOutcome) => void;
}

/** Pagamento de uma reserva, do formulário ao resultado (D52). */
export function BookingPaymentOutcome({
  bookingId,
  renderPaymentElement,
  ...view
}: BookingPaymentOutcomeProps) {
  const source = useBookingPaymentSource(bookingId);
  return (
    <PurchaseOutcomeView
      {...view}
      copy="booking"
      source={source}
      renderForm={({ onSucceeded, ...form }) =>
        renderPaymentElement({ ...form, bookingId, onSucceeded: () => onSucceeded() })
      }
    />
  );
}
