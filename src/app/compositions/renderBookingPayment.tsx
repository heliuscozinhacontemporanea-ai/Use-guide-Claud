import type { RenderPaymentElement } from '../../domain/bookings';
import { StripePaymentElement } from '../../domain/payment';

/** Formulário do Stripe para uma reserva: o domínio bookings não importa o payment. */
export const renderBookingPayment: RenderPaymentElement = ({
  clientSecret,
  bookingId,
  submitLabel,
  onSucceeded,
  onFailed,
}) => (
  <StripePaymentElement
    clientSecret={clientSecret}
    orderId={bookingId}
    returnKind="booking"
    holdKept
    submitLabel={submitLabel}
    onSuccess={onSucceeded}
    onError={onFailed}
  />
);
