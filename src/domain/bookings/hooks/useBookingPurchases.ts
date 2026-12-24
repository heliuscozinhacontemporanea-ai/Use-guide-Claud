import { Compass, Ticket } from 'lucide-react';
import { createElement, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useResumeChecks } from '../../../shared/hooks/useResumeChecks';
import { formatBusinessDay, formatSessionLabel } from '../../../shared/utils/businessDateTime';
import { holdUntil } from '../../../shared/utils/holdUntil';
import { keepChoice } from '../../../shared/utils/keptChoice';
import { placeTimeSuffix } from '../../../shared/utils/placeTime';
import { resumableIds } from '../../../shared/utils/resumePurchase';
import type { PurchaseEntry, PurchaseResume } from '../../../ui/components/purchases/purchaseEntry';
import type { StatusTone } from '../../../ui/components/StatusText';
import {
  type BookingResumeCheck,
  checkBookingResumeUseCase,
} from '../application/usecases/checkBookingResumeUseCase';
import type { BookingSummary } from '../types/bookings';
import { bookingPurchaseSection, isBookingAwaitingPayment } from '../utils/bookingPurchaseSection';
import { bookingChoiceScope } from '../utils/keptBooking';
import { formatMinor } from '../utils/money';
import { useMyBookings } from './useMyBookings';

const DONE_STATUS: Partial<Record<BookingSummary['status'], { tone: StatusTone; key: string }>> = {
  confirmed: { tone: 'success', key: 'paid' },
  completed: { tone: 'success', key: 'paid' },
  no_show: { tone: 'danger', key: 'noShow' },
  disputed: { tone: 'warn', key: 'disputed' },
};

/** Reservas do comprador como linhas do histórico de Compras; `onOpenListing` abre o anúncio de uma. */
export function useBookingPurchases(onOpenListing: (guideItemId: string) => void) {
  const { t, i18n } = useTranslation();
  const bookings = useMyBookings();
  const [payingBookingId, setPayingBookingId] = useState<string | null>(null);
  const now = new Date();
  const left = resumableIds(
    bookings.data.map((booking) => ({
      id: booking.id,
      listingId: booking.offerId,
      createdAt: booking.createdAt,
      serviceStartsAt: booking.offer.startsAt,
      expired: booking.status === 'expired',
      expiresAt: booking.expiresAt,
    })),
    now
  );
  const checks = useResumeChecks(
    bookings.data.filter(({ id }) => left.has(id)),
    checkBookingResumeUseCase
  );

  /** Abre o anúncio com a mesma escolha; `check` vem de quem já conferiu as vagas. */
  const continueBooking = (booking: BookingSummary, check: BookingResumeCheck | null) => {
    if (check?.state === 'open' && check.choice) {
      keepChoice(bookingChoiceScope(booking.offerId), check.choice);
    }
    onOpenListing(booking.guideItemId);
  };

  const resumeOf = (booking: BookingSummary): PurchaseResume => {
    const check = checks[booking.id];
    const unit =
      booking.kind === 'rental' || booking.kind === 'transfer'
        ? 'vehicle'
        : booking.sellingUnit === 'group'
          ? 'group'
          : 'person';
    const count = booking.lines.reduce((sum, { quantity }) => sum + quantity, 0);
    const place = {
      timeZone: booking.offer.timeZone ?? undefined,
      city: booking.offer.city ?? undefined,
    };
    return {
      copy: 'booking',
      when: [
        formatSessionLabel(booking.offer.startsAt, i18n.language, place.timeZone) +
          placeTimeSuffix(t, place, booking.offer.startsAt),
        t(`checkout.units.${unit}`, { count }),
      ].join(' · '),
      state: check?.state ?? 'checking',
      onContinue: () => continueBooking(booking, check ?? null),
    };
  };

  const statusOf = (booking: BookingSummary): { tone: StatusTone; text: string } => {
    const done = DONE_STATUS[booking.status];
    if (done) return { tone: done.tone, text: t(`purchases.status.${done.key}`) };
    if (isBookingAwaitingPayment(booking, now)) {
      return {
        tone: 'warn',
        text: booking.expiresAt
          ? t('purchases.status.awaitingPayment', {
              time: holdUntil(
                t,
                {
                  expiresAt: booking.expiresAt,
                  timeZone: booking.offer.timeZone,
                  city: booking.offer.city,
                },
                i18n.language
              ),
            })
          : t('purchases.status.awaitingPaymentNoTime'),
      };
    }
    const refund = booking.cancellation?.refundAmountMinor ?? 0;
    if (booking.cancellation?.by === 'partner') {
      // Cancelamento pelo proprietário devolve sempre o valor inteiro (D14).
      return { tone: 'muted', text: t('purchases.status.canceledByPartner') };
    }
    if (refund > 0) {
      return {
        tone: 'muted',
        text: t('purchases.status.refundedAmount', { amount: formatMinor(refund, i18n.language) }),
      };
    }
    return { tone: 'muted', text: t('purchases.status.notCompleted') };
  };

  const entryOf = (booking: BookingSummary): PurchaseEntry => {
    const resumable = left.has(booking.id);
    const section = resumable ? 'pending' : bookingPurchaseSection(booking, now);
    return {
      key: `booking:${booking.id}`,
      section,
      icon: createElement(booking.kind === 'private_entry' ? Ticket : Compass, {
        size: 20,
        'aria-hidden': true,
      }),
      title: booking.offer.title,
      code: booking.code,
      purchasedAt: booking.createdAt,
      serviceLine: t(`purchases.service.${booking.kind}`, {
        date: formatBusinessDay(
          booking.offer.startsAt,
          i18n.language,
          booking.offer.timeZone ?? undefined
        ),
      }),
      amountMinor: booking.totalMinor,
      struck: section === 'canceled',
      status: resumable
        ? { tone: 'warn', text: t('purchases.status.notCompleted') }
        : statusOf(booking),
      quickAction: isBookingAwaitingPayment(booking, now)
        ? { label: t('purchases.pay'), onClick: () => setPayingBookingId(booking.id) }
        : undefined,
      resume: resumable ? resumeOf(booking) : undefined,
    };
  };

  return {
    ...bookings,
    payingBookingId,
    setPayingBookingId,
    /** O tempo acabou na página de pagar: confere as vagas e reabre o anúncio com a mesma escolha. */
    chooseAgain: async (booking: BookingSummary) =>
      continueBooking(booking, await checkBookingResumeUseCase(booking).catch(() => null)),
    entries: bookings.data.map(entryOf),
  };
}

export type BookingPurchasesSource = ReturnType<typeof useBookingPurchases>;
