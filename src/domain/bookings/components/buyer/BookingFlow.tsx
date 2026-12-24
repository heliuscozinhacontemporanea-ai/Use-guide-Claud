import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BUYER_TERMS_VERSION } from '../../../../shared/constants/legalTerms';
import { useStepHistory } from '../../../../ui/hooks/useStepHistory';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { useBookingPay } from '../../hooks/useBookingPay';
import type { PublicOffer, PublicSlot } from '../../types/bookings';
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
import type { RenderPaymentElement } from './types';

export interface BookingFlowProps {
  offer: PublicOffer;
  isAuthenticated: boolean;
  onRequireLogin: () => void;
  onViewMyBookings: () => void;
  onViewPurchases: () => void;
  renderPaymentElement: RenderPaymentElement;
}

type Step = 'select' | 'details' | 'participants';

export function BookingFlow({
  offer,
  isAuthenticated,
  onRequireLogin,
  onViewMyBookings,
  onViewPurchases,
  renderPaymentElement,
}: BookingFlowProps) {
  const { t } = useTranslation();
  const { step, go, back, leave } = useStepHistory<Step>(`booking-${offer.id}`, 'select');
  const [slot, setSlot] = useState<PublicSlot | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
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
  const pay = useBookingPay(selection);
  const promoCode = pay.promo.applied?.code;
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
    if (!isAuthenticated) {
      onRequireLogin();
      return;
    }
    // Grupo não tem nome por pessoa: o cliente decide quem leva (D20).
    void pay.settleThen(() =>
      offer.requiresParticipantNames && !group ? go('participants') : pay.open()
    );
  };

  const restart = () =>
    pay.restart(() => {
      leave();
      setSlot(null);
      setQuantities({});
      setNames([]);
    });

  const payDialog = (
    <BookingCheckoutDialog
      open={pay.paying}
      request={request}
      attempt={pay.attempt}
      renderPaymentElement={renderPaymentElement}
      onClose={pay.close}
      onRestart={restart}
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
          onClick={() => (isAuthenticated ? go('details') : onRequireLogin())}
          className={`${BUTTON_PRIMARY} w-full min-h-[52px] text-body`}
        >
          {t('bookings.buyer.reserve')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {header}
      {slot && (
        <QuantitySelector
          options={offer.pricing.priceOptions}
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
          isAuthenticated={isAuthenticated}
          promo={pay.promo}
          countLabel={t(`checkout.units.${group ? 'group' : 'person'}`, { count: participants })}
        />
      )}
      {slot && (
        <button
          type="button"
          disabled={participants === 0 || !contactState.ready || pay.checking}
          onClick={proceed}
          className={`${BUTTON_PRIMARY} w-full`}
        >
          {isAuthenticated ? t('bookings.buyer.continue') : t('bookings.buyer.login')}
        </button>
      )}
      {payDialog}
    </div>
  );
}
