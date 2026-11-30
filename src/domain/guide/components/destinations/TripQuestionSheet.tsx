import { CalendarDays, MapPin } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../../ui/components/Dialog';
import { TextButton } from '../../../../ui/components/TextButton';
import { BUTTON_PRIMARY, BUTTON_SECONDARY, INPUT } from '../../../../ui/styles/controls';
import type { TripAnswer } from '../../stores/tripAnswerStore';
import { isValidTripRange, todayInDestination } from '../../utils/tripDates';

/**
 * "Quando você vem a {destino}?" (D37 itens 6 e 16): datas, "já estou aqui" ou "só estou olhando".
 * A resposta fica só no aparelho; a vitrine passa a usá-la na fase B.
 */
export function TripQuestionSheet({
  open,
  onOpenChange,
  placeName,
  placeKey,
  current,
  onAnswer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placeName: string;
  /** Escolhe a preposição do lugar ("ao Preá", "à Barrinha"). */
  placeKey: string;
  current: TripAnswer | undefined;
  onAnswer: (answer: TripAnswer) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [pickingDates, setPickingDates] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [touched, setTouched] = useState(false);
  const today = todayInDestination(new Date());

  useEffect(() => {
    if (!open) return;
    setPickingDates(current?.kind === 'dates');
    setFrom(current?.kind === 'dates' ? current.from : '');
    setTo(current?.kind === 'dates' ? current.to : '');
    setTouched(false);
  }, [open, current]);

  const answer = (next: TripAnswer) => {
    onAnswer(next);
    onOpenChange(false);
  };
  const valid = isValidTripRange(from, to, today);

  return (
    <Dialog
      size="full"
      open={open}
      onOpenChange={onOpenChange}
      title={t('explore.trip.question', { name: placeName, context: placeKey })}
      description={t('explore.trip.hint')}
    >
      {pickingDates ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setTouched(true);
            if (valid) answer({ kind: 'dates', from, to });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1" htmlFor={`${id}-from`}>
              <span className="text-control font-semibold text-ink">
                {t('explore.trip.arrival')}
              </span>
              <input
                id={`${id}-from`}
                type="date"
                min={today}
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className={INPUT}
              />
            </label>
            <label className="block space-y-1" htmlFor={`${id}-to`}>
              <span className="text-control font-semibold text-ink">
                {t('explore.trip.departure')}
              </span>
              <input
                id={`${id}-to`}
                type="date"
                min={from || today}
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className={INPUT}
              />
            </label>
          </div>
          {touched && !valid && (
            <p role="alert" className="text-meta text-danger">
              {t('explore.trip.invalidRange')}
            </p>
          )}
          <button type="submit" className={`${BUTTON_PRIMARY} w-full min-h-12`}>
            {t('explore.trip.saveDates')}
          </button>
        </form>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setPickingDates(true)}
            className={`${BUTTON_SECONDARY} w-full min-h-[52px] inline-flex items-center justify-center gap-2`}
          >
            <CalendarDays size={18} aria-hidden="true" />
            {t('explore.trip.chooseDates')}
          </button>
          <button
            type="button"
            onClick={() => answer({ kind: 'here' })}
            className={`${BUTTON_SECONDARY} w-full min-h-[52px] inline-flex items-center justify-center gap-2`}
          >
            <MapPin size={18} aria-hidden="true" />
            {t('explore.trip.alreadyHere', { name: placeName, context: placeKey })}
          </button>
          <TextButton
            tone="ink"
            onClick={() => answer({ kind: 'looking' })}
            className="w-full mx-0 justify-center text-ink-muted"
          >
            {t('explore.trip.justLooking')}
          </TextButton>
        </div>
      )}
      <p className="mt-3 text-caption text-ink-muted text-center">{t('explore.trip.deviceOnly')}</p>
    </Dialog>
  );
}
