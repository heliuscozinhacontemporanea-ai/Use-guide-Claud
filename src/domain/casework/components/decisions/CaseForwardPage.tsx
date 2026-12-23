import { useTranslation } from 'react-i18next';
import { forwardCaseUseCase } from '../../application/usecases/forwardCaseUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import {
  type CaseDetail,
  type CaseQueue,
  FORWARD_REASONS,
  type ForwardReason,
} from '../../types/casework';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Passar o caso para outra fila, com motivo; o histórico vai junto e o prazo não para. */
export function CaseForwardPage({ supportCase }: { supportCase: CaseDetail }) {
  const { t } = useTranslation();
  const finish = useFinishDecision(supportCase.id);
  const [only, ...others] = supportCase.forwardTo;
  return (
    <CaseDecisionPage
      title={t('casework.forward.title')}
      intro={t('casework.forward.intro')}
      groups={[
        {
          name: 'to',
          legend: t('casework.forward.to'),
          options: supportCase.forwardTo.map((queue) => ({
            value: queue,
            label: t(`casework.queues.${queue}`),
          })),
          initial: others.length === 0 ? only : undefined,
        },
        {
          name: 'reason',
          legend: t('common.reason'),
          options: FORWARD_REASONS.map((reason) => ({
            value: reason,
            label: t(`casework.forwardReasons.${reason}`),
          })),
        },
      ]}
      submitLabel={t('casework.forward.submit')}
      onSubmit={({ choices, note }) =>
        finish(
          () =>
            forwardCaseUseCase(supportCase.id, {
              to: choices.to as CaseQueue,
              reason: choices.reason as ForwardReason,
              note,
            }),
          t('casework.forward.done', { queue: t(`casework.queues.${choices.to}`) })
        )
      }
    />
  );
}
