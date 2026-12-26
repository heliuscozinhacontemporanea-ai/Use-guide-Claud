import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatBusinessDateTime,
  formatBusinessDay,
} from '../../../../shared/utils/businessDateTime';
import { formatMoneyDeduction, formatMoneyMinor } from '../../../../shared/utils/money';
import { placeTimeSuffix } from '../../../../shared/utils/placeTime';
import { Dialog } from '../../../../ui/components/Dialog';
import { type KeyValueItem, KeyValueList } from '../../../../ui/components/KeyValueList';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import type { PayoutEntryView } from '../../types/receivables';
import {
  isPayoutClosed,
  isPayoutReceived,
  payoutNetMinor,
  payoutSaleLine,
  payoutStatusKey,
  payoutTitle,
} from './payoutStatus';

/** Uma venda do extrato, aberta: de onde vem o valor, quando ele cai e o que o segura. */
export function PayoutSaleSheet({
  entry,
  onClose,
  renderHelp,
}: {
  entry: PayoutEntryView | null;
  onClose: () => void;
  renderHelp?: (entry: PayoutEntryView) => ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      size="full"
      pages
      open={entry !== null}
      onOpenChange={(open) => !open && onClose()}
      title={t('receivables.statement.gross')}
    >
      {entry && <PayoutSale entry={entry} help={renderHelp?.(entry)} />}
    </Dialog>
  );
}

function PayoutSale({ entry, help }: { entry: PayoutEntryView; help?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const status = payoutStatusKey(entry);
  const closed = isPayoutClosed(status);
  const text = (key: string) => t(`receivables.statement.${key}`);
  const minus = (key: string, minor: number): KeyValueItem[] =>
    minor > 0 ? [{ key, label: text(key), value: formatMoneyDeduction(minor, locale) }] : [];
  const place = { timeZone: entry.timeZone ?? undefined };
  const serviceEnd = `${formatBusinessDateTime(entry.serviceEndsAt, locale, place.timeZone)}${placeTimeSuffix(t, place, entry.serviceEndsAt)}`;

  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="space-y-1">
        <h3 className="font-display text-heading font-bold text-ink break-words">
          {payoutTitle(entry, t)}
        </h3>
        <PurchaseNumber number={entry.code} />
        <p className="text-control text-ink-muted">{payoutSaleLine(entry, t, locale)}</p>
      </header>
      <KeyValueList
        label={text('gross')}
        items={[
          { key: 'gross', label: text('gross'), value: formatMoneyMinor(entry.grossMinor, locale) },
          ...minus('buyerFees', entry.buyerFeesMinor),
          ...minus('refunded', entry.refundedMinor),
          ...minus('platformFee', entry.platformFeeMinor),
          ...minus('offset', entry.offsetMinor),
          ...(closed
            ? []
            : [
                {
                  key: 'net',
                  label: text(isPayoutReceived(status) ? 'received' : 'toReceive'),
                  value: formatMoneyMinor(payoutNetMinor(entry), locale),
                },
              ]),
        ]}
      />
      <KeyValueList
        label={text('when')}
        items={[
          { key: 'service', label: text('serviceEnd'), value: serviceEnd },
          { key: 'status', label: text('situation'), value: text(`status.${status}`) },
          ...(closed
            ? []
            : [
                {
                  key: 'date',
                  label: text(isPayoutReceived(status) ? 'releasedOn' : 'releaseOn'),
                  value: formatBusinessDay(entry.expectedAt, locale),
                },
              ]),
          ...(entry.pixPayment
            ? [{ key: 'pixCode', label: text('pixCode'), value: entry.pixPayment.transactionCode }]
            : []),
        ]}
      />
      {status === 'expected' && <p className="px-1 text-meta text-ink-muted">{text('hint')}</p>}
      {help}
    </div>
  );
}
