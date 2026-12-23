import { Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { parsePublicCode, publicCodeWithPosition } from '../../../../shared/utils/publicCode';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { LetterAvatar } from '../../../../ui/components/LetterAvatar';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListEmpty } from '../../../../ui/components/ListState';
import { StatusText } from '../../../../ui/components/StatusText';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { ConsoleSearchResult, PurchaseRow } from '../../types/casework';
import { deskPersonName } from '../../utils/caseText';
import { purchaseLine, purchaseStatus } from '../../utils/purchaseText';
import { CaseRowItem } from '../CaseRowItem';
import { caseworkPages, openRecordPage } from '../caseworkPages';
import { purchaseIcon } from '../topicIcon';

/** Abrir ficha sem atendimento pede motivo, ou o registro do contato que a pessoa fez (§7.10 A09). */
function openPurchase(purchase: PurchaseRow, permissions: ReadonlySet<string>): void {
  if (purchase.cases.length === 0) {
    if (permissions.has('record.readWithoutCase')) {
      caseworkPages.push({ view: 'openReason', purchase });
      return;
    }
    if (permissions.has('case.recordContact')) {
      caseworkPages.push({ view: 'contact', purchase });
      return;
    }
  }
  openRecordPage(purchase);
}

export function SearchResults({
  result,
  text,
  permissions,
}: {
  result: ConsoleSearchResult;
  text: string;
  permissions: ReadonlySet<string>;
}) {
  const { t } = useTranslation();
  const { purchases, cases, people } = result;
  if (purchases.length + cases.length + people.length === 0) {
    return (
      <ListEmpty
        message={t(`casework.search.${parsePublicCode(text) ? 'notFoundNumber' : 'notFound'}`)}
      />
    );
  }
  const [found] = purchases;
  const byNumber = purchases.length === 1 && people.length === 0 ? found : undefined;
  const open = (purchase: PurchaseRow) => openPurchase(purchase, permissions);
  const title = {
    people: t('casework.search.people', { count: people.length }),
    purchases: t('casework.search.purchases', { count: purchases.length }),
  };

  return (
    <>
      {people.length > 0 && (
        <ConsoleSection title={title.people}>
          <ListCard label={title.people}>
            {people.map((person) => {
              const name = deskPersonName(person, t);
              return (
                <CardRow
                  key={person.uid}
                  leading={<LetterAvatar name={person.shortName ?? name} />}
                  title={person.shortName ?? name}
                  sub={person.username ? `@${person.username}` : undefined}
                />
              );
            })}
          </ListCard>
        </ConsoleSection>
      )}
      {people.length > 0 && purchases.length === 0 && (
        <ListEmpty message={t('casework.search.noPurchases')} />
      )}
      {purchases.length > 0 && (
        <ConsoleSection title={title.purchases}>
          <ListCard label={title.purchases}>
            {purchases.map((purchase) => {
              const status = purchaseStatus(purchase, t);
              return (
                <CardRow
                  key={purchase.id}
                  leading={<CardRowIcon icon={purchaseIcon(purchase.type)} />}
                  title={purchase.title}
                  sub={purchaseLine(purchase, t)}
                  aside={<StatusText tone={status.tone}>{status.text}</StatusText>}
                  onClick={() => open(purchase)}
                />
              );
            })}
          </ListCard>
        </ConsoleSection>
      )}
      {byNumber?.matchedTicket && <MatchedTicket purchase={byNumber} onOpen={open} />}
      {byNumber && byNumber.cases.length > 0 && (
        <ConsoleSection title={t('casework.search.purchaseCases')}>
          <ListCard label={t('casework.search.purchaseCases')}>
            {byNumber.cases.map((item) => (
              <CaseRowItem key={item.id} item={item} type={byNumber.type} />
            ))}
          </ListCard>
        </ConsoleSection>
      )}
      {cases.length > 0 && (
        <ConsoleSection title={t('casework.search.caseFound')}>
          <ListCard label={t('casework.search.caseFound')}>
            {cases.map((item) => (
              <CaseRowItem key={item.id} item={item} type="ticket_order" />
            ))}
          </ListCard>
        </ConsoleSection>
      )}
    </>
  );
}

/** "Você buscou o ingresso 2": com quem ele está agora. */
function MatchedTicket({
  purchase,
  onOpen,
}: {
  purchase: PurchaseRow;
  onOpen: (purchase: PurchaseRow) => void;
}) {
  const { t } = useTranslation();
  const ticket = purchase.matchedTicket;
  if (!ticket) return null;
  const { position } = ticket;
  const title = t('casework.search.matched', { position });
  const status =
    ticket.status === 'issued'
      ? t(`casework.search.${ticket.transferred ? 'transferred' : 'never'}`)
      : t(`casework.ticketStatus.${ticket.status}`, { defaultValue: ticket.status });
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        <CardRow
          leading={<CardRowIcon icon={Ticket} />}
          title={t('casework.search.matchedTitle', {
            position,
            person: deskPersonName(ticket.holder, t),
          })}
          sub={[publicCodeWithPosition(purchase.code, position), status].join(
            t('common.listSeparator')
          )}
          onClick={() => onOpen(purchase)}
        />
      </ListCard>
    </ConsoleSection>
  );
}
