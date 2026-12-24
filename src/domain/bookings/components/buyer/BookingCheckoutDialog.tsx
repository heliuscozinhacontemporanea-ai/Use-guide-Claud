import { Clock } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { PaymentOutcome } from '../../../../shared/hooks/usePaymentOutcome';
import type { PurchaseAttempt } from '../../../../shared/utils/purchaseAttempt';
import { ListError } from '../../../../ui/components/ListState';
import { MessageCard } from '../../../../ui/components/MessageCard';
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
/** As vagas acabaram entre escolher e reservar: tentar de novo não resolve. */
const GONE = new Set(['SLOT_UNAVAILABLE', 'INSUFFICIENT_CAPACITY']);

interface BookingCheckoutDialogProps {
  open: boolean;
  request: BookingRequest;
  attempt: PurchaseAttempt;
  renderPaymentElement: RenderPaymentElement;
  /** Voltar para a escolha; a vaga continua guardada. */
  onClose: () => void;
  /** Compra encerrada: a próxima começa do zero. */
  onRestart: () => void;
  /** O tempo de pagar acabou: volta aos dados com a mesma escolha (D56). */
  onChooseAgain: () => void;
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
  onRestart,
  ...view
}: Pick<
  BookingCheckoutDialogProps,
  'request' | 'attempt' | 'onPromoRefused' | 'onRestart' | 'renderPaymentElement'
> & {
  actions: PurchaseOutcomeActions;
  onPayingChange: (paying: boolean) => void;
  onFinal: (outcome: PaymentOutcome) => void;
}) {
  const { t } = useTranslation();
  const { status, error, checkout, start, reset } = useBookingCheckout(attempt);

  useEffect(() => {
    if (status === 'idle') void start(request);
  }, [status, start, request]);

  const refused = error && PROMO_ERROR.test(error.code) ? error.code : null;
  useEffect(() => {
    if (refused) onPromoRefused(refused);
  }, [refused, onPromoRefused]);

  if (error && GONE.has(error.code)) {
    return (
      <MessageCard
        icon={Clock}
        tone="warn"
        title={t('purchases.resume.booking.goneTitle')}
        description={error.text}
        action={{ label: t('purchases.resume.booking.others'), onAction: onRestart }}
        heading="h2"
        live
      />
    );
  }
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
  onChooseAgain,
  onViewMyBookings,
  onViewPurchases,
  ...checkout
}: BookingCheckoutDialogProps) {
  // Pago ou encerrado: sair daqui recomeça a reserva. Vencido: volta à escolha, que continua feita.
  const finished = useRef<PaymentOutcome | null>(null);
  const restart = () => {
    finished.current = null;
    onRestart();
  };
  const chooseAgain = () => {
    finished.current = null;
    onChooseAgain();
  };
  const close = () => {
    if (finished.current === null) onClose();
    else if (finished.current === 'expired') chooseAgain();
    else restart();
  };
  const leaveTo = (go: () => void) => {
    restart();
    afterSheetsClose(go);
  };
  return (
    <PurchasePaymentDialog open={open} onClose={close}>
      {(onPayingChange) => (
        <BookingCheckout
          {...checkout}
          onRestart={restart}
          onPayingChange={onPayingChange}
          onFinal={(outcome) => {
            finished.current = outcome;
          }}
          actions={{
            viewPurchase: () => leaveTo(onViewMyBookings),
            viewPurchases: () => leaveTo(onViewPurchases),
            openListing: restart,
            chooseAgain,
          }}
        />
      )}
    </PurchasePaymentDialog>
  );
}
