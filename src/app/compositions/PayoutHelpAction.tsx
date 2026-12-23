import { useTranslation } from 'react-i18next';
import type { PayoutEntryView } from '../../domain/payment';
import { HelpRequestAction } from '../../domain/support';

/** "Pedir ajuda" numa venda do extrato (D54, P1); multa e plano não têm repasse a procurar. */
export function PayoutHelpAction({ entry }: { entry: PayoutEntryView }) {
  const { t } = useTranslation();
  const type = entry.referenceType;
  if (type !== 'ticket_order' && type !== 'booking') return null;
  return (
    <HelpRequestAction
      compact
      role="seller"
      subject={{
        type,
        id: entry.referenceId,
        code: entry.code,
        title:
          entry.title ??
          t(
            type === 'booking'
              ? 'receivables.statement.fallbackBooking'
              : 'receivables.statement.fallbackTicket'
          ),
      }}
    />
  );
}
