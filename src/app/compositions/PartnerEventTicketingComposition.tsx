import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getEventListingByIdUseCase } from '../../domain/events';
import {
  listPaymentAccountsUseCase,
  PartnerStripeConnectPortal,
  PaymentAccountNotice,
} from '../../domain/payment';
import { PartnerEventTicketingManager } from '../../domain/ticketing';
import type { PlaceTime } from '../../shared/utils/placeTime';
import type { ServiceFeeMode } from '../../shared/utils/platformFees';

/**
 * Painel de ingressos do parceiro com a conta financeira certa: o evento vende pela conta do CNPJ do
 * estabelecimento dele (D14), não por qualquer CNPJ pronto (B26).
 */
export function PartnerEventTicketingComposition({
  eventListingId,
  lotsOnly = false,
}: {
  eventListingId: string;
  /** Editar evento do parceiro (p18): só ingressos e lotes. */
  lotsOnly?: boolean;
}) {
  const { t } = useTranslation();
  const [ready, setReady] = useState<boolean | null>(null);
  const [place, setPlace] = useState<PlaceTime | undefined>(undefined);
  const [feeMode, setFeeMode] = useState<ServiceFeeMode | undefined>(undefined);

  const loadStatus = useCallback(() => {
    let active = true;
    Promise.all([getEventListingByIdUseCase(eventListingId), listPaymentAccountsUseCase()])
      .then(([listing, accounts]) => {
        const establishmentId = listing?.establishmentId;
        const isReady = accounts.some(
          (entry) =>
            entry.account?.readyForSales === true &&
            !!establishmentId &&
            entry.itemIds.includes(establishmentId)
        );
        if (active) {
          setReady(isReady);
          setPlace(listing ? { timeZone: listing.timeZone, city: listing.city } : undefined);
          setFeeMode(listing?.salesPolicy.serviceFeeMode);
        }
      })
      .catch(() => {
        // Falha de rede não significa conta incompleta: não mostra o aviso por engano.
        if (active) setReady(null);
      });
    return () => {
      active = false;
    };
  }, [eventListingId]);

  useEffect(() => loadStatus(), [loadStatus]);

  return (
    <PartnerEventTicketingManager
      eventListingId={eventListingId}
      accountNotice={
        ready === false ? (
          <PaymentAccountNotice message={t('ticketSessions.accountNotice')} onClosed={loadStatus} />
        ) : null
      }
      financePanel={lotsOnly ? undefined : <PartnerStripeConnectPortal />}
      lotsOnly={lotsOnly}
      place={place}
      serviceFeeMode={feeMode}
    />
  );
}
