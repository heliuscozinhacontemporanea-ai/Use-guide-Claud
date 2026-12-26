import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BUYER_TERMS_VERSION } from '../../../../shared/constants/legalTerms';
import { useBuyerPrice } from '../../../../shared/hooks/useBuyerPrice';
import type { LoginChoice } from '../../../../shared/stores/useUIStore';
import { formatSessionLabel } from '../../../../shared/utils/businessDateTime';
import { textFor } from '../../../../shared/utils/localizedText';
import { type LoginReason, useLoginToPay } from '../../../../ui/hooks/useLoginToPay';
import { useStepHistory } from '../../../../ui/hooks/useStepHistory';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { useBookingPay } from '../../hooks/useBookingPay';
import type { PublicOffer, PublicSlot } from '../../types/bookings';
import { bookingChoiceScope, type KeptBooking } from '../../utils/keptBooking';
import { offerSale } from '../../utils/offerSale';
import { BookingCheckoutDialog } from './BookingCheckoutDialog';
import {
  BookingContactFields,
  bookingContactPayload,
  EMPTY_BOOKING_CONTACT,
} from './BookingContactFields';
import { BookingStepHeader } from './BookingStepHeader';
import { OfferPriceOptions } from './OfferPriceOptions';
import { ParticipantsForm } from './ParticipantsForm';
import { QuantitySelector } from './QuantitySelector';
import { SlotPicker } from './SlotPicker';
import type { RenderPurchasePayment } from '../../../../ui/components/purchases/PurchaseOutcomeView';

export interface BookingFlowProps {
  offer: PublicOffer;
  isAuthenticated: boolean;
  /** Entrar na hora de pagar, com a escolha à vista (D56). */
  onRequireLogin: (choice: LoginChoice) => void;
  onViewMyBookings: () => void;
  onViewPurchases: () => void;
  /** Escolheu e tocou em Reservar: a contagem por etapa (D56). */
  onChosen?: () => void;
  renderPayment: RenderPurchasePayment;
}

type Step = 'select' | 'details' | 'participants';

