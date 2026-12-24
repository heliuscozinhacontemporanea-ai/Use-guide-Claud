import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import type { TicketSelection } from '../../hooks/useTicketSelection';
import type { PublicTicketTypeProjection } from '../../types/ticketing';
import { TicketStepper } from './TicketStepper';

const SOLD_STATUS = {
  sold_out: 'soldOut',
  not_started: 'notStarted',
  ended: 'ended',
} as const;

/** Lotes da data, cada um com o preço completo: a taxa de serviço já está no valor (D56). */
export function TicketTypeList({
  ticketTypes,
  selection,
}: {
  ticketTypes: PublicTicketTypeProjection[];
  selection: TicketSelection;
}) {
  const { t, i18n } = useTranslation();
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);

  return (
    <ul className="space-y-2.5">
      {ticketTypes.map((ticketType) => {
        const quantity = selection.quantities[ticketType.id] || 0;
        const onSale = ticketType.status === 'on_sale' && ticketType.availableQuantity > 0;
        const free = ticketType.kind === 'free' || ticketType.priceMinor <= 0;
        const price = free
          ? t('ticketCheckout.free')
          : money(ticketType.priceMinor + ticketType.serviceFeeMinor);
        const closed = ticketType.status === 'on_sale' ? 'soldOut' : SOLD_STATUS[ticketType.status];
        return (
          <li
            key={ticketType.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-3.5"
          >
            <div className="min-w-0 grow basis-40 space-y-0.5">
              <p className="break-words text-body font-semibold text-ink">{ticketType.name}</p>
              <p
                className={
                  onSale
                    ? 'text-title font-semibold text-accent tabular-nums'
                    : 'text-control text-ink-muted tabular-nums'
                }
              >
                {price}
              </p>
              {onSale && ticketType.serviceFeeMinor > 0 && (
                <p className="text-meta text-ink-muted">
                  {t('ticketCheckout.feeIncluded', { amount: money(ticketType.serviceFeeMinor) })}
                </p>
              )}
              {ticketType.description && (
                <p className="line-clamp-2 text-meta text-ink-muted">{ticketType.description}</p>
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
          </li>
        );
      })}
    </ul>
  );
}
