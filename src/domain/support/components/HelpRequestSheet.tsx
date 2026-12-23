import {
  CircleHelp,
  CreditCard,
  HandCoins,
  type LucideIcon,
  RotateCcw,
  Store,
  Ticket,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../ui/components/CardRow';
import { Dialog } from '../../../ui/components/Dialog';
import { ListCard } from '../../../ui/components/ListRows';
import { NumberInText } from '../../../ui/components/purchases/NumberInText';
import type { SupportCase, SupportSubject, SupportTopic } from '../types/supportCase';
import { topicLabelKey, topicsFor } from '../utils/topicLabel';
import { type HelpTicketActions, HelpTopicPage } from './HelpTopicPage';
import { SupportConversationView } from './SupportConversationView';

const ICON: Record<SupportTopic, LucideIcon> = {
  ticket_missing: Ticket,
  payment: CreditCard,
  refund: RotateCcw,
  partner_problem: Store,
  payout: HandCoins,
  other: CircleHelp,
};

/** O que a folha mostra: os assuntos de um pedido novo, ou a conversa de um atendimento. */
export type HelpSheetView = { kind: 'topics' } | { kind: 'case'; id: string };

/**
 * "Pedir ajuda" (D54): assunto, causa e, se preciso, a mensagem. Ao enviar, a página da causa sai e a de
 * baixo já mostra a conversa, com o protocolo; o voltar leva à compra.
 */
export function HelpRequestSheet({
  subject,
  role,
  view,
  onViewChange,
  ticketActions,
  onChanged,
}: {
  subject: SupportSubject;
  role: 'buyer' | 'seller';
  view: HelpSheetView | null;
  onViewChange: (view: HelpSheetView | null) => void;
  ticketActions?: HelpTicketActions;
  onChanged: (supportCase: SupportCase) => void;
}) {
  const { t } = useTranslation();
  const [topic, setTopic] = useState<SupportTopic | null>(null);
  const inCase = view?.kind === 'case';
  return (
    <Dialog
      size="full"
      pages
      open={view !== null}
      onOpenChange={(open) => !open && onViewChange(null)}
      title={t(inCase ? 'supportCases.helpTitle' : 'supportCases.askHelp')}
    >
      {inCase ? (
        <SupportConversationView caseId={view.id} onChanged={onChanged} />
      ) : (
        <div className="space-y-4">
          <header className="space-y-1">
            <h3 className="font-display text-heading font-bold text-ink break-words">
              {t('supportCases.whatHappened')}
            </h3>
            <p className="text-control text-ink-muted break-words">
              <NumberInText>{`${subject.title} · ${subject.code}`}</NumberInText>
            </p>
          </header>
          <ListCard label={t('supportCases.whatHappened')}>
            {topicsFor(role, subject.type).map((option) => (
              <CardRow
                key={option}
                leading={<CardRowIcon icon={ICON[option]} />}
                title={t(topicLabelKey(option, subject.type))}
                onClick={() => setTopic(option)}
              />
            ))}
          </ListCard>
        </div>
      )}
      <Dialog
        size="full"
        open={topic !== null}
        onOpenChange={(open) => !open && setTopic(null)}
        title={t('supportCases.askHelp')}
      >
        {topic && (
          <HelpTopicPage
            subject={subject}
            topic={topic}
            ticketActions={ticketActions}
            onOpened={(supportCase) => {
              onChanged(supportCase);
              setTopic(null);
              onViewChange({ kind: 'case', id: supportCase.id });
            }}
          />
        )}
      </Dialog>
    </Dialog>
  );
}
