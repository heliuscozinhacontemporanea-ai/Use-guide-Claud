import { useTranslation } from 'react-i18next';
import { FullPrice } from '../../../../ui/components/purchases/FullPrice';
import { OfferDetails } from '../../../../ui/components/purchases/OfferDetails';
import type { TicketSelection } from '../../hooks/useTicketSelection';
import type { PublicTicketTypeProjection } from '../../types/ticketing';
import { TicketStepper } from './TicketStepper';

const SOLD_STATUS = {
  sold_out: 'soldOut',
  not_started: 'notStarted',
  ended: 'ended',
} as const;

/** Lotes da data, cada um com o preço completo e, se o parceiro escreveu, o que ele oferece (D57). */
export function TicketTypeList({
  ticketTypes,
  selection,
  startsAt,
}: {
  ticketTypes: PublicTicketTypeProjection[];
  selection: TicketSelection;
  /** Início do evento: longe demais, o Pix não vale. */
  startsAt?: string;
}) {
  const { t } = useTranslation();

  return (
    <ul className="space-y-2.5">
      {ticketTypes.map((ticketType) => {
        const quantity = selection.quantities[ticketType.id] || 0;
        const onSale = ticketType.status === 'on_sale' && ticketType.availableQuantity > 0;
        const free = ticketType.kind === 'free' || ticketType.priceMinor <= 0;
        const closed = ticketType.status === 'on_sale' ? 'soldOut' : SOLD_STATUS[ticketType.status];
        return (
          <li key={ticketType.id} className="rounded-card border border-line bg-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 grow basis-40 space-y-0.5">
                <p className="break-words text-body font-semibold text-ink">{ticketType.name}</p>
                {free ? (
                  <p
                    className={
                      onSale
                        ? 'text-title font-semibold text-accent'
                        : 'text-control text-ink-muted'
                    }
                  >
                    {t('ticketCheckout.free')}
                  </p>
                ) : (
                  <FullPrice
                    units={[{ priceMinor: ticketType.priceMinor, quantity: 1 }]}
                    sale={{ family: 'tickets', mode: ticketType.serviceFeeMode }}
                    serviceStartsAt={startsAt}
                    compact={!onSale}
                  />
                )}
                {onSale && (
                  <p className="text-meta text-ink-muted">
                    {t('ticketCheckout.status.available', { count: ticketType.availableQuantity })}
                  </p>
                )}
              </div>
              {onSale ? (
                <TicketStepper
                  name={ticketType.name}
                  quantity={quantity}
                  atMaximum={
                    quantity >= ticketType.maxPerOrder ||
                    quantity >= ticketType.availableQuantity ||
                    selection.totalQuantity >= selection.maxPerUser
                  }
                  onChange={(delta) => selection.changeQuantity(ticketType, delta)}
                />
              ) : (
                <span className="rounded-full bg-ink/[0.06] px-2.5 py-1 text-caption font-semibold text-ink-muted">
                  {t(`ticketCheckout.status.${closed}`)}
                </span>
              )}
            </div>
            {ticketType.description && (
              <OfferDetails name={ticketType.name} text={ticketType.description} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
