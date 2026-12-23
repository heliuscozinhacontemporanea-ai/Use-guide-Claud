import { useTranslation } from 'react-i18next';
import { formatConsoleWhen } from '../../../../shared/utils/consoleTime';
import { cn } from '../../../../shared/utils/cn';
import type { CaseMessage } from '../../types/casework';

/** O que a pessoa escreveu, inteiro; com a conversa, a equipe vem recuada e com o nome de quem respondeu. */
export function CaseMessages({ messages, label }: { messages: CaseMessage[]; label: string }) {
  const { t, i18n } = useTranslation();
  const conversation = messages.length > 1;
  return (
    <ol aria-label={label} className="space-y-2">
      {messages.map((message) => {
        const team = message.from === 'team';
        const author = message.teamName
          ? t('casework.page.teamPerson', { name: message.teamName })
          : t('casework.page.team');
        const when = formatConsoleWhen(message.at, t, i18n.language);
        return (
          <li
            key={message.id}
            className={cn(
              'rounded-card border px-3.5 py-3',
              team ? 'ml-6 border-line' : 'border-line bg-surface'
            )}
          >
            <p className="text-body text-ink whitespace-pre-line break-words">{message.text}</p>
            {conversation && (
              <p className="mt-1 text-meta text-ink-muted">
                {team ? [author, when].join(t('common.listSeparator')) : when}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
