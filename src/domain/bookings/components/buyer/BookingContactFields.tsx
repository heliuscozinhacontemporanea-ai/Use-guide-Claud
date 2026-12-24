import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { PromoCodeState } from '../../../../shared/hooks/usePromoCode';
import { E164PhoneField } from '../../../../ui/components/E164PhoneField';
import { PromoCodeField } from '../../../../ui/components/purchases/PromoCodeField';
import { PurchaseTotals } from '../../../../ui/components/purchases/PurchaseTotals';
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

/** Endereço de busca, telefone, cupom e termos da reserva (D20, D27, B1c, D15). */
export function BookingContactFields({
  value,
  onChange,
  needsPickup,
  needsPhone,
  isAuthenticated,
  pickupLabel,
  promo,
  countLabel,
}: {
  value: BookingContactState;
  onChange: (next: BookingContactState) => void;
  needsPickup: boolean;
  needsPhone: boolean;
  isAuthenticated: boolean;
  /** Rótulo do endereço quando não é o do passeio ("Onde você está hospedado?"). */
  pickupLabel?: string;
  promo: PromoCodeState;
  /** "3 pessoas": a primeira linha da conta quando há cupom. */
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
      {promo.quote && promo.applied && (
        <PurchaseTotals
          className="rounded-card border border-line bg-surface p-4"
          lines={[
            { key: 'count', label: countLabel, amountMinor: promo.quote.subtotalMinor },
            {
              key: 'promo',
              label: t('checkout.totals.promo', { code: promo.applied.code }),
              amountMinor: promo.quote.discountMinor,
              credit: true,
            },
          ]}
          totalMinor={promo.quote.totalMinor}
        />
      )}
      {!isAuthenticated && (
        <p className="text-meta text-ink-muted">{t('bookings.buyer.loginRequired')}</p>
      )}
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
