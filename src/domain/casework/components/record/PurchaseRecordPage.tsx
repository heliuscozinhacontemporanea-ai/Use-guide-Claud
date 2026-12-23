import { Eye, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDay } from '../../../../shared/utils/businessDateTime';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { KeyValueList } from '../../../../ui/components/KeyValueList';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../ui/components/ListState';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import { usePurchaseRecord } from '../../hooks/usePurchaseRecord';
import type { PurchaseRecord, PurchaseRef, RecordReadReason } from '../../types/casework';
import { deskPersonName } from '../../utils/caseText';
import {
  recordMoney,
  recordServiceLine,
  recordTicketLine,
  recordTransferNote,
} from '../../utils/purchaseText';
import { CaseRowItem } from '../CaseRowItem';

/** Ficha da compra (D54, tela 7): o dinheiro, com quem está cada ingresso e os atendimentos. */
export function PurchaseRecordPage({
  purchase,
  reason,
}: {
  purchase: PurchaseRef;
  reason?: RecordReadReason;
}) {
  const { t } = useTranslation();
  const { record, error, retry } = usePurchaseRecord(purchase, reason);
  return (
    <ConsoleScreen>
      {record ? (
        <Record record={record} />
      ) : error ? (
        <ListError
          message={t(`errors.${error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={retry}
        />
      ) : (
        <ListLoading label={t('common.loading')} />
      )}
    </ConsoleScreen>
  );
}

function Record({ record }: { record: PurchaseRecord }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const service = recordServiceLine(record, t, locale);
  const payment = t('casework.record.payment');
  const tickets = t('casework.record.tickets');
  const cases = t('casework.record.cases');
  return (
    <>
      <h2 className="font-display text-heading font-bold text-ink break-words">{record.title}</h2>
      <PurchaseNumber number={record.code} />
      <p className="mt-1 text-meta text-ink-muted break-words">
        {t('casework.record.boughtBy', {
          person: deskPersonName(record.buyer, t),
          date: formatBusinessDay(record.boughtAt, locale),
        })}
      </p>
      {service && <p className="text-meta text-ink-muted break-words">{service}</p>}
      <ConsoleSection title={payment}>
        <KeyValueList label={payment} items={recordMoney(record, t, locale)} />
      </ConsoleSection>
      {record.tickets.length > 0 && (
        <ConsoleSection title={tickets} aside={recordTransferNote(record, t, locale)}>
          <ListCard label={tickets}>
            {record.tickets.map((ticket) => (
              <CardRow
                key={ticket.position}
                leading={<CardRowIcon icon={Ticket} />}
                title={t('casework.record.ticket', {
                  position: ticket.position,
                  name: ticket.holderName ?? deskPersonName(ticket.owner, t),
                })}
                sub={recordTicketLine(ticket, record, t, locale)}
              />
            ))}
          </ListCard>
        </ConsoleSection>
      )}
      <ConsoleSection title={cases}>
        {record.cases.length > 0 ? (
          <ListCard label={cases}>
            {record.cases.map((item) => (
              <CaseRowItem key={item.id} item={item} type={record.type} />
            ))}
          </ListCard>
        ) : (
          <ListEmpty message={t('casework.record.noCases')} />
        )}
      </ConsoleSection>
      <p className="mt-3 flex items-center gap-2 px-1 text-meta text-ink-muted">
        <Eye size={16} aria-hidden="true" className="shrink-0" />
        {t('casework.record.audited')}
      </p>
    </>
  );
}
