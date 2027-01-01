import {
  type LucideIcon,
  MailQuestion,
  MessageCircle,
  Reply,
  RotateCcw,
  Undo2,
  UserRoundMinus,
  Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { CaseActions } from '../../utils/caseActions';
import { type CaseDecisionView, caseworkPages } from '../caseworkPages';

const PAGES: ReadonlyArray<{
  view: Extract<
    CaseDecisionView,
    'reply' | 'askReturn' | 'manualReturn' | 'incident' | 'refund' | 'forward'
  >;
  icon: LucideIcon;
}> = [
  { view: 'reply', icon: MessageCircle },
  { view: 'askReturn', icon: MailQuestion },
  { view: 'manualReturn', icon: Undo2 },
  { view: 'incident', icon: Wrench },
  { view: 'refund', icon: RotateCcw },
  { view: 'forward', icon: Reply },
];

/** As decisões que cabem agora, uma por linha, cada uma na própria página. */
export function CaseOtherActions({
  id,
  actions,
  replyIsMain,
  onRelease,
}: {
  id: string;
  actions: CaseActions;
  /** Responder já é o botão do rodapé: não repete aqui. */
  replyIsMain: boolean;
  onRelease: () => void;
}) {
  const { t } = useTranslation();
  const pages = PAGES.filter(({ view }) => actions[view] && !(view === 'reply' && replyIsMain));
  if (pages.length === 0 && !actions.release) return null;
  const title = t('casework.page.actions');
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        {pages.map(({ view, icon }) => (
          <CardRow
            key={view}
            leading={<CardRowIcon icon={icon} />}
            title={t(`casework.actions.${view}`)}
            sub={t(`casework.actions.${view}Hint`)}
            onClick={() => caseworkPages.push({ view, id })}
          />
        ))}
        {actions.release && (
          <CardRow
            leading={<CardRowIcon icon={UserRoundMinus} />}
            title={t('casework.actions.release')}
            sub={t('casework.actions.releaseHint')}
            onClick={onRelease}
          />
        )}
      </ListCard>
    </ConsoleSection>
  );
}
