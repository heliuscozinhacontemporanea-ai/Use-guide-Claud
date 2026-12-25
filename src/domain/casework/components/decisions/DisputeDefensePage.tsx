import { useTranslation } from 'react-i18next';
import { sendDisputeDefenseUseCase } from '../../application/usecases/sendDisputeDefenseUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import type { CaseworkSession } from '../../types/caseworkSession';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Envia ao banco a prova que o sistema juntou, com o que a equipe quiser acrescentar (D56). */
export function DisputeDefensePage({ id, session }: { id: string; session: CaseworkSession }) {
  const { t } = useTranslation();
  const finish = useFinishDecision(id);
  return (
    <CaseDecisionPage
      title={t('casework.dispute.defend.title')}
      intro={t('casework.dispute.defend.intro')}
      note={{
        label: t('casework.dispute.defend.note'),
        placeholder: t('casework.dispute.defend.placeholder'),
      }}
      submitLabel={t('casework.dispute.defend.submit')}
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={({ note }) =>
        finish(() => sendDisputeDefenseUseCase(id, note), t('casework.dispute.defend.done'))
      }
    />
  );
}
