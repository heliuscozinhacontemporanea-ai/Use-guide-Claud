import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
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

const DECISIONS = [
  'defendDispute',
  'acceptDispute',
  'concludeDispute',
  'cancelPurchase',
  'keepPurchase',
  'payPartner',
  'returnPayment',
] as const;

/** Nos casos de dinheiro, a decisão vem antes da conversa com o parceiro, que fica em Outras ações (D56). */
export function decisionStepsOf(actions: CaseActions) {
  return DECISIONS.filter((step) => actions[step]);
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

export function DecisionFooter({
  id,
  steps,
}: {
  id: string;
  steps: ReturnType<typeof decisionStepsOf>;
}) {
  const { t } = useTranslation();
  return steps.map((view, index) => (
    <button
      key={view}
      type="button"
      onClick={() => caseworkPages.push({ view, id })}
      className={cn(
        index === 0 ? BUTTON_PRIMARY : BUTTON_SECONDARY,
        'w-full min-h-[52px] text-base'
      )}
    >
      {t(`casework.actions.${view}`)}
    </button>
  ));
}
