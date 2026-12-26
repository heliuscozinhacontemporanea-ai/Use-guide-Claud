import { type Control, Controller, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { PartnerNetList } from '../../../../../ui/components/sales/PartnerNetList';
import { ServiceFeeModeField } from '../../../../../ui/components/sales/ServiceFeeModeField';
import type { OfferFormInput, OfferFormValues } from '../../../schemas/offerFormSchema';
import { offerFormFeeSale, offerFormPrices, offerNetUnit } from '../../../utils/offerFormSale';

/** Quem paga a taxa de serviço e quanto o parceiro recebe em cada preço digitado (D57). */
export function OfferFeeFields({
  control,
}: {
  control: Control<OfferFormInput, unknown, OfferFormValues>;
}) {
  const { t } = useTranslation();
  const values = useWatch({ control }) as OfferFormInput;
  const sale = offerFormFeeSale(values);
  return (
    <div className="space-y-4">
      <Controller
        control={control}
        name="serviceFeeMode"
        render={({ field }) => (
          <ServiceFeeModeField
            name={field.name}
            family={sale.family}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <PartnerNetList
        title={t(`salesPolicy.net.title.${offerNetUnit(values)}`)}
        prices={offerFormPrices(values, t)}
        sale={sale}
      />
    </div>
  );
}
