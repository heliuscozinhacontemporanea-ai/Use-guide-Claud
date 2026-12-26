import { useTranslation } from 'react-i18next';
import { decidePixUseCase } from '../../application/usecases/decidePixUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import { type CaseDetail, PIX_DECLINE_REASONS, type PixDeclineReason } from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Quem aprova recusa o Pix, com motivo; aberta por cima da conferência (D56). */
export function PixDeclinePage({
  supportCase,
  session,
}: {
  supportCase: CaseDetail;
  session: CaseworkSession;
}) {
  const { t } = useTranslation();
  const finish = useFinishDecision(supportCase.id, 2);
  return (
    <CaseDecisionPage
      title={t('casework.pixDecline.title')}
      intro={t('casework.pixDecline.intro')}
      groups={[
        {
          name: 'reason',
          legend: t('common.reason'),
          // Ao parceiro não há devolução a tentar de novo: a parte dele só sai por Pix.
          options: PIX_DECLINE_REASONS.filter(
            (reason) => reason !== 'return_again' || supportCase.topic !== 'partner_pix'
          ).map((reason) => ({
            value: reason,
            label: t(`casework.pixDeclineReasons.${reason}`),
          })),
        },
      ]}
      submitLabel={t('casework.pixDecline.submit')}
      tone="danger"
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={({ choices, note }) =>
        finish(
          () =>
            decidePixUseCase(supportCase.id, {
              approve: false,
              reason: choices.reason as PixDeclineReason,
              note,
            }),
          t('casework.pixDecline.done')
        )
      }
    />
  );
}
