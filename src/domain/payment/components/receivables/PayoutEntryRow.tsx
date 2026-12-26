import { CreditCard, Scale, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { StatusText } from '../../../../ui/components/StatusText';
import type { PayoutEntryView } from '../../types/receivables';
import {
  isPayoutClosed,
  type PixShareStatus,
  payoutNetMinor,
  payoutSaleLine,
  payoutStatusKey,
  payoutStatusLine,
  payoutTitle,
} from './payoutStatus';

/** Uma venda no extrato (tela t1): o que foi vendido, quanto fica com o parceiro e quando cai. */
export function PayoutEntryRow({
  entry,
  pix,
  onOpen,
}: {
  entry: PayoutEntryView;
  /** Situação do Pix, quando a venda vai por fora do Stripe (D57). */
  pix?: PixShareStatus;
  onOpen: () => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const status = payoutStatusKey(entry, pix);
  const line = payoutStatusLine(entry, t, locale, pix);
  const icon = status === 'dispute' ? Scale : entry.method === 'pix' ? Zap : CreditCard;

  return (
    <CardRow
      leading={<CardRowIcon icon={icon} warn={status === 'dispute'} />}
      title={payoutTitle(entry, t)}
      sub={payoutSaleLine(entry, t, locale)}
      aside={
        <span className="flex flex-col text-left min-[24rem]:text-right">
          {!isPayoutClosed(status) && (
            <span className="text-body font-semibold text-ink">
              {formatMoneyMinor(payoutNetMinor(entry), locale)}
            </span>
          )}
          <StatusText tone={line.tone}>{line.text}</StatusText>
        </span>
      }
      onClick={onOpen}
    />
  );
}
