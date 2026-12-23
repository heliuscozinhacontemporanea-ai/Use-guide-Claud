import { usePanelTimeZone } from '../../hooks/panelTimeZone';
import { useTranslation } from 'react-i18next';
import { formatBusinessDate } from '../../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { Dialog } from '../../../../ui/components/Dialog';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import { StatusText } from '../../../../ui/components/StatusText';
import type { PartnerEventOrder } from '../../types/partnerHome';
import { ORDER_TONE, sessionLabel } from '../../utils/eventSalesFormat';

const BLOCK = 'rounded-card bg-sheet-card border border-sheet-card-line';

/** Folha do pedido (p12): o que foi comprado e a situação do reembolso. */
export function PartnerOrderSheet({
  order,
  session,
  onClose,
}: {
  order: PartnerEventOrder | null;
  session: { startsAt: string } | undefined;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { timeZone } = usePanelTimeZone();
  if (!order) return null;
  const locale = i18n.language;
  const money = (minor: number) => formatMoneyMinor(minor, locale);
  const date = (iso: string, withTime = true) =>
    formatBusinessDate(
      iso,
      locale,
      {
        day: 'numeric',
        month: 'short',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      },
      timeZone
    );
  const refund = order.refund;
  const refundText = refund
    ? t(
        `partnerCatalog.order.refund.${refund.state}${
          refund.full && (refund.state === 'in_progress' || refund.state === 'done') ? '_full' : ''
        }`,
        { amount: money(refund.amountMinor), date: date(refund.at, false) }
      )
    : null;

  return (
    <Dialog
      size="full"
      open
      onOpenChange={(open) => !open && onClose()}
      title={`${order.buyerName ?? t('partnerCatalog.event.buyer')} · ${t('partnerCatalog.event.tickets', { count: order.tickets })}`}
    >
      <div className="space-y-4">
        <header>
          <PurchaseNumber number={order.code} />
          <p className="mt-1 text-control text-ink-muted">
            {t('partnerCatalog.order.bought', { date: date(order.createdAt) })}
          </p>
        </header>
        <dl className={`${BLOCK} px-4 py-3 space-y-2 text-body`}>
          {order.lines.map((line) => (
            <div
              key={`${line.name}-${line.unitPriceMinor}`}
              className="flex flex-wrap justify-between gap-x-3"
            >
              <dt className="text-ink-muted">{t('partnerCatalog.order.ticket')}</dt>
              <dd className="min-w-0 grow basis-32 text-right font-semibold text-ink">
                {line.quantity > 1 ? `${line.quantity} × ` : ''}
                {line.name} · {money(line.unitPriceMinor)}
              </dd>
            </div>
          ))}
          {order.serviceFeeMinor > 0 && (
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt className="text-ink-muted">{t('partnerCatalog.order.serviceFee')}</dt>
              <dd className="min-w-0 grow basis-32 text-right font-semibold text-ink">
                {money(order.serviceFeeMinor)}
              </dd>
            </div>
          )}
          {order.paymentMethod && (
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt className="text-ink-muted">{t('partnerCatalog.order.paidWith')}</dt>
              <dd className="min-w-0 grow basis-32 text-right font-semibold text-ink">
                {t(`partnerCatalog.order.method.${order.paymentMethod}`)}
              </dd>
            </div>
          )}
          {session && (
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt className="text-ink-muted">{t('partnerCatalog.order.session')}</dt>
              <dd className="min-w-0 grow basis-32 text-right font-semibold text-ink">
                {sessionLabel(session.startsAt, locale)}
              </dd>
            </div>
          )}
        </dl>
        <section className={`${BLOCK} px-4 py-3 space-y-1`}>
          <StatusText tone={ORDER_TONE[order.status]}>
            {t(`partnerCatalog.event.status.${order.status}`)}
          </StatusText>
          {refundText && <p className="text-body text-ink">{refundText}</p>}
        </section>
      </div>
    </Dialog>
  );
}
