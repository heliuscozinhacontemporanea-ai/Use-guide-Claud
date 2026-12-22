import { CheckCircle2, Clock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GlassCard } from '../../../../ui/components/GlassCard';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import { MessagePage } from '../../../../ui/components/MessagePage';
import { getBookingUseCase } from '../../application/usecases/getBookingUseCase';
import type { BookingStatus } from '../../types/bookings';
import { getBookingErrorMessage } from '../../utils/bookingErrorMessage';

/** Retorno do Stripe para reservas: só mostra o status; quem confirma é o webhook. */
export function BookingResultView({
  bookingId,
  onViewMyBookings,
}: {
  bookingId: string;
  onViewMyBookings: () => void;
}) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<BookingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    getBookingUseCase(bookingId)
      .then((booking) => setStatus(booking.status))
      .catch((err: unknown) => setError(getBookingErrorMessage(err)));
  }, [bookingId]);

  useEffect(() => {
    load();
  }, [load]);

  if (!status) {
    return (
      <div className="px-4 py-16 max-w-lg mx-auto">
        <GlassCard className="p-6 sm:p-8 space-y-4 text-center">
          <h1 className="text-heading font-display font-bold text-ink">
            {t('bookings.buyer.resultTitle')}
          </h1>
          {error ? (
            <ListError message={error} onRetry={load} />
          ) : (
            <ListLoading label={t('bookings.buyer.resultLoading')} />
          )}
        </GlassCard>
      </div>
    );
  }

  const confirmed = status === 'confirmed';
  return (
    <MessagePage
      icon={confirmed ? CheckCircle2 : Clock}
      tone={confirmed ? 'success' : 'warn'}
      title={t('bookings.buyer.resultTitle')}
      description={t(
        confirmed ? 'bookings.buyer.confirmedDescription' : `bookings.bookingStatus.${status}`
      )}
      actionLabel={t('bookings.buyer.viewMyBookings')}
      onAction={onViewMyBookings}
    />
  );
}
