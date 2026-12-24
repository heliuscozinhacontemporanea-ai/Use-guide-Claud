import { useTranslation } from 'react-i18next';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import { cn } from '../../../shared/utils/cn';
import type { SupportConversation } from '../types/supportCase';

/** Balões da conversa: a pessoa à direita, a equipe à esquerda, como no protótipo da D54. */
export function SupportMessages({ conversation }: { conversation: SupportConversation }) {
  const { t, i18n } = useTranslation();
  const waiting = conversation.progress === 'received' && conversation.role === 'requester';
  // Na contestação quem abre o atendimento é o app: a pessoa ainda não pediu nada (D56).
  const told = conversation.messages.some((message) => message.from === 'person');
  const received =
    conversation.topic !== 'dispute' ? 'received' : told ? 'disputeReceived' : 'disputeStart';
  return (
    <ol className="space-y-3" aria-live="polite">
      {conversation.messages.map((message) => (
        <Bubble
          key={message.id}
          mine={message.from === 'person'}
          author={
            message.from === 'person'
              ? t('supportCases.conversation.you')
              : message.teamName
                ? t('supportCases.conversation.teamPerson', { name: message.teamName })
                : t('supportCases.conversation.team')
          }
          text={message.text}
          date={formatBusinessDateTime(message.at, i18n.language)}
          dateTime={message.at}
        />
      ))}
      {waiting && (
        <Bubble
          mine={false}
          author={t('supportCases.conversation.team')}
          text={t(`supportCases.conversation.${received}`)}
        />
      )}
    </ol>
  );
}

function Bubble({
  mine,
  author,
  text,
  date,
  dateTime,
}: {
  mine: boolean;
  author: string;
  text: string;
  date?: string;
  dateTime?: string;
}) {
  return (
    <li className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-card border px-4 py-3 space-y-1',
          mine ? 'rounded-br-sm border-accent-line bg-accent-soft' : 'rounded-bl-sm border-line'
        )}
      >
        <p className="text-meta text-ink-muted">
          <span className="font-semibold">{author}</span>
          {date && (
            <>
              {' · '}
              <time dateTime={dateTime}>{date}</time>
            </>
          )}
        </p>
        <p className="text-body text-ink whitespace-pre-line break-words">{text}</p>
      </div>
    </li>
  );
}
