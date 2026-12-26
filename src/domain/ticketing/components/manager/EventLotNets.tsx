import { useTranslation } from 'react-i18next';
import type { ServiceFeeMode } from '../../../../shared/utils/platformFees';
import { PartnerNetList } from '../../../../ui/components/sales/PartnerNetList';
import { useEventLotPrices } from '../../hooks/useEventLotPrices';

/** Quanto o parceiro recebe em cada lote do evento com a escolha de quem paga a taxa (D57). */
export function EventLotNets({
  eventListingId,
  mode,
}: {
  eventListingId: string;
  mode: ServiceFeeMode;
}) {
  const { t } = useTranslation();
  const prices = useEventLotPrices(eventListingId);
  return (
    <PartnerNetList
      title={t('salesPolicy.net.title.ticket')}
      prices={prices}
      sale={{ family: 'tickets', mode }}
    />
  );
}
