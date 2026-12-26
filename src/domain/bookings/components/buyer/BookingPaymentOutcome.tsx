import type { PaymentOutcome } from '../../../../shared/hooks/usePaymentOutcome';
import type { PurchasePayment } from '../../../../shared/utils/purchaseCheckout';
import type { PurchaseOutcomeActions } from '../../../../ui/components/purchases/PurchaseOutcomeCard';
import {
  PurchaseOutcomeView,
  type RenderPurchasePayment,
} from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { useBookingPaymentSource } from '../../hooks/useBookingPaymentSource';

interface BookingPaymentOutcomeProps {
  bookingId: string;
  actions: PurchaseOutcomeActions;
  renderPayment: RenderPurchasePayment;
  startPaying?: boolean;
  initialPayment?: PurchasePayment;
  onPayingChange?: (paying: boolean) => void;
  heading?: 'h1' | 'h2';
  onFinal?: (outcome: PaymentOutcome) => void;
}

/** Pagamento de uma reserva, do formulário ao resultado (D52). */
export function BookingPaymentOutcome({ bookingId, ...view }: BookingPaymentOutcomeProps) {
  const source = useBookingPaymentSource(bookingId);
  return <PurchaseOutcomeView {...view} copy="booking" source={source} />;
}
