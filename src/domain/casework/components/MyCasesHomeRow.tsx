import { Inbox } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatConsoleWhen } from '../../../shared/utils/consoleTime';
import { CardRow, CardRowIcon } from '../../../ui/components/CardRow';
import { CountBadge } from '../../../ui/console/CountBadge';
import type { CaseSummary } from '../types/casework';

/** "Casos com você · Próximo prazo: hoje, 18:00", na lista "Para você" do Início. */
export function MyCasesHomeRow({
  cases,
  onOpen,
}: {
  cases: readonly CaseSummary[];
  onOpen: () => void;
}) {
  const { t, i18n } = useTranslation();
  const next = cases.reduce<string | null>(
    (soonest, { dueAt }) => (soonest === null || dueAt < soonest ? dueAt : soonest),
    null
  );
  return (
    <CardRow
      leading={<CardRowIcon icon={Inbox} />}
      title={t('casework.home.title')}
      sub={next && t('casework.home.line', { when: formatConsoleWhen(next, t, i18n.language) })}
      aside={<CountBadge count={cases.length} />}
      onClick={onOpen}
    />
  );
}
