import { useEffect, useRef } from 'react';
import type { PurchaseAttempt } from '../../../../shared/utils/purchaseAttempt';
import { ListError } from '../../../../ui/components/ListState';
import type { PurchaseOutcomeActions } from '../../../../ui/components/purchases/PurchaseOutcomeCard';
import { PurchasePaymentDialog } from '../../../../ui/components/purchases/PurchasePaymentDialog';
import { PurchasePaymentLoading } from '../../../../ui/components/purchases/PurchasePaymentLoading';
import { afterSheetsClose } from '../../../../ui/components/sheet/useSheetHistory';
import { useBookingCheckout } from '../../hooks/useBookingCheckout';
import type { CreateBookingPayload } from '../../types/bookings';
import { BookingPaymentOutcome } from './BookingPaymentOutcome';
import type { RenderPaymentElement } from './types';

type BookingRequest = Omit<CreateBookingPayload, 'idempotencyKey' | 'locale'>;

const PROMO_ERROR = /^PROMO_/;

interface BookingCheckoutDialogProps {
  open: boolean;
  request: BookingRequest;
  attempt: PurchaseAttempt;
  renderPaymentElement: RenderPaymentElement;
  /** Voltar para a escolha; a vaga continua guardada. */
  onClose: () => void;
  /** Compra encerrada: a próxima começa do zero. */
  onRestart: () => void;
  /** O cupom deixou de valer ao reservar: o motivo volta para o campo dele. */
  onPromoRefused: (code: string) => void;
  onViewMyBookings: () => void;
  onViewPurchases: () => void;
}

/** Guarda a vaga e cobra: a reserva é criada quando a página abre. */
function BookingCheckout({
  request,
  attempt,
  onPromoRefused,
  ...view
}: Pick<
  BookingCheckoutDialogProps,
  'request' | 'attempt' | 'onPromoRefused' | 'renderPaymentElement'
> & {
  actions: PurchaseOutcomeActions;
  onPayingChange: (paying: boolean) => void;
  onFinal: () => void;
}) {
  const { status, error, checkout, start, reset } = useBookingCheckout(attempt);

  useEffect(() => {
    if (status === 'idle') void start(request);
  }, [status, start, request]);

  const refused = error && PROMO_ERROR.test(error.code) ? error.code : null;
  useEffect(() => {
    if (refused) onPromoRefused(refused);
  }, [refused, onPromoRefused]);

  // Nova tentativa depois de uma recusa ao reservar = nova chave de idempotência (outra reserva).
  if (error && !refused) return <ListError message={error.text} onRetry={reset} />;
  if (!checkout) return <PurchasePaymentLoading />;

  return (
    <BookingPaymentOutcome
      {...view}
      bookingId={checkout.bookingId}
      initialPayment={checkout.status === 'pending_payment' ? checkout : undefined}
    />
  );
}

/** Página "Pagar" da reserva (D56), aberta por cima do anúncio. */
export function BookingCheckoutDialog({
  open,
  onClose,
  onRestart,
  onViewMyBookings,
  onViewPurchases,
  ...checkout
}: BookingCheckoutDialogProps) {
  // Pago, vencido ou encerrado: sair daqui recomeça a reserva, sem voltar aos passos dela.
  const finished = useRef(false);
  const restart = () => {
    finished.current = false;
    onRestart();
  };
  const leaveTo = (go: () => void) => {
    restart();
    afterSheetsClose(go);
  };
  return (
    <PurchasePaymentDialog open={open} onClose={() => (finished.current ? restart() : onClose())}>
      {(onPayingChange) => (
        <BookingCheckout
          {...checkout}
          onPayingChange={onPayingChange}
          onFinal={() => {
            finished.current = true;
          }}
          actions={{
            viewPurchase: () => leaveTo(onViewMyBookings),
            viewPurchases: () => leaveTo(onViewPurchases),
            openListing: restart,
            chooseAgain: restart,
          }}
        />
      )}
    </PurchasePaymentDialog>
  );
}
