import { ChevronRight, Play } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../../shared/utils/businessDateTime';
import { capitalizeFirst } from '../../../../shared/utils/formatters';
import { Dialog } from '../../../../ui/components/Dialog';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import { StatusText } from '../../../../ui/components/StatusText';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { cancelSlotUseCase } from '../../application/usecases/cancelSlotUseCase';
import { getPartnerSlotDetailUseCase } from '../../application/usecases/getPartnerSlotDetailUseCase';
import { rescheduleSlotUseCase } from '../../application/usecases/rescheduleSlotUseCase';
import type { PartnerSlot, PartnerSlotDetail } from '../../types/bookings';
import { getBookingErrorMessage } from '../../utils/bookingErrorMessage';
import { PartnerBookingSheet } from './PartnerBookingSheet';
import { SlotCancelDialog } from './SlotCancelDialog';
import { SlotCheckInSheet } from './SlotCheckInSheet';
import { SlotRescheduleDialog } from './SlotRescheduleDialog';
import { TextButton } from '../../../../ui/components/TextButton';

const BLOCK = 'rounded-card bg-sheet-card border border-sheet-card-line';

/**
 * Folha do horário de reserva no painel (p06): números, reservas com o nome público do cliente e
 * as ações que já existem (código, remarcar, cancelar).
 */
