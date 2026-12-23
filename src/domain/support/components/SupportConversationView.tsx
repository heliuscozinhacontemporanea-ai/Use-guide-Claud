import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { formatBusinessDay } from '../../../shared/utils/businessDateTime';
import { ListError, ListLoading } from '../../../ui/components/ListState';
import { NumberInText } from '../../../ui/components/purchases/NumberInText';
import { PurchaseNumber } from '../../../ui/components/purchases/PurchaseNumber';
import { useSupportConversation } from '../hooks/useSupportConversation';
import type { SupportCase, SupportConversation } from '../types/supportCase';
import { GiveBackCard } from './GiveBackCard';
import { SupportComposer } from './SupportComposer';
import { SupportMessages } from './SupportMessages';

/** A conversa de um atendimento (D54): protocolo, mensagens e o campo para responder. */
export function SupportConversationView({
  caseId,
  onChanged,
}: {
  caseId: string;
  onChanged: (supportCase: SupportCase) => void;
}) {
  const { t } = useTranslation();
  const { conversation, failed, busy, error, load, write, giveBack } = useSupportConversation(
    caseId,
    onChanged
  );
  const end = useRef<HTMLDivElement>(null);
  const count = conversation?.messages.length ?? 0;
  useEffect(() => {
    if (count > 1) end.current?.scrollIntoView({ block: 'end' });
  }, [count]);

  if (!conversation) {
    return failed ? (
      <ListError message={t('supportCases.conversation.loadError')} onRetry={() => void load()} />
    ) : (
      <ListLoading label={t('supportCases.conversation.loading')} />
    );
  }

  const { subject, returnRequest, role } = conversation;
  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="space-y-1">
        <h3 className="font-display text-heading font-bold text-ink break-words">
          {subject.title}
        </h3>
        <PurchaseNumber number={conversation.code} />
        <p className="text-control text-ink-muted">
          <NumberInText>
            {t(
              role === 'receiver'
                ? 'supportCases.conversation.aboutTicket'
                : 'supportCases.conversation.aboutPurchase',
              { code: subject.code }
            )}
          </NumberInText>
        </p>
      </header>
      {returnRequest?.open && (
        <GiveBackCard
          dueAt={returnRequest.dueAt}
          timeZone={subject.timeZone ?? undefined}
          busy={busy}
          onGiveBack={() => void giveBack()}
        />
      )}
      <SupportMessages conversation={conversation} />
      <ClosedNote conversation={conversation} />
      <div ref={end} />
      {conversation.canWrite && <SupportComposer busy={busy} error={error} onSend={write} />}
    </div>
  );
}

function ClosedNote({ conversation }: { conversation: SupportConversation }) {
  const { t, i18n } = useTranslation();
  if (conversation.progress !== 'resolved') return null;
  return (
    <p className="text-meta text-ink-muted">
      {conversation.reopenUntil
        ? t('supportCases.conversation.reopens', {
            date: formatBusinessDay(conversation.reopenUntil, i18n.language),
          })
        : t('supportCases.conversation.closed')}
    </p>
  );
}
