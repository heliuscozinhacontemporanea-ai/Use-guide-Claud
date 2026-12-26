import { useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BUYER_TERMS_VERSION } from '../../../../shared/constants/legalTerms';
import { useBuyerPrice } from '../../../../shared/hooks/useBuyerPrice';
import { formatSessionLabel } from '../../../../shared/utils/businessDateTime';
import { textFor } from '../../../../shared/utils/localizedText';
import { type LoginReason, useLoginToPay } from '../../../../ui/hooks/useLoginToPay';
import { useStepHistory } from '../../../../ui/hooks/useStepHistory';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { useBookingPay } from '../../hooks/useBookingPay';
import { useFirstOpenFleetDate } from '../../hooks/useFirstOpenFleetDate';
import { usePublicFleetDay } from '../../hooks/usePublicFleetDay';
import type { PublicOffer } from '../../types/bookings';
import { placeDateKey } from '../../utils/dates';
import { nextPlaceDates } from '../../utils/fleetAvailability';
import {
  type FleetMode,
  type FleetSelection,
  fleetQuote,
  fleetRequest,
} from '../../utils/fleetSelection';
import { bookingChoiceScope, type KeptFleet } from '../../utils/keptBooking';
import { offerSale } from '../../utils/offerSale';
import { BookingCheckoutDialog } from './BookingCheckoutDialog';
import {
  BookingContactFields,
  bookingContactPayload,
  EMPTY_BOOKING_CONTACT,
} from './BookingContactFields';
import type { BookingFlowProps } from './BookingFlow';
import { BookingStepHeader } from './BookingStepHeader';
import { FleetOfferSummary } from './FleetOfferSummary';
import { FleetPicker } from './FleetPicker';
import { FleetStepper } from './FleetStepper';

/** Duas semanas de dias para escolher; o parceiro abre os dias em Dias e reservas. */
const DAYS_AHEAD = 14;

type Step = 'select' | 'details';

/**
 * Reserva de aluguel ou translado privativo (F3b): dia, período ou horário, veículos, CNH, contato e
 * pagamento. O preço mostrado é só exibição; o servidor recalcula (AGENTS.md §8.5).
 */
