import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import type { CaseActions } from '../../utils/caseActions';
import { type CaseDecisionView, caseworkPages } from '../caseworkPages';

const NEXT: readonly Extract<CaseDecisionView, 'fix' | 'reply' | 'reopen'>[] = [
  'fix',
  'reply',
  'reopen',
];

export function hasMainAction(actions: CaseActions): boolean {
  return actions.claim || NEXT.some((view) => actions[view]);
}

/** A ação principal do momento: assumir, responder, marcar como corrigido ou reabrir. */
export function CaseFooter({
  id,
  actions,
  busy,
  onClaim,
}: {
  id: string;
  actions: CaseActions;
  busy: boolean;
  onClaim: () => void;
}) {
  const { t } = useTranslation();
  const view = actions.claim ? null : NEXT.find((candidate) => actions[candidate]);
  if (!actions.claim && !view) return null;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => (view ? caseworkPages.push({ view, id }) : onClaim())}
      className={cn(BUTTON_PRIMARY, 'w-full min-h-[52px] text-base')}
    >
      {t(`casework.actions.${view ?? 'claim'}`)}
    </button>
  );
}
