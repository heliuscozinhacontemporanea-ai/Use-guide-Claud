import { useAuthContext } from '../../domain/auth';
import type { RenderPaymentElement } from '../../domain/bookings';
import { StripePaymentElement } from '../../domain/payment';

function BookingPaymentForm({
  clientSecret,
  bookingId,
  submitLabel,
  payNote,
  onSucceeded,
  onFailed,
}: Parameters<RenderPaymentElement>[0]) {
  const { user } = useAuthContext();
  return (
    <StripePaymentElement
      clientSecret={clientSecret}
      orderId={bookingId}
      returnKind="booking"
      holdKept
      submitLabel={submitLabel}
      payNote={payNote}
      payerEmail={user?.email ?? undefined}
      onSuccess={onSucceeded}
      onError={onFailed}
    />
  );
}

/** Formulário do Stripe para uma reserva: o domínio bookings não importa o payment. */
export const renderBookingPayment: RenderPaymentElement = (props) => (
  <BookingPaymentForm {...props} />
);
