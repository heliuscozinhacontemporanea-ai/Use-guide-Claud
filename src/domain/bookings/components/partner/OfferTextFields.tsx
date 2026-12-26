import { type Control, Controller, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { TranslatedTextView } from '../../../../shared/utils/localizedText';
import { StatusText } from '../../../../ui/components/StatusText';
import { SaleDetailsField } from '../../../../ui/components/sales/SaleDetailsField';
import { FIELD_LABEL, INPUT } from '../../../../ui/styles/controls';
import type { OfferFormInput, OfferFormValues } from '../../schemas/offerFormSchema';
import type { OfferKind } from '../../types/bookings';

interface OfferTextFieldsProps {
  kind: OfferKind;
  control: Control<OfferFormInput, unknown, OfferFormValues>;
  register: UseFormRegister<OfferFormInput>;
  errors: FieldErrors<OfferFormInput>;
  /** O que a oferta já salva inclui, com as traduções. */
  savedDescription?: TranslatedTextView;
}

/** Título da oferta e o que ela inclui, escritos no idioma da tela. */
export function OfferTextFields({
  kind,
  control,
  register,
  errors,
  savedDescription,
}: OfferTextFieldsProps) {
  const { t } = useTranslation();
  const titleError = errors.title?.message;
  const descriptionError = errors.description?.message;

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="offer-title" className={FIELD_LABEL}>
          {t('bookings.editor.titleLabel')}
        </label>
        <input
          {...register('title')}
          id="offer-title"
          placeholder={t(`bookings.editor.titlePlaceholder.${kind}`)}
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? 'offer-title-error' : undefined}
          className={INPUT}
        />
        {titleError && (
          <p id="offer-title-error" role="alert" className="mt-1.5 px-1">
            <StatusText tone="danger">{t(titleError)}</StatusText>
          </p>
        )}
      </div>
      <Controller
        control={control}
        name="description"
        render={({ field }) => (
          <SaleDetailsField
            label={t('salesPolicy.details.offerLabel')}
            value={field.value}
            onChange={field.onChange}
            saved={savedDescription}
            error={descriptionError && t(descriptionError)}
          />
        )}
      />
    </div>
  );
}