export function BookingFlow({
  offer,
  isAuthenticated,
  onRequireLogin,
  onViewMyBookings,
  onViewPurchases,
  onChosen,
  renderPayment,
}: BookingFlowProps) {
  const { t, i18n } = useTranslation();
  const scope = bookingChoiceScope(offer.id);
  const rootRef = useRef<HTMLDivElement>(null);
  const login = useLoginToPay<KeptBooking>({
    scope,
    isAuthenticated,
    resume: (reason) => {
      if (reason === 'promo') void pay.promo.apply();
      else if (reason === 'pay') proceed();
      else if (slot && participants > 0) openDetails();
    },
  });
  const { step, go, back, leave } = useStepHistory<Step>(scope, 'select');
  const [slot, setSlot] = useState<PublicSlot | null>(login.kept?.slot ?? null);
  const [quantities, setQuantities] = useState<Record<string, number>>(
    login.kept?.quantities ?? {}
  );
  const [names, setNames] = useState<string[]>([]);
  const [contact, setContact] = useState(EMPTY_BOOKING_CONTACT);
  // Telefone para o dia do serviço (D27); a entrada de atração usa QR e não precisa.
  const needsPhone = offer.kind !== 'private_entry';
  const needsPickup = offer.pickupMode === 'buyer_address';
  const contactState = useMemo(
    () => bookingContactPayload(contact, { pickup: needsPickup, phone: needsPhone }),
    [contact, needsPickup, needsPhone]
  );
  const group = offer.sellingUnit === 'group';
  const participants = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
  const maxParticipants = Math.min(offer.maxParticipantsPerBooking, slot?.available ?? 0);

  const selection = useMemo(
    () => ({
      offerId: offer.id,
      slotId: slot?.id ?? '',
      lines: Object.entries(quantities)
        .filter(([, quantity]) => quantity > 0)
        .map(([priceOptionId, quantity]) => ({ priceOptionId, quantity })),
    }),
    [offer.id, slot?.id, quantities]
  );
  const countLabel = t(`checkout.units.${group ? 'group' : 'person'}`, { count: participants });
  const requireLogin = (reason: LoginReason) =>
    login.ask(reason, { slot, quantities }, () =>
      onRequireLogin({
        kind: 'booking',
        title: textFor(offer.title, i18n.language),
        details: [
          slot && formatSessionLabel(slot.startsAt, i18n.language, offer.timeZone),
          countLabel,
        ]
          .filter(Boolean)
          .join(' · '),
      })
    );
  const pay = useBookingPay(selection, isAuthenticated ? undefined : requireLogin);
  const promoCode = pay.promo.applied?.code;
  const sale = offerSale(offer);
  const price = useBuyerPrice({
    units: offer.pricing.priceOptions.map(({ id, unitAmountMinor }) => ({
      priceMinor: unitAmountMinor,
      quantity: quantities[id] ?? 0,
    })),
    sale,
    serviceStartsAt: slot?.startsAt,
    quote: pay.promo.quote,
  });
  const request = useMemo(
    () => ({
      ...selection,
      participants: names.map((name) => ({ name })),
      ...contactState.payload,
      ...(promoCode ? { promoCode } : {}),
      acceptedTermsVersion: BUYER_TERMS_VERSION,
    }),
    [selection, names, contactState.payload, promoCode]
  );

  const proceed = () => {
    if (!isAuthenticated) return requireLogin('pay');
    // Grupo não tem nome por pessoa: o cliente decide quem leva (D20).
    void pay.settleThen(() =>
      offer.requiresParticipantNames && !group ? go('participants') : pay.open()
    );
  };

  /** Escolha que voltou (compra retomada ou app recarregado na entrada): segue direto para os dados. */
  const openDetails = () => {
    go('details');
    requestAnimationFrame(() => rootRef.current?.scrollIntoView?.({ block: 'start' }));
  };

  const restart = (leaveTo?: () => void) =>
    pay.restart(
      () => {
        setSlot(null);
        setQuantities({});
        setNames([]);
        return leave();
      },
      () => {
        leaveTo?.();
        login.finish();
      }
    );

  const payDialog = (
    <BookingCheckoutDialog
      open={pay.paying}
      request={request}
      attempt={pay.attempt}
      renderPayment={renderPayment}
      onClose={pay.close}
      onRestart={restart}
      onChooseAgain={pay.again}
      onPromoRefused={pay.onPromoRefused}
      onViewMyBookings={onViewMyBookings}
      onViewPurchases={onViewPurchases}
    />
  );

  const header = (
    <BookingStepHeader
      startsAt={slot?.startsAt}
      endsAt={slot?.endsAt}
      timeZone={offer.timeZone}
      onBack={back}
    />
  );

  if (step === 'participants') {
    return (
      <div className="space-y-3">
        {header}
        <ParticipantsForm
          count={participants}
          onSubmit={(submitted) => {
            setNames(submitted);
            pay.open();
          }}
        />
        {payDialog}
      </div>
    );
  }

  if (step === 'select') {
    return (
      <div className="space-y-3">
        <OfferPriceOptions offer={offer} />
        <SlotPicker
          offerId={offer.id}
          place={{ timeZone: offer.timeZone, city: offer.city }}
          selectedId={slot?.id ?? null}
          onSelect={(selected) => {
            setSlot(selected);
            setQuantities({});
          }}
        />
        <button
          type="button"
          disabled={!slot}
          onClick={() => {
            onChosen?.();
            go('details');
          }}
          className={`${BUTTON_PRIMARY} w-full min-h-[52px] text-body`}
        >
          {t('bookings.buyer.reserve')}
        </button>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="scroll-mt-20 space-y-4">
      {header}
      {slot && (
        <QuantitySelector
          options={offer.pricing.priceOptions}
          sale={sale}
          startsAt={slot.startsAt}
          maxParticipants={maxParticipants}
          value={quantities}
          onChange={setQuantities}
          groupMaxPeople={group ? offer.groupMaxPeople : undefined}
        />
      )}
      {slot && participants > 0 && (
        <BookingContactFields
          value={contact}
          onChange={setContact}
          needsPickup={needsPickup}
          needsPhone={needsPhone}
          promo={pay.promo}
          price={price}
          countLabel={countLabel}
        />
      )}
      {slot && (
        <button
          type="button"
          disabled={participants === 0 || !contactState.ready || pay.checking}
          onClick={proceed}
          className={`${BUTTON_PRIMARY} w-full`}
        >
          {t('bookings.buyer.continue')}
        </button>
      )}
      {payDialog}
    </div>
  );
}
