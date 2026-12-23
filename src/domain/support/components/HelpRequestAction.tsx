import { MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import { ListCard } from '../../../ui/components/ListRows';
import { TextButton } from '../../../ui/components/TextButton';
import { BUTTON_SECONDARY } from '../../../ui/styles/controls';
import { useMySupportCases } from '../hooks/mySupportCasesContext';
import type { SupportSubject } from '../types/supportCase';
import { HelpRequestSheet, type HelpSheetView } from './HelpRequestSheet';
import type { HelpTicketActions } from './HelpTopicPage';
import { SupportCaseRow } from './SupportCaseRow';

/** "Pedir ajuda" na própria compra (D54), com os atendimentos que ela já tem logo acima. */
export function HelpRequestAction({
  subject,
  role = 'buyer',
  ticketActions,
  compact = false,
}: {
  subject: SupportSubject;
  role?: 'buyer' | 'seller';
  ticketActions?: HelpTicketActions;
  /** Dentro de uma linha de lista (extrato do parceiro): só o texto, sem repetir um botão por linha. */
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const { cases, keep } = useMySupportCases();
  const [view, setView] = useState<HelpSheetView | null>(null);
  const ask = () => setView({ kind: 'topics' });
  const mine = cases.filter(
    (item) => item.subject.id === subject.id && item.subject.type === subject.type
  );
  return (
    <div className="space-y-4">
      {mine.length > 0 && (
        <section className="space-y-2">
          <h4 className="px-1 text-meta font-semibold text-ink-muted">
            {t('supportCases.ofPurchase')}
          </h4>
          <ListCard label={t('supportCases.ofPurchase')}>
            {mine.map((item) => (
              <SupportCaseRow
                key={item.id}
                supportCase={item}
                onOpen={() => setView({ kind: 'case', id: item.id })}
              />
            ))}
          </ListCard>
        </section>
      )}
      {compact ? (
        <TextButton onClick={ask}>{t('supportCases.askHelp')}</TextButton>
      ) : (
        <button
          type="button"
          onClick={ask}
          className={cn(
            BUTTON_SECONDARY,
            'w-full min-h-12 inline-flex items-center justify-center gap-2'
          )}
        >
          <MessageSquareText size={18} aria-hidden="true" />
          {t('supportCases.askHelp')}
        </button>
      )}
      <HelpRequestSheet
        subject={subject}
        role={role}
        view={view}
        onViewChange={setView}
        ticketActions={ticketActions}
        onChanged={keep}
      />
    </div>
  );
}
