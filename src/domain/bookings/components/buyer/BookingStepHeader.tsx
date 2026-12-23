import { useTranslation } from 'react-i18next';
import { BackButton } from '../../../../ui/components/BackButton';
import { formatDayLabel, formatSlotRange, formatSlotTime } from '../../utils/dates';

/** Topo de cada passo da reserva: voltar um passo e o dia e a hora escolhidos. */
export function BookingStepHeader({
  startsAt,
  endsAt,
  timeZone,
  onBack,
}: {
  startsAt?: string;
  endsAt?: string;
  timeZone?: string;
  onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex items-center gap-1">
      <BackButton label={t('bookings.buyer.back')} onClick={onBack} />
      {startsAt && (
        <p className="min-w-0 break-words text-control font-semibold text-ink">
          {[
            formatDayLabel(startsAt, i18n.language, timeZone),
            endsAt
              ? formatSlotRange(startsAt, endsAt, i18n.language, timeZone)
              : formatSlotTime(startsAt, i18n.language, timeZone),
          ].join(' · ')}
        </p>
      )}
    </div>
  );
}
