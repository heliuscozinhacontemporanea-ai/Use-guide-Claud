import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { cancelRefundedPurchaseUseCase } from '../../application/usecases/cancelRefundedPurchaseUseCase';
import { keepRefundedPurchaseUseCase } from '../../application/usecases/keepRefundedPurchaseUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import {
  OUTSIDE_REFUND_REASONS,
  type OutsideRefundDesk,
  type OutsideRefundReason,
} from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { CaseDecisionPage } from './CaseDecisionPage';

/** O valor já voltou fora do app: a compra termina junto ou continua valendo por conta do Use Guide (D56). */
export function OutsideRefundPage({
  id,
  refund,
  decision,
  session,
}: {
  id: string;
  refund: OutsideRefundDesk;
  decision: 'cancel' | 'keep';
  session: CaseworkSession;
}) {
  const { t, i18n } = useTranslation();
  const finish = useFinishDecision(id);
  const label = t(`casework.actions.${decision}Purchase`);
  const decide =
    decision === 'cancel' ? cancelRefundedPurchaseUseCase : keepRefundedPurchaseUseCase;
  return (
    <CaseDecisionPage
      title={label}
      intro={t(`casework.outside.${decision}.intro`)}
      groups={[
        {
          name: 'reason',
          legend: t('casework.outside.cancel.reason'),
          options: OUTSIDE_REFUND_REASONS.map((value) => ({
            value,
            label: t(`casework.outside.reasons.${value}`),
          })),
        },
      ]}
      submitLabel={label}
      tone={decision === 'cancel' ? 'danger' : 'primary'}
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={({ choices, note }) =>
        finish(
          () => decide(id, { reason: choices.reason as OutsideRefundReason, note }),
          t(`casework.outside.${decision}.done`)
        )
      }
    >
      <p className="mt-2 text-meta text-ink-muted break-words">
        {t(`casework.outside.${decision}.effects`, {
          amount: formatMoneyMinor(refund.refundedMinor, i18n.language),
        })}
      </p>
    </CaseDecisionPage>
  );
}