export function FleetBookingFlow({
  offer,
  isAuthenticated,
  onRequireLogin,
  onViewMyBookings,
  onViewPurchases,
  onChosen,
  renderPayment,
}: Omit<BookingFlowProps, 'offer'> & { offer: PublicOffer & { kind: 'rental' | 'transfer' } }) {
  const { t, i18n } = useTranslation();
  const scope = bookingChoiceScope(offer.id);
  const rootRef = useRef<HTMLDivElement>(null);
  const login = useLoginToPay<KeptFleet>({
    scope,
    isAuthenticated,
    resume: (reason) => {
      if (reason === 'promo') void pay.promo.apply();
      else if (reason === 'pay') proceed();
      else openDetails();
    },
  });
  const licenseId = useId();
  const timeZone = offer.timeZone;
  const dates = useMemo(
    () => nextPlaceDates(placeDateKey(new Date().toISOString(), timeZone), DAYS_AHEAD),
    [timeZone]
  );
  const firstMode: FleetMode = (offer.fleet?.fixed.length ?? 0) > 0 ? 'fixed' : 'custom';
  const firstOpen = useFirstOpenFleetDate(offer, dates);
  const [picked, setDate] = useState<string | null>(login.kept?.date ?? null);
  const date = picked ?? firstOpen ?? '';
  const [stored, setSelection] = useState<FleetSelection>(
    login.kept?.selection ?? { mode: firstMode }
  );
  const [modeTouched, setModeTouched] = useState(login.kept !== null);
  const { step, go, back, leave } = useStepHistory<Step>(scope, 'select');
  const [vehicles, setVehicles] = useState(login.kept?.vehicles ?? 1);
  const [license, setLicense] = useState(false);
  const [contact, setContact] = useState(EMPTY_BOOKING_CONTACT);
  const day = usePublicFleetDay(offer.id, date);
  // Sem a pessoa trocar de aba, abre na que tem horário no dia: períodos ou saídas; se só sobrou o
  // horário personalizado, ele (resposta 17 da comparação com os protótipos, 2026-11-22).
  const fixedOpen = day.data?.fixed.some((period) => period.available > 0) ?? false;
  const autoMode: FleetMode = !day.data || fixedOpen || !offer.fleet?.custom ? firstMode : 'custom';
  const selection = useMemo<FleetSelection>(
    () =>
      modeTouched || stored.periodId || stored.startsAt ? stored : { ...stored, mode: autoMode },
    [modeTouched, stored, autoMode]
  );

  const quote = useMemo(
    () => (day.data ? fleetQuote(offer, day.data, selection) : null),
    [offer, day.data, selection]
  );
  const maxVehicles = Math.min(offer.maxParticipantsPerBooking, quote?.free ?? 0);
  const needsPickup = offer.pickupMode === 'buyer_address';
  // Telefone para o dia do serviço (D27): aluguel e translado sempre pedem.
  const contactState = useMemo(
    () => bookingContactPayload(contact, { pickup: needsPickup, phone: true }),
    [contact, needsPickup]
  );
  const needsLicense = offer.requiresDriverLicense === true;

  const choice = useMemo(() => {
    const fleet = fleetRequest(date, selection, day.data);
    return {
      offerId: offer.id,
      ...(fleet ? { fleet } : {}),
      lines: quote ? [{ priceOptionId: quote.priceOptionId, quantity: vehicles }] : [],
    };
  }, [offer.id, date, selection, day.data, quote, vehicles]);
  const countLabel = t('checkout.units.vehicle', { count: vehicles });
  const requireLogin = (reason: LoginReason) =>
    login.ask(reason, { date, selection, vehicles }, () =>
      onRequireLogin({
        kind: 'booking',
        title: textFor(offer.title, i18n.language),
        details: [quote && formatSessionLabel(quote.startsAt, i18n.language, timeZone), countLabel]
          .filter(Boolean)
          .join(' · '),
      })
    );
  const pay = useBookingPay(choice, isAuthenticated ? undefined : requireLogin);
  const proceed = () => (isAuthenticated ? void pay.settleThen(pay.open) : requireLogin('pay'));
  /** Escolha que voltou (compra retomada ou app recarregado na entrada): segue direto para os dados. */
  const openDetails = () => {
    go('details');
    requestAnimationFrame(() => rootRef.current?.scrollIntoView?.({ block: 'start' }));
  };
  const promoCode = pay.promo.applied?.code;
  const price = useBuyerPrice({
    units: [{ priceMinor: quote?.unitAmountMinor ?? 0, quantity: vehicles }],
    sale: offerSale(offer),
    serviceStartsAt: quote?.startsAt,
    quote: pay.promo.quote,
  });
  const request = useMemo(
    () => ({
      ...choice,
      participants: [],
      ...(needsLicense ? { driverLicenseDeclared: true } : {}),
      ...contactState.payload,
      ...(promoCode ? { promoCode } : {}),
      acceptedTermsVersion: BUYER_TERMS_VERSION,
    }),
    [choice, needsLicense, contactState.payload, promoCode]
  );

  const header = (
    <BookingStepHeader
      startsAt={quote?.startsAt}
      endsAt={quote?.endsAt}
      timeZone={timeZone}
      onBack={back}
    />
  );

  if (step === 'select') {
    return (
      <div className="space-y-3">
        <FleetOfferSummary offer={offer} />
        <FleetPicker
          offer={offer}
          dates={dates}
          date={date}
          onDate={(next) => {
            setDate(next);
            setSelection({ mode: modeTouched ? selection.mode : firstMode });
          }}
          day={{ ...day, reload: () => void day.reload() }}
          selection={selection}
          quote={quote}
          onSelection={(next) => {
            if (next.mode !== selection.mode) setModeTouched(true);
            setSelection(next);
          }}
        />
        <button
          type="button"
          disabled={!quote || quote.free < 1}
          onClick={() => {
            onChosen?.();
            setVehicles((current) => Math.min(Math.max(1, current), Math.max(1, maxVehicles)));
            go('details');
          }}
          className={`${BUTTON_PRIMARY} w-full min-h-[52px] text-body`}
        >
          {t('bookings.buyer.reserve')}
        </button>
      </div>
    );
  }

  const capacity =
    offer.groupMaxPeople === undefined
      ? null
      : t(offer.kind === 'rental' ? 'fleet.booking.perVehicle' : 'fleet.booking.passengers', {
          count: offer.groupMaxPeople,
        });
  const free = quote ? t('fleet.booking.free', { count: quote.free }) : null;
  const ready =
    quote !== null &&
    vehicles >= 1 &&
    vehicles <= maxVehicles &&
    (!needsLicense || license) &&
    contactState.ready;

  return (
    <div ref={rootRef} className="scroll-mt-20 space-y-4">
      {header}
      <FleetStepper
        label={t('fleet.booking.vehicles')}
        hint={[capacity, free].filter(Boolean).join(' · ')}
        value={vehicles}
        min={1}
        max={Math.max(1, maxVehicles)}
        onChange={setVehicles}
        lessLabel={t('fleet.booking.lessVehicles')}
        moreLabel={t('fleet.booking.moreVehicles')}
      />
      {needsLicense && (
        <label
          htmlFor={licenseId}
          className="flex items-start gap-3 min-h-11 text-control text-ink cursor-pointer"
        >
          <input
            id={licenseId}
            type="checkbox"
            checked={license}
            onChange={(event) => setLicense(event.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-accent"
          />
          <span>{t('fleet.booking.license')}</span>
        </label>
      )}
      {quote && (
        <BookingContactFields
          value={contact}
          onChange={setContact}
          needsPickup={needsPickup}
          pickupLabel={t(
            offer.kind === 'transfer'
              ? 'fleet.booking.pickupAddressLabel'
              : 'fleet.booking.deliveryAddressLabel'
          )}
          needsPhone
          promo={pay.promo}
          price={price}
          countLabel={countLabel}
        />
      )}
      <button
        type="button"
        disabled={!ready || pay.checking}
        onClick={proceed}
        className={`${BUTTON_PRIMARY} w-full`}
      >
        {t('bookings.buyer.continue')}
      </button>
      <BookingCheckoutDialog
        open={pay.paying}
        request={request}
        attempt={pay.attempt}
        renderPayment={renderPayment}
        onClose={pay.close}
        onRestart={(leaveTo) =>
          pay.restart(
            () => {
              setSelection({ mode: firstMode });
              void day.reload();
              return leave();
            },
            () => {
              leaveTo?.();
              login.finish();
            }
          )
        }
        onChooseAgain={pay.again}
        onPromoRefused={pay.onPromoRefused}
        onViewMyBookings={onViewMyBookings}
        onViewPurchases={onViewPurchases}
      />
    </div>
  );
}
