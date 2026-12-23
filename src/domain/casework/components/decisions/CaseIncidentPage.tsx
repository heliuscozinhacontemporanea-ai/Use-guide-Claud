import { useTranslation } from 'react-i18next';
import { fixIncidentUseCase } from '../../application/usecases/fixIncidentUseCase';
import { reportAppFailureUseCase } from '../../application/usecases/reportAppFailureUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import type { CaseDetail } from '../../types/casework';
import { CaseDecisionPage } from './CaseDecisionPage';

const SEND = { incident: reportAppFailureUseCase, fix: fixIncidentUseCase } as const;

/** As duas pontas de uma falha do app: quem atende conta o que falhou, quem corrige conta o que fez. */
export function CaseIncidentPage({
  supportCase,
  step,
}: {
  supportCase: CaseDetail;
  step: 'incident' | 'fix';
}) {
  const { t } = useTranslation();
  const finish = useFinishDecision(supportCase.id);
  return (
    <CaseDecisionPage
      title={t(`casework.${step}.title`)}
      intro={t(`casework.${step}.intro`)}
      note={{
        required: true,
        label: t(`casework.${step}.note`),
        placeholder: t(`casework.${step}.placeholder`),
      }}
      submitLabel={t(`casework.${step}.submit`)}
      onSubmit={({ note }) =>
        finish(() => SEND[step](supportCase.id, note), t(`casework.${step}.done`))
      }
    />
  );
}
