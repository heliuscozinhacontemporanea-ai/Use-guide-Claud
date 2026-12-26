import { useTranslation } from 'react-i18next';
import { askAnotherPixKeyUseCase } from '../../application/usecases/askAnotherPixKeyUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import { type CaseDetail, PIX_KEY_PROBLEMS, type PixKeyProblem } from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { payeeContext } from '../../utils/caseText';
import { CaseDecisionPage } from './CaseDecisionPage';

/** No banco apareceu outro nome, ou a chave não existe; aberta por cima do pagamento (D56). */
export function PixKeyProblemPage({
  supportCase,
  session,
}: {
  supportCase: CaseDetail;
  session: CaseworkSession;
}) {
  const { t } = useTranslation();
  const finish = useFinishDecision(supportCase.id, 2);
  const payee = payeeContext(supportCase.topic === 'partner_pix');
  return (
    <CaseDecisionPage
      title={t('casework.pixKeyProblem.title')}
      intro={t('casework.pixKeyProblem.intro', payee)}
      groups={[
        {
          name: 'reason',
          legend: t('common.reason'),
          options: PIX_KEY_PROBLEMS.map((reason) => ({
            value: reason,
            label: t(`casework.pixKeyProblems.${reason}`),
          })),
        },
      ]}
      note={null}
      submitLabel={t('casework.pixKeyProblem.submit')}
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={({ choices }) =>
        finish(
          () => askAnotherPixKeyUseCase(supportCase.id, choices.reason as PixKeyProblem),
          t('casework.pixKeyProblem.done', payee)
        )
      }
    />
  );
}
