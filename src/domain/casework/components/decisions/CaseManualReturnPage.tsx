import { useTranslation } from 'react-i18next';
import { returnTicketByTeamUseCase } from '../../application/usecases/returnTicketByTeamUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import {
  type CaseDetail,
  MANUAL_RETURN_REASONS,
  type ManualReturnReason,
} from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { deskPersonName } from '../../utils/caseText';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Devolução pela equipe, quando quem recebeu não devolveu nem deu resposta que se sustente (D54). */
export function CaseManualReturnPage({
  supportCase,
  session,
}: {
  supportCase: CaseDetail;
  session: CaseworkSession;
}) {
  const { t } = useTranslation();
  const finish = useFinishDecision(supportCase.id);
  return (
    <CaseDecisionPage
      title={t('casework.manualReturn.title')}
      intro={t('casework.manualReturn.intro', {
        position: supportCase.returnRequest?.position,
        buyer: deskPersonName(supportCase.requester, t),
        receiver: deskPersonName(supportCase.receiver, t),
      })}
      groups={[
        {
          name: 'reason',
          legend: t('common.reason'),
          options: MANUAL_RETURN_REASONS.map((reason) => ({
            value: reason,
            label: t(`casework.manualReturnReasons.${reason}`),
          })),
        },
      ]}
      submitLabel={t('casework.manualReturn.submit')}
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.alone') }}
      onSubmit={({ choices, note }) =>
        finish(
          () =>
            returnTicketByTeamUseCase(supportCase.id, {
              reason: choices.reason as ManualReturnReason,
              note,
            }),
          t('casework.manualReturn.done')
        )
      }
    />
  );
}
