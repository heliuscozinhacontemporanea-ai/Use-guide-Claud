import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { acceptDisputeUseCase } from '../../application/usecases/acceptDisputeUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import {
  DISPUTE_ACCEPT_REASONS,
  type DisputeAcceptReason,
  type DisputeDesk,
} from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { disputeMoneyText } from '../../utils/disputeText';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Desiste de contestar: o banco fica com o valor para o comprador, e não dá para voltar atrás (D56). */
export function DisputeAcceptPage({
  id,
  dispute,
  session,
}: {
  id: string;
  dispute: DisputeDesk;
  session: CaseworkSession;
}) {
  const { t, i18n } = useTranslation();
  const finish = useFinishDecision(id);
  return (
    <CaseDecisionPage
      title={t('casework.dispute.accept.title')}
      intro={t('casework.dispute.accept.intro', {
        amount: formatMoneyMinor(dispute.amountMinor, i18n.language),
      })}
      groups={[
        {
          name: 'reason',
          legend: t('common.reason'),
          options: DISPUTE_ACCEPT_REASONS.map((reason) => ({
            value: reason,
            label: t(`casework.dispute.acceptReasons.${reason}`),
          })),
        },
      ]}
      submitLabel={t('casework.dispute.accept.submit')}
      tone="danger"
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={({ choices, note }) =>
        finish(
          () => acceptDisputeUseCase(id, { reason: choices.reason as DisputeAcceptReason, note }),
          t('casework.dispute.accept.done')
        )
      }
    >
      <p className="mt-2 text-meta text-ink-muted break-words">
        {disputeMoneyText(dispute, t, i18n.language)}
      </p>
    </CaseDecisionPage>
  );
}
