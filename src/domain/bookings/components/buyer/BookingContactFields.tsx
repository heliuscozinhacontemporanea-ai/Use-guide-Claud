import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { BuyerPriceState } from '../../../../shared/hooks/useBuyerPrice';
import type { PromoCodeState } from '../../../../shared/hooks/usePromoCode';
import { E164PhoneField } from '../../../../ui/components/E164PhoneField';
import { ChoiceTotals } from '../../../../ui/components/purchases/ChoiceTotals';
import { PromoCodeField } from '../../../../ui/components/purchases/PromoCodeField';
import { TermsAcceptanceField } from '../../../../ui/legal/TermsAcceptanceField';
import { INPUT } from '../../../../ui/styles/controls';

export interface BookingContactState {
  pickupAddress: string;
  contactPhone: string | undefined;
  termsAccepted: boolean;
}

export const EMPTY_BOOKING_CONTACT: BookingContactState = {
  pickupAddress: '',
  contactPhone: undefined,
  termsAccepted: false,
};

/** Endereço de busca, telefone, cupom, conta com as taxas e termos da reserva (D20, D27, D57, D15). */
export function BookingContactFields({
  value,
  onChange,
  needsPickup,
  needsPhone,
  pickupLabel,
  promo,
  price,
  countLabel,
}: {
  value: BookingContactState;
  onChange: (next: BookingContactState) => void;
  needsPickup: boolean;
  needsPhone: boolean;
  /** Rótulo do endereço quando não é o do passeio ("Onde você está hospedado?"). */
  pickupLabel?: string;
  promo: PromoCodeState;
  price: BuyerPriceState;
  /** "3 pessoas": a primeira linha da conta. */
  countLabel: string;
}) {
  const { t } = useTranslation();
  const pickupId = useId();
  const phoneId = useId();
  const set = (patch: Partial<BookingContactState>) => onChange({ ...value, ...patch });

  return (
    <>
      {needsPickup && (
        <div className="space-y-1.5">
          <label htmlFor={pickupId} className="text-meta font-semibold text-ink">
            {pickupLabel ?? t('serviceProof.checkout.pickupLabel')}
          </label>
          <input
            id={pickupId}
            value={value.pickupAddress}
            onChange={(event) => set({ pickupAddress: event.target.value })}
            maxLength={300}
            autoComplete="street-address"
            placeholder={t('serviceProof.checkout.pickupPlaceholder')}
            aria-describedby={`${pickupId}-hint`}
            className={INPUT}
          />
          <p id={`${pickupId}-hint`} className="text-meta text-ink-muted">
            {t('serviceProof.checkout.pickupHint')}
          </p>
        </div>
      )}
      {needsPhone && (
        <div className="space-y-1.5">
          <label htmlFor={phoneId} className="text-meta font-semibold text-ink">
            {t('serviceProof.checkout.phoneLabel')}
          </label>
          <E164PhoneField
            id={phoneId}
            value={value.contactPhone}
            onChange={(contactPhone) => set({ contactPhone })}
          />
          <p className="text-meta text-ink-muted">{t('serviceProof.checkout.phoneHint')}</p>
        </div>
      )}
      <PromoCodeField promo={promo} copy="booking" />
      <ChoiceTotals
        label={countLabel}
        state={price}
        promo={promo.quote && promo.applied && { quote: promo.quote, code: promo.applied.code }}
      />
      <TermsAcceptanceField
        audience="buyer"
        checked={value.termsAccepted}
        onChange={(termsAccepted) => set({ termsAccepted })}
      />
    </>
  );
}

/** O que a reserva leva de contato; e se já dá para seguir, com os termos aceitos. */
export function bookingContactPayload(
  value: BookingContactState,
  needs: { pickup: boolean; phone: boolean }
) {
  const phoneReady = !needs.phone || /^\+[1-9]\d{7,14}$/.test(value.contactPhone ?? '');
  const pickupReady = !needs.pickup || value.pickupAddress.trim().length >= 3;
  return {
    ready: phoneReady && pickupReady && value.termsAccepted,
    payload: {
      ...(needs.pickup ? { pickupAddress: value.pickupAddress.trim() } : {}),
      ...(needs.phone && value.contactPhone ? { contactPhone: value.contactPhone } : {}),
    },
  };
}
