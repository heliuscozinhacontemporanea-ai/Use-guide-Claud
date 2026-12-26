import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { cancelRefundedPurchaseUseCase } from '../../application/usecases/cancelRefundedPurchaseUseCase';
import { keepRefundedPurchaseUseCase } from '../../application/usecases/keepRefundedPurchaseUseCase';
import { payPartnerByPixUseCase } from '../../application/usecases/payPartnerByPixUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import {
  OUTSIDE_REFUND_REASONS,
  type OutsideRefundDesk,
  type OutsideRefundReason,
} from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { CaseDecisionPage } from './CaseDecisionPage';

type Decision = 'cancelPurchase' | 'keepPurchase' | 'payPartner';

const DECISIONS = {
  cancelPurchase: { text: 'cancel', decide: cancelRefundedPurchaseUseCase },
  keepPurchase: { text: 'keep', decide: keepRefundedPurchaseUseCase },
  payPartner: { text: 'payPartner', decide: payPartnerByPixUseCase },
} as const;

/** O valor já voltou fora do app: a compra termina junto ou continua valendo por conta do Use Guide (D56, D57). */
export function OutsideRefundPage({
  id,
  refund,
  decision,
  session,
}: {
  id: string;
  refund: OutsideRefundDesk;
  decision: Decision;
  session: CaseworkSession;
}) {
  const { t, i18n } = useTranslation();
  const finish = useFinishDecision(id);
  const label = t(`casework.actions.${decision}`);
  const { text, decide } = DECISIONS[decision];
  const amountMinor =
    decision === 'payPartner' ? (refund.partnerPix?.amountMinor ?? 0) : refund.refundedMinor;
  return (
    <CaseDecisionPage
      title={label}
      intro={t(`casework.outside.${text}.intro`)}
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
      tone={decision === 'cancelPurchase' ? 'danger' : 'primary'}
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={({ choices, note }) =>
        finish(
          () => decide(id, { reason: choices.reason as OutsideRefundReason, note }),
          t(`casework.outside.${text}.done`)
        )
      }
    >
      <p className="mt-2 text-meta text-ink-muted break-words">
        {t(`casework.outside.${text}.effects`, {
          amount: formatMoneyMinor(amountMinor, i18n.language),
        })}
      </p>
    </CaseDecisionPage>
  );
}