export function PartnerSlotSheet({
  offerId,
  slotId,
  startAtCheckIn = false,
  onClose,
  onChanged,
}: {
  offerId: string;
  slotId: string;
  /** Aberta pelo cartão de portaria de "Agora" (D27): começa na portaria da entrada. */
  startAtCheckIn?: boolean;
  onClose: () => void;
  /** Depois de check-in, remarcação ou cancelamento, para a agenda recarregar. */
  onChanged: (message?: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const [detail, setDetail] = useState<PartnerSlotDetail | null>(null);
  const [error, setError] = useState(false);
  const [checkingIn, setCheckingIn] = useState(startAtCheckIn);
  const [rescheduling, setRescheduling] = useState<PartnerSlot | null>(null);
  const [canceling, setCanceling] = useState<PartnerSlot | null>(null);
  const [openedBooking, setOpenedBooking] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(false);
    try {
      setDetail(await getPartnerSlotDetailUseCase(offerId, slotId));
    } catch {
      setError(true);
    }
  }, [offerId, slotId]);

  useEffect(() => {
    void load();
  }, [load]);

  const lang = i18n.language;
  const slot = detail?.slot;
  const when = slot
    ? t('bookings.slotSheet.when', {
        date: formatBusinessDate(slot.startsAt, lang, {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
        }),
        time: formatBusinessDate(slot.startsAt, lang, { hour: '2-digit', minute: '2-digit' }),
      })
    : undefined;
  const description = when
    ? capitalizeFirst(
        detail?.offer.meetingPoint
          ? `${when} · ${t('bookings.slotSheet.meetingPoint', { place: detail.offer.meetingPoint })}`
          : when,
        lang
      )
    : undefined;
  const timeOf = (iso: string) =>
    formatBusinessDate(iso, lang, { hour: '2-digit', minute: '2-digit' });
  const withCode = detail?.bookings.filter((booking) => booking.checkedInUnits > 0).length ?? 0;
  const units = detail?.bookings.reduce((sum, booking) => sum + booking.units, 0) ?? 0;
  const arrived = detail?.bookings.reduce((sum, booking) => sum + booking.checkedInUnits, 0) ?? 0;

  const checkIn = checkingIn && detail && slot && (
    <SlotCheckInSheet
      offerId={offerId}
      kind={detail.offer.kind}
      slot={slot}
      onClose={() => {
        if (startAtCheckIn) return onClose();
        setCheckingIn(false);
        void load();
      }}
      onCheckedIn={() => onChanged()}
    />
  );
  // Aberta pela portaria de "Agora": só a portaria, que fecha tudo ao sair.
  if (startAtCheckIn && checkingIn) return checkIn || null;

  // Reserva, portaria, remarcar e cancelar entram como páginas desta folha (D38).
  return (
    <Dialog
      size="full"
      pages
      open
      onOpenChange={(open) => !open && onClose()}
      title={detail?.offer.title ?? t('bookings.slots.title')}
      description={description}
    >
      {error ? (
        <ListError message={t('bookings.slotSheet.error')} onRetry={() => void load()} />
      ) : !detail || !slot ? (
        <ListLoading label={t('bookings.slotSheet.bookings')} />
      ) : (
        <div className="space-y-4">
          <dl className={`${BLOCK} p-4 space-y-2`}>
            {[
              [t('bookings.slotSheet.bookings'), String(detail.bookings.length)],
              [
                t('bookings.slotSheet.people'),
                t('bookings.slotSheet.peopleOf', { sold: units, capacity: slot.capacityTotal }),
              ],
              [t('bookings.slotSheet.arrived'), String(arrived)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 text-body">
                <dt className="text-ink-muted">{label}</dt>
                <dd className="text-ink font-semibold text-right">{value}</dd>
              </div>
            ))}
          </dl>
          {slot.startedAt && (
            <div className={`${BLOCK} px-4 py-3 flex items-center gap-3`}>
              <span className="shrink-0 size-11 rounded-xl bg-accent/15 text-accent flex items-center justify-center">
                <Play size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-body font-semibold text-ink">
                  {t('bookings.slotSheet.startedAt', { time: timeOf(slot.startedAt) })}
                </p>
                <p className="text-meta text-ink-muted">
                  {t('bookings.slotSheet.withCode', {
                    done: withCode,
                    total: detail.bookings.length,
                  })}
                </p>
              </div>
            </div>
          )}
          {detail.bookings.length > 0 && (
            <ul className={`${BLOCK} divide-y divide-line overflow-hidden`}>
              {detail.bookings.map((booking) => (
                <li key={booking.id}>
                  <button
                    type="button"
                    onClick={() => setOpenedBooking(booking.id)}
                    className="press w-full px-4 py-3 min-h-14 flex items-center justify-between gap-3 text-left text-control focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-400/50 focus-visible:outline-none"
                  >
                    <span className="flex-1 min-w-0 text-ink font-semibold truncate">
                      {booking.buyerName ?? t('bookings.slotSheet.noName')} ·{' '}
                      {t('bookings.slotSheet.units', { count: booking.units })}
                    </span>
                    {booking.checkedInUnits > 0 ? (
                      <StatusText tone="success">
                        {booking.checkedInAt
                          ? t('bookings.slotSheet.checkedInAt', {
                              time: timeOf(booking.checkedInAt),
                            })
                          : t('bookings.slotSheet.statusArrived')}
                      </StatusText>
                    ) : (
                      <StatusText tone="muted">{t('bookings.slotSheet.statusWaiting')}</StatusText>
                    )}
                    <ChevronRight
                      size={18}
                      className="shrink-0 text-ink-subtle"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {slot.status === 'open' && (
            <>
              <button
                type="button"
                onClick={() => setCheckingIn(true)}
                className={`${BUTTON_PRIMARY} w-full`}
              >
                {t('bookings.slotSheet.confirmCode')}
              </button>
              <div className="flex justify-center gap-6">
                <TextButton tone="ink" onClick={() => setRescheduling(slot)}>
                  {t('bookings.slotSheet.reschedule')}
                </TextButton>
                <TextButton tone="danger" onClick={() => setCanceling(slot)}>
                  {t('bookings.slotSheet.cancel')}
                </TextButton>
              </div>
            </>
          )}
        </div>
      )}
      {detail && slot && (
        <PartnerBookingSheet
          booking={detail.bookings.find((booking) => booking.id === openedBooking) ?? null}
          offerTitle={detail.offer.title}
          when={capitalizeFirst(when ?? '', lang)}
          canContact={slot.status === 'open'}
          onClose={() => setOpenedBooking(null)}
        />
      )}
      {checkIn}
      <SlotRescheduleDialog
        slot={rescheduling}
        onClose={() => setRescheduling(null)}
        onSubmit={async (target, change) => {
          const result = await rescheduleSlotUseCase(offerId, target.id, change);
          setRescheduling(null);
          onChanged(t('bookings.slots.rescheduled', { count: result.rescheduledBookings }));
          onClose();
        }}
      />
      <SlotCancelDialog
        slot={canceling}
        onClose={() => setCanceling(null)}
        // Remarcar entra por cima do cancelar: o voltar devolve à pergunta.
        onReschedule={(target) => setRescheduling(target)}
        onConfirm={async (target) => {
          setCanceling(null);
          try {
            const result = await cancelSlotUseCase(offerId, target.id);
            onChanged(t('bookings.slots.canceled', { count: result.canceledBookings }));
          } catch (err: unknown) {
            onChanged(getBookingErrorMessage(err));
          }
          onClose();
        }}
      />
    </Dialog>
  );
}
