import type { ReactNode } from 'react';
import type { PurchaseOutcomeActions } from '../../../../ui/components/purchases/PurchaseOutcomeCard';
import {
  type PurchasePayingFrame,
  PurchaseOutcomeView,
} from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { useBookingPaymentSource } from '../../hooks/useBookingPaymentSource';
import { bookingReference } from '../../utils/bookingReference';
import type { RenderPaymentElement } from './types';

interface BookingPaymentOutcomeProps {
  bookingId: string;
  actions: PurchaseOutcomeActions;
  renderPaymentElement: RenderPaymentElement;
  startPaying?: boolean;
  initialClientSecret?: string;
  renderPaying?: (frame: PurchasePayingFrame) => ReactNode;
  heading?: 'h1' | 'h2';
  framed?: boolean;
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
      code={bookingReference(bookingId)}
      source={source}
      renderForm={({ clientSecret, submitLabel, onSucceeded, onFailed }) =>
        renderPaymentElement({
          clientSecret,
          bookingId,
          submitLabel,
          onSucceeded: () => onSucceeded(),
          onFailed,
        })
      }
    />
  );
}
