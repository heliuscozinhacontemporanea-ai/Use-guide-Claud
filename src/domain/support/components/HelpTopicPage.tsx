import { MessageSquareText, QrCode, Send, Ticket as TicketIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import { publicCodeWithPosition } from '../../../shared/utils/publicCode';
import { CardRow, CardRowIcon } from '../../../ui/components/CardRow';
import { ListLoading } from '../../../ui/components/ListState';
import { ListCard } from '../../../ui/components/ListRows';
import { StatusText } from '../../../ui/components/StatusText';
import { TextButton } from '../../../ui/components/TextButton';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../ui/styles/controls';
import { useSupportDiagnosis } from '../hooks/useSupportDiagnosis';
import type { SupportCase, SupportSubject, SupportTopic } from '../types/supportCase';
import { causeText, solvedAtDoor, solvedByTransfer } from '../utils/causeText';
import { topicLabelKey } from '../utils/topicLabel';
import { HelpWriteForm } from './HelpWriteForm';

/** O que a compra oferece para resolver na hora; montado por quem conhece os ingressos (§5.1). */
export interface HelpTicketActions {
  /** Abre a transferência do ingresso; `onDone` roda depois de transferir. */
  onTransfer: (ticketId: string, onDone: () => void) => void;
  onViewTicket: (ticketId: string) => void;
}

const HEADING = 'font-display text-heading font-bold text-ink break-words';
const ACTION = 'w-full min-h-12 inline-flex items-center justify-center gap-2';

/** Depois do assunto (D54): a causa encontrada com o que resolve e, sempre à mão, o atendimento. */
export function HelpTopicPage({
  subject,
  topic,
  ticketActions,
  onOpened,
}: {
  subject: SupportSubject;
  topic: SupportTopic;
  ticketActions?: HelpTicketActions;
  onOpened: (supportCase: SupportCase) => void;
}) {
  const { t, i18n } = useTranslation();
  const { search, position, setPosition, again } = useSupportDiagnosis(subject, topic);
  const [writing, setWriting] = useState(false);

  if (search.status === 'searching') {
    return <ListLoading label={t('supportCases.searching')} />;
  }

  const diagnosis = search.status === 'done' ? search.diagnosis : null;
  if (diagnosis && !diagnosis.cause && diagnosis.choices.length > 0) {
    return (
      <div className="space-y-4">
        <h3 className={HEADING}>{t('supportCases.choose.title')}</h3>
        <ListCard label={t('supportCases.choose.title')}>
          {diagnosis.choices.map((choice) => (
            <CardRow
              key={choice.position}
              leading={<CardRowIcon icon={TicketIcon} />}
              title={t('purchases.receipt.ticketRow', {
                number: choice.position,
                name: choice.holderName,
              })}
              sub={publicCodeWithPosition(subject.code, choice.position)}
              onClick={() => setPosition(choice.position)}
            />
          ))}
        </ListCard>
      </div>
    );
  }

  const cause = diagnosis?.cause ?? null;
  const ticket = diagnosis?.ticket ?? null;
  const found = cause && causeText(t, i18n.language, cause, { ticket, timeZone: subject.timeZone });
  const formOpen = writing || !found;
  const actionButton = formOpen ? BUTTON_SECONDARY : BUTTON_PRIMARY;

  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="space-y-2">
        <h3 className={HEADING}>{found ? found.title : t(topicLabelKey(topic, subject.type))}</h3>
        {found && <p className="text-body text-ink-muted">{found.text}</p>}
        {search.status === 'failed' && (
          <p role="status">
            <StatusText tone="warn">{t('supportCases.searchError')}</StatusText>
          </p>
        )}
      </header>

      {found && ticket && (
        <ListCard>
          <CardRow
            leading={<CardRowIcon icon={TicketIcon} />}
            title={t('purchases.receipt.ticketRow', {
              number: ticket.position,
              name: ticket.holderName,
            })}
            sub={publicCodeWithPosition(subject.code, ticket.position)}
          />
        </ListCard>
      )}
      {found && position !== undefined && (
        <div className="flex">
          <TextButton onClick={() => setPosition(undefined)}>
            {t('supportCases.choose.another')}
          </TextButton>
        </div>
      )}

      <div className="mt-auto space-y-3 pt-2">
        {cause && ticket && ticketActions && solvedByTransfer(cause) && (
          <button
            type="button"
            onClick={() => ticketActions.onTransfer(ticket.id, again)}
            className={cn(actionButton, ACTION)}
          >
            <Send size={18} aria-hidden="true" />
            {t('supportCases.transfer', { position: ticket.position })}
          </button>
        )}
        {cause && ticket && ticketActions && solvedAtDoor(cause) && (
          <button
            type="button"
            onClick={() => ticketActions.onViewTicket(ticket.id)}
            className={cn(actionButton, ACTION)}
          >
            <QrCode size={18} aria-hidden="true" />
            {t('supportCases.viewTicket', { position: ticket.position })}
          </button>
        )}
        {formOpen ? (
          <HelpWriteForm
            request={{
              type: subject.type,
              id: subject.id,
              topic,
              ...(position ? { position } : {}),
            }}
            hint={topic === 'partner_problem' ? t('supportCases.write.claimHint') : undefined}
            focus={writing}
            onOpened={onOpened}
          />
        ) : (
          <button
            type="button"
            onClick={() => setWriting(true)}
            className={cn(BUTTON_SECONDARY, ACTION)}
          >
            <MessageSquareText size={18} aria-hidden="true" />
            {t('supportCases.contact')}
          </button>
        )}
      </div>
    </div>
  );
}
