import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AttemptKey } from '../../../../shared/utils/attemptKey';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import type { PurchasePayingFrame } from '../../../../ui/components/purchases/PurchaseOutcomeView';
import { StatusText } from '../../../../ui/components/StatusText';
import { useBookingCheckout } from '../../hooks/useBookingCheckout';
import type { CreateBookingPayload } from '../../types/bookings';
import { BookingPaymentOutcome } from './BookingPaymentOutcome';
import type { RenderPaymentElement } from './types';

interface BookingCheckoutProps {
  request: Omit<CreateBookingPayload, 'idempotencyKey' | 'locale'>;
  renderPaymentElement: RenderPaymentElement;
  onViewMyBookings: () => void;
  onViewPurchases: () => void;
  onRestart: () => void;
  attempt: AttemptKey;
  /** Compra encerrada: some o voltar para o passo anterior. */
  onFinal: () => void;
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

/** Primeiro pagamento da reserva: quanto tempo a vaga fica guardada e o formulário. */
function BookingPaymentStep({
  expiresAt,
  form,
  error,
}: PurchasePayingFrame & { expiresAt: string | null }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-3">
      {expiresAt && (
        <p role="timer" className="text-control text-ink-muted tabular-nums">
          {t('bookings.buyer.expiresIn', {
            time: formatRemaining(Math.max(0, new Date(expiresAt).getTime() - now)),
          })}
        </p>
      )}
      {form}
      {error && (
        <p role="alert">
          <StatusText tone="danger">{error}</StatusText>
        </p>
      )}
    </div>
  );
}

export function BookingCheckout({
  request,
  renderPaymentElement,
  onViewMyBookings,
  onViewPurchases,
  onRestart,
  attempt,
  onFinal,
}: BookingCheckoutProps) {
  const { t } = useTranslation();
  const { status, error, checkout, start, reset } = useBookingCheckout(attempt);

  useEffect(() => {
    if (status === 'idle') void start(request);
  }, [status, start, request]);

  // Nova tentativa depois de uma recusa ao reservar = nova chave de idempotência (outra reserva).
  if (error) return <ListError message={error} onRetry={reset} />;
  if (!checkout) return <ListLoading label={t('bookings.buyer.loading')} />;

  return (
    <BookingPaymentOutcome
      bookingId={checkout.bookingId}
      framed={false}
      onFinal={onFinal}
      initialClientSecret={
        checkout.status === 'pending_payment' ? checkout.clientSecret : undefined
      }
      renderPaymentElement={renderPaymentElement}
      renderPaying={(frame) => <BookingPaymentStep expiresAt={checkout.expiresAt} {...frame} />}
      actions={{
        viewPurchase: onViewMyBookings,
        viewPurchases: onViewPurchases,
        openListing: onRestart,
        chooseAgain: onRestart,
      }}
    />
  );
}
